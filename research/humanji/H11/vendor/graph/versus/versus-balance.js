/**
 * versus balance — the stick figure read as a body: where its weight is, what it stands on, and how its joints bend.
 *
 * A move is keys a designer reads (versus-library.js); this is the machine's read of the frames they make, the side view's
 * (versus-rig.js rigJoints), so a key that throws the weight off the feet or folds a joint the wrong way is seen before a
 * body wears it:
 *
 *   SEGMENT_MASS            each segment's share of the body's mass and where along it its own centre lies (the
 *                           anthropometric tables' rounding: the trunk half, the head a twelfth, a thigh a tenth …)
 *   centreOfMass(body, J)   → [x, y] mm, the pose's
 *   baseOf(body, J)         → [x0, x1] | null: the ground its feet stand on (a foot down when its heel or toe is within
 *                           BALANCE.contact of the floor, the heel a third of the foot behind the ankle), null in the air
 *   bendsOf(pose, { held })  → { elbowF, elbowB, kneeF, kneeB, ankleF, ankleB } degrees: an elbow's and a knee's fold (0
 *                           straight, + folded the way it folds), an ankle's angle (90 standing); as the rig holds them
 *                           (RIG_LIMITS), or with `held: false` as the key asks
 *   ANATOMY                 each bend's natural range: an elbow and a knee from straight to their fold, an
 *                           ankle from a pointed toe to the foot drawn up
 *   poseBalance(body, pose)    → { com, base, margin, bends, off: [<bend> …], grounded }: `margin` the weight's distance in
 *                           from the nearer edge of its base (below 0: outside it, falling), `off` the bends the key asks past their range
 *   moveBalance(body, move)    → { frames: [poseBalance …], load, strike, transfer, worst: { margin, off } }: `transfer` the
 *                           weight's travel toward the opponent from the load to the strike (mm: + into the blow)
 *   plantPose(body, pose, rest, { free, lean, down, step })
 *                           → the pose standing where its rest stands: A FOOT DOWN STAYS DOWN. A foot within PLANT.down
 *                           of the floor at rest and in the pose is put back where it stood (its toe at its rest place,
 *                           its sole as low as it stood, the pose's own foot angle) and its leg solved to reach it from
 *                           the hips (two bones, the knee forward; the hips lower if the leg cannot reach). A foot
 *                           lifted past PLANT.up is the pose's, and so is a leg named `free` (the one a kick or a sweep
 *                           strikes with, on the floor or off it); between the two it is carried part way, unless it
 *                           is named `down` (a foot no key of the move lifts past PLANT.up: held all through). The weight
 *                           is then brought over the feet down (held, or on the floor: a kicking foot not yet off it): a kick's trunk (`lean`) leans against its leg
 *                           first, up to PLANT.lean, then the hips go as far as it takes to put the centre of mass
 *                           PLANT.margin (or a quarter of the base, on a narrow one) inside it. A key's drive (the hips
 *                           forward onto a bending lead knee) is a lunge, then, and not a slide of both feet; a kick
 *                           stands on its standing foot. In the air, lying or pitched over, the pose (no ground to stand
 *                           on); its own rest, the same pose.
 *   downFeet(body, rest, keys) → ['F' | 'B' …]: the feet a move's keys never lift (its `down`)
 *   stepOf(body, rest, strike, plant), stepAt(step, f, frames)
 *                           → a move's step (a foot moved, lifted, to where a long strike needs it: below) and where it
 *                           is on a frame (`step` for plantPose: { <side>: [dx, lift] }, the foot's place off its rest)
 *
 * Pure, no dice. The reads are advisory; plantPose is what the compiler stands its grounded frames on (versus-compile.js).
 */
import { rigJoints, limitPose, RIG_LIMITS } from './versus-rig.js';

/** each segment: its two ends (rig joints), its share of the mass, and its centre's place from the first end */
export const SEGMENT_MASS = Object.freeze([
  ['pelvis', 'neck', 0.497, 0.5], ['neck', 'head', 0.081, 0.5],
  ...['F', 'B'].flatMap((s) => [
    ['shoulder', `elbow${s}`, 0.028, 0.436], [`elbow${s}`, `hand${s}`, 0.016, 0.43], [`hand${s}`, `fist${s}`, 0.006, 0.5],
    ['pelvis', `knee${s}`, 0.1, 0.433], [`knee${s}`, `ankle${s}`, 0.0465, 0.433], [`ankle${s}`, `toe${s}`, 0.0145, 0.5],
  ]),
]);
/** a foot down within `contact` mm of the floor; its heel `heel` of the foot's length behind the ankle */
export const BALANCE = Object.freeze({ contact: 40, heel: 0.33 });
/** the natural ranges (degrees): an elbow and a knee from straight to their fold, an ankle a pointed toe to drawn up (the
 * knee's and the ankle's the rig's own, versus-rig.js RIG_LIMITS, so a read past them is a key's, not a body's; an elbow
 * the side view sees bent back may be an arm turned in its shoulder, which the figure solves: read, never held) */
export const ANATOMY = Object.freeze({ elbow: Object.freeze([0, 155]), knee: RIG_LIMITS.knee, ankle: RIG_LIMITS.ankle });

export function centreOfMass(body, J) {
  let x = 0, y = 0, m = 0;
  for (const [a, b, w, at] of SEGMENT_MASS) {
    if (!J[a] || !J[b]) continue;
    x += w * (J[a][0] + (J[b][0] - J[a][0]) * at); y += w * (J[a][1] + (J[b][1] - J[a][1]) * at); m += w;
  }
  return [x / m, y / m];
}

export function baseOf(body, J) {
  let x0 = Infinity, x1 = -Infinity;
  for (const s of ['F', 'B']) {
    const a = J[`ankle${s}`], t = J[`toe${s}`];
    if (Math.min(a[1], t[1]) > BALANCE.contact) continue;
    const heel = a[0] - (t[0] - a[0]) * BALANCE.heel;
    x0 = Math.min(x0, heel, t[0]); x1 = Math.max(x1, heel, t[0]);
  }
  return x0 <= x1 ? [x0, x1] : null;
}

export function bendsOf(pose0, { held = true, body = null } = {}) {
  const pose = held ? limitPose(pose0, body) : pose0, out = {};
  for (const s of ['F', 'B']) {
    const arm = pose[`arm${s}`] ?? [0, 0], leg = pose[`leg${s}`] ?? [0, 0, 90];
    out[`elbow${s}`] = (arm[1] ?? 0) - arm[0];
    out[`knee${s}`] = leg[0] - (leg[1] ?? 0);
    out[`ankle${s}`] = (leg[2] ?? 90) - (leg[1] ?? 0);
  }
  return out;
}

const BAL_DEG = Math.PI / 180;
const balDir = (a) => [Math.sin(a * BAL_DEG), -Math.cos(a * BAL_DEG)];
const balAngle = (v) => Math.atan2(v[0], -v[1]) / BAL_DEG;
const balClamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
/** a foot within `down` mm of the floor (a foot down, BALANCE.contact) is planted, past `up` free; the weight held `margin` mm inside the base, a kick's
 * trunk leaning as far as `lean` degrees against it first; a planted leg reaches no further than `reach` of its length,
 * or than its key has it if that is straighter (never locked straight by the plant: a knee a little soft) */
export const PLANT = Object.freeze({ down: BALANCE.contact, up: 120, margin: 40, lean: 25, reach: 0.97, step: Object.freeze([20, 0.25]), lift: 60 });

// a leg reaching from the hips P to a sole whose toe is at x and whose lowest point is at `floor` (where it stood at
// rest), its foot at angle a (two bones, the knee forward): → [thigh, shin, foot], the pelvis drop it needs to reach (0 when it does)
function reachLeg(body, P, x, floor, a0, key) {
  const L1 = body.thigh, L2 = body.shin + body.ankle;
  // (as straight as the key asks, or PLANT.reach, whichever is straighter: never locked)
  const asked = Math.sqrt(L1 * L1 + L2 * L2 + 2 * L1 * L2 * Math.cos((key[0] - key[1]) * BAL_DEG)) / (L1 + L2);
  const most = Math.max(PLANT.reach, asked) + 1e-9;
  let a = a0, out = null;
  for (let pass = 0; pass < 12; pass++) {
    const v = balDir(a).map((c) => c * body.foot);
    const A = [x - v[0], floor + (v[1] < 0 ? -v[1] : 0)];
    const d = [A[0] - P[0], A[1] - P[1]], far = Math.hypot(d[0], d[1]), reach = (L1 + L2) * most;
    const drop = far > reach && Math.abs(d[0]) < reach ? (P[1] - A[1]) - Math.sqrt(reach * reach - d[0] * d[0]) : 0;
    const dist = balClamp(far, Math.abs(L1 - L2) + 1, reach);
    const hipAt = Math.acos(balClamp((L1 * L1 + dist * dist - L2 * L2) / (2 * L1 * dist), -1, 1)) / BAL_DEG;
    const thigh = balAngle(d) + hipAt;
    const K = [P[0] + Math.sin(thigh * BAL_DEG) * L1, P[1] - Math.cos(thigh * BAL_DEG) * L1];
    const shin = balAngle([A[0] - K[0], A[1] - K[1]]);
    out = [[thigh, shin, a], drop];
    // (an ankle held within its range: the foot laid again from the toe and the leg solved again, till it holds)
    const held = shin + balClamp(a - shin, RIG_LIMITS.ankle[0], RIG_LIMITS.ankle[1]);
    if (Math.abs(held - a) < 1e-9) break;
    a = held;
  }
  return out;
}

/** the feet (F, B) down at rest that none of `keys` lifts past PLANT.up: a move's planted feet, held all through it */
export function downFeet(body, rest, keys) {
  if (!rest || rest.air || rest.lie || rest.pitch) return [];
  const JR = rigJoints(body, rest);
  return ['F', 'B'].filter((s) => Math.min(JR[`ankle${s}`][1], JR[`toe${s}`][1]) <= PLANT.down && keys.every((k) => {
    if (!k || k.air || k.lie || k.pitch) return true;
    const J = rigJoints(body, k);
    return Math.min(J[`ankle${s}`][1], J[`toe${s}`][1]) <= PLANT.up;
  }));
}

export function plantPose(body, pose, rest, { free = [], lean = false, down = [], step = null } = {}) {
  if (!pose || !rest || pose.air || pose.lie || pose.pitch || rest.air || rest.lie || rest.pitch) return pose;
  const JR = rigJoints(body, rest), J = rigJoints(body, pose), lim = limitPose(pose, body);
  const hold = {};
  for (const s of ['F', 'B']) {
    const downAtRest = Math.min(JR[`ankle${s}`][1], JR[`toe${s}`][1]) <= PLANT.down;
    const h = Math.min(J[`ankle${s}`][1], J[`toe${s}`][1]);
    hold[s] = !downAtRest || free.includes(s) ? 0 : down.includes(s) ? 1 : balClamp((PLANT.up - h) / (PLANT.up - PLANT.down), 0, 1);
  }
  if (!hold.F && !hold.B) return pose;
  const hip0 = pose.hip ?? [0, 0];
  // (the hips where the pose has them, over the floor its lowest foot stands on)
  const P = [J.pelvis[0], J.pelvis[1]];
  let trunk = { torso: pose.torso, head: pose.head };
  const lay = (P) => {
    const out = { ...pose, ...(trunk.torso !== undefined ? trunk : {}) };
    let drop = 0;
    for (const s of ['F', 'B']) {
      if (!hold[s]) continue;
      const raw = lim[`leg${s}`] ?? [0, 0, 90];
      // (a foot stepping is lifted over the highest sole standing at rest: the body stands on its lowest point, so a foot
      // lifted less than another foot's rest hovers would be stood on, and slide)
      const [dx, lift] = step?.[s] ?? [0, 0], sole = (k) => Math.min(JR[`ankle${k}`][1], JR[`toe${k}`][1]);
      const floor = lift > 0 ? Math.max(...['F', 'B'].filter((k) => sole(k) <= PLANT.down).map(sole)) + lift : sole(s);
      const [ik, d] = reachLeg(body, P, JR[`toe${s}`][0] + dx, floor, raw[2] ?? 90, raw);
      if (hold[s] >= 0.5) drop = Math.max(drop, d);
      out[`leg${s}`] = hold[s] >= 1 ? ik : ik.map((v, i) => (raw[i] ?? 90) + (v - (raw[i] ?? 90)) * hold[s]);
    }
    return { out, drop };
  };
  let { out, drop } = lay(P);
  if (drop > 0) { P[1] -= drop; ({ out } = lay(P)); }
  // the weight over the feet still down
  for (let pass = 0; pass < 3; pass++) {
    const Jp = rigJoints(body, out), com = centreOfMass(body, Jp);
    let x0 = Infinity, x1 = -Infinity;
    for (const s of ['F', 'B']) {
      // (a foot on the floor, held or not: a kicking foot not yet off it bears weight too, a foot stepping does not)
      if (Math.min(Jp[`ankle${s}`][1], Jp[`toe${s}`][1]) > BALANCE.contact) continue;
      const a = Jp[`ankle${s}`], t = Jp[`toe${s}`], heel = a[0] - (t[0] - a[0]) * BALANCE.heel;
      x0 = Math.min(x0, heel, t[0]); x1 = Math.max(x1, heel, t[0]);
    }
    if (!(x0 < x1)) break;
    const m = Math.min(PLANT.margin, (x1 - x0) / 4);
    let by = com[0] < x0 + m ? x0 + m - com[0] : com[0] > x1 - m ? x1 - m - com[0] : 0;
    if (Math.abs(by) < 0.5) break;
    if (lean) {
      // (a kick's reach is its leg's: the trunk leans against it first, as far as PLANT.lean, the head kept level; only
      // against it, never toward: a weight behind the standing foot, a rear-leg kick's on its front foot, is the hips' to
      // carry over it, the trunk still leaning back from the leg)
      const t0 = out.torso ?? 0, h0 = out.head ?? t0, kick = free.find((s) => !hold[s]);
      const away = kick ? -Math.sign(Jp[`toe${kick}`][0] - Jp.pelvis[0]) || -1 : 0;
      const per = centreOfMass(body, rigJoints(body, { ...out, torso: t0 + 1, head: h0 + 1 }))[0] - com[0];
      const room = PLANT.lean - Math.abs(t0 - (pose.torso ?? 0));
      if (Math.abs(per) > 1e-6 && room > 0 && Math.sign(by / per) !== -away) {
        const turn = balClamp(by / per, -room, room);
        trunk = { torso: t0 + turn, head: h0 + turn * 0.5 };
        out = { ...out, ...trunk };
        by -= turn * per;
        if (Math.abs(by) < 0.5) continue;
      }
    }
    P[0] += by;
    ({ out, drop } = lay(P));
    if (drop > 0) { P[1] -= drop; ({ out } = lay(P)); }
  }
  out.hip = [hip0[0] + (P[0] - J.pelvis[0]), hip0[1]];
  return out;
}

/**
 * A move's STEP: when standing its strike on the feet where they stood would pull the hips back off where the key drives
 * them (more than PLANT.step[0] mm), a foot steps instead, as far as that (no further than PLANT.step[1] of the height):
 * the front foot when both stand (a lunge: lifted on a low arc while it moves, the rear foot bearing the weight), the one
 * standing foot when the other kicks (the slide-up: nothing else bears the weight, so it slides in under the drive).
 * → { side, dx, slide? } | null. The compiler moves the foot there over the startup, holds it through contact and brings
 * it home over the end of recovery (stepAt), so a long strike still reaches as it was keyed.
 */
export function stepOf(body, rest, strike, plant = {}) {
  if (!strike || strike.air || strike.lie || strike.pitch) return null;
  const support = (plant.down ?? []).filter((s) => !(plant.free ?? []).includes(s));
  if (!support.length) return null;
  const p = plantPose(body, strike, rest, plant);
  const back = (strike.hip?.[0] ?? 0) - (p.hip?.[0] ?? 0);
  if (!(back > PLANT.step[0])) return null;
  // (one foot standing, the other kicking: nothing else bears the weight while it moves, so it slides, the slide-up a
  // kick drives in on; both standing, the front one is lifted and set down ahead, a lunge)
  const slide = support.length === 1 && (plant.free ?? []).length > 0;
  return { side: support.includes('F') ? 'F' : support[0], dx: Math.min(back, body.height * PLANT.step[1]), ...(slide ? { slide: true } : {}) };
}

/** where a step is on frame f of a move (its startup, its last active frame, its total): → { <side>: [dx, lift] } */
export function stepAt(step, f, { startup, lastActive, total }) {
  if (!step) return null;
  const ease = (t) => t * t * (3 - 2 * t);
  let w;
  if (f < startup) w = ease(f / startup);
  else if (f <= lastActive) w = 1;
  else { const k = (f - lastActive) / Math.max(1, total - lastActive); w = k < 0.5 ? 1 : ease(1 - (k - 0.5) / 0.5); }
  const moving = f < startup || (f > lastActive && w < 1);
  const lift = moving && !step.slide ? Math.min(PLANT.lift, step.dx * 0.25) * Math.sin(Math.PI * w) : 0;
  return { [step.side]: [step.dx * w, lift] };
}

const r1 = (v) => Math.round(v * 10) / 10;
export function poseBalance(body, pose) {
  const J = rigJoints(body, pose), com = centreOfMass(body, J), grounded = !pose.air && !pose.lie;
  const base = grounded ? baseOf(body, J) : null;
  const margin = base ? Math.min(com[0] - base[0], base[1] - com[0]) : null;
  // (`off`: the bends the key asks for past their range, which the rig holds: the body never shows them, the key says them)
  const bends = bendsOf(pose, { body }), off = [];
  for (const [k, v] of Object.entries(bendsOf(pose, { held: false, body }))) { const [lo, hi] = ANATOMY[k.slice(0, -1)]; if (v < lo - 1e-6 || v > hi + 1e-6) off.push(k); }
  return { com: com.map(r1), ...(base ? { base: base.map(r1) } : {}), ...(margin !== null ? { margin: r1(margin) } : {}), bends: Object.fromEntries(Object.entries(bends).map(([k, v]) => [k, r1(v)])), off, grounded };
}

/** a compiled move (versus-compile.js: its frames' poses, its startup) read frame by frame */
export function moveBalance(body, move) {
  const frames = move.frames.slice(1).map((f) => poseBalance(body, f.pose));
  const loadAt = Math.max(1, Math.round((move.startup - 1) * 0.6)), strikeAt = move.startup;
  const at = (f) => frames[Math.max(0, Math.min(frames.length - 1, f - 1))];
  const worst = { margin: Math.min(...frames.map((f) => f.margin ?? Infinity)), off: [...new Set(frames.flatMap((f) => f.off))] };
  return { frames, load: loadAt, strike: strikeAt, transfer: r1(at(strikeAt).com[0] - at(loadAt).com[0]), worst: { ...worst, margin: Number.isFinite(worst.margin) ? worst.margin : null } };
}

