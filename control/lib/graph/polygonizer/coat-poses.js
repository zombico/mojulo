/**
 * coat-poses.js — THE POSED COAT's clips (an open coat's `posed`: body-relational-jacket.js ventBack). DMC3's compromise for
 * a long open coat on a body that fights: no cloth is simulated, the coat's two skirt halves hang on hinges at the hip
 * (each side's front, side and back, carried by the pelvis), and every clip sets them by its FAMILY:
 *
 *   stand    open over the thighs, the fronts turning back from the hips (an idle, a gesture, a rest)
 *   gait     the coat behind the hips, its fronts swept round past the sides so the legs stride through (a walk, a stop)
 *   run      streaming back behind the legs, lifted off them (a jog, a sprint)
 *   action   open at the back from the hip, the halves hung behind and beside the legs (a strike, a swing, a guard, a hit)
 *   flare    flared, each back half swung out and up (a jump, a spin, a slam, a fall)
 *
 * A clip's family is read from its name and its own tags (a move's `move`, a gait's table); what it cannot place is
 * action, the coat that never catches a kick. The set rides the pose's `flow` (station-loft-rig.js: a riding joint moved
 * from its rest in the frame of the bone carrying it), so a turn of the hips carries it; the clip blends between families
 * as the page blends the clips. A recipe without `coatPoses` gets its clips back untouched.
 */
import { layeredClip } from './station-loft-rig.js';

/** the clips that are a stand (the coat at rest) and a gait (behind the hips), by name; anything else is action */
const STAND = /^(idle|gesture|wave|stand|breath|rest|sit|kneel|look|talk|pose)/i;
const RUN = /^(jog|sprint|run|dash)(?!Stop)/i;
const GAIT = /^(walk|jog|sprint|run|strafe|carry|sneak|creep|back(step|pedal)|turn)/i;
/** the family of a clip by its name and its function's own tags */
export function coatFamily(name, fn = null) {
  if (fn?.move || fn?.act) return /(slam|spin|jump)/i.test(String(name)) || /(^|_)air|Air/.test(String(name)) ? 'flare' : 'action';
  const n = String(name).replace(/^(hero|mv)_/, '');
  if (/^(jump|land|fall|spin|slam|knock|vault|climb|flip|launch|air|dive|whirl)/i.test(n) || /(slam|spin|jump)/i.test(String(name)) || /(^|_)air|Air/.test(n)) return 'flare';
  if (/^(ready|guard|aim|swing|strike|slash|thrust|kick|punch|dodge|roll|hit|hurt|block|parry)/i.test(n)) return 'action';
  if (RUN.test(n) && !/Stop$/.test(n)) return 'run';
  if (GAIT.test(n)) return 'gait';
  if (STAND.test(n)) return 'stand';
  return 'action';
}

/** each clip given its family's set of the coat's hinges (on `flow`, over any the clip carries); `R` the rig its keyposes
 * are on. → the clips, a function each where it was set */
export function posedCoatClips(clips, poses, R) {
  if (!poses || !clips) return clips;
  const out = {};
  for (const [name, clip] of Object.entries(clips)) {
    const fn = typeof clip === 'function' ? clip : Array.isArray(clip) ? layeredClip(clip, R) : null;
    const set = fn ? poses[coatFamily(name, fn)] : null;
    if (!set) { out[name] = clip; continue; }
    const posed = (phase) => { const p = fn(phase); return { ...p, flow: { ...(p.flow || {}), ...set } }; };
    out[name] = Object.assign(posed, fn);
  }
  // (a figure with no idle stands in its bind on the page, which no clip sets: a still idle given the standing set)
  if (poses.stand && !out.idle) out.idle = Object.assign(() => ({ flow: { ...poses.stand } }), { keys: 2 });
  return out;
}

/**
 * A PACKED clip (a library's, retargeted onto the rig: clip-library.js retargetClip, `{ k, b }`, each key each bone's turn
 * from rest and its posed head) given the coat's set for its family, as posedCoatClips gives a keyposed clip: each hinge
 * framed from the pelvis's frame (the rig's bone `parent`) and swung from its rest line to its line with the set's offset
 * at its hem, its head carried by the pelvis. `bones` the pack's ({ id, head, tail }), `poses` the coat's sets
 * (body-relational-jacket.js ventBack), `family` the clip's (coatFamily). A family the coat has no set for, or a rig with
 * no pelvis or no hinges: the clip as it came.
 */
export function posedCoatPacked(clip, bones, poses, family) {
  const set = poses?.[family], nb = bones.length, P = bones.findIndex((b) => b.id === 'pelvis');
  const hinges = bones.map((b, i) => [b, i]).filter(([b]) => /^coat[FSB][RL]$/.test(b.id));
  if (!set || P < 0 || !hinges.length || !Array.isArray(clip?.b)) return clip;
  const r4 = (x) => Math.round(x * 1e4) / 1e4 + 0, sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
  const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  const norm = (q) => { const l = Math.hypot(...q) || 1; return q.map((c) => c / l); };
  const qmul = (a, b) => [a[3] * b[0] + a[0] * b[3] + a[1] * b[2] - a[2] * b[1], a[3] * b[1] - a[0] * b[2] + a[1] * b[3] + a[2] * b[0], a[3] * b[2] + a[0] * b[1] - a[1] * b[0] + a[2] * b[3], a[3] * b[3] - a[0] * b[0] - a[1] * b[1] - a[2] * b[2]];
  const qrot = (q, v) => { const u = [q[0], q[1], q[2]], t = cross(u, v).map((x) => 2 * x), c = cross(u, t); return [v[0] + q[3] * t[0] + c[0], v[1] + q[3] * t[1] + c[1], v[2] + q[3] * t[2] + c[2]]; };
  // the shortest turn from a to b (both rest lines, the pelvis's frame)
  const arc = (a, b) => { const la = Math.hypot(...a), lb = Math.hypot(...b), x = cross(a, b), w = la * lb + dot(a, b); return norm([x[0], x[1], x[2], w]); };
  const swing = hinges.map(([b, i]) => { const o = set[`coatHem${b.id.slice(4)}`] ?? [0, 0, 0], d0 = sub(b.tail, b.head); return { i, A: arc(d0, [d0[0] + o[0], d0[1] + o[1], d0[2] + o[2]]), off: sub(b.head, bones[P].head) }; });
  const flat = clip.b.slice();
  for (let k = 0; k < clip.k; k++) {
    const o = k * nb * 7, pq = flat.slice(o + P * 7, o + P * 7 + 4), ph = flat.slice(o + P * 7 + 4, o + P * 7 + 7);
    for (const { i, A, off } of swing) {
      const q = norm(qmul(pq, A)), r = qrot(pq, off), at = o + i * 7;
      for (let c = 0; c < 4; c++) flat[at + c] = r4(q[c]);
      for (let c = 0; c < 3; c++) flat[at + 4 + c] = r4(ph[c] + r[c]);
    }
  }
  return { ...clip, b: flat };
}
