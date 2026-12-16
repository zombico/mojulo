/** hero-relational-head.js — the RELATIONAL head (head-relational.js) worn by the realistic hero as recipe content: two
 * layer-1 parts the compiler, the bind and every exporter handle like any other head, in place of the landmark head.
 *
 *   the fit    the field scaled so vertex to menton is the landmark head's, the menton on its menton, the ear canal at its
 *              ear's depth (the body study's graft, read off the landmark head's own parts before they leave)
 *   the seam   the neck ends on its highest ring standing wholly outside the head by the join's width, and the head
 *              starts on that ring, slot for slot (`multiple` head slots to a neck slot, on the neck's own edges): one
 *              ring, no gap, no shell inside another
 *   the skin   every point on a ray from one centre inside the head (`O`, at the ear canal's height over the seam ring's
 *              middle), at the first crossing outward of the head's field joined smoothly to the neck's column (a
 *              distance read off the neck's own rings): the throat, the jaw's underside and the nape fill as one skin.
 *              Each column keeps its seam point's azimuth from the seam to the vertex
 *   the mouth  the two parts share one ring, the MOUTH's: across the mouth the lips' meeting line (the groove the two lips
 *              make, found on the field), level with it behind the corners. `jaw` runs from the seam to it, `cranium` from
 *              it to the vertex; their caps there are the Mouth (the landmark head's two-part mouth)
 *   the bind   the cranium the head bone; the jaw from the neck's seam blend on its first ring to { jaw, head } by how far
 *              ahead of the ramus a point is, the mouth ring jaw-bound only between the corners: so the rig's jaw opens
 *              the mouth and the ring stays shut behind them. The rig's jaw hinge moved to the head's condyles, its tip
 *              to the gnathion; the landmark head's `jawOpen` dial (a hinge of its own jaw) leaves with it
 *
 * The ears are out of the sampled field (a ray from inside cannot find a plate standing off the head): each its own part.
 * That is the head under realistic laws 1. Under laws 2 (`oneSkin`) the head is ONE SKIN (hero-one-skin.js: the field
 * netted whole, sealed to the same seam ring, the lips cut, the globes and a mouth their own parts) in place of the
 * cranium, the jaw, the visage, the nose and the eyes; `oneSkinFollow` moves its points for the face rig. Pure and
 * deterministic. */
import { relationalHead, HEAD_V, lipContactLift } from './head-relational.js';
import { compileLayered } from './station-loft.js';
import { crossing, project } from './body-relational-field.js';
import { ringSlots, mixW, four, mirrorPart } from './body-relational-resample.js';
import { r6 } from './body-relational-vec.js';
import { smin } from './vajra.js';
import { oneSkinHead } from './hero-one-skin.js';
import * as DM from '../../util/dmath.js';

/** the head's density and its joins: `multiple` head slots to a neck slot, `jaw` and `cranium` rings, the neck's join
 * to the head (`join`, metres: the smooth union's width, and how far outside the head the seam ring stands) */
export const RELATIONAL_HEAD = Object.freeze({
  multiple: 3, jaw: 14, cranium: 56, join: 0.012, top: 86,
  // the visage: its look's tilt (°), its slots and rings, the share of its reach the features fill (`inner`), how far its
  // rim sinks and the cranium under it is let down, how deep it closes behind; its casts' reach and its widest disc (m)
  tilt: 15, slots: 96, rings: 40, inner: 0.72, sink: 0.001, deflate: 0.004, rimDeflate: 0.0008, depth: 0.015, reach: 0.1, most: 0.1, relax: 6, blur: 0,
  // the eyes: their look's tilt, slots, the rings out past the opening's edge (m) and in toward the cornea (shares of the
  // edge), where the visage under them comes back up (m past the edge), and how far it is let down there
  eyeTilt: 5, eyeSlots: 64, eyeOut: [0.02, 0.017, 0.0145, 0.0123, 0.0104, 0.0088, 0.0074, 0.0062, 0.0051, 0.0042, 0.0034, 0.0027, 0.0021, 0.0016, 0.0011, 0.0007, 0.0003, 0],
  eyeIn: [0.85, 0.7, 0.55, 0.4, 0.28, 0.17, 0.08], eyeUnder: 0.01, eyeRise: 0.01, eyeShortIn: 0.6, eyeRoomEase: 6, noseShortDown: 0.45,
  noseSlots: 96, noseMost: 0.04, noseBase: 0.002, noseOut: [0.02, 0.017, 0.0145, 0.0123, 0.0104, 0.0088, 0.0074, 0.0062, 0.0051, 0.0042, 0.0034, 0.0027, 0.0021, 0.0016, 0.0011, 0.0007, 0.0003, 0],
  noseIn: [0.9, 0.8, 0.7, 0.6, 0.5, 0.4, 0.31, 0.23, 0.16, 0.1, 0.05], eyeSink: 0.002, eyeKeep: 0.015, eyeRimSink: 0.0005,
  // what lies under an eye (the visage's and the nose's points inside `eyeUnder` of its edge, easing out over `eyeRise`)
  // held `eyeSink` behind the globe's front (its height just inside the lids, `eyeGlobeIn` of the opening, along the
  // eye's look): the lower lid is a ledge over the globe, and a face bridging its front and the globe beside it would
  // otherwise cut in front of the eye
  eyeGlobeIn: 0.85, eyeDeflate: 0.006, eyeAround: 0.02, eyeAroundRise: 0.012,
  // the ears: slots round a section, sections up the ear
  earSlots: 40, earRings: 24,
});

/** the head's tune (head-relational.js `solveTune`, its wave's internal points) per pole, SOLVED once and kept: a solve
 * takes most of a minute, and a minted head is a compatibility promise (hero-relational-head.deep.test.js holds these to
 * the solver; re-pin with the solver's output in the commit that moves it) */
export const HEAD_TUNES = Object.freeze({
  male: Object.freeze({ eu: 0.006847826086956521, zy: 0.034434782608695653, go: 0.0706304347826087, op: 0.020250000000000004, g: 0.014478260869565218, gn: 0.003228260869565217, n: 0.03169565217391304, sn: 0.014086956521739132, prn: -0.013695652173913043, al: 0.005295983355978258, mod: -0.08 }),
  female: Object.freeze({ eu: 0.007434782608695652, zy: 0.034434782608695653, go: 0.08, op: 0.03375, g: 0.03326086956521739, gn: 0.01418478260869565, n: -0.018195652173913043, sn: 0.03, prn: -0.013695652173913046, al: 0.008804347826086956, mod: -0.08 }),
});

/**
 * THE MALE BASE (realistic laws 22, the operator's eyes 2026-12-03, the head-study field sheet of the male pole under
 * laws 21's relations): the head a man's face is rolled over. `relations` are the pole's with the laws' own laid on (the
 * ear raised, laws 10, head-relational.js EAR_RAISE; the even face, laws 14, EVEN_FACE; the squint's squeeze, laws 15;
 * the lateral periorbital fill, laws 16), `tune` the wave's solved for exactly them (solveTune, held to the solver by
 * hero-relational-head.deep.test.js), and `measures` its calipers on the field (head-field-view.js headMeasures, mm at
 * the canonical stature), PINNED: a change to the head that moves the base fails hero-relational-head.test.js. A hero with
 * no face of its own wears it; a composed face is offsets over it, its own tune solved over the same laid-on relations
 * (layered.js withFaceFit), so its proportions read from the base's. (HEAD_TUNES.male, solved before the even face, wore
 * a jaw 1.4 mm narrower and a nose's base 1.7 mm wider than these relations name.)
 */
export const HEAD_BASE = Object.freeze({
  male: Object.freeze({
    relations: Object.freeze({ earTop: 0.75, earBottom: 0.01, cheeks: 0.44999999999999996, cheekBack: 0.06, lowerCheek: 0.6499999999999999, jaw: 0.8, masseter: 0.35, earForward: 0.015, squeeze: 1, periorbital: 1 }),
    tune: Object.freeze({ eu: 0.007239130434782609, zy: 0.03423913043478261, go: 0.06710869565217392, op: 0.018782608695652177, g: 0.01565217391304348, gn: 0.00039130434782608334, n: 0.03032608695652174, sn: 0.013304347826086957, prn: -0.013695652173913043, al: 0.005584493885869565, mod: -0.08 }),
    measures: Object.freeze({ 'g-op': 195.3, 'eu-eu': 152.6, 'zy-zy': 137.2, 'go-go': 110, 'n-gn': 118.7, 'n-sn': 56.1, 'al-al': 37.6, 'sn-prn': 19.7, 'g-sn-pg': 178.2, 'nasion depth': 6.3 }),
    index: Object.freeze({ cephalic: 78.1, facial: 86.5, jaw: 80.2, nasal: 67 }),
  }),
  female: Object.freeze({
    relations: Object.freeze({ fifths: 0.242, canthalTilt: 0.013, noseSize: 0, noseProjection: 0.35, nasalIndex: 0.6, dorsum: -0.2, nasionDrop: 0.064, jaw: 0.62, gonionDrop: -0.014, masseter: -0.15, chinWidth: 0.02, chinRound: 0.1, third: 0.275, browProjection: 0.009, lipFullness: 1.1, lipProjection: 0.024, upperVermilion: 0.03, lowerCheek: 0.25, lowerVermilion: 0.048, mouthWidth: 1.75, philtrumVolume: 0.018, cheeks: 0.4, jowl: 0.006, foldReach: 0.04, midfaceFlat: 0.6, radix: 0.035, innerClose: 0.02, earTop: 1, earBottom: 0, cheekBack: 0.02, malarDepth: 0.056999999999999995, earForward: 0.015, squeeze: 1, periorbital: 1 }),
    tune: Object.freeze({ eu: 0.007043478260869566, zy: 0.03267391304347826, go: 0.07982608695652174, op: 0.023576086956521726, g: 0.03130434782608696, gn: 0.011445652173913046, n: -0.011934782608695654, sn: 0.026217391304347828, prn: -0.014478260869565218, al: 0.0053315217391304345, mod: -0.08 }),
    measures: Object.freeze({ 'g-op': 192.7, 'eu-eu': 152.9, 'zy-zy': 133.1, 'go-go': 82.6, 'n-gn': 108.4, 'n-sn': 49.3, 'al-al': 29.5, 'sn-prn': 17.9, 'g-sn-pg': 174.4, 'nasion depth': 1.5 }),
    index: Object.freeze({ cephalic: 79.3, facial: 81.4, jaw: 62.1, nasal: 59.8 }),
  }),
});

const ramp = (x) => { const y = Math.max(0, Math.min(1, x)); return y * y * (3 - 2 * y); };
const lerp3 = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
const rp = (p) => p.map(r6);
const mid3 = (a, b) => ({ x: (a.x + b.x) / 2, y: (a.y + b.y) / 2, z: (a.z + b.z) / 2 });
const mean = (ps) => [0, 1, 2].map((k) => ps.reduce((s, p) => s + p[k], 0) / ps.length);

/** the landmark head's parts: the cranium, the jaw and everything pinned on them (the eyes, the lips, the ears, the hair) */
function landmarkHeadParts(parts) {
  const out = new Set(['cranium', 'jaw'].filter((k) => parts[k]));
  for (let grew = true; grew;) { grew = false; for (const [k, p] of Object.entries(parts)) if (!out.has(k) && p.pin && out.has(p.pin.parent)) { out.add(k); grew = true; } }
  return out;
}

/** the fit of the relational head (STAND units) into the hero's frame: { k, ty, men } with hero = (x k, y k + ty, z k + men) */
function fitOf(parts, head, eared) {
  const { cranium, jaw, earR } = parts;
  const mesh = compileLayered({ parts: { cranium, jaw, ...(earR ? { earR } : {}) }, dials: {}, creases: {} });
  const of = (re) => mesh.vertices.filter((_, i) => re.test(mesh.provenance[i].part));
  const top = Math.max(...of(/^(cranium|jaw)$/).map((v) => v[2])), men = Math.min(...of(/^jaw$/).map((v) => v[2]));
  const ear = of(/^earR$/), earY = ear.length ? ear.reduce((a, v) => a + v[1], 0) / ear.length : 0;
  const f = (q) => head.field({ x: q[0], y: q[1], z: q[2] }), V = head.landmarks.H, vx = head.points.vertex;
  const hz = crossing(f, [0, vx.y, 0.5 * V], [0, 0, 1], 2 * V, 0.0005)[2], k = (top - men) / hz;
  return { k, men, ty: earY - eared.landmarks.tragionR.y * k };
}

// Laws 32. Give the jaw room to turn under the cheek. Ease into the
// narrower column from below the seam, preserving the nape and lower neck.
// The fitted stations are stored in the neck and headFit.column, so the
// relief bake reads exactly the profile used to build the skin.
export function fitJawNeck(neck, seam, go, chin, contour = false, ear = null) {
  const rings = neck.stations, points = (st) => neck.slots.map((s) => st.points[s]);
  const start = Math.max(0, seam - 2), z0 = mean(points(rings[start]))[2];
  const height = go[2] - z0;
  if (height <= 0) return;
  const jaw = Math.abs(go[0]);
  const sculpt = typeof contour === 'number';
  const base = contour ? Math.max(0, start - 1) : start;
  const root = mean(points(rings[base]))[2];
  for (const st of rings.slice(base + 1)) {
    const pts = points(st), z = mean(pts)[2];
    const width = Math.max(...pts.map((p) => Math.abs(p[0])));
    const back = Math.min(...pts.map((p) => p[1])), front = Math.max(...pts.map((p) => p[1]));
    if (!width || front <= back) continue;
    const rise = ramp((z - z0) / height), fade = 1 - ramp((z - go[2]) / height);
    const taper = Math.min(0.26, Math.max(0, 1 - 0.91 * jaw / width)) * rise * fade;
    const retreat = Math.min(0.15 * (front - back), Math.max(0, front - (go[1] + 0.35 * (chin[1] - go[1])))) * rise * fade;
    // The neck field already has sternocleidomastoid mass at its root.
    // Follow its paired paths from the sternum toward the mastoids, scaling
    // relief with the local section. Leave the shoulder attachment alone.
    const t = ramp((z - root) / (go[2] - root));
    const relief = contour ? Math.sin(Math.PI * t) : 0;
    // Laws 76. Follow the sternocleidomastoid past the jaw to the
    // mastoid behind the ear. Both ends fade into their original rings.
    const path = ear && sculpt && ear[2] > go[2];
    const travel = path ? ramp((z - root) / (ear[2] - root)) : 0;
    const belly = path ? Math.sin(Math.PI * travel) : 0;
    for (const slot of neck.slots) {
      const [x, y, h] = st.points[slot];
      // Tuck the anterolateral wall under the ramus, leaving the nape full.
      const u = (y - back) / (front - back);
      const tuck = 0.18 * taper * ramp(u / 0.65);
      let side = x * (1 - taper - tuck), depth = y - retreat * ramp(u / 0.8);
      if (sculpt) {
        // Some lower section rays reach the shoulder. Draw those outliers
        // into the column before tracing the paired tendons toward the ear.
        const limit = jaw * (1.04 + 0.30 * (1 - t));
        const excess = Math.max(0, Math.abs(side) - limit);
        side -= Math.sign(x) * excess * ramp((z - root) / (z0 - root || height));
        depth -= Math.min(width, jaw) * 0.085 * rise * fade * ramp((u - 0.45) / 0.5);
      }
      if (relief > 0) {
        const angle = Math.atan2(Math.abs(x) / width, 2 * u - 1);
        const ridge = Math.exp(-(((angle - (0.22 + 1.46 * t)) / 0.30) ** 2));
        const throat = Math.exp(-((angle / 0.32) ** 2));
        const radius = Math.min(width, (front - back) / 2);
        const lift = sculpt
          ? radius * Math.sqrt(relief) * contour * ((path ? 0 : 0.185 * ridge) + 0.055 * throat)
          : radius * relief * (0.125 * ridge + 0.04 * throat);
        side = side * (1 - 0.105 * relief) + Math.sign(x) * Math.sin(angle) * lift;
        const lean = 0.28 * ramp((t - 0.36) / 0.44) - 0.11;
        depth += Math.cos(angle) * lift + radius * relief * lean * ramp(u / 0.55);
      }
      if (belly > 1e-8) {
        const a = Math.atan2(Math.abs(x) / width, 2 * u - 1);
        const mastoid = Math.atan2(width, ear[1] - 0.5 * (front + back) - 0.38 * jaw);
        const centre = 0.32 + (mastoid - 0.32) * travel;
        const band = Math.exp(-(((a - centre) / 0.42) ** 2));
        const lift = Math.min(width, (front - back) / 2) * 0.113 * contour * belly * band;
        side += Math.sign(x) * Math.sin(a) * lift;
        depth += Math.cos(a) * lift;
      }
      st.points[slot] = rp([side, depth, h]);
    }
  }
}

/** the neck's column as a distance: each ring a level polygon at its mean height, lerped between; closed at both ends
 * (from ring `from` up: a ray cast steeply down the side found the neck's flared base again past the seam) */
export function neckField(neck, from = 0) {
  const rings = neck.stations.slice(from).map((st) => { const pts = neck.slots.map((s) => st.points[s]); return { z: mean(pts)[2], pts }; });
  const zTop = Math.max(...rings.at(-1).pts.map((p) => p[2])), zBot = Math.min(...rings[0].pts.map((p) => p[2]));
  const poly = (pts, x, y) => {
    let d = Infinity, inside = false;
    for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
      const a = pts[j], b = pts[i], ex = b[0] - a[0], ey = b[1] - a[1], wx = x - a[0], wy = y - a[1];
      const t = Math.max(0, Math.min(1, (wx * ex + wy * ey) / (ex * ex + ey * ey || 1)));
      d = Math.min(d, Math.hypot(wx - ex * t, wy - ey * t));
      if ((a[1] > y) !== (b[1] > y) && x < a[0] + ((y - a[1]) * ex) / ey) inside = !inside;
    }
    return inside ? -d : d;
  };
  return (q) => {
    let i = rings.findIndex((r) => r.z > q[2]), pts;
    if (i === 0) pts = rings[0].pts;
    else if (i < 0) pts = rings.at(-1).pts;
    else { const a = rings[i - 1], b = rings[i], t = (q[2] - a.z) / (b.z - a.z); pts = a.pts.map((p, s) => lerp3(p, b.pts[s], t)); }
    return Math.max(poly(pts, q[0], q[1]), q[2] - zTop, zBot - q[2]);
  };
}

/** the OUTERMOST crossing of `f` on the line from `from` along `d` (marched in from `from`, which stands outside, `reach`
 * at most; a step no longer than `step`, so a lid or an ear's rim is not stepped over), or null */
function castAlong(f, from, d, reach, step = 0.0005) {
  const at = (t) => [from[0] + d[0] * t, from[1] + d[1] * t, from[2] + d[2] * t];
  let t = 0, ft = f(from);
  if (ft <= 0) return null;
  while (t < reach) {
    const tn = t + Math.max(step, Math.min(ft / 4, 0.01)), fn = f(at(tn));
    if (fn <= 0) { let lo = t, hi = tn; for (let i = 0; i < 18; i++) { const m = (lo + hi) / 2; if (f(at(m)) > 0) lo = m; else hi = m; } return at(hi); }
    t = tn; ft = fn;
  }
  return null;
}
const add3 = (a, b, s = 1) => [a[0] + b[0] * s, a[1] + b[1] * s, a[2] + b[2] * s];
const dist3 = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);

/** each station's `normals` (slot → the unit gradient of `f` at its point, at rest): the part shades by its field, not its
 * facets (station-loft-shade.js authoredNormals) */
function withNormals(P, f, e = 1e-4) {
  const n4 = (x) => Math.round(x * 1e4) / 1e4;
  const at = (p) => { const g = [f([p[0] + e, p[1], p[2]]) - f([p[0] - e, p[1], p[2]]), f([p[0], p[1] + e, p[2]]) - f([p[0], p[1] - e, p[2]]), f([p[0], p[1], p[2] + e]) - f([p[0], p[1], p[2] - e])], l = Math.hypot(...g) || 1; return g.map((x) => n4(x / l)); };
  return { ...P, stations: P.stations.map((st) => ({ ...st, normals: Object.fromEntries(P.slots.map((sl) => [sl, at(st.points[sl])])) })) };
}

/** a RELIEF's frame: the disc about `c` square to `d` (the look, from the viewer to the skin: forward, tilted down by
 * `tilt`°), 0° `up` and 90° toward the figure's right; a point cast onto a field along the look, and a point's place in
 * the disc ({ r, th } and its depth `h` along the look's reverse) */
function reliefFrame(c, tilt, reach) {
  const t = (tilt * Math.PI) / 180, d = [0, DM.cos(t), -DM.sin(t)], up = [0, DM.sin(t), DM.cos(t)], side = [1, 0, 0];
  const inPlane = (th, r) => add3(add3(c, up, r * DM.cos(th)), side, r * DM.sin(th));
  const cast = (f, q) => castAlong(f, add3(q, d, reach), d.map((v) => -v), 2 * reach);
  const at = (q) => {
    const v = [q[0] - c[0], q[1] - c[1], q[2] - c[2]], a = v[0] * up[0] + v[1] * up[1] + v[2] * up[2], b = v[0] * side[0] + v[1] * side[1] + v[2] * side[2];
    return { r: Math.hypot(a, b), th: DM.atan2(b, a), h: v[0] * d[0] + v[1] * d[1] + v[2] * d[2] };
  };
  return { c, d, up, side, inPlane, cast, at };
}

/** an outline's convex hull (radii at N even angles from 0°), read back at the same angles */
function hullOf(radii) {
  const N = radii.length, pts = radii.map((r, j) => [r * DM.cos((2 * Math.PI * j) / N), r * DM.sin((2 * Math.PI * j) / N)]);
  const side = (a, b, q) => (b[0] - a[0]) * (q[1] - a[1]) - (b[1] - a[1]) * (q[0] - a[0]);
  return radii.map((_, j) => {
    const u = [DM.cos((2 * Math.PI * j) / N), DM.sin((2 * Math.PI * j) / N)];
    let r = 0;
    for (let i = 0; i < N; i++) for (let k = i + 1; k < N; k++) {
      const a = pts[i], b = pts[k], den = u[0] * (b[1] - a[1]) - u[1] * (b[0] - a[0]);
      if (Math.abs(den) < 1e-12) continue;
      const t = (a[0] * (b[1] - a[1]) - a[1] * (b[0] - a[0])) / den, s = (u[1] * a[0] - u[0] * a[1]) / den;
      if (t > r && s >= -1e-9 && s <= 1 + 1e-9 && (pts.every((q) => side(a, b, q) <= 1e-12) || pts.every((q) => side(a, b, q) >= -1e-12))) r = t;
    }
    return r;
  });
}
/** a table of radii at N even angles, read at any angle */
const lookup = (R) => (th) => { const N = R.length, x = ((th / (2 * Math.PI)) * N + N) % N, i = Math.floor(x), f = x - i; return R[i % N] * (1 - f) + R[(i + 1) % N] * f; };

/** the VISAGE's frame and reach: per direction in its disc, how far the features change the skin (the whole field
 * against the bare one, cast along the look); the disc's outline the convex hull of that, reached past by `1 / inner`,
 * short of where the face turns away. `f(q)`: a point's share of the reach (0 the middle, 1 the rim) */
function visageFrame(fF, fB, c, C) {
  const F = reliefFrame(c, C.tilt, C.reach), half = C.slots / 2, raw = [];
  for (let j = 0; j <= half; j++) {
    const th = (Math.PI * j) / half;
    let zone = 0.01, sil = C.most;
    for (let r = 0.002; r <= C.most; r += 0.001) {
      const q = F.inPlane(th, r), a = F.cast(fF, q);
      if (!a) { sil = r - 0.001; break; }
      const b = F.cast(fB, q);
      if (!b || dist3(a, b) > 0.0003) zone = r;
    }
    raw.push({ zone, sil });
  }
  const at = (j) => raw[j <= half ? j : C.slots - j], hull = hullOf(Array.from({ length: C.slots }, (_, j) => at(j).zone));
  const R = hull.map((h, j) => Math.min(h / C.inner, at(j).sil - 0.002)), Rat = lookup(R);
  return { ...F, R, Rat, f: (q) => { const p = F.at(q); return { f: p.r / Rat(p.th), h: p.h }; } };
}

/** the NOSE's frame: the disc about the nose's middle, looked at along the face's look; per direction the nose's
 * OUTLINE, where the whole field first comes back onto the bare one (the wings' creases, the sidewalls), held within
 * `noseMost`; its hull. `beyond(q)`: how far out past the outline a point stands */
function noseFrame(fF, fB, c, sn, C) {
  const F = reliefFrame(c, C.tilt, C.reach), N = C.noseSlots, half = N / 2, raw = [];
  // (no lower than the nose's base: under it the lips are the visage's)
  const floor = F.at(sn).r * DM.cos(F.at(sn).th) - C.noseBase;
  for (let j = 0; j <= half; j++) {
    const th = (2 * Math.PI * j) / N;
    const most = DM.cos(th) < -1e-6 ? Math.min(C.noseMost, floor / DM.cos(th)) : C.noseMost;
    let o = most;
    for (let r = 0.004; r <= most; r += 0.0005) { const q = F.inPlane(th, r), a = F.cast(fF, q), b = F.cast(fB, q); if (a && b && dist3(a, b) < 0.0004) { o = r; break; } }
    raw.push(o);
  }
  const O = lookup(hullOf(Array.from({ length: N }, (_, j) => raw[j <= half ? j : N - j])));
  // (its reach shorter toward the lips, so the lips' line is the visage's)
  const scale = (th) => 1 - C.noseShortDown * Math.max(0, -DM.cos(th)) ** 2;
  return { ...F, O, scale, beyond: (q) => { const p = F.at(q); return (p.r - O(p.th)) / scale(p.th); } };
}

/** an EYE's frame (the right; the left its mirror): the disc about the globe's centre, looked at along the eye's own
 * look; per direction the OPENING's edge (as far out as the cast skin is the globe's, the head's paint), its hull.
 * `beyond(q)`: how far out past the opening's edge a point stands */
function eyeFrame(fF, paintAt, c, C) {
  const F = reliefFrame(c, C.eyeTilt, 0.06), N = C.eyeSlots, open = [];
  for (let j = 0; j < N; j++) {
    const th = (2 * Math.PI * j) / N;
    let o = 0.001;
    for (let r = 0.001; r <= 0.02; r += 0.00025) { const hit = F.cast(fF, F.inPlane(th, r)); if (!hit || !paintAt(hit)) break; o = r; }
    open.push(o);
  }
  const O = lookup(hullOf(open));
  // (its reach shorter toward the nose, so the bridge is the nose's)
  const scale = (th) => 1 - C.eyeShortIn * Math.max(0, -DM.sin(th)) ** 2;
  // the ROOM out past the edge, per direction: where the outer ring would cast past the face's side (a wide eye on a
  // narrow face, the skin there turned away from the eye's look), the rings out there close in to the furthest that
  // still meets the skin; elsewhere 1 (the rings as drawn)
  const room = Array.from({ length: N }, (_, j) => {
    const th = (2 * Math.PI * j) / N, o = O(th), out = C.eyeOut[0] * scale(th);
    if (F.cast(fF, F.inPlane(th, o + out))) return 1;
    let r = o;
    while (r + 0.0005 < o + out && F.cast(fF, F.inPlane(th, r + 0.0005))) r += 0.0005;
    return Math.max(0, r - o - 0.0005) / out;
  });
  // (eased into its neighbours over `eyeRoomEase` slots, a slope from each closed-in direction back up to 1: a lone
  // direction closed in beside open ones stood its rings as a spike at the eye's corner)
  const W = C.eyeRoomEase, eased = room.map((_, j) => {
    let m = 1;
    for (let k = -W; k <= W; k++) { const q = room[(j + k + N) % N]; m = Math.min(m, q + (Math.abs(k) / W) * (1 - q)); }
    return m;
  });
  return { ...F, O, scale, room: lookup(eased), beyond: (q) => { const p = F.at(q); return (p.r - O(p.th)) / scale(p.th); } };
}

/** a RELIEF part: rings about its frame's middle, ring `i` (0 the rim, inward) at `radius(th, i)`, each point cast
 * along the look onto `fF`; the rings from `relaxFrom` in relaxed `relax` times on the skin (each drawn toward its
 * neighbours and projected back: the walls a view leaves under what overhangs it relaxed out); then each point let down
 * along the look by `sink(p, i)`; closed behind by a ring `depth` back. `sym`: the left half the right's mirror (a part
 * on the midline). Its bands painted by `paintAt` (Sclera, Iris, Pupil). */
function reliefPart(F, fF, { slots: N, rings: n, radius, sym, relax = 0, relaxFrom = 0, sink, depth, paintAt = null, name }) {
  const half = N / 2, slots = ringSlots(N), js = sym ? half + 1 : N;
  const ringAt = (i) => {
    const pts = new Array(N);
    for (let j = 0; j < js; j++) {
      const th = (2 * Math.PI * j) / N, hit = F.cast(fF, F.inPlane(th, radius(th, i)));
      if (!hit) throw new Error(`hero-relational-head: the ${name} found no skin (ring ${i}, slot ${slots[j]})`);
      pts[j] = sym && (j === 0 || j === half) ? [0, hit[1], hit[2]] : hit;
      if (sym && j && j < half) pts[N - j] = [-hit[0], hit[1], hit[2]];
    }
    return pts;
  };
  const shown = Array.from({ length: n }, (_, i) => ringAt(i));
  for (let it = 0; it < relax; it++) {
    const next = shown.map((r) => r.slice());
    for (let i = Math.max(1, relaxFrom); i < n - 1; i++) for (let j = 0; j < js; j++) {
      const r = shown[i], nb = [r[(j + 1) % N], r[(j + N - 1) % N], shown[i - 1][j], shown[i + 1][j]];
      const m = [0, 1, 2].map((q) => (nb[0][q] + nb[1][q] + nb[2][q] + nb[3][q]) / 4), q = project(fF, lerp3(r[j], m, 0.5), 12, true) ?? r[j];
      next[i][j] = sym && (j === 0 || j === half) ? [0, q[1], q[2]] : q;
      if (sym && j && j < half) next[i][N - j] = [-q[0], q[1], q[2]];
    }
    shown.forEach((_, i) => { shown[i] = next[i]; });
  }
  const sunk = shown.map((r, i) => r.map((p) => add3(p, F.d, -sink(p, i))));
  const rim = sunk[0], mid = mean(rim), deep = rim.map((p) => add3(lerp3(p, mid, 0.15), F.d, -depth));
  const rings = [deep, ...sunk], tip = F.cast(fF, F.c);
  const stations = rings.map((pts, i) => ({ id: `st${i}`, u: i, points: Object.fromEntries(slots.map((s, j) => [s, rp(pts[j])])) }));
  const G = { sclera: 'Sclera', iris: 'Iris', pupil: 'Pupil' }, bandGroups = {};
  if (paintAt) for (let i = 1; i + 1 < rings.length; i++) {
    const row = [];
    for (let k = 0; k < half; k++) row.push(G[paintAt(mean([shown[i - 1][k], shown[i - 1][k + 1], (shown[i] ?? shown[i - 1])[k], (shown[i] ?? shown[i - 1])[k + 1]]))] || 'Skin');
    if (row.some((g) => g !== 'Skin')) bandGroups[`st${i}-st${i + 1}`] = row;
  }
  return { rings, part: { layer: 1, closure: 'closed', slots, stations, caps: { back: rp(add3(mean(deep), F.d, -0.004)), tip: rp(tip) }, group: 'Skin', ...(Object.keys(bandGroups).length ? { bandGroups } : {}), ...(paintAt && G[paintAt(tip)] ? { capGroups: { tip: G[paintAt(tip)] } } : {}) } };
}

/** THE EAR (the right; the left its mirror): a tube up the ear from the lobe to the helix's top, each ring the ear's
 * section at its height, its lateral face cast from beside the head and its medial face from inside, across the ear's
 * width at that height (front slot its front edge, `back` its back edge): the plate stands off the head, its root sunk
 * into the skin. Bound to the head. */
function earPart(fE, tragion, C) {
  // the ear's outline seen from beside the head (a grid of casts across it)
  const out = [1, 0, 0], inn = [-1, 0, 0], x0 = tragion[0] + 0.06, x1 = tragion[0] - 0.05;
  const lat = (y, z) => castAlong(fE, [x0, y, z], inn, 0.12, 0.0004), med = (y, z) => castAlong(fE, [x1, y, z], out, 0.12, 0.0004);
  const hits = [];
  for (let z = tragion[2] - 0.05; z <= tragion[2] + 0.06; z += 0.002) for (let y = tragion[1] - 0.06; y <= tragion[1] + 0.02; y += 0.002) if (lat(y, z)) hits.push([y, z]);
  if (!hits.length) throw new Error('hero-relational-head: the ear\'s field shows nothing beside the head');
  const z0 = Math.min(...hits.map((h) => h[1])) + 0.0015, z1 = Math.max(...hits.map((h) => h[1])) - 0.0015, half = C.earSlots / 2, slots = ringSlots(C.earSlots);
  // its width at a height: the first and last cast that finds it, each edge then bisected
  const edge = (z, yIn, yOut) => { let a = yIn, b = yOut; for (let i = 0; i < 16; i++) { const m = (a + b) / 2; if (lat(m, z)) a = m; else b = m; } return a; };
  const width = (z) => { const row = []; for (let y = tragion[1] - 0.06; y <= tragion[1] + 0.02; y += 0.001) if (lat(y, z)) row.push(y); return row.length ? [edge(z, row[0], row[0] - 0.001), edge(z, row.at(-1), row.at(-1) + 0.001)] : null; };
  const rings = [];
  for (let i = 0; i < C.earRings; i++) {
    const z = z0 + ((z1 - z0) * i) / (C.earRings - 1), w = width(z);
    if (!w) continue;
    const [yb, yf] = [w[0] + 0.0004, w[1] - 0.0004], pts = new Array(C.earSlots);
    // slot j from the front edge (0) over the lateral face to the back edge (half), and back over the medial face
    for (let j = 0; j < C.earSlots; j++) {
      const s = j <= half ? j / half : (C.earSlots - j) / half, y = yf + (yb - yf) * (0.5 - 0.5 * DM.cos(Math.PI * s));
      const p = (j <= half ? lat : med)(y, z) ?? (j <= half ? med : lat)(y, z);
      pts[j] = p ?? [tragion[0], y, z];
    }
    rings.push(pts);
  }
  const cap = (ring, dz) => { const m = mean(ring); return rp([m[0], m[1], m[2] + dz]); };
  const stations = rings.map((pts, i) => ({ id: `st${i}`, u: i, points: Object.fromEntries(slots.map((s, j) => [s, rp(pts[j])])) }));
  return { layer: 1, closure: 'closed', slots, stations, caps: { back: cap(rings[0], -0.0015), tip: cap(rings.at(-1), 0.0015) }, group: 'Skin', bind: { bone: 'head', blend: {} } };
}

/**
 * The realistic hero's recipe (a sliced one: formSlice) wearing the relational head in place of its landmark head.
 * `sex` picks the head's pole; `relations` and `eyes` a face of its own over the pole's (face-compose.js composeFace's,
 * on the pole's own tune: solving one per face costs most of a minute, and a composed face sits near its pole). Returns
 * a new recipe; the one given is left as it was. `faceOnly` (the face rig's builds, relational-face-rig.js, which keep the
 * stored cranium and jaw): the face's parts alone are built, exactly as a whole build makes them; the cranium and the
 * jaw are the recipe's as given.
 */
export function relationalHeadRecipe(recipe, { sex = 'male', relations = null, eyes = null, tune: own_ = null, actions = null, fit = null, faceOnly = false, oneSkin = false, seat = false, teeth = false, opts = {} } = {}) {
  const C = { ...RELATIONAL_HEAD, ...opts };
  const r = structuredClone(recipe), parts = r.parts, neck = parts.neck;
  if (!parts.cranium || !parts.jaw || !neck) throw new Error('hero-relational-head: the recipe carries no landmark head on a neck');
  // (a face's own tune, solved for its relations, in place of the pole's: the head the study shows, exactly; it rides the fit)
  const tune = own_ ?? HEAD_TUNES[sex];
  if (!tune) throw new Error(`hero-relational-head: the head's pole is ${Object.keys(HEAD_TUNES).join(' or ')}`);
  const own = { ...(relations ? { relations } : {}), ...(eyes && Object.keys(eyes).length ? { eyes } : {}), ...(seat ? { seat } : {}) };
  // (`actions`, the face's: head-relational.js ACTIONS, a blink, a smile, a brow; `fit` the rest's, kept so an action moves
  // the face and never the head's place: relational-face-rig.js differences these builds)
  // (ONE SKIN, realistic laws 2: the head's field netted whole, its globes their own parts: hero-one-skin.js)
  const head = relationalHead({ sex, tune, ears: false, ...own, ...(actions ? { actions } : {}), ...(oneSkin ? { globes: false } : {}) }), eared = fit ? null : relationalHead({ sex, tune, ...own });
  const { k, ty, men } = fit ?? fitOf(parts, head, eared);
  const toHero = (p) => [p.x * k, p.y * k + ty, p.z * k + men];
  const inHead = (f) => (q) => f({ x: q[0] / k, y: (q[1] - ty) / k, z: (q[2] - men) / k }) * k;
  const fH = inHead(head.field), fBare = inHead(head.bare);
  if (oneSkin) return oneSkinRecipe(r, recipe, { sex, own, own_, head, k, ty, men, toHero, inHead, fH, C, opts, teeth });
  // THE VISAGE's frame first: the cranium is let down under it by its reach (`deflate`, eased out over its rim)
  const V = visageFrame(fH, fBare, toHero(mid3(head.points.sto, head.points.ls)), C);
  const under = (q) => { const { f, h } = V.f(q); return (C.deflate * (1 - ramp((f - 0.85 * C.inner) / (0.15 * C.inner))) + C.rimDeflate * (1 - ramp((f - C.inner) / (1 - C.inner)))) * ramp((h + 0.06) / 0.02); };
  // (under the visage let down from the deeper of the bare head and the face itself: a deep-set eye's socket, sunk past
  // the bare head's reach, would have the cranium stand in front of the globe)
  // (and about each eye let down `eyeDeflate` more, within `eyeAround` of the globe's centre easing out over `eyeAroundRise`:
  // the visage there is held behind the globe, and the cranium must lie under it)
  const eyeC = toHero(head.points.eyeR), nearEye = (q) => 1 - ramp((Math.min(Math.hypot(q[0] - eyeC[0], q[1] - eyeC[1], q[2] - eyeC[2]), Math.hypot(q[0] + eyeC[0], q[1] - eyeC[1], q[2] - eyeC[2])) - C.eyeAround) / C.eyeAroundRise);
  const fB = (q) => { const u = under(q); return fBare(q) + u + (u > 0 ? Math.max(0, fH(q) - fBare(q)) : 0) + C.eyeDeflate * nearEye(q); };

  // THE SEAM: the highest neck ring standing wholly outside the head by the join's width (where the union is the neck's)
  let seam = -1;
  for (let i = neck.stations.length - 1; i >= 0 && seam < 0; i--) if (neck.slots.every((s) => fB(neck.stations[i].points[s]) > C.join)) seam = i;
  if (seam < 1) throw new Error('hero-relational-head: no neck ring stands clear of the head');
  // (the union's neck from the ring under the seam: the head's lower rings start on the seam and only rise from it)
  const fN = neckField(neck, seam - 1), fU = (q) => smin(fB(q), fN(q), C.join);
  const seamSt = neck.stations[seam], N = neck.slots.length, H = N * C.multiple, slots = ringSlots(H), half = H / 2;
  const seamPts = Array.from({ length: H }, (_, j) => { const i = Math.floor(j / C.multiple), t = (j % C.multiple) / C.multiple; return lerp3(seamSt.points[neck.slots[i]], seamSt.points[neck.slots[(i + 1) % N]], t); });

  // the centre: over the seam ring's middle, at the ear canal's height
  const P = head.points, c0 = mean(seamPts), O = [0, c0[1], toHero(P.porionR)[2]];
  const az = seamPts.map((p) => DM.atan2(p[0] - O[0], p[1] - O[1]));
  const dir = (a, f) => [DM.sin(a) * DM.cos(f), DM.cos(a) * DM.cos(f), DM.sin(f)];
  // the OUTERMOST crossing along the ray, marched in from outside (`reach` out): the head's field is not negative all
  // through (pockets between the masses, behind the lips), so the first crossing outward from O can be a pocket's wall
  const reach = 0.22, LIP = 4;
  const cast = (a, f) => {
    const d = dir(a, f), at = (t) => [O[0] + d[0] * t, O[1] + d[1] * t, O[2] + d[2] * t];
    let t = reach, ft = fU(at(t));
    if (ft <= 0) return crossing(fU, O, d, reach, 0.002);
    while (t > 0) {
      const tn = t - Math.max(0.002, ft / LIP), fn = fU(at(tn));
      if (fn <= 0) { let lo = tn, hi = t; for (let i = 0; i < 40; i++) { const m = (lo + hi) / 2; if (fU(at(m)) <= 0) lo = m; else hi = m; } return at((lo + hi) / 2); }
      t = tn; ft = fn;
    }
    return null;
  };
  const latOf = (p) => DM.atan2(p[2] - O[2], Math.hypot(p[0] - O[0], p[1] - O[1]));
  // the latitude at which column a's skin stands at height z (bisection: the crossing's height rises with the latitude)
  const latAt = (a, z, lo, hi) => { for (let i = 0; i < 28; i++) { const m = (lo + hi) / 2, q = cast(a, m); if (q && q[2] < z) lo = m; else hi = m; } return (lo + hi) / 2; };

  // THE MOUTH RING: level with the stomion, and across the mouth on the lips' meeting line (the groove: the nearest
  // the skin comes to O between the lips), eased back to the level past the corners
  const zM = toHero(P.sto)[2], ch = toHero(P.chR), aCh = DM.atan2(ch[0] - O[0], ch[1] - O[1]), ease = (6 * Math.PI) / 180;
  const shut = (a) => ramp((Math.abs(a) - aCh) / ease);   // 0 between the corners, 1 past them
  const latM = new Array(H);
  if (!faceOnly) for (let j = 0; j <= half; j++) {
    const a = az[j], f0 = latAt(a, zM, latOf(seamPts[j]), Math.PI / 2 - 0.05), w = 1 - shut(a);
    let f = f0;
    if (w > 0) {
      const q0 = cast(a, f0), d0 = Math.hypot(q0[0] - O[0], q0[1] - O[1], q0[2] - O[2]), span = 0.005 / d0;
      let best = f0, bd = d0;
      for (let s = -12; s <= 12; s++) { const fs = f0 + (span * s) / 12, q = cast(a, fs); if (!q) continue; const d = Math.hypot(q[0] - O[0], q[1] - O[1], q[2] - O[2]); if (d < bd) { bd = d; best = fs; } }
      f = f0 + w * (best - f0);
    }
    latM[j] = f; if (j && j < half) latM[H - j] = f;
  }
  // a column's points, its right half cast and its left the mirror
  const column = (fOf) => {
    const pts = new Array(H);
    for (let j = 0; j <= half; j++) { const q = cast(az[j], fOf(j)); if (!q) throw new Error(`hero-relational-head: a ray found no skin (slot ${slots[j]})`); pts[j] = q; if (j && j < half) pts[H - j] = [-q[0], q[1], q[2]]; }
    for (const j of [0, half]) pts[j] = [0, pts[j][1], pts[j][2]];
    return pts;
  };
  // (the face alone: the cranium's and the jaw's rings, the most of a build's casts, are not cast)
  const mouthPts = faceOnly ? null : column((j) => latM[j]);
  const jawRings = faceOnly ? [] : [seamPts, ...Array.from({ length: C.jaw - 1 }, (_, i) => column((j) => latOf(seamPts[j]) + ((latM[j] - latOf(seamPts[j])) * (i + 1)) / C.jaw)), mouthPts];
  const top = (C.top * Math.PI) / 180;
  const cranRings = faceOnly ? [] : [mouthPts, ...Array.from({ length: C.cranium - 1 }, (_, i) => column((j) => latM[j] + ((top - latM[j]) * (i + 1)) / (C.cranium - 1)))];
  const vertex = faceOnly ? null : cast(0, Math.PI / 2);

  const station = (pts, i) => ({ id: `st${i}`, u: i, points: Object.fromEntries(slots.map((s, j) => [s, rp(pts[j])])) });
  // (the caps on the shared rings are inside the head, each set a few millimetres off its ring's middle OUTWARD for its
  // part: the loft winds a cap by its first face against the ring's middle, and a flat cap leaves that undecided)
  const lift = (ps, h) => { const c = mean(ps); return rp([c[0], c[1], c[2] + h]); };
  const mouthUp = faceOnly ? null : lift(mouthPts, 0.004), mouthDown = faceOnly ? null : lift(mouthPts, -0.004), seamUp = lift(seamPts, 0.004), seamDown = lift(seamPts, -0.004);

  // THE BIND. The seam ring carries the neck's blend there (lerped onto the head's extra slots); the rings above ease
  // to { jaw, head }: the jaw's share by how far ahead of the ramus (gonion → condyle) a point stands, held to the
  // mouth's corners on the mouth ring and freed of them a lip's height under it
  const nb = neck.bind?.blend || {}, nbone = typeof neck.bind === 'string' ? neck.bind : neck.bind.bone;
  const neckW = (s) => nb[`${seamSt.id}.${s}`] || nb[seamSt.id] || { [nbone]: 1 };
  const seamW = Array.from({ length: H }, (_, j) => { const i = Math.floor(j / C.multiple), t = (j % C.multiple) / C.multiple; return mixW(neckW(neck.slots[i]), neckW(neck.slots[(i + 1) % N]), t); });
  const go = toHero(P.goR), cd = toHero(P.condyleR), ry = cd[1] - go[1], rz = cd[2] - go[2], rl = Math.hypot(ry, rz);
  const ahead = (p) => ((p[1] - go[1]) * rz - (p[2] - go[2]) * ry) / rl;   // + toward the face, square to the ramus
  const jawShare = (p, a) => ramp((ahead(p) + 0.006) / 0.018) * (1 - shut(a) * (1 - ramp((zM - p[2]) / 0.015)));
  const blend = {};
  jawRings.forEach((pts, i) => slots.forEach((s, j) => {
    const v = ramp(i / (0.45 * C.jaw)), wj = r6(jawShare(pts[j], az[j])), target = wj > 0 ? (wj < 1 ? { head: r6(1 - wj), jaw: wj } : { jaw: 1 }) : { head: 1 };
    blend[`st${i}.${s}`] = four(mixW(seamW[j], target, v));
  }));
  blend.back = four(mixW(seamW[0], seamW[half], 0.5)); blend.tip = { head: 1 };
  if (!faceOnly) parts.jaw = { layer: 1, closure: 'closed', slots, stations: jawRings.map(station), group: 'Skin', caps: { back: seamDown, tip: mouthUp }, capGroups: { back: 'Skin', tip: 'Mouth' }, bind: { bone: 'head', blend } };
  if (!faceOnly) parts.cranium = { layer: 1, closure: 'closed', slots, stations: cranRings.map(station), group: 'Skin', caps: { back: mouthDown, tip: rp(vertex) }, capGroups: { back: 'Mouth', tip: 'Skin' }, bind: 'head' };

  // the landmark head leaves (its details, its creases, its dial); the neck ends on the seam
  const gone = landmarkHeadParts(recipe.parts);
  for (const g of gone) if (g !== 'cranium' && g !== 'jaw') delete parts[g];
  for (const [id, c] of Object.entries(r.creases || {})) if (gone.has(c.parent)) delete r.creases[id];
  if (r.dials?.jawOpen?.part === 'jaw') delete r.dials.jawOpen;
  const kept = new Set(neck.stations.slice(0, seam + 1).map((s) => s.id));
  neck.stations = neck.stations.slice(0, seam + 1);
  neck.caps = { ...neck.caps, tip: seamUp };
  if (neck.bind?.blend) {
    for (const key of Object.keys(nb)) { const st = key.split('.')[0]; if (st !== 'back' && st !== 'tip' && !kept.has(st)) delete nb[key]; }
    nb.tip = blend.back;
  }
  // THE VISAGE over them, bound as the jaw's skin is: under the lips' line (the stomion to the corners, eased level past
  // them) the jaw's share, sharp across the line between the corners; over it the head
  const S2 = (q) => ({ x: q[0] / k, y: (q[1] - ty) / k, z: (q[2] - men) / k });
  // (the visage samples the field eased over `blur` (four samples about each point, a tetrahedron's corners): the lids'
  // and the nose's wings' blends are finer than its rings, and sampled sharp they read as facets)
  const T = [[1, 1, 1], [1, -1, -1], [-1, 1, -1], [-1, -1, 1]].map((v) => v.map((x) => (x * C.blur) / Math.sqrt(3)));
  const fSoft = (q) => (fH([q[0] + T[0][0], q[1] + T[0][1], q[2] + T[0][2]]) + fH([q[0] + T[1][0], q[1] + T[1][1], q[2] + T[1][2]]) + fH([q[0] + T[2][0], q[1] + T[2][1], q[2] + T[2][2]]) + fH([q[0] + T[3][0], q[1] + T[3][1], q[2] + T[3][2]])) / 4;
  const fV = C.blur ? fSoft : fH, paintAt = (q) => head.paint(S2(q));
  // THE EYES first (the visage is let down under them): each its own relief about its globe, its rings following the
  // opening's edge (the lids' margins run along them, not across), dense over the margins, out `eyeLid` past the edge;
  // its rim let down there, the visage let down under it inside `eyeUnder` of the edge
  const E = eyeFrame(fV, paintAt, toHero(head.points.eyeR), C);
  const OFF = C.eyeOut, IN = C.eyeIn;
  const eyeRadius = (th, i) => (i < OFF.length ? E.O(th) + OFF[i] * E.scale(th) * E.room(th) : E.O(th) * IN[i - OFF.length]);
  const eye = reliefPart(E, fV, { slots: C.eyeSlots, rings: OFF.length + IN.length, radius: eyeRadius, sym: false, sink: (q, i) => (i < OFF.length ? C.eyeRimSink * ramp((OFF[i] - C.eyeKeep) / (OFF[0] - C.eyeKeep)) : 0), depth: 0.006, paintAt, name: 'eye' });
  const beyond = (q) => Math.min(E.beyond(q), E.beyond([-q[0], q[1], q[2]]));
  // THE NOSE, its rings following its outline (the wings' creases and the sidewalls run along them), the visage let
  // down under it as under the eyes
  const Nf = noseFrame(fV, fBare, toHero(mid3(head.points.rhinion, head.points.prn)), toHero(head.points.sn), C), NOFF = C.noseOut, NIN = C.noseIn;
  // (the globe's front per direction about the eye, as its own look sees it)
  const gH = Array.from({ length: C.eyeSlots }, (_, j) => { const th = (2 * Math.PI * j) / C.eyeSlots, q = E.cast(fV, E.inPlane(th, C.eyeGlobeIn * E.O(th))); return q ? E.at(q).h : null; });
  const gMin = Math.min(...gH.filter((h) => h !== null)), globeH = (th) => gH[((Math.round((th / (2 * Math.PI)) * C.eyeSlots) % C.eyeSlots) + C.eyeSlots) % C.eyeSlots] ?? gMin;
  const underGlobe = (q) => {
    const m = [-q[0], q[1], q[2]], qq = E.beyond(q) <= E.beyond(m) ? q : m, b = E.beyond(qq), w = 1 - ramp((b - C.eyeUnder) / C.eyeRise);
    if (w <= 0) return 0;
    const p = E.at(qq); return Math.max(0, p.h - globeH(p.th) + C.eyeSink) * w;
  };
  const underEyes = (q) => Math.max(C.eyeSink * (1 - ramp((beyond(q) - C.eyeUnder) / C.eyeRise)), underGlobe(q));
  const nose = reliefPart(Nf, fV, { slots: C.noseSlots, rings: NOFF.length + NIN.length, radius: (th, i) => (i < NOFF.length ? Nf.O(th) + NOFF[i] * Nf.scale(th) : Nf.O(th) * NIN[i - NOFF.length]), sym: true, sink: (q, i) => (i < NOFF.length ? C.eyeRimSink * ramp((NOFF[i] - C.eyeKeep) / (NOFF[0] - C.eyeKeep)) : 0) + underEyes(q), depth: 0.008, name: 'nose' });
  const vis = reliefPart(V, fV, {
    slots: C.slots, rings: C.rings, radius: (th, i) => (1 - i / C.rings) * V.Rat(th), sym: true, relax: C.relax,
    relaxFrom: Math.ceil((1 - C.inner) * C.rings), depth: C.depth, name: 'visage',
    sink: (q, i) => C.sink * ramp((1 - i / C.rings - C.inner) / (1 - C.inner)) + Math.max(C.eyeSink * (1 - ramp((Math.min(beyond(q), Nf.beyond(q)) - C.eyeUnder) / C.eyeRise)), underGlobe(q)),
  }), sto = toHero(P.sto);
  const lipZ = (x) => { const u = Math.min(1, Math.abs(x) / Math.abs(ch[0])); return sto[2] + (head.relations.lipShape ? k * HEAD_V * lipContactLift(u) : 0) + (ch[2] - sto[2]) * u * u + (zM - ch[2]) * ramp((Math.abs(x) - Math.abs(ch[0])) / 0.01); };
  const visW = (p) => {
    const a = DM.atan2(p[0] - O[0], p[1] - O[1]), s = shut(a), below = (1 - s) * ramp((lipZ(p[0]) - p[2] + 0.0005) / 0.001) + s * ramp((lipZ(p[0]) - p[2]) / 0.015);
    const wj = r6(ramp((ahead(p) + 0.006) / 0.018) * below);
    return wj > 0 ? (wj < 1 ? { head: r6(1 - wj), jaw: wj } : { jaw: 1 }) : { head: 1 };
  };
  const vblend = {};
  vis.rings.forEach((pts, i) => vis.part.slots.forEach((s, j) => { vblend[`st${i}.${s}`] = visW(pts[j]); }));
  vblend.back = { head: 1 }; vblend.tip = visW(vis.part.caps.tip);
  parts.visage = { ...vis.part, bind: { bone: 'head', blend: vblend } };

  // THE EARS, each on its own field
  const earR = head.earFields.find((e) => e.side === 'R');
  if (earR) {
    const R = earPart(inHead(earR.field), toHero(earR.tragion), C);
    parts.earR = R; parts.earL = mirrorPart(R, { ...R, bind: { bone: 'head' } });
  }
  parts.eyeR = { ...eye.part, bind: { bone: 'head', blend: {} } };
  parts.nose = { ...nose.part, bind: 'head' };
  parts.eyeL = mirrorPart(parts.eyeR, { ...parts.eyeR, bind: { bone: 'head' } });
  // THE NORMALS: each part shades by the field it was sampled from, so where two hand over (each let down under the
  // other by a slope) they shade as one skin, and the lids' and the wings' blends finer than the rings read smooth
  if (!faceOnly) { parts.jaw = withNormals(parts.jaw, fU); parts.cranium = withNormals(parts.cranium, fU); }
  for (const k of ['visage', 'nose', 'eyeR', 'eyeL']) parts[k] = withNormals(parts[k], fV);
  if (earR) { const fE = inHead(earR.field); parts.earR = withNormals(parts.earR, fE); parts.earL = withNormals(parts.earL, (q) => fE([-q[0], q[1], q[2]])); }


  // THE FIT kept on the recipe: the head's pole and its scale and offsets into the hero's frame, so its skin can be read
  // back in the head's own frame (its sphere's addresses, its landmarks' marks: epidermis/dermal-hero.js)
  // (a face of its own rides the fit, so the skin charts the head the face shaped: dermal-hero.js headSkin)
  r.headFit = { sex, k: r6(k), ty: r6(ty), men: r6(men), ...own, ...(own_ ? { tune: own_ } : {}) };
  // the rig's jaw on the head's own joint: the hinge between the condyles, the tip at the gnathion
  const J = r.rig.joints, at = (name, p) => { if (J[name]) J[name] = Array.isArray(J[name]) ? rp(p) : { ...J[name], at: rp(p) }; };
  at('jawHinge', [0, cd[1], cd[2]]); at('jawTip', toHero(P.gn));
  return r;
}

/** the hero's recipe wearing the head as ONE SKIN (hero-one-skin.js): the seam, the neck's end and the jaw's share as
 * the pieces' build reads them, the skin, the mouth and the globes in place of the cranium, the jaw, the visage, the
 * nose and the eyes; the ears and the fit as before */
function oneSkinRecipe(r, recipe, { sex, own, own_, head, k, ty, men, toHero, inHead, fH, C, opts, teeth = false }) {
  const parts = r.parts, neck = parts.neck;
  // THE SEAM: the highest neck ring standing wholly outside the head by the join's width
  let seam = -1;
  for (let i = neck.stations.length - 1; i >= 0 && seam < 0; i--) if (neck.slots.every((s) => fH(neck.stations[i].points[s]) > C.join)) seam = i;
  if (seam < 1) throw new Error('hero-relational-head: no neck ring stands clear of the head');
  if (opts.jawNeck) fitJawNeck(neck, seam, toHero(head.points.goR), toHero(head.points.me), opts.neckContour, opts.neckPath ? toHero(head.points.porionR) : null);
  const fN = neckField(neck, seam - 1), seamSt = neck.stations[seam], N = neck.slots.length, H = N * C.multiple;
  const seamPts = Array.from({ length: H }, (_, j) => { const i = Math.floor(j / C.multiple), t = (j % C.multiple) / C.multiple; return lerp3(seamSt.points[neck.slots[i]], seamSt.points[neck.slots[(i + 1) % N]], t); });
  const nb = neck.bind?.blend || {}, nbone = typeof neck.bind === 'string' ? neck.bind : neck.bind.bone;
  const neckW = (s) => nb[`${seamSt.id}.${s}`] || nb[seamSt.id] || { [nbone]: 1 };
  const seamW = Array.from({ length: H }, (_, j) => { const i = Math.floor(j / C.multiple), t = (j % C.multiple) / C.multiple; return mixW(neckW(neck.slots[i]), neckW(neck.slots[(i + 1) % N]), t); });
  // the jaw's share: ahead of the ramus, under the lips' line (sharp across it between the corners, eased past them)
  const P = head.points, c0 = mean(seamPts), O = [0, c0[1], toHero(P.porionR)[2]];
  const ch = toHero(P.chR), sto = toHero(P.sto), zM = sto[2], aCh = DM.atan2(ch[0] - O[0], ch[1] - O[1]), ease = (6 * Math.PI) / 180;
  const shut = (a) => ramp((Math.abs(a) - aCh) / ease);
  const go = toHero(P.goR), cd = toHero(P.condyleR), ry = cd[1] - go[1], rz = cd[2] - go[2], rl = Math.hypot(ry, rz);
  const ahead = (p) => ((p[1] - go[1]) * rz - (p[2] - go[2]) * ry) / rl;
  const lipZ = (x) => { const u = Math.min(1, Math.abs(x) / Math.abs(ch[0])); return sto[2] + (head.relations.lipShape ? k * HEAD_V * lipContactLift(u) : 0) + (ch[2] - sto[2]) * u * u + (zM - ch[2]) * ramp((Math.abs(x) - Math.abs(ch[0])) / 0.01); };
  // (`side`, the cut's: +1 the upper lip's, −1 the lower's, 0 a point the cut does not reach, its side by its height)
  const jawW = (p, side = 0) => {
    const a = DM.atan2(p[0] - O[0], p[1] - O[1]), s = shut(a), cut = side > 0 ? 0 : side < 0 ? 1 : ramp((lipZ(p[0]) - p[2] + 0.0005) / 0.001);
    const below = (1 - s) * cut + s * ramp((lipZ(p[0]) - p[2]) / 0.015);
    const wj = r6(ramp((ahead(p) + 0.006) / 0.018) * below);
    return wj > 0 ? (wj < 1 ? { head: r6(1 - wj), jaw: wj } : { jaw: 1 }) : { head: 1 };
  };
  const S2 = (q) => ({ x: q[0] / k, y: (q[1] - ty) / k, z: (q[2] - men) / k });
  // A broad union erases the underside even after the neck clears the jaw.
  // Keep the original clearance for seam selection above.
  const join = opts.jawNeck ? C.join * 0.45 : C.join;
  const skin = oneSkinHead({ head, k, toHero, inHead, S2, fN, join, seamPts, seamW, O, lipZ, ch, sto, jawW, teeth, opts: opts.jawNeck ? { ...opts.oneSkin, seamNearest: true } : opts.oneSkin });
  // the landmark head leaves (its details, its creases, its dial); the neck ends on the seam
  const gone = landmarkHeadParts(recipe.parts);
  for (const g of gone) delete parts[g];
  for (const [id, c] of Object.entries(r.creases || {})) if (gone.has(c.parent)) delete r.creases[id];
  if (r.dials?.jawOpen?.part === 'jaw') delete r.dials.jawOpen;
  // (a dial that moved the cranium and the jaw moves the skin and what is set in it)
  const HEADS = ['headSkin', 'mouth', ...(teeth ? ['teethUpper', 'teethLower', 'tongue'] : []), 'globeR', 'globeL', 'earR', 'earL'];
  for (const d of Object.values(r.dials || {})) if (Array.isArray(d.parts) && d.parts.some((n) => gone.has(n))) {
    const i = d.parts.findIndex((n) => gone.has(n));
    d.parts = [...d.parts.slice(0, i).filter((n) => !gone.has(n)), ...HEADS, ...d.parts.slice(i).filter((n) => !gone.has(n) && !HEADS.includes(n))];
  }
  const kept = new Set(neck.stations.slice(0, seam + 1).map((s) => s.id));
  // (the column's rings above the seam, which the skin was joined to: kept on the fit when asked, `opts.column`, so the
  // skin's own field can be rebuilt from the minted recipe: oneSkinFields, the normal bake's)
  const column = opts.column ? neck.stations.slice(seam + 1).map((st) => neck.slots.map((s) => rp(st.points[s]))) : null;
  neck.stations = neck.stations.slice(0, seam + 1);
  neck.caps = { ...neck.caps, tip: rp([c0[0], c0[1], c0[2] + 0.004]) };
  if (neck.bind?.blend) {
    for (const key of Object.keys(nb)) { const st = key.split('.')[0]; if (st !== 'back' && st !== 'tip' && !kept.has(st)) delete nb[key]; }
    nb.tip = four(mixW(seamW[0], seamW[H / 2], 0.5));
  }
  Object.assign(parts, skin.parts);
  // THE EARS, each on its own field
  const earR = head.earFields.find((e) => e.side === 'R');
  if (earR) {
    const fE = inHead(earR.field), R = withNormals(earPart(fE, toHero(earR.tragion), C), fE);
    parts.earR = R; parts.earL = withNormals(mirrorPart(R, { ...R, bind: { bone: 'head' } }), (q) => fE([-q[0], q[1], q[2]]));
  }
  for (const d of Object.values(r.dials || {})) if (Array.isArray(d.parts)) d.parts = d.parts.filter((n) => parts[n] || !HEADS.includes(n));
  // (the skin's own density when a target set it: what is pinned to its faces is kept by the fit, and must not be worn
  // on another count's faces)
  r.headFit = { sex, k: r6(k), ty: r6(ty), men: r6(men), ...own, ...(own_ ? { tune: own_ } : {}), skin: 'one', ...(opts.jawNeck ? { neckJoin: join } : {}), ...(opts.oneSkin?.faces ? { skinFaces: opts.oneSkin.faces } : {}), ...(column ? { column } : {}) };
  const J = r.rig.joints, at = (name, p) => { if (J[name]) J[name] = Array.isArray(J[name]) ? rp(p) : { ...J[name], at: rp(p) }; };
  at('jawHinge', [0, cd[1], cd[2]]); at('jawTip', toHero(P.gn));
  return r;
}

// Laws 75. Sample across neighbouring neck panels for lighting, with a
// shorter vertical span to retain muscle relief. Fade to the exact
// gradient where the head takes over the smooth union.
export function neckShadingGradient(column, head, join, scale) {
  const span = [0.006, 0.006, 0.004].map(x => x * scale);
  return (q, g) => {
    const d = column(q);
    if (d > join + 0.008) return g;
    const w = ramp(0.5 + (head(q) - d) / (2 * Math.max(join, 1e-9)));
    if (!w) return g;
    return span.map((h, i) => {
      const a = [...q], b = [...q];
      a[i] += h;
      b[i] -= h;
      return g[i] * (1 - w) + w * (column(a) - column(b)) / (2 * h);
    });
  };
}

/**
 * THE ONE SKIN'S OWN FIELDS, rebuilt from a minted recipe (its `headFit` and its neck): what the normal bake reads
 * (normal-bake.js, epidermis/dermal-relief.js). `skin` the head's field (globes and ears out) joined smoothly to the
 * neck's column, as the net was (oneSkinRecipe): the minted neck keeps its rings only to the seam, so the column's rings
 * above it ride the fit (`headFit.column`, kept when the head was asked for it: realistic laws 5); `earR`, `earL` each
 * ear's own field, the left the right's mirror; `landmark(name)` a head landmark (head-relational.js points: eyeR, prn,
 * sto, chR …) in the hero's frame. The hero's frame, metres, q = [x, y, z]. null for a head that is not one skin, or
 * whose fit keeps no column (a hero minted before laws 5).
 */
export function oneSkinFields(recipe, { join = recipe?.headFit?.neckJoin ?? RELATIONAL_HEAD.join } = {}) {
  const fit = recipe?.headFit, minted = recipe?.parts?.neck;
  if (!fit || fit.skin !== 'one' || !Array.isArray(fit.column) || !(minted?.stations?.length >= 2) || !HEAD_TUNES[fit.sex]) return null;
  // (the neck's column as the net was joined to it: its two rings under the seam, then the rings the fit kept above)
  const at = (pts) => ({ points: Object.fromEntries(minted.slots.map((s, j) => [s, pts[j]])) });
  const neck = { slots: minted.slots, stations: [...minted.stations.slice(-2), ...fit.column.map(at)] };
  const own = { ...(fit.relations ? { relations: fit.relations } : {}), ...(fit.eyes ? { eyes: fit.eyes } : {}), ...(fit.seat ? { seat: fit.seat } : {}) };
  const { k, ty, men } = fit, inHead = (f) => (q) => f({ x: q[0] / k, y: (q[1] - ty) / k, z: (q[2] - men) / k }) * k;
  const head = relationalHead({ sex: fit.sex, tune: fit.tune ?? HEAD_TUNES[fit.sex], ears: false, globes: false, ...own });
  const fH = inHead(head.field), fN = neckField(neck), earR = head.earFields.find((e) => e.side === 'R'), fE = earR ? inHead(earR.field) : null;
  const skin = (q) => smin(fH(q), fN(q), join);
  if (fit.relations?.neckSmooth) skin.shadingGradient = neckShadingGradient(fN, fH, join, k);
  return { skin, head: fH, ...(fE ? { earR: fE, earL: (q) => fE([-q[0], q[1], q[2]]) } : {}), landmark: (name) => (head.points[name] ? [head.points[name].x * k, head.points[name].y * k + ty, head.points[name].z * k + men] : null) };
}

/** how one skin FOLLOWS an action (oneSkinFollow): the muscle's beads near a point carry it (a Gaussian of the bead's
 * reach × `beadReach`, at least `beadMin` m: a small bead deep under the brow still carries the skin over it; their
 * sum's weight held to at most 1), then it settles onto the acted skin along its normal (at
 * most `settle` m); within an eye's footprint (out `lid` m past its margins) a blink TURNS
 * the lids about the globe's centre (within `lidReach` m of it), so they slide over the globe: the upper down to a line a
 * quarter of the opening up from the lower margin, wholly over `lidBand[0]` radians above its margin and easing out by
 * `lidBand[1]`, the lower up to it over `lowBand`, the margins' inner walls between drawn onto the line; a lid only as
 * far out from the globe's centre as its margin and `lidOut` past it (the fold over the upper lid stands further out,
 * and the lid slides under it); a lid is its margin's by the skin's own way (`faces` given: the nearer margin along the
 * skin; the upper lid by its height from its margin up to its crease, whole to `tuck[0]` of it and none from `tuck[1]`,
 * out to `lidOutUp` past its margin; the lower out to `geoLow` along the skin), else by those bands, and its
 * weight and turn smoothed `smooth` times over the skin's neighbours. The beads carry what the lids leave (under the
 * lower lid `carryUnder` of it; about the mouth each lip by its own beads alone, `lipApart`; the nose held by its still
 * beads, `noseHold`), and what they carry settles (in the eye's footprint `settleIn` of the settle's reach; only from
 * `settleFrom` under the eyes up). The upper lid ROLLS shut (`roll`, the skin's way known): the strip from its margin to
 * the fold's lip (where the wall under the fold, its skin facing back within `faceIn`, first stands `lip` of the lip's
 * height out) laid along the shut lid by its share of the way, kept off it near the margin over `rollKeep`, the lip let
 * down `rollDrop` and the fold's face past it eased over `rollEase`, whole once the lid has come `rollShut` of the opening;
 * each column's turn capped at the eye's middle half's (`cornerCap`), and the rolled skin drawn `taut` [rounds, λ, μ]; under
 * the brow of one section (`seat` 2) the brow pad carries the skin along its length, `browBeads` beads between each end
 * and its middle */
export const SKIN_FOLLOW = Object.freeze({ beadReach: 1.6, beadMin: 0.012, eyeEase: 0.006, settle: 0.004, lid: 0.009, lidReach: 0.022, lidBand: [0.12, 0.45], lowBand: [0.04, 0.25], lidOut: [0.0015, 0.0035], canthus: 0.006, settleIn: 0.1, carryUnder: 0.3, seed: 0.0008, geoLow: [0.002, 0.006], tuck: [0.2, 0.7], lidOutUp: [0.0035, 0.005], smooth: 12, roll: true, faceIn: 0.15, lip: 0.9, rollDrop: 0.05, rollHug: 0.4, rollShut: 0.6, rollKeep: [0.45, 0.65], rollEase: 0.004, cornerCap: true, taut: [4, 0.5, -0.53], browBeads: 6, lipApart: [0.004, 0.012, 0.006], settleFrom: [0.016, 0.01], noseHold: 0.6 });
/** the drivers of the upper lip's beads, and of the lower lip's and the jaw's (head-relational.js actionDrivers) */
const LIP_UP = /^(bow[LR]|lipUpC|lipUpHalf)$/, LIP_DOWN = /^(loMid[LR]|lipStretch|jaw|jawHalf|foldOpen)$/;
/**
 * Where the one skin's points go under `actions` (head-relational.js ACTIONS): `points` { id: [x, y, z] } and
 * `normals` { id: n } in the hero's frame (the rest skin's: hero-one-skin.js), the face's words and its `fit`. →
 * { id: [x, y, z] }. The skin is never re-netted per action (its faces would change): the rest's own points move, so the
 * face rig differences them (relational-face-rig.js). A point of the eye's socket behind its globe moves with the lids alone.
 */
export function oneSkinFollow({ sex = 'male', relations = null, eyes = null, seat = false, tune = null, fit, actions, points, normals, faces = null, jawShare = null, opts = {} }) {
  const C = { ...RELATIONAL_HEAD, ...opts }, F = { ...SKIN_FOLLOW, ...(opts.follow || {}) };
  const own = { ...(relations ? { relations } : {}), ...(eyes && Object.keys(eyes).length ? { eyes } : {}), ...(seat ? { seat } : {}) }, tn = tune ?? HEAD_TUNES[sex];
  const rest = relationalHead({ sex, tune: tn, ears: false, ...own }), acted = relationalHead({ sex, tune: tn, ears: false, ...own, actions });
  const { k, ty, men } = fit, toHero = (p) => [p.x * k, p.y * k + ty, p.z * k + men], S2 = (q) => ({ x: q[0] / k, y: (q[1] - ty) / k, z: (q[2] - men) / k });
  const f0 = (q) => rest.field(S2(q)) * k, fA = (q) => acted.field(S2(q)) * k, e = 1e-5;
  const gradA = (p) => [fA([p[0] + e, p[1], p[2]]) - fA([p[0] - e, p[1], p[2]]), fA([p[0], p[1] + e, p[2]]) - fA([p[0], p[1] - e, p[2]]), fA([p[0], p[1], p[2] + e]) - fA([p[0], p[1], p[2] - e])].map((x) => x / (2 * e));
  // the beads the action moved, in the hero's frame
  const beads = [];
  // (the beads live in the head's vajra units: HEAD_V of the head's own)
  const hv = HEAD_V, inH = (q) => ({ x: q.x * hv, y: q.y * hv, z: q.z * hv });
  // (each bead's LIP: +1 the upper lip's, −1 the lower's and the jaw's, 0 neither, by the drivers that move it)
  const lipOf = (names = []) => (names.some((x) => LIP_UP.test(x)) ? 1 : names.some((x) => LIP_DOWN.test(x)) ? -1 : 0);
  const beadR = (w, j) => Math.max(F.beadMin, (Array.isArray(w.r) ? w.r[Math.min(j, w.r.length - 1)] : w.r) * hv * k * F.beadReach);
  rest.vajras.forEach((w, i) => { const v = acted.vajras[i]; if (!w.drive || !v) return; ['a', 'c', 'b'].forEach((key, j) => { const d = [(v[key].x - w[key].x) * hv * k, (v[key].y - w[key].y) * hv * k, (v[key].z - w[key].z) * hv * k]; if (Math.hypot(...d) < 1e-7) return; beads.push({ p: toHero(inH(w[key])), d, r: beadR(w, j), lip: lipOf(w.drive[j] || []), nose: w.group === 'nose' }); }); });
  // (the brow of ONE SECTION, `seat` 2: the brow pad carries the skin along its whole length, `browBeads` more beads between
  // each end and its middle; three alone pulled the brow's inner half from beads a centimetre and a half off, a fifth of
  // their move, where the fold's pad, hung on the brow's strings, had carried it)
  if (seat === 2) rest.vajras.forEach((w, i) => {
    const v = acted.vajras[i]; if (w.name !== 'browPad' || !v) return;
    for (const [e, j] of [['a', 0], ['b', 2]]) for (let q = 1; q <= F.browBeads; q++) {
      const t = q / (F.browBeads + 1), at = (o) => ({ x: o[e].x + (o.c.x - o[e].x) * t, y: o[e].y + (o.c.y - o[e].y) * t, z: o[e].z + (o.c.z - o[e].z) * t }), p0 = at(w), p1 = at(v);
      const d = [(p1.x - p0.x) * hv * k, (p1.y - p0.y) * hv * k, (p1.z - p0.z) * hv * k]; if (Math.hypot(...d) < 1e-7) continue;
      beads.push({ p: toHero(inH(p0)), d, r: beadR(w, j) + (beadR(w, 1) - beadR(w, j)) * t, lip: 0 });
    }
  });
  // THE NOSE HELD: an action that moves none of the nose's beads (all but the sneer) leaves the nose where it is, its
  // beads in the carry as still ones over `noseHold` of their reach (no further: held wider, they pinned the cheek beside
  // the wings and a smile folded it over itself), so the cheek and the lip drawn past its wings do not drag them (carried by the
  // moved beads alone, the alar creases' points tore out across the cheek in spikes)
  if (beads.length && !beads.some((b) => b.nose)) rest.vajras.forEach((w) => { if (w.group === 'nose' && !w.drive) ['a', 'c', 'b'].forEach((key, j) => beads.push({ p: toHero(inH(w[key])), d: [0, 0, 0], r: beadR(w, j) * F.noseHold, lip: 0 })); });
  // THE LIPS APART (`jawShare` given: each point's share of the jaw bone, the one skin's cut its sides each whole): about
  // the mouth a point of the upper lip is carried by no bead of the lower and the lower's by none of the upper, so an
  // action that moves the lips' middles apart parts them (carried by both, the lips moved as one and never parted);
  // easing out past the corners (`lipApart` [m past the corner, m above or below the lips' line, the ease m])
  const ch = toHero(rest.points.chR), sto = toHero(rest.points.sto), LA = F.lipApart;
  // (the settle is the eyes' and the brows', from `settleFrom[0]` m under the eyes' centres, eased in over
  // `settleFrom[1]`: about the mouth, the nose and the cheeks beside them the skin folds back on itself (the lips' turn-in,
  // the nostrils, the alar creases) or is netted coarse, and a settled point stood out as a spike on the layer beside its own)
  const settles = (p) => ramp((p[2] - eyeC[2] + F.settleFrom[0]) / F.settleFrom[1]);
  // Closed smiles carry both sides together. Separate the drivers smoothly
  // as the lips part, reaching full independence at the cavity threshold.
  const separation = relations?.lipShape ? ramp(acted.lipGap / 0.004) : 1;
  const apart = (id, p) => { if (!jawShare) return 0; const s = 1 - ramp((Math.abs(p[0]) - Math.abs(ch[0]) - LA[0]) / LA[2]), t = 1 - ramp((Math.abs(p[2] - sto[2]) - LA[1]) / LA[2]); return separation * s * t * ((jawShare[id] ?? 0) >= 0.5 ? -1 : 1); };
  const carry = (p, side = 0) => { const m = [0, 0, 0]; let s = 0; for (const b of beads) { const d2 = (p[0] - b.p[0]) ** 2 + (p[1] - b.p[1]) ** 2 + (p[2] - b.p[2]) ** 2; let w = DM.exp(-d2 / (b.r * b.r)); if (side && b.lip && Math.sign(side) !== b.lip) w *= 1 - Math.abs(side); if (w < 1e-4) continue; s += w; for (let a = 0; a < 3; a++) m[a] += w * b.d[a]; } const q = s > 1 ? 1 / s : 1; return m.map((x) => x * q); };
  // (to the depth it had: a point the rim let down under the cranium stays that far under)
  const settle = (p, n, depth, most = F.settle) => { let T = 0; for (let it = 0; it < 4; it++) { const q = p.map((x, a) => x + n[a] * T), g = gradA(q), gn = g[0] * n[0] + g[1] * n[1] + g[2] * n[2]; if (Math.abs(gn) < 1e-6) break; const t = (depth - fA(q)) / gn, T2 = Math.max(-most, Math.min(most, T + t)); if (Math.abs(T2 - T) < 1e-6) { T = T2; break; } T = T2; } return p.map((x, a) => x + n[a] * T); };
  // (the rest eye's frame: within the eye's footprint the beads carry nothing, the lids are the eye's own)
  const eyeC = toHero(rest.points.eyeR), E0 = eyeFrame(f0, (q) => rest.paint(S2(q)), eyeC, C);
  // (the opening at rest per column across the eye: its upper and lower margins in the eye's plane, u across, v up)
  let cols = null;
  {
    const N = 360, pts = Array.from({ length: N }, (_, j) => { const th = (2 * Math.PI * j) / N, r = E0.O(th); return [r * DM.sin(th), r * DM.cos(th)]; });
    const u0 = Math.min(...pts.map((q) => q[0])), u1 = Math.max(...pts.map((q) => q[0])), B = 96, top = new Array(B + 1).fill(-Infinity), bot = new Array(B + 1).fill(Infinity);
    for (const [u, v] of pts) { const b = Math.round(((u - u0) / (u1 - u0)) * B); top[b] = Math.max(top[b], v); bot[b] = Math.min(bot[b], v); }
    for (let b = 0; b <= B; b++) if (!Number.isFinite(top[b])) { let l = b; while (l > 0 && !Number.isFinite(top[l])) l--; top[b] = top[l]; bot[b] = bot[l]; }
    const at = (A, u) => { const x = Math.max(0, Math.min(B, ((u - u0) / (u1 - u0)) * B)), i = Math.min(B - 1, Math.floor(x)), t = x - i; return A[i] + (A[i + 1] - A[i]) * t; };
    cols = { u0, u1, top: (u) => at(top, u), bot: (u) => at(bot, u) };
  }
  // the lids' turn: about the globe's centre, square to the look (E0.side), a point's elevation the angle from the look
  const gC = toHero(rest.globes.find((g) => g.side === 'R').centre), D0 = E0.d, U0 = E0.up, S0 = E0.side;
  const rel = (q) => [q[0] - gC[0], q[1] - gC[1], q[2] - gC[2]], dot3 = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  const dotD = (q) => dot3(rel(q), D0), elevOf = (q) => { const r = rel(q); return DM.atan2(dot3(r, U0), dot3(r, D0)); };
  const turnLid = (q, da) => { const r = rel(q), x = dot3(r, S0), f = dot3(r, D0), w = dot3(r, U0), c = DM.cos(da), sn = DM.sin(da), f2 = f * c - w * sn, w2 = f * sn + w * c; return [0, 1, 2].map((a) => gC[a] + S0[a] * x + D0[a] * f2 + U0[a] * w2); };
  // (each margin's elevation per column, at rest and acted: the eye rig's own lash lines, the margins exactly)
  const inV = (c) => toHero({ x: c.x * HEAD_V, y: c.y * HEAD_V, z: c.z * HEAD_V });
  const line = (m) => { const A = Array.from({ length: 65 }, (_, i) => { const q = inV(m(i / 64).c); return [dot3([q[0] - eyeC[0], q[1] - eyeC[1], q[2] - eyeC[2]], S0), elevOf(q)]; }).sort((x, y) => x[0] - y[0]);
    return (u) => { if (u <= A[0][0]) return A[0][1]; if (u >= A.at(-1)[0]) return A.at(-1)[1]; const i = A.findIndex((x) => x[0] >= u), t = (u - A[i - 1][0]) / (A[i][0] - A[i - 1][0] || 1); return A[i - 1][1] + (A[i][1] - A[i - 1][1]) * t; }; };
  const M0 = rest.relational.eyeRigs.find((e) => e.side === 'R').margins, M1 = acted.relational.eyeRigs.find((e) => e.side === 'R').margins;
  const elev = { top: line(M0.upper), bot: line(M0.lower), topA: line(M1.upper), botA: line(M1.lower), crease: line(M0.crease) };
  // (a column's turn no more than the eye's middle half turns any (`cornerCap`): at a canthus the margin lies near the
  // turn's axis, its elevation ill-posed, and a blink there read 129° against the middle's 33°, swinging the skin beside
  // the corner, further from the axis, through all of it: streaks down the inner corner)
  const capOf = (a, b) => { let m = 0; for (let i = 0; i <= 32; i++) { const u = cols.u0 + (cols.u1 - cols.u0) * (0.25 + (0.5 * i) / 32); m = Math.max(m, Math.abs(a(u) - b(u))); } return m; };
  const capT = capOf(elev.topA, elev.top), capB = capOf(elev.botA, elev.bot), capped = (d, c) => (F.cornerCap ? Math.max(-c, Math.min(c, d)) : d);
  // (each margin's distance from the globe's centre per column: the lid lies there over the globe; what stands further
  // out, the fold over the upper lid, is no lid's and stays as the lid slides under it)
  const reach = (m) => { const A = Array.from({ length: 65 }, (_, i) => { const q = inV(m(i / 64).c); return [dot3([q[0] - eyeC[0], q[1] - eyeC[1], q[2] - eyeC[2]], S0), Math.hypot(...rel(q))]; }).sort((x, y) => x[0] - y[0]);
    return (u) => { if (u <= A[0][0]) return A[0][1]; if (u >= A.at(-1)[0]) return A.at(-1)[1]; const i = A.findIndex((x) => x[0] >= u), t = (u - A[i - 1][0]) / (A[i][0] - A[i - 1][0] || 1); return A[i - 1][1] + (A[i][1] - A[i - 1][1]) * t; }; };
  const rTop = reach(M0.upper), rBot = reach(M0.lower);
  // THE LIDS BY THE SKIN'S OWN WAY (`faces` given): each point's distance ALONG the skin from each margin (both eyes,
  // the left by the right's mirror): over the lid, up into its crease and back out over the fold that distance only
  // grows, where the elevation and the distance from the globe fold back on themselves; it says which margin's lid a
  // point is, and the lower lid is its margin's out to `geoLow`, the fold beyond it is not
  let geo = null;
  if (faces) {
    const ids = Object.keys(points), ix = new Map(ids.map((id, i) => [id, i])), Pp = ids.map((id) => points[id]), n = ids.length, nb = Array.from({ length: n }, () => []);
    for (const t of Object.values(faces)) for (let e = 0; e < 3; e++) { const a = ix.get(t[e]), b = ix.get(t[(e + 1) % 3]); if (a === undefined || b === undefined) continue; const d = Math.hypot(Pp[a][0] - Pp[b][0], Pp[a][1] - Pp[b][1], Pp[a][2] - Pp[b][2]); nb[a].push(b, d); nb[b].push(a, d); }
    const lash = (m) => Array.from({ length: 65 }, (_, i) => { const L = m(i / 64); return { c: inV(L.c), r: L.r * HEAD_V * k }; });
    const walk = (line) => {
      const D = new Float64Array(n).fill(Infinity), heap = [];
      const push = (i, d) => { heap.push([d, i]); let j = heap.length - 1; while (j > 0) { const q = (j - 1) >> 1; if (heap[q][0] < heap[j][0] || (heap[q][0] === heap[j][0] && heap[q][1] <= heap[j][1])) break; [heap[q], heap[j]] = [heap[j], heap[q]]; j = q; } };
      const pop = () => { const top = heap[0], last = heap.pop(); if (heap.length) { heap[0] = last; let j = 0; for (;;) { const l = 2 * j + 1, r = l + 1; let mm = j; if (l < heap.length && (heap[l][0] < heap[mm][0] || (heap[l][0] === heap[mm][0] && heap[l][1] < heap[mm][1]))) mm = l; if (r < heap.length && (heap[r][0] < heap[mm][0] || (heap[r][0] === heap[mm][0] && heap[r][1] < heap[mm][1]))) mm = r; if (mm === j) break; [heap[mm], heap[j]] = [heap[j], heap[mm]]; j = mm; } } return top; };
      // (the seeds: the skin's points on the margin, within its rim's tube and a hair more of the lash line)
      for (let i = 0; i < n; i++) { const q = Pp[i][0] < 0 ? [-Pp[i][0], Pp[i][1], Pp[i][2]] : Pp[i]; let best = Infinity; for (const L of line) best = Math.min(best, Math.hypot(q[0] - L.c[0], q[1] - L.c[1], q[2] - L.c[2]) - L.r); if (best < F.seed) { D[i] = Math.max(0, best); push(i, D[i]); } }
      while (heap.length) { const [d, i] = pop(); if (d > D[i]) continue; const N = nb[i]; for (let j = 0; j < N.length; j += 2) { const e = d + N[j + 1]; if (e < D[N[j]]) { D[N[j]] = e; push(N[j], e); } } }
      return new Map(ids.map((id, i) => [id, D[i]]));
    };
    geo = { up: walk(lash(M0.upper)), low: walk(lash(M0.lower)), ids, ix, nb };
  }
  // THE LID ROLLS (`roll`, the skin's way known): a real lid's skin is stored folded under the brow while the eye is open,
  // in the crease and up the fold's underside to its LIP, and unrolls from there as the lid shuts: never gathered in one
  // band (gathered, a band a fifth to seven tenths of the way to the crease stretched past twice and tore). So per column
  // across the eye the STRIP, the skin from the margin to the fold's lip by its distance along the skin (the lid, then
  // the wall the fold's underside makes, near square to the globe): the lip where the fold stands out farthest with its
  // skin still facing back toward the eye (`faceIn`), and the strip's length to it (where the wall first stands `lip` of
  // the lip's height out)
  let fold = null;
  if (F.roll && geo) {
    const B = 48, R = new Array(B + 1).fill(-Infinity), A = new Array(B + 1).fill(0), Ls = Array.from({ length: B + 1 }, () => []), bin = (u) => Math.max(0, Math.min(B, Math.round(((u - cols.u0) / (cols.u1 - cols.u0)) * B)));
    for (const [id, p] of Object.entries(points)) {
      const m = p[0] < 0, pp = m ? [-p[0], p[1], p[2]] : p, n0 = normals[id], s = geo.up.get(id); if (!n0 || !(s <= geo.low.get(id))) continue;
      const n = m ? [-n0[0], n0[1], n0[2]] : n0, r = rel(pp), rg = Math.hypot(...r); if (rg > F.lidReach || dotD(pp) < -0.004) continue;
      const at = E0.at(pp), u = at.r * DM.sin(at.th); if (u < cols.u0 || u > cols.u1) continue;
      const a = elevOf(pp), aT = elev.top(u), b = bin(u); if (a <= aT || a > elev.crease(u) + 0.6) continue;
      Ls[b].push([s, rg - rTop(u)]);
      if (rg > rTop(u) + 0.0005 && dot3(n, r.map((x) => x / rg)) <= F.faceIn && rg > R[b]) { R[b] = rg; A[b] = a; }
    }
    const S = R.map((r, b) => { if (!Number.isFinite(r)) return NaN; const u = cols.u0 + ((cols.u1 - cols.u0) * b) / B, h = F.lip * (r - rTop(u)); return Math.min(...Ls[b].filter(([, d]) => d >= h).map(([s]) => s)); });
    // (columns the scan missed take their neighbours'; then a light smoothing across)
    for (let b = 0; b <= B; b++) if (!Number.isFinite(R[b]) || !Number.isFinite(S[b])) { let l = b; while (l >= 0 && !(Number.isFinite(R[l]) && Number.isFinite(S[l]))) l--; let h = b; while (h <= B && !(Number.isFinite(R[h]) && Number.isFinite(S[h]))) h++; const src = l >= 0 ? l : h <= B ? h : -1; if (src >= 0) { R[b] = R[src]; A[b] = A[src]; S[b] = S[src]; } }
    if (R.every(Number.isFinite) && S.every(Number.isFinite)) {
      const sm = (X) => X.map((_, b) => (X[Math.max(0, b - 1)] + 2 * X[b] + X[Math.min(B, b + 1)]) / 4), Rs = sm(sm(R)), As = sm(sm(A)), Ss = sm(sm(S));
      const at = (X, u) => { const x = Math.max(0, Math.min(B, ((u - cols.u0) / (cols.u1 - cols.u0)) * B)), i = Math.min(B - 1, Math.floor(x)), t = x - i; return X[i] + (X[i + 1] - X[i]) * t; };
      fold = { r: (u) => at(Rs, u), a: (u) => at(As, u), s: (u) => at(Ss, u) };
    }
  }
  /** the shut strip of a column: from the margin where the lids meet (`aMeet`, on the lid's shell) to the fold's lip let
   * down `rollDrop`, the lid on the globe for `rollHug` of the way and then rising to the lip; a point `φ` of the way
   * along the rest strip lies `φ` of the way along it (the shut strip's stretch spread over all its skin) → [elevation,
   * distance from the globe's centre] */
  const shutStrip = (uc, aMeet) => {
    const r = rTop(uc), H = Math.max(0, fold.r(uc) - r), a1 = fold.a(uc) - F.rollDrop, N = 32, P = [], L = [0];
    for (let i = 0; i <= N; i++) { const t = i / N, h = t <= F.rollHug ? 0 : ((t - F.rollHug) / (1 - F.rollHug)) ** 2; P.push([aMeet + (a1 - aMeet) * t, r + H * h]); }
    for (let i = 1; i <= N; i++) L.push(L[i - 1] + Math.hypot(P[i][1] - P[i - 1][1], 0.5 * (P[i][1] + P[i - 1][1]) * (P[i][0] - P[i - 1][0])));
    return (phi) => { const x = Math.max(0, Math.min(1, phi)) * L[N]; let i = 1; while (i < N && L[i] < x) i++; const t = (x - L[i - 1]) / (L[i] - L[i - 1] || 1); return [P[i - 1][0] + (P[i][0] - P[i - 1][0]) * t, P[i - 1][1] + (P[i][1] - P[i - 1][1]) * t]; };
  };
  const ramp2 = (x, [a, b]) => 1 - ramp((x - a) / (b - a)), smooth01 = (x) => { const t = Math.max(0, Math.min(1, x)); return t * t * (3 - 2 * t); };
  const out = {}, globes = rest.globes.map((g) => g.field), pre = new Map();
  for (const [id, p] of Object.entries(points)) {
    const socket = globes.some((g) => g(S2(p)) < 0);
    let inside = 0, under = 0, lid = null;
    {
      const m = p[0] < 0, pp = m ? [-p[0], p[1], p[2]] : p, at = E0.at(pp), u = at.r * DM.sin(at.th), v = at.r * DM.cos(at.th);
      const back = (q) => (m ? [-q[0], q[1], q[2]] : q);
      // (the eye's footprint, eased out over `eyeEase` m past it: the settle's reach there shrinks to `settleIn` of its own)
      const uc = Math.max(cols.u0, Math.min(cols.u1, u)), out_ = Math.max(cols.u0 - u, u - cols.u1, 0, v - (cols.top(uc) + F.lid), cols.bot(uc) - 0.5 * F.lid - v);
      inside = at.h > -0.03 ? 1 - ramp(out_ / F.eyeEase) : 0;
      // (under the lower lid the beads carry `carryUnder` of their own there: a smile's cheek would rise in front of the
      // lower lid and cover the eye; over the upper lid they carry whole, so the fold follows the brow)
      under = inside * ramp((cols.bot(uc) - v) / (0.25 * F.lid));
      // THE LIDS turned about the globe's centre (a lid slides over the globe) as far as the action moved their margins
      // (a blink shuts them to one line, a raised brow lifts the upper, a smile's squint the lower), each over its band
      // above or below its margin, what lies between (the margins' inner walls) turned in proportion; columns past the
      // canthi and points toward the reach's end eased out. What the lids leave of a point moves as the rest does.
      const rg = Math.hypot(pp[0] - gC[0], pp[1] - gC[1], pp[2] - gC[2]);
      if (rg < F.lidReach && dotD(pp) > -0.004) {
        const uc = Math.max(cols.u0, Math.min(cols.u1, u)), aT = elev.top(uc), aB = elev.bot(uc), dT = capped(elev.topA(uc) - aT, capT), dB = capped(elev.botA(uc) - aB, capB), a = elevOf(pp);
        const t = Math.max(0, Math.min(1, (a - aB) / (aT - aB || 1e-6)));
        // (by the skin's way when it is known: the nearer margin's lid, out to its reach; else by the elevation's bands)
        const gU = geo?.up.get(id) ?? Infinity, gL = geo?.low.get(id) ?? Infinity, upper = gU <= gL;
        const da = geo ? (a > aB && a < aT ? dB + (dT - dB) * t : upper ? dT : dB) : a >= aT ? dT : a <= aB ? dB : dB + (dT - dB) * t;
        const w = (1 - ramp(Math.max(cols.u0 - u, u - cols.u1, 0) / F.canthus)) * ramp((F.lidReach - rg) / (0.25 * F.lidReach))
          // (the lower lid also only as far out as its margin: the cheek standing in front of it is the cheek's, and turned
          // with the lid it swung up across the eye)
          // (and the upper by its height from its margin up to its CREASE: the tarsus, its lower `tuck[0]`, turns whole, a
          // stiff plate, and the skin above it less and less, to nothing by `tuck[1]`, so the lid stretches over its height as
          // it shuts, the stretch gathered at the top of its cavity, tucked under the fold, which stays; only as far out as
          // its margin, the fold's underside never. By the distance along the skin it reached past the crease into the fold,
          // the fold's underside turned on its longer radius through the lid, and what was left stretched across the open
          // eye, a waterfall down the shut lid)
          * (geo ? (a > aB && a < aT && Math.min(gU, gL) < F.geoLow[0] ? 1 : upper ? ramp2((a - aT) / Math.max(1e-3, elev.crease(uc) - aT), F.tuck) * ramp2(rg - rTop(uc), F.lidOutUp) : ramp2(gL, F.geoLow) * ramp2(rg - rBot(uc), F.lidOut))
            : a >= aT ? ramp2(a - aT, F.lidBand) * ramp2(rg - rTop(uc), F.lidOut) : a <= aB ? ramp2(aB - a, F.lowBand) * ramp2(rg - rBot(uc), F.lidOut) : 1);
        // (a lid's point is the lid's for every action, turned or not: a smile's beads would draw the upper lid down)
        lid = { w, th: da * w, pp, back };
        // (the lid ROLLED where the fold is known and the upper lid shuts: the lid turned whole into its share, the crease's
        // wall swung down after it from the fold's edge, the fold's own face left)
        // (the lid ROLLED where the strip is known and the upper lid shuts, by how far it shuts (`λ`, whole by `rollShut` of
        // the opening): a point of the strip `φ` of the way along it to the lip, `φ` of the way along the shut strip, and
        // near the margin keeping its own place off the strip (the margin's rounding, the lid's layers), to nothing by the
        // crease; past the lip the fold's face let down with the lip, the less the farther)
        const gS = geo?.up.get(id) ?? Infinity;
        if (fold && upper && a > aT && dT < -1e-4 && rg - rTop(uc) > -0.003) {
          const r = rTop(uc), L0 = fold.s(uc), lam = Math.min(1, -dT / (F.rollShut * Math.max(1e-6, aT - aB)));
          const ease = (1 - ramp(Math.max(cols.u0 - u, u - cols.u1, 0) / F.canthus)) * ramp((F.lidReach - rg) / (0.25 * F.lidReach));
          let th, dr;
          if (gS <= L0) {
            const phi = gS / L0, [As, Rs] = shutStrip(uc, aT + dT)(phi), keep = 1 - smooth01((phi - F.rollKeep[0]) / (F.rollKeep[1] - F.rollKeep[0]));
            th = lam * (As + keep * (a - aT - gS / r) - a); dr = lam * (Rs + keep * (rg - r) - rg);
          } else { th = -lam * F.rollDrop * (1 - smooth01((gS - L0) / F.rollEase)); dr = 0; }
          lid = { w: ease, th: th * ease, dr: dr * ease, pp, back };
        }
      }
    }
    pre.set(id, { p, socket, inside, under, lid });
  }
  // THE LIDS SMOOTHED over the skin's own neighbours (`faces` given), their weight and their turn, `smooth` times: a
  // lid's weight eases out with the distance along the skin, which is the net's edges' and jagged, and a turn of 40° or
  // more makes a hundredth of difference between neighbours a sliver across the shut lid
  if (geo && F.smooth) {
    const { ids, nb } = geo, L = ids.map((id) => pre.get(id).lid), W = L.map((l) => l?.w ?? 0), T = L.map((l) => l?.th ?? 0), Dr = L.map((l) => l?.dr ?? 0);
    // (only what the lid holds is smoothed: a point it leaves stays left, the fold still while the lid slides under it)
    const held = W.map((w) => w > 1e-4);
    for (let it = 0; it < F.smooth; it++) {
      const W2 = W.slice(), T2 = T.slice(), D2 = Dr.slice();
      for (let i = 0; i < ids.length; i++) {
        if (!held[i] || !nb[i].length) continue;
        let sw = 0, st = 0, sd = 0, c = 0;
        for (let j = 0; j < nb[i].length; j += 2) { sw += W[nb[i][j]]; st += T[nb[i][j]]; sd += Dr[nb[i][j]]; c++; }
        W2[i] = 0.5 * W[i] + (0.5 * sw) / c; T2[i] = 0.5 * T[i] + (0.5 * st) / c; D2[i] = 0.5 * Dr[i] + (0.5 * sd) / c;
      }
      W.splice(0, W.length, ...W2); T.splice(0, T.length, ...T2); Dr.splice(0, Dr.length, ...D2);
    }
    ids.forEach((id, i) => { if (L[i]) { L[i].w = W[i]; L[i].th = T[i]; if (L[i].dr !== undefined || Dr[i]) L[i].dr = Dr[i]; } });
  }
  for (const [id, { p, socket, inside, under, lid: L }] of pre) {
    const n = normals[id];
    // (a rolled point also let out from the globe or in toward it, `dr`)
    const out_ = (q, dr) => { if (!dr) return q; const r = rel(q), l = Math.hypot(...r) || 1; return q.map((x, a) => x + (r[a] / l) * dr); };
    const lid = L && L.w > 1e-4 ? { q: Math.abs(L.th) > 1e-7 || L.dr ? L.back(out_(turnLid(L.pp, L.th), L.dr)) : p, w: L.w } : null;
    // (the socket behind a globe turns with the lids over it, else stays)
    if (socket) { out[id] = lid ? lid.q : p; continue; }
    // (the beads carry what the lids leave; the settle reaches less in the eye's footprint: the fold's layers lie closer
    // than a settle's reach, and a point settled onto the layer beside its own stood out as a spike)
    // (only what the beads carried settles: the settle keeps a carried point on the moved skin, and a point no bead moves
    // has nothing to keep. A blink moves no bead, and settled, the skin over the lid followed the seat's cut down with the
    // shutting margin, the fold poured down the shut eye)
    const c = carry(p, apart(id, p)).map((x) => x * (1 - (1 - F.carryUnder) * under)), q = p.map((x, a) => x + c[a]), carried = c.some((x) => Math.abs(x) > 1e-9);
    // The lower lip stretches flat as the mouth opens. Keep the bow
    // on the upper rim while releasing it from the lower rim.
    if (relations?.lipShape && separation && jawShare?.[id] >= 0.5 && p[1] > sto[1] - 0.012) {
      const lift = k * HEAD_V * lipContactLift(Math.abs(p[0] / ch[0]));
      const near = 1 - ramp(Math.abs(p[2] - sto[2] - lift) / 0.006);
      q[2] -= lift * separation * near;
    }
    const most = F.settle * (1 - (1 - F.settleIn) * inside) * settles(p), sq = n && carried && most > 1e-6 ? settle(q, n, f0(p), most) : q;
    out[id] = lid ? lid.q.map((x, a) => x + (1 - lid.w) * (sq[a] - p[a])) : sq;
  }
  // THE ROLLED LID TAUT (`taut` [rounds, λ, μ]): a lid drawn shut is stretched skin, its rest's small folds pulled out, so
  // the rolled points are relaxed toward their neighbours by as much as they rolled, a few rounds of Taubin's pass, which
  // keeps the surface's size, so it never sinks onto the globe (turned whole, each kept its rest's creases, lumps across the
  // shut lid; more rounds smooth it further but slide the points along it, gathering the stretch the roll spread)
  if (geo && F.taut) {
    const { ids, nb } = geo, k = ids.map((id) => { const L = pre.get(id).lid; return L && L.dr !== undefined ? Math.min(1, L.w) : 0; });
    if (k.some((x) => x > 0)) {
      let X = ids.map((id) => out[id]);
      const pass = (f) => X.map((q, i) => { if (!(k[i] > 0) || !nb[i].length) return q; const m = [0, 0, 0]; let c = 0; for (let j = 0; j < nb[i].length; j += 2) { const r = X[nb[i][j]]; m[0] += r[0]; m[1] += r[1]; m[2] += r[2]; c++; } return q.map((x, a) => x + f * k[i] * (m[a] / c - x)); });
      for (let it = 0; it < F.taut[0]; it++) { X = pass(F.taut[1]); X = pass(F.taut[2]); }
      ids.forEach((id, i) => { if (k[i] > 0) out[id] = X[i]; });
    }
  }
  return out;
}
