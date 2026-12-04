/**
 * cape-poses.js — THE POSED CAPE on a library's clip: a cape or a cloak (outfit-plan.js `cloak`, body-garment.js
 * `fit: 'cape'`: its strings `<id>_capeS<string><link>`, hero-flow.js) on a hero that plays an outside library's clips
 * (figures/clip-library.js retargetClip). The retarget knows no cape: each of its bones rides the bone nearest it
 * (rig-tpose.js tposeFrames), so a cape hung from the shoulders rode the neck as a board, nodding with the head while the
 * legs strode through its hem. Here, as the posed coat's hinges are set (coat-poses.js), each clip carries it by its
 * FAMILY (coat-poses.js coatFamily: a stand, a gait, a run, an action, a flare):
 *
 *   framed from its CARRIER, the trunk (`torso`: what its top rides; the pelvis, the neck or the head when the rig has no
 *   torso), so it turns with the chest and never with the head; and
 *   swung back about its top as ONE piece, by its family's angle (CAPE_POSE): hanging at a stand, behind a gait, lifted
 *   off the legs on a run, open behind in a fight, flown on a jump.
 *
 * One turn for the whole cape: a hero drawn as rigid parts (one bone a part: controllable/index.js, any but a realistic
 * one skin) opens a gap wherever two neighbouring strings turn apart, so they turn together. Its own clips (the hero's,
 * the flow baked on them, hero-flow.js) are never touched; a rig with no cape, or a clip it does not know, as it came.
 *
 *   CAPE_POSE                       family → degrees the hem is swung back from hanging
 *   capeGroups(bones)               → [{ ids: [bone index], top: [x, y, z] }] each cape's bones and its top's centre
 *   posedCapePacked(clip, bones, family) → the packed clip with each cape carried and swung, or the clip as it came
 *
 * Pure and deterministic.
 */

/** the angle each family swings a cape back from hanging (degrees): a run's lifted off the legs, a jump's flown */
export const CAPE_POSE = Object.freeze({ stand: 3, gait: 10, run: 24, action: 14, flare: 30 });

const CAPE = /_capeS\d+$/;
const CARRIERS = ['torso', 'pelvis', 'neck', 'head'];
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const unit = (v) => { const l = Math.hypot(...v) || 1; return v.map((c) => c / l); };
const qnorm = (q) => { const l = Math.hypot(...q) || 1; return q.map((c) => c / l); };
const qmul = (a, b) => [a[3] * b[0] + a[0] * b[3] + a[1] * b[2] - a[2] * b[1], a[3] * b[1] - a[0] * b[2] + a[1] * b[3] + a[2] * b[0], a[3] * b[2] + a[0] * b[1] - a[1] * b[0] + a[2] * b[3], a[3] * b[3] - a[0] * b[0] - a[1] * b[1] - a[2] * b[2]];
const qrot = (q, v) => { const u = [q[0], q[1], q[2]], t = cross(u, v).map((x) => 2 * x), c = cross(u, t); return [v[0] + q[3] * t[0] + c[0], v[1] + q[3] * t[1] + c[1], v[2] + q[3] * t[2] + c[2]]; };
const r4 = (x) => Math.round(x * 1e4) / 1e4 + 0;
const near = (a, b) => Math.hypot(...sub(a, b)) < 1e-4;

/** Each cape on the rig (its bones by the garment they hang from, `<id>_capeS…`), and the centre of its top: the heads
 * of the links no other link of it hangs from. */
export function capeGroups(bones) {
  const by = new Map();
  bones.forEach((b, i) => { if (CAPE.test(b.id)) { const g = b.id.replace(/S\d+$/, ''); if (!by.has(g)) by.set(g, []); by.get(g).push(i); } });
  return [...by.values()].map((ids) => {
    const tops = ids.filter((i) => !ids.some((j) => j !== i && near(bones[j].tail, bones[i].head)));
    const top = (tops.length ? tops : ids).map((i) => bones[i].head).reduce((s, h) => add(s, h), [0, 0, 0]).map((c) => c / (tops.length || ids.length));
    return { ids, top };
  });
}

/**
 * A PACKED clip (a library's, retargeted: `{ k, b }`, each key each bone's turn from rest and its posed head, 7 numbers a
 * bone) with each cape carried by the trunk and swung back by its family's angle about its top. `bones` the pack's
 * ({ id, head, tail }), `family` the clip's (coat-poses.js coatFamily). No cape, no carrier, or a family with no angle:
 * the clip as it came.
 */
export function posedCapePacked(clip, bones, family) {
  const deg = CAPE_POSE[family], groups = capeGroups(bones);
  const C = CARRIERS.map((id) => bones.findIndex((b) => b.id === id)).find((i) => i >= 0) ?? -1;
  if (deg === undefined || !groups.length || C < 0 || !Array.isArray(clip?.b)) return clip;
  const nb = bones.length, ch0 = bones[C].head, th = (deg * Math.PI) / 180;
  // (per cape: its swing, a turn of the hanging line toward the back about the line across it, and its top)
  const swings = groups.map(({ ids, top }) => {
    const mid = ids.map((i) => bones[i].tail).reduce((s, t) => add(s, t), [0, 0, 0]).map((c) => c / ids.length);
    const back = unit([mid[0] - ch0[0], mid[1] - ch0[1], 0]), axis = unit(cross([0, 0, -1], back));
    const A = [axis[0] * Math.sin(th / 2), axis[1] * Math.sin(th / 2), axis[2] * Math.sin(th / 2), Math.cos(th / 2)];
    // (each bone's head, at rest, swung about the top: where the carrier holds it)
    return { ids, A, at: ids.map((i) => sub(add(top, qrot(A, sub(bones[i].head, top))), ch0)) };
  });
  const flat = clip.b.slice();
  for (let k = 0; k < clip.k; k++) {
    const o = k * nb * 7, pq = flat.slice(o + C * 7, o + C * 7 + 4), ph = flat.slice(o + C * 7 + 4, o + C * 7 + 7);
    for (const { ids, A, at } of swings) {
      const q = qnorm(qmul(pq, A));
      ids.forEach((i, n) => {
        const h = add(ph, qrot(pq, at[n])), j = o + i * 7;
        for (let c = 0; c < 4; c++) flat[j + c] = r4(q[c]);
        for (let c = 0; c < 3; c++) flat[j + 4 + c] = r4(h[c]);
      });
    }
  }
  return { ...clip, b: flat };
}
