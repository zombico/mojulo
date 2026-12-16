/**
 * figure-posing — a small, analytic posing LANGUAGE that compiles intent into the
 * raw `dof` object that figure-vajra's `articulate()` already consumes.
 *
 * This adds NO new kinematics: it is a front door over the engine. You say what
 * you mean in body-relative cardinal directions ("aim the left arm forward, bend
 * the elbow half, twist the spine left") and it resolves to the signed joint
 * angles `articulate()` expects — which still owns every rotation and the LIMITS
 * clamp. So a pose authored here can never break the form, and raw `dof` still
 * works for fine control.
 *
 * Frame: BODY-relative and view-independent. The figure faces +y; +z is up; +x is
 * the figure's RIGHT. (Camera-relative directions are a deliberate non-goal here —
 * keeping posing independent of the camera; that's a later tier.)
 *
 *   resolvePose(spec)  ─▶  dof  ─▶  articulate()  ─▶  posed armature
 *
 * Tier 1 vocabulary:
 *   - aim a limb along a direction:  { armL:'forward', legR:['back','outward'] }
 *   - bend a hinge (word or degrees): { elbowL:'half', kneeR:90 }
 *   - bend the spine with words:      { spine:{ curl:.3, sideBend:['right',.4], twist:['left',.5] } }
 */
import { basePositions } from './figure-vajra.js';
import { dragCyclic } from '../../motion/easing.js';
import { SM } from '../../util/math-scope.js';

const DEG = 180 / Math.PI;
const v = (x, y, z) => ({ x, y, z });
const sub = (a, b) => v(a.x - b.x, a.y - b.y, a.z - b.z);
const norm = (a) => { const l = SM.hypot(a.x, a.y, a.z) || 1; return v(a.x / l, a.y / l, a.z / l); };
const wrap = (a) => { let r = (a + Math.PI) % (2 * Math.PI); if (r < 0) r += 2 * Math.PI; return r - Math.PI; };

// ── body-frame cardinal directions ───────────────────────────────────────────
// (+y forward / +z up / +x = figure's right). `outward`/`inward` are limb-relative
// (away from / toward the midline) and resolve per side.
const DIRS = { up: v(0, 0, 1), down: v(0, 0, -1), forward: v(0, 1, 0), back: v(0, -1, 0), right: v(1, 0, 0), left: v(-1, 0, 0) };

/**
 * Resolve a direction spec → a unit vector in the body frame.
 * @param {string|string[]|{x,y,z}} d  a cardinal name, a {x,y,z}, or a list of
 *   names summed then normalised (e.g. ['forward','up'] = a 45° diagonal).
 * @param {number} side  -1 for a left limb, +1 for a right limb (for inward/outward)
 */
export function resolveDir(d, side = 0) {
  if (d == null) return null;
  if (Array.isArray(d)) {
    let s = v(0, 0, 0);
    for (const n of d) { const u = resolveDir(n, side); s = v(s.x + u.x, s.y + u.y, s.z + u.z); }
    return norm(s);
  }
  if (typeof d === 'object') return norm(d);
  if (d === 'outward') return side < 0 ? DIRS.left : DIRS.right;
  if (d === 'inward') return side < 0 ? DIRS.right : DIRS.left;
  const u = DIRS[d];
  if (!u) throw new Error(`figure-posing: unknown direction '${d}'`);
  return u;
}

// Rest-pose bone unit vectors (pivot → child) from the base armature. These are
// what each swivel joint rotates; aiming = the rotation that points them at a goal.
function restDirections(base) {
  return {
    shL: norm(sub(base.elbowL, base.shoulderL)), shR: norm(sub(base.elbowR, base.shoulderR)),
    hipL: norm(sub(base.kneeL, base.hipL)), hipR: norm(sub(base.kneeR, base.hipR)),
    neck: norm(sub(base.headBase, base.neckHub)), // neck column
    head: norm(sub(base.headTop, base.headBase)), // skull on the atlas
  };
}
const B = basePositions();
const REST = restDirections(B);

/**
 * Analytic 2-DOF swivel solve. `articulate`'s swivelSub applies yaw (about world-y)
 * THEN pitch (about world-x) to a joint's subtree; this finds the (yaw,pitch), in
 * degrees, that points the rest bone `r0` along target `t`. Returns the lower-
 * magnitude of the two valid yaw branches (the natural, least-rotation solution).
 * Out-of-cone targets are NOT clamped here — `articulate` clamps to LIMITS, so the
 * arm simply aims as far toward the goal as the form allows.
 */
export function aimSwivel(r0, t) {
  r0 = norm(r0); t = norm(t);
  const R = SM.hypot(r0.x, r0.z);
  const psi = SM.atan2(r0.z, r0.x);
  const cx = R > 1e-9 ? Math.max(-1, Math.min(1, t.x / R)) : 1;   // bone.x is set by yaw alone
  const base = SM.acos(cx);
  let best = null;
  for (const yawRaw of [psi + base, psi - base]) {
    const yaw = wrap(yawRaw);
    const c1 = SM.cos(yaw), s1 = SM.sin(yaw);
    const az = -r0.x * s1 + r0.z * c1;                              // bone.z after the yaw
    // pitch (EW) rotates the bone's (y,z) onto the target's; if either is ~0 the
    // bone already lies on the x-axis and pitch is a no-op (avoid atan2(0,0)).
    const srcYZ = SM.hypot(r0.y, az), tgtYZ = SM.hypot(t.y, t.z);
    const pitch = (srcYZ < 1e-6 || tgtYZ < 1e-6) ? 0 : wrap(SM.atan2(t.z, t.y) - SM.atan2(az, r0.y));
    const mag = SM.hypot(yaw, pitch);
    if (!best || mag < best.mag) best = { yaw: yaw * DEG, pitch: pitch * DEG, mag };
  }
  return { yaw: best.yaw, pitch: best.pitch };
}

// ── hinges (elbow / knee): a word or a number of degrees ─────────────────────
export const BEND_WORDS = Object.freeze({ straight: 0, slight: 25, half: 75, bent: 110, full: 145 });
function bendAmount(a) {
  if (typeof a === 'number') return a;
  const d = BEND_WORDS[a];
  if (d == null) throw new Error(`figure-posing: unknown bend '${a}' (use ${Object.keys(BEND_WORDS).join('/')} or degrees)`);
  return d;
}

// ── spine: friendly words → { sagittal, lateral, axial } drives ∈ [-1,1] ─────
// curl = flex forward (+sagittal); arch = extend back (−sagittal); sideBend toward
// a side; twist toward a side (twist 'left' turns the chest to the figure's left).
function resolveSpine(s) {
  const out = { sagittal: 0, lateral: 0, axial: 0 };
  if (s.sagittal != null || s.lateral != null || s.axial != null) {  // raw passthrough
    return { sagittal: s.sagittal || 0, lateral: s.lateral || 0, axial: s.axial || 0 };
  }
  if (s.curl != null) out.sagittal += s.curl;
  if (s.arch != null) out.sagittal -= s.arch;
  if (s.lean) { const [dir, amt] = s.lean; out.sagittal += (dir === 'forward' ? amt : -amt); }
  if (s.sideBend) { const [dir, amt] = s.sideBend; out.lateral += (dir === 'right' ? amt : -amt); }
  if (s.twist) { const [dir, amt] = s.twist; out.axial += (dir === 'left' ? amt : -amt); }
  return out;
}

const LIMB_TO_DOF = { armL: ['shL', -1], armR: ['shR', 1], legL: ['hipL', -1], legR: ['hipR', 1] };
const HINGES = ['elbowL', 'elbowR', 'kneeL', 'kneeR'];

// Raw-dof passthrough: the engine's OWN channels flow straight through resolvePose,
// so a spec can mix friendly words with exact dof — and the same raw dof the
// create_figure `pose` field (and the gait) emit is valid verbatim as a keyframe.
// One vocabulary across the pose field, keyframes, and the gait.
const RAW_SWIVELS = ['shL', 'shR', 'hipL', 'hipR'];
const isAngles = (o) => o != null && typeof o === 'object' && ('yaw' in o || 'pitch' in o || 'roll' in o || 'turn' in o);
/** Does the spec AIM the head or the neck (a direction, not the engine's raw angles)? The cervical chain shares an aim
 * down the neck (figure-vajra.js CERVICAL_CAP); raw angles are each joint's own channel, for a solver that splits them. */
export const aimsHead = (spec) => (spec.head != null && !isAngles(spec.head)) || (spec.neck != null && !isAngles(spec.neck));
// `glance`: a look aside — the neck/head TURN (figure-vajra applyHeadTurn), split as the cervical spine shares
// it: the atlas (C1–C2) carries most of a turn. Words are a full glance; degrees are + to the left.
const GLANCE_WORDS = { left: 60, right: -60, ahead: 0 };
const GLANCE_NECK = 0.4;

/**
 * Compile a pose intent spec into the raw `dof` for `articulate()`.
 * @param {object} spec
 *   armL/armR/legL/legR : a direction to AIM the limb (string | string[] | {x,y,z})
 *   elbowL/elbowR/kneeL/kneeR : a hinge bend (word or degrees)
 *   head : a direction to aim the head (nod forward/back, tilt left/right), or raw { yaw, pitch, turn }
 *   glance : 'left' | 'right' | 'ahead' | degrees (+ left) — the neck/head turn, split 40/60
 *   spine : { curl, arch, lean:[dir,amt], sideBend:[dir,amt], twist:[dir,amt] }
 *           (or raw { sagittal, lateral, axial })
 * @param {object|null} base complete rest joint map, in the same body frame as articulate
 * @returns {object} dof — pass straight to articulate()/buildPosedFigure/renderFigure
 */
export function resolvePose(spec = {}, base = null) {
  const rest = base == null ? REST : restDirections(base);
  const dof = {};
  for (const [limb, [dofKey, side]] of Object.entries(LIMB_TO_DOF)) {
    if (spec[limb] != null) dof[dofKey] = aimSwivel(rest[dofKey], resolveDir(spec[limb], side));
  }
  // neck/head: a direction to AIM (friendly), or raw { yaw, pitch } angles passed through.
  if (spec.neck != null) dof.neck = isAngles(spec.neck) ? { ...spec.neck } : aimSwivel(rest.neck, resolveDir(spec.neck, 0));
  if (spec.head != null) dof.head = isAngles(spec.head) ? { ...spec.head } : aimSwivel(rest.head, resolveDir(spec.head, 0));
  if (spec.glance != null) {
    const deg = typeof spec.glance === 'number' ? spec.glance : GLANCE_WORDS[spec.glance];
    if (!Number.isFinite(deg)) throw new Error(`figure-posing: glance is ${Object.keys(GLANCE_WORDS).join(' / ')} or degrees (+ left), got ${JSON.stringify(spec.glance)}`);
    if (deg) {
      dof.neck = { ...dof.neck, turn: (dof.neck?.turn || 0) + deg * GLANCE_NECK };
      dof.head = { ...dof.head, turn: (dof.head?.turn || 0) + deg * (1 - GLANCE_NECK) };
    }
  }
  // raw shoulder/hip swivels ({ yaw, pitch, roll }) flow straight through.
  for (const k of RAW_SWIVELS) if (isAngles(spec[k])) dof[k] = { ...spec[k] };
  for (const h of HINGES) if (spec[h] != null) dof[h] = bendAmount(spec[h]);
  if (spec.spine) dof.spine = resolveSpine(spec.spine);
  if (spec.pelvis != null) dof.pelvis = spec.pelvis;          // transverse pelvic rotation (deg; + = right hip forward)
  if (spec.hinge != null) dof.hinge = spec.hinge;             // sagittal pelvic tilt / hip hinge (deg; + = trunk hinges forward over the hips)
  if (spec.waist != null) dof.bend = -spec.waist;            // the core bent at the waist (deg; + = the chest forward over the navel; absent ⇒ none)
  else if (Number.isFinite(spec.bend)) dof.bend = spec.bend; // (the raw bend flows through, as the raw spine and swivels do: a pose resolved once and posed again keeps its waist)
  if (spec.unbound != null) dof.unbound = spec.unbound;       // the ranges × this, the hinges free to bend back (figure-vajra.js UNBOUND: a skeleton's)
  if (spec.shoulders != null) dof.shoulders = spec.shoulders; // transverse shoulder-girdle rotation (deg; + = right shoulder forward)
  for (const k of ['wristL', 'wristR']) if (spec[k] != null) dof[k] = spec[k];   // wrist { flex, deviation } (the hand's ankle)
  for (const k of ['fingersL', 'fingersR']) if (spec[k] != null) dof[k] = spec[k]; // knuckle curl (the hand's toe)
  if (spec.squash != null) dof.squash = spec.squash;   // volume-preserving deform (1 = neutral)
  if (spec.weight != null) dof.weight = spec.weight;   // −1 over left foot … +1 over right (0 = centred)
  if (spec.support != null) dof.support = spec.support; // 'both' | 'L' | 'R' | 'none' (airborne)
  if (spec.lift != null) dof.lift = spec.lift;          // root lift off the ground (STAND units; 0 = grounded)
  if (spec.crouch != null) dof.crouch = spec.crouch;    // 0 = stand … 1 = deep squat (pelvis drop, feet planted)
  if (spec.kneeOut != null) dof.kneeOut = spec.kneeOut; // squat knee tracking: + out (Russian), − together
  return dof;
}

// ── keyframe motion ──────────────────────────────────────────────────────────
const smooth = (x) => { const t = Math.max(0, Math.min(1, x)); return t * t * (3 - 2 * t); };

// Weighted blend of dof objects: numbers and nested {yaw,pitch,…} are summed by
// weight (an absent key counts as its neutral 0), then divided by the total weight.
function blendDof(items) {
  const acc = {};
  const str = {};       // non-numeric channels (e.g. support) — last weighted one wins
  let W = 0;
  for (const [pose, w] of items) {
    if (w <= 0) continue;
    W += w;
    for (const [k, val] of Object.entries(pose)) {
      if (typeof val === 'string') { str[k] = val; continue; }
      if (typeof val === 'number') acc[k] = (acc[k] || 0) + val * w;
      else { acc[k] = acc[k] || {}; for (const [sk, sv] of Object.entries(val)) acc[k][sk] = (acc[k][sk] || 0) + sv * w; }
    }
  }
  if (W <= 0) return {};
  const out = { ...str };
  for (const [k, val] of Object.entries(acc)) {
    if (typeof val === 'number') out[k] = val / W;
    else { out[k] = {}; for (const [sk, sv] of Object.entries(val)) out[k][sk] = sv / W; }
  }
  return out;
}

/**
 * Build a `phase → dof` motion from a list of keyposes — pass it straight to
 * renderFigureFrames as `manifest.motion`. Each keypose is a posing spec
 * (resolvePose), so a whole animation is authored in words. The motion eases
 * (smoothstep) between consecutive keyposes; `loop` (default) returns to the first
 * so it tiles seamlessly for a GIF.
 * @param {Array<object>} keyposes  posing specs, in order
 * @param {{loop?: boolean}} [opts]
 * @returns {(phase:number)=>object}  phase ∈ [0,1) → dof
 */
export function keyframeMotion(keyposes, { loop = true, beats = null } = {}) {
  const poses = keyposes.map((k) => resolvePose(k));
  const n = poses.length;
  const segs = loop ? n : Math.max(1, n - 1);
  // `beats`: each segment's share of the loop (any positive numbers, normalized), so a bow can take longer coming up
  // than going down. Absent (or not one positive number per segment) ⇒ even segments, as always.
  const timed = Array.isArray(beats) && beats.length === segs && beats.every((b) => Number.isFinite(b) && b > 0);
  const edges = timed ? beats.reduce((acc, b) => [...acc, acc[acc.length - 1] + b], [0]).map((e, _, all) => e / all[all.length - 1]) : null;
  return (phase) => {
    if (n <= 1) return poses[0] || {};
    if (timed) {
      const u = ((phase % 1) + 1) % 1;
      let i = 0; while (i < segs - 1 && u >= edges[i + 1]) i++;
      const t = smooth((u - edges[i]) / (edges[i + 1] - edges[i]));
      return blendDof([[poses[i], 1 - t], [poses[(i + 1) % n], t]]);
    }
    const x = (((phase % 1) + 1) % 1) * segs;
    const i = Math.min(segs - 1, Math.floor(x));
    const t = smooth(x - i);
    return blendDof([[poses[i], 1 - t], [poses[(i + 1) % n], t]]);
  };
}

// ── gait: a formalized, parameterized walk cycle ─────────────────────────────
// A gait is a per-leg PHASE MACHINE, not a pose. It returns the same `phase → dof`
// contract keyframeMotion does, and it drives the figure's GROUND/BALANCE primitives:
// each frame both feet anchor the balance solve (support 'both') and a `weight` dial
// lists the body gently toward the bearing leg, so buildPosedFigure's groundBalance
// keeps the centre of mass over a stable base. The swing foot still lifts (its knee
// bends in FK) and groundBalance holds it — a balanced walk, NOT a side-to-side lurch.
//
// (Committing the COM fully onto one foot via single-foot support — `feet:['L']` —
// over-shifts the trunk and warps the basic stance; the balanced both-feet solve with
// a gentle weight bias reads as natural walking weight-shift without the waddle.)
//
// The legs swing in the sagittal plane (hip pitch + knee bend); the planted foot
// glides backward (the treadmill) as the hip extends, the swing foot lifts via the
// knee to clear the floor. The cycle stays in place (a seamless GIF loop); stride
// scales the swing, it does not translate the root. See
// lite-template/integration/0615/figure-walk.plan.md.
const TAU_G = 2 * Math.PI;
const smoothG = (t) => { const x = Math.max(0, Math.min(1, t)); return x * x * (3 - 2 * x); };   // smoothstep 0 … 1
const mag3 = (a) => SM.hypot(a.x, a.y, a.z);
// thigh + shin (STAND units). `strideLength` and `cross` are absolute GROUND distances, so
// the hip angle that achieves them depends on how long the leg actually is: a cast
// (figure-cast.js) changes that, and passing the canonical length for a long-legged figure
// would make it mince. Every gait reads it off the base it is built for.
const legLenOf = (base) => mag3(sub(base.kneeL, base.hipL)) + mag3(sub(base.ankleL, base.kneeL));
const LEG_LEN = legLenOf(B);

// FROZEN: what a dial a stored walk leaves out resolves to (recipes minted before WALK_MINT rely on these bytes).
// New walks take WALK_MINT, below; tune that.
export const WALK_DEFAULTS = {
  strideLength: 0.33,    // fore/aft foot travel (STAND units) → hip swing amplitude (a planted
                         //   step: longer strides force the pelvis to vault deep into a crouch)
  cross: 0,              // lateral crossover: each stepping foot swings toward/over the midline as it
                         //   plants forward (STAND units of medial reach). 0 = normal hip-width sagittal
                         //   walk; ≈0.10 lands the foot ON the centerline (a tightrope line); >0.10
                         //   crosses it PAST the midline (catwalk crossover — the legs scissor and a
                         //   little superposition at the hips is expected). Drives hip ADDUCTION (yaw).
  stepFlare: 1.0,        // CROSSOVER CLEARANCE — circumduction so the swinging back foot maneuvers
                         //   AROUND the planted ankle instead of cutting through it. Ratio of the
                         //   swing-phase hip ABDUCTION (flare the hip out) to the crossover amplitude:
                         //   the leg flares wide mid-swing (clearing the stance ankle), then adducts
                         //   back in to cross-plant. 0 = no flare (feet collide on a hard crossover).
                         //   Scales WITH cross, so a plain walk (cross 0) is untouched.
  stepRoll: 14,          // companion to stepFlare: hip EXTERNAL rotation (deg) on the swing leg at
                         //   mid-swing — rolls the bent knee / foot outward so it arcs around the
                         //   stance ankle (the natural look of stepping around). Gated by cross too.
  stanceKnee: 10,        // base knee bend, degrees
  swingLift: 46,         // swing-leg knee-bend amplitude (step clearance), degrees
  armSwing: 22,          // shoulder counter-swing, degrees
  elbowBase: 16,         // base elbow bend, degrees
  elbowSwing: 14,        // elbow-bend swing amplitude, degrees
  hipSway: 0.05,         // lateral spine sway (spine-drive units) — now just a small thoracic
                         //   counter-list for life; the BALANCE/weight-shift is mechanical (the
                         //   vault carries the COM over the planted foot), not faked by this dial
  pelvisRot: 5,          // transverse PELVIC rotation amplitude (deg) — the swing-side hip leads
                         //   forward each step (a determinant of natural gait: lengthens the stride,
                         //   smooths the COM). Subtle by default; this is the base-walk hip motion.
                         //   0 = a rigid pelvis.
  shoulderRot: 5,        // transverse SHOULDER-GIRDLE rotation amplitude (deg) — the upper mirror of
                         //   pelvisRot: the shoulder line CONTRA-rotates against the hip line (when a
                         //   hip leads, the opposite shoulder leads), the natural contralateral
                         //   coordination that the arm swing rides on. 0 = a rigid girdle.
  spineTwist: 0.12,      // axial thorax counter-rotation, spine-drive units (the mid-spine twist
                         //   gradient BETWEEN the counter-rotating pelvis + shoulder girdle; eased
                         //   down from 0.18 now that the girdle carries an explicit shoulder rotation)
  weightShift: 0.35,     // gentle COM list toward the bearing leg, 0..1 (0 = dead centre)
  headLevel: 7,          // head counter-yaw that holds the gaze level against the sway, degrees
  lean: 0,               // forward trunk lean / slouch (sagittal drive; + = rounded forward)
  headTilt: 0,           // forward head tilt (degrees; + = head juts forward & down, a slouch/'shaggy' read)
  vault: true,           // plant the stance foot on the floor + bob the pelvis (inverted pendulum);
                         //   false → the fixed-height both-feet balance (feet float slightly fore/aft)
  ankleRoll: 8,          // ankle range across the step: dorsiflex at heel-strike → plantarflex at toe-off (deg)
  toeRoll: 22,           // toes (MTP) dorsiflex as the foot rolls over the ball at toe-off (deg)
  handCurl: 16,          // relaxed finger curl held through the walk (deg) — the hands read as soft,
                         //   living hands, not flat rigid paddles (the hand's analog of a natural foot)
  wristGive: 6,          // the wrist passively FLEXES with the arm swing (deg) — the hand trails the
                         //   forearm instead of being welded stiff to it (0 = a rigid wrist)
  cadence: 1,            // strides per loop (timing only; the walk stays in place)
};

/**
 * Build a parameterized walk cycle: `phase → dof` (pass straight to
 * renderFigureFrames as `manifest.motion`, or wrap in `performance()` for lag/idle).
 * @param {Partial<typeof WALK_DEFAULTS>} [params]
 * @returns {(phase:number)=>object} phase ∈ [0,1) → dof (incl. support/weight)
 */
export function gait(params = {}, base = null) {
  const p = { ...WALK_DEFAULTS, ...params };
  const LEG = base ? legLenOf(base) : LEG_LEN;
  const theta = SM.asin(Math.max(-1, Math.min(1, p.strideLength / (2 * LEG)))) * DEG;   // hip swing amplitude
  // crossover adduction amplitude: the medial reach `cross` is a horizontal foot travel, so the
  // hip yaw that achieves it is asin(cross / legLen) — same units→angle solve as the stride pitch.
  // The leg's rest hip-to-foot is ~one leg length below the socket, so this lands the foot `cross`
  // STAND units toward the midline at the peak of its forward stance (cone-clamped with the pitch
  // by articulate's 62° hip limit, so an extreme catwalk stays inside the joint's range).
  const phi = SM.asin(Math.max(0, Math.min(1, p.cross / LEG))) * DEG;   // hip adduction amplitude
  const flareAmp = phi * p.stepFlare;       // swing-phase abduction, scaled to the crossover (0 → off)
  // STEP WIDTH (a mint dial; absent ⇒ the feet track straight under the hip joints, the frozen walk): the gap between
  // the two feet's lines, side to side. People walk with their feet much closer than their hip joints (a few cm apart);
  // each thigh adducts by a constant angle that sets its foot `(hipSpan − stepWidth) / 2` in from the hip line.
  // HEEL RISE (a mint dial, degrees; absent ⇒ the planted foot stays flat until it lifts, the frozen walk): through
  // late stance the heel peels off and the foot rolls onto its toes, the ankle plantarflexing up to this angle at
  // toe-off. The ankle then stands off the floor (the toe the pivot), so the leg reaches the floor from higher: the
  // pelvis drops less at double support (a smaller bounce) and the knee bends where the hip would have extended.
  // TOE_REACH / ANKLE_UP: the ankle joint's place over the toe contact (STAND), forward and up.
  const rise = Number.isFinite(p.heelRise) && p.heelRise > 0 ? p.heelRise : null;
  const TOE_REACH = 0.12, ANKLE_UP = 0.163;
  // the roll's share by phase for the left foot (stance ≈ [0, .5]): from mid-stance (.25) up to toe-off (.5), then
  // eased out over early swing as the foot leaves; the right foot half a cycle on
  const roll = (ph) => { const u = (((ph % 1) + 1) % 1); return u < 0.25 ? 0 : u < 0.5 ? smoothG((u - 0.25) / 0.25) : u < 0.7 ? 1 - smoothG((u - 0.5) / 0.2) : 0; };
  const heelUp = (a) => { const r = a / DEG; return Math.max(0, TOE_REACH * SM.sin(r) + ANKLE_UP * (SM.cos(r) - 1)); };
  const span = Math.abs((base || B).hipL.x - (base || B).hipR.x);
  const narrow = Number.isFinite(p.stepWidth) ? SM.asin(Math.max(-1, Math.min(1, (span - p.stepWidth) / 2 / LEG))) * DEG : null;
  const rollAmp = phi > 0 ? p.stepRoll : 0; // swing-phase external rotation, gated on crossing
  const swing = (ph) => Math.max(0, SM.sin(TAU_G * ph));     // a one-sided lift over the leg's swing half
  // plantedness: 1 through a foot's stance half, dipping smoothly to 0 mid-swing (so the
  // swing foot lifts and the stance↔stance handoff through double support never snaps).
  const planted = (ph) => { const u = (((ph % 1) + 1) % 1); return 1 - (u >= 0.5 ? 0.5 * (1 - SM.cos(TAU_G * (u - 0.5) / 0.5)) : 0); };
  const cycle = (rawPhase) => {
    const phase = ((((rawPhase || 0) * p.cadence) % 1) + 1) % 1;
    const cyc = SM.cos(TAU_G * phase);                       // +1 = left leg fully forward
    const sway = SM.sin(TAU_G * (phase - 0.5));              // lists toward the bearing leg
    // The shoulder girdle follows the trunk. Let the arm and then the
    // forearm reverse later, with the same phase shift on both sides.
    const arm = p.armLag ? SM.cos(TAU_G * (phase - p.armLag)) : cyc;
    const bend = p.armLag ? SM.cos(TAU_G * (phase - p.armLag * 1.5)) : null;
    // crossover: each leg adducts toward the midline in step with how FORWARD it is — so the
    // stepping foot scissors across as it plants front-and-centre, then opens back out to hip
    // width on its push-off half. Left adducts with −yaw, right with +yaw (toward centre).
    const crossL = -phi * (0.5 + 0.5 * cyc);                   // peak inward when left leg is forward (phase 0)
    const crossR = phi * (0.5 - 0.5 * cyc);                    // peak inward when right leg is forward (phase .5)
    // crossover CLEARANCE: while a leg SWINGS (its knee lifts), flare the hip OUT (abduction)
    // and externally rotate it so the foot arcs AROUND the planted ankle, then both relax to 0
    // as it plants (so the cross-plant lands clean). Left swings ≈.75, right ≈.25; abduction is
    // +yaw for the left leg, −yaw for the right (outward, away from the midline).
    const swL = swing(phase - 0.5), swR = swing(phase);       // each leg's swing window (knee-lift gate)
    const flareL = flareAmp * swL, flareR = -flareAmp * swR;
    const rollL = rollAmp * swL, rollR = -rollAmp * swR;       // external rotation (rolls the knee out)
    // Balance: both feet anchor the solve; weight lists gently toward the leg that is
    // bearing (vertical at mid-stance) — over the left near phase .25, the right near
    // .75 — bounded by weightShift so the COM never over-commits past the foot.
    const weight = -p.weightShift * SM.cos(TAU_G * (phase - 0.25));
    return {
      // legs: thigh swings (sagittal), knee bends — more on the swing leg to clear the floor.
      hipL: { pitch: theta * cyc, yaw: narrow === null ? crossL + flareL : crossL + flareL - narrow, roll: rollL },
      hipR: { pitch: -theta * cyc, yaw: narrow === null ? crossR + flareR : crossR + flareR + narrow, roll: rollR },
      kneeL: p.stanceKnee + p.swingLift * swing(phase - 0.5),
      kneeR: p.stanceKnee + p.swingLift * swing(phase),
      // ankle rolls dorsiflex (heel-strike) → plantarflex (toe-off); the toes (MTP) break
      // up over the ball at toe-off (late stance), then relax through swing.
      ankleL: rise === null ? p.ankleRoll * cyc : p.ankleRoll * cyc - rise * roll(phase),
      ankleR: rise === null ? -p.ankleRoll * cyc : -p.ankleRoll * cyc - rise * roll(phase - 0.5),
      toeL: p.toeRoll * Math.max(0, SM.sin(TAU_G * (phase - 0.25))),
      toeR: p.toeRoll * Math.max(0, SM.sin(TAU_G * (phase - 0.75))),
      // arms counter-swing (left arm forward with the right leg).
      // Optional shoulder abduction for clearance around a flared garment.
      shL: { pitch: -p.armSwing * arm, ...(p.armOut ? { yaw: p.armOut } : {}) },
      shR: { pitch: p.armSwing * arm, ...(p.armOut ? { yaw: -p.armOut } : {}) },
      elbowL: p.elbowBase + p.elbowSwing * (bend === null ? swing(phase) : .5 * (1 - bend)),
      elbowR: p.elbowBase + p.elbowSwing * (bend === null ? swing(phase - 0.5) : .5 * (1 + bend)),
      // hands: a relaxed finger curl, the wrist giving with the arm swing (the hand trails the
      // forearm, antiphase L/R) — the wrist's mirror of the foot's ankle/toe roll. No longer stiff.
      fingersL: p.handCurl, fingersR: p.handCurl,
      wristL: { flex: p.wristGive * SM.sin(TAU_G * (phase - (p.armLag || 0))) },
      wristR: { flex: -p.wristGive * SM.sin(TAU_G * (phase - (p.armLag || 0))) },
      // pelvis rotates in the transverse plane so the forward leg's hip leads (+ = right hip
      // forward); the shoulder girdle CONTRA-rotates (opposite sign) so the opposite shoulder
      // leads — the contralateral coordination the arm swing rides on. The spine axial drive
      // below is the smaller mid-trunk twist gradient between the two girdles.
      pelvis: -p.pelvisRot * cyc,
      shoulders: p.shoulderRot * cyc,
      // trunk: axial counter-rotation + lateral sway + optional forward lean/slouch.
      spine: { axial: p.spineTwist * SM.sin(TAU_G * phase), lateral: p.hipSway * sway, sagittal: p.lean },
      // neck juts the head forward (headTilt); head yaw counter-holds the gaze against the sway.
      neck: { pitch: -p.headTilt },
      head: { yaw: -p.headLevel * sway },
      support: 'both',
      weight,
      // vault: pin the stance foot to the floor and bob the pelvis (inverted pendulum); the
      // swing foot (low plantedness) lifts via its FK knee. Left stance ≈ [0,.5], right ≈ [.5,1].
      ...(p.vault ? { plant: { L: planted(phase), R: planted(phase - 0.5) } } : {}),
      ...(p.vault && rise !== null ? { heelLift: { L: heelUp(rise * roll(phase)), R: heelUp(rise * roll(phase - 0.5)) } } : {}),
    };
  };
  // the UNDEAD's dials (undeadGait, below): absent, the walk is the cycle itself, byte for byte
  return UNDEAD_GAIT_KEYS.some((key) => p[key]) ? undeadGait(cycle, p, { swing }) : cycle;
}

// ── the undead's walks: dials over the walk's own cycle (absent ⇒ the walk as it was) ───────────────────────────────
// hobble     0 … 1  how lame one leg is (the others below scale with it); hobbleSide −1 the left, +1 the right
// stiff      0 … 1  the bad leg's knee barely bends: it swings round wide instead of lifting (circumduction)
// drag       0 … 1  the bad foot scrapes along the floor through its swing, its toe pointed down
// hitch      0 … 1  the trunk lurches over the bad leg as it bears (the antalgic list)
// shortStep  0 … 1  the bad leg steps short of the good one
// lurch      0 … 1  the trunk swings side to side over each bearing foot, the head lolling with it
// stagger    0 … 1  the timing stumbles: each step comes early or late, unevenly
// jerk       0 … 1  the motion goes staccato, held and then snapped from pose to pose (a marionette's march)
// armReach   degrees the arms are held raised forward through the walk (the corpse reaching)
// THE SKELETON'S (no flesh holds its bones to a person's ranges): the joints UNBOUND and the motion thrown past them
// unbound    1 … 4  every joint's range × this, the elbows and knees free to bend the wrong way (figure-vajra.js UNBOUND)
// flail      0 … 1  the arms flung far past the swing, out to the sides on the back swing, the elbows whipping and snapping back
// loll       0 … 1  the skull swung loose on its neck: lolling side to side, bobbing, turning half round, lagging the step
// swivel     0 … 1  the hips and the shoulders wrenched round each step, the spine twisting with them
// snap       0 … 1  the bearing knee snaps backwards through its stance
// chatter    0 … 1  the jaw clattering open and shut through the walk (a rig with a jaw: the skeleton's)
export const UNDEAD_GAIT = Object.freeze({ hobble: 0, hobbleSide: 1, stiff: 0, drag: 0, hitch: 0, shortStep: 0, lurch: 0, stagger: 0, jerk: 0, armReach: 0, unbound: 1, flail: 0, loll: 0, swivel: 0, snap: 0, chatter: 0 });
const UNDEAD_GAIT_KEYS = ['hobble', 'lurch', 'stagger', 'jerk', 'armReach', 'flail', 'loll', 'swivel', 'snap', 'chatter'];
function undeadGait(cycle, p, { swing }) {
  const H = Math.max(0, Math.min(1, p.hobble ?? 0)), S = (p.hobbleSide ?? 1) < 0 ? 'L' : 'R', st = H * (p.stiff ?? 0), dg = H * (p.drag ?? 0), ht = H * (p.hitch ?? 0), ss = H * (p.shortStep ?? 0);
  const lurch = p.lurch ?? 0, stagger = p.stagger ?? 0, jerk = p.jerk ?? 0, reach = p.armReach ?? 0, N = 8;
  const U = p.unbound ?? 1, fl = p.flail ?? 0, lo = p.loll ?? 0, sw = p.swivel ?? 0, sn = p.snap ?? 0, ch = p.chatter ?? 0;
  // the time a step is taken at: stumbling (early or late by step), then held and snapped (staccato)
  const warp = (u) => {
    let t = u + stagger * 0.045 * (SM.sin(TAU_G * u * 2 + 0.7) + 0.6 * SM.sin(TAU_G * u * 3 + 2.1));
    if (jerk > 0) { const q = Math.floor(t * N), f = t * N - q, snap = f < 0.55 ? 0 : smoothG((f - 0.55) / 0.45); t = t * (1 - jerk) + ((q + snap) / N) * jerk; }
    return ((t % 1) + 1) % 1;
  };
  return (rawPhase) => {
    const u = ((((rawPhase || 0) * p.cadence) % 1) + 1) % 1, phase = warp(u), d = cycle(phase / (p.cadence || 1));
    const out = { ...d, hipL: { ...d.hipL }, hipR: { ...d.hipR }, spine: { ...d.spine }, shL: { ...d.shL }, shR: { ...d.shR }, neck: { ...d.neck }, head: { ...d.head }, ...(d.plant ? { plant: { ...d.plant } } : {}) };
    if (H > 0) {
      // the bad leg: its swing window and its stance (the left swings over .5 … 1, the right over 0 … .5)
      const bs = S === 'L' ? swing(phase - 0.5) : swing(phase), bearing = S === 'L' ? Math.max(0, SM.sin(TAU_G * phase)) : Math.max(0, -SM.sin(TAU_G * phase));
      const hip = S === 'L' ? out.hipL : out.hipR, knee = S === 'L' ? 'kneeL' : 'kneeR', ankle = S === 'L' ? 'ankleL' : 'ankleR';
      // stiff: the knee's bend drawn in, the leg swung round wide instead (abduction: + yaw on the left, − on the right)
      out[knee] = p.stanceKnee * (1 - 0.6 * st) + (d[knee] - p.stanceKnee) * (1 - 0.85 * st) * (1 - 0.6 * dg);
      hip.yaw = (hip.yaw ?? 0) + (S === 'L' ? 1 : -1) * 16 * st * bs;
      // shortStep: the bad leg's forward reach cut short (forward is + pitch on either side)
      if (hip.pitch > 0) hip.pitch *= 1 - 0.55 * ss;
      // drag: the toe pointed down through the swing (plantarflexion is −), the foot kept near the floor
      out[ankle] = d[ankle] - 26 * dg * bs;
      // (under ½, so the dragged foot never reads as a stance to a planner that times the feet by their plant)
      if (out.plant) out.plant[S] = Math.max(out.plant[S], 0.45 * dg * bs);
      // hitch: the trunk lists over the bad leg as it bears (toward the left is − lateral)
      out.spine.lateral = (out.spine.lateral ?? 0) + (S === 'L' ? -1 : 1) * 0.18 * ht * bearing;
    }
    if (lurch > 0) {
      // the trunk swings over each bearing foot, the gaze no longer held level against it
      out.spine.lateral = (out.spine.lateral ?? 0) * (1 + 3 * lurch);
      out.weight = (d.weight ?? 0) * (1 + 1.5 * lurch);
      out.head.yaw = (d.head.yaw ?? 0) * (1 - lurch);
      out.shoulders = (d.shoulders ?? 0) * (1 + lurch);
    }
    // the arms held raised forward through the walk (forward is + pitch at the shoulder)
    if (reach) { out.shL.pitch = (d.shL.pitch ?? 0) + reach; out.shR.pitch = (d.shR.pitch ?? 0) + reach; }
    // THE SKELETON'S: thrown past the joints (unbound lifts their ranges, so what is thrown here is not cut back)
    if (U > 1) out.unbound = U;
    if (sw) {
      // the hips and the shoulders wrenched round, the spine's twist with them
      out.pelvis = (d.pelvis ?? 0) * (1 + 6 * sw);
      out.shoulders = (out.shoulders ?? 0) * (1 + 6 * sw);
      out.spine.axial = (out.spine.axial ?? 0) * (1 + 4 * sw);
    }
    if (fl) {
      // the arms flung on past the swing (forward is + pitch; the left forward as the cycle's cosine falls), out to the
      // side on the back swing (abduction: + yaw on the left, − on the right), the elbows whipping a beat behind and
      // snapping straight and back (a negative fold, which only an unbound elbow takes)
      const c = SM.cos(TAU_G * phase), whip = SM.sin(TAU_G * (phase - 0.15));
      out.shL.pitch = (out.shL.pitch ?? 0) - 70 * fl * c; out.shR.pitch = (out.shR.pitch ?? 0) + 70 * fl * c;
      out.shL.yaw = (out.shL.yaw ?? 0) + 34 * fl * Math.max(0, c); out.shR.yaw = (out.shR.yaw ?? 0) - 34 * fl * Math.max(0, -c);
      out.elbowL = (d.elbowL ?? 0) + fl * (70 * Math.max(0, whip) - 40 * Math.max(0, -whip));
      out.elbowR = (d.elbowR ?? 0) + fl * (70 * Math.max(0, -whip) - 40 * Math.max(0, whip));
    }
    if (lo) {
      // the skull loose on the neck: lolling with the stride a beat behind it, bobbing twice a cycle, turning round
      out.neck.yaw = (out.neck.yaw ?? 0) + 28 * lo * SM.sin(TAU_G * phase + 0.6);
      out.head.yaw = (out.head.yaw ?? 0) + 48 * lo * SM.sin(TAU_G * phase + 1.1);
      out.head.pitch = (out.head.pitch ?? 0) + 30 * lo * SM.sin(2 * TAU_G * phase + 0.4);
      out.head.turn = (out.head.turn ?? 0) + 60 * lo * SM.sin(TAU_G * phase + 1.6);
    }
    if (sn) {
      // the bearing knee snapped back through its stance (the left bears over 0 … .5, the right over .5 … 1)
      out.kneeL = (out.kneeL ?? d.kneeL) - 45 * sn * Math.max(0, SM.sin(TAU_G * phase));
      out.kneeR = (out.kneeR ?? d.kneeR) - 45 * sn * Math.max(0, -SM.sin(TAU_G * phase));
    }
    // the jaw clattering, six times a cycle
    if (ch) out.jaw = Math.round(16 * ch * (0.5 + 0.5 * SM.sin(6 * TAU_G * phase)) * 1000) / 1000;
    return out;
  };
}

// ── sprint: a parameterized RUN cycle (a different gait — flight phase) ───────
// A run is not a walk with bigger numbers: its defining feature is the FLIGHT phase
// — for part of every stride BOTH feet are off the ground (duty factor < 0.5). So
// the sprint drives the stance/ground primitives differently from the balanced walk:
// brief SINGLE-foot contact (support 'L'/'R', the body vaults over one leg) bracketed
// by airborne flight (support 'none' → groundBalance is skipped and `lift` arcs the
// whole body up). On top of that: a hard forward lean, a long stride with a high knee
// drive, and a 90°-bent arm pump. Same `phase → dof` contract; reachable via
// resolveMotion as { sprint: {…} }.
// FROZEN, as WALK_DEFAULTS: new runs take SPRINT_MINT.
export const SPRINT_DEFAULTS = {
  strideLength: 0.62,    // long, powerful stride → big hip swing (high knee drive in front)
  hipDrive: 1.4,         // extra THIGH lift on the forward/recovery half (high knee), ×amplitude
  stanceKnee: 12,        // base knee bend (contact), degrees
  swingTuck: 115,        // swing-leg knee fold — heel snaps toward the glute on recovery, degrees
  armSwing: 50,          // fore/aft arm pump (forward reach), degrees
  armBack: 1.5,          // extra BACKWARD shoulder drive (elbow drives behind the hip), ×armSwing
  elbowBend: 88,         // elbows held ~90° through the pump, degrees
  lean: 0.34,            // strong forward trunk lean (sagittal drive)
  anklePoint: 16,        // plantarflex bias — the sprinter runs on the forefoot, toes pointed (deg)
  toeFlick: 26,          // toes (MTP) snap up over the ball at push-off (deg)
  spineGive: 0.04,       // small sagittal PULSE around the lean — the braced trunk settles at
                         //   contact, extends through flight (2×/stride). 0 = a rigid rod.
  dutyFactor: 0.36,      // contact fraction per foot (<0.5 → a flight phase; sets the lift timing)
  flightLift: 0.07,      // vertical rise of the body at mid-flight (STAND units)
  hipSway: 0.05,         // minimal lateral sway (a sprinter runs a narrow line)
  spineTwist: 0.1,       // thorax counter-rotation against the arm drive
  headLevel: 4,          // small head counter-yaw (gaze stays downrange)
  cadence: 1,            // strides per loop
};

/**
 * Build a parameterized sprint/run cycle: `phase → dof` (with a flight phase).
 * @param {Partial<typeof SPRINT_DEFAULTS>} [params]
 * @returns {(phase:number)=>object} phase ∈ [0,1) → dof (incl. support/weight/lift)
 */
export function sprint(params = {}, base = null) {
  const p = { ...SPRINT_DEFAULTS, ...params };
  const d = Math.max(0.15, Math.min(0.49, p.dutyFactor));     // <0.5 keeps a flight phase
  const theta = SM.asin(Math.max(-1, Math.min(1, p.strideLength / (2 * (base ? legLenOf(base) : LEG_LEN))))) * DEG;
  const swing = (ph) => Math.max(0, SM.sin(TAU_G * ph));
  // STEP WIDTH (a mint dial, as the walk's; absent ⇒ the feet under the hip joints, the frozen run): runners land
  // nearly on one line, so each thigh adducts by a constant angle that sets its foot (hipSpan − stepWidth) / 2 in.
  const span = Math.abs((base || B).hipL.x - (base || B).hipR.x);
  const LEGS = base ? legLenOf(base) : LEG_LEN;
  const narrow = Number.isFinite(p.stepWidth) ? SM.asin(Math.max(-1, Math.min(1, (span - p.stepWidth) / 2 / LEGS))) * DEG : null;
  return (rawPhase) => {
    const phase = ((((rawPhase || 0) * p.cadence) % 1) + 1) % 1;
    const cyc = SM.cos(TAU_G * phase);                       // +1 = left thigh driving forward/up
    const sway = SM.sin(TAU_G * (phase - 0.5));
    // The sprint is BALLISTIC: pure FK + a smooth 2×-per-stride vertical bob (raised cosine),
    // zero at each foot's contact centre (under the body, phase .25 / .75) and peaking
    // mid-flight — no lateral COM commit (that snapped ±0.12 every step). For real ground
    // contact (not "running on air") each foot is PINNED to the floor over a brief window at
    // its contact centre — touching down on the FOREFOOT (pin without flatten: a sprinter
    // runs on the ball, not flat). support 'none' keeps the body airborne between contacts.
    const lift = p.flightLift * 0.5 * (1 - SM.cos(2 * TAU_G * (phase - 0.25)));
    const support = 'none';
    const cHW = Math.max(0.12, d * 0.6);                       // contact half-window
    const contact = (c) => { let x = Math.abs((((phase - c) % 1) + 1) % 1); x = Math.min(x, 1 - x); return x < cHW ? 0.5 * (1 + SM.cos(Math.PI * x / cHW)) : 0; };
    // Asymmetric drives: the thigh lifts higher on the forward (high-knee) half, and
    // the shoulder drives harder on the backward swing — the sprint signature.
    const hipFwd = (c) => (c > 0 ? c * p.hipDrive : c);          // boost forward thigh flexion
    const arm = p.armLag ? SM.cos(TAU_G * (phase - p.armLag)) : cyc;
    // Close the elbow on the forward drive and open it on recovery.
    const bend = p.elbowSwing ? p.elbowSwing * SM.cos(TAU_G * (phase - 1.5 * (p.armLag || 0))) : 0;
    const armBk = (c) => (c > 0 ? c * p.armBack : c);            // boost backward arm drive
    return {
      // legs: big thigh swing (high knee in front); the recovery leg snaps the heel up.
      hipL: narrow === null ? { pitch: theta * hipFwd(cyc) } : { pitch: theta * hipFwd(cyc), yaw: -narrow },
      hipR: narrow === null ? { pitch: theta * hipFwd(-cyc) } : { pitch: theta * hipFwd(-cyc), yaw: narrow },
      kneeL: p.stanceKnee + p.swingTuck * swing(phase - 0.5),
      kneeR: p.stanceKnee + p.swingTuck * swing(phase),
      // ankles plantarflexed — running on the forefoot, toes pointed; the toes (MTP) flick
      // up over the ball at push-off (when the leg drives back, cyc < 0).
      ankleL: -p.anklePoint,
      ankleR: -p.anklePoint,
      toeL: p.toeFlick * Math.max(0, -cyc),
      toeR: p.toeFlick * Math.max(0, cyc),
      // arms held ~90°, pumped antiphase to the legs with a hard backward drive.
      shL: { pitch: -p.armSwing * armBk(arm) },
      shR: { pitch: -p.armSwing * armBk(-arm) },
      elbowL: p.elbowBend - bend,
      elbowR: p.elbowBend + bend,
      // trunk: braced but not rigid — a constant forward lean with a small sagittal pulse
      // (flex at contact, extend through flight), the dominant living motion being the
      // axial counter-rotation against the pelvis. Minimal lateral sway (a narrow line).
      spine: {
        axial: p.spineTwist * SM.sin(TAU_G * phase),
        lateral: p.hipSway * sway,
        sagittal: p.lean + p.spineGive * SM.cos(2 * TAU_G * (phase - 0.25)),
      },
      head: { yaw: -p.headLevel * sway },
      // PELVIS / SHOULDER TWIST (mint dials, degrees; absent ⇒ a square trunk, the frozen run): the pelvis turns with
      // the driving thigh and the shoulder girdle contra-rotates with the arm pump, as the walk's girdles do.
      ...(Number.isFinite(p.pelvisRot) ? { pelvis: -p.pelvisRot * cyc } : {}),
      ...(Number.isFinite(p.shoulderRot) ? { shoulders: p.shoulderRot * cyc } : {}),
      support,
      lift,
      // brief forefoot contact each stride (pin the foot to the floor; footFlat 0 = stay on the ball).
      plant: { L: contact(0.25), R: contact(0.75) },
      footFlat: { L: 0, R: 0 },
    };
  };
}

// ── performance: the 12-principles layers over a phase→dof motion ─────────────
// A dof "channel" is addressed by a dotted path: 'elbowL' (a number) or
// 'head.yaw' / 'shL.pitch' / 'spine.axial' (a nested angle). These read/write 0
// for an absent channel so a filter can lag a joint the base motion barely touches.
const getCh = (dof, path) => {
  const [a, b] = path.split('.');
  const v = b ? dof[a]?.[b] : dof[a];
  return typeof v === 'number' ? v : 0;
};
const setCh = (dof, path, val) => {
  const [a, b] = path.split('.');
  if (b) { dof[a] = dof[a] || {}; dof[a][b] = val; } else dof[a] = val;
};
const cloneDof = (dof) => {
  const out = {};
  for (const [k, v] of Object.entries(dof)) out[k] = (v && typeof v === 'object') ? { ...v } : v;
  return out;
};

const TAU = 2 * Math.PI;
// Distal channels that should TRAIL the body — the default follow-through set.
const DISTAL = ['shL.pitch', 'shR.pitch', 'elbowL', 'elbowR', 'head.yaw', 'head.pitch'];
// Leading channels that wind UP before a move — the default anticipation set
// (the body/upper-arm initiate; the distal joints then follow through).
const LEAD = ['spine.sagittal', 'spine.lateral', 'spine.axial', 'shL.pitch', 'shR.pitch'];

const scaleLeaves = (dof, s) => {
  for (const [k, v] of Object.entries(dof)) {
    if (k === 'squash' || k === 'weight' || k === 'lift' || k === 'crouch' || k === 'kneeOut') continue;   // deform/stance/root factors, not angles
    if (typeof v === 'number') dof[k] = v * s;
    else if (v && typeof v === 'object') for (const sk in v) v[sk] *= s;   // skip strings (support)
  }
};

/**
 * Wrap a `phase → dof` motion with animation-principle layers and return a new
 * `phase → dof`. Bakes the timeline at `frames` so the channel filters can act
 * over time, so render with the SAME frame count.
 *
 * Layers apply in performance order — push the poses, wind up, act, trail, live:
 *   exaggerate    — a push dial (>1): scale every dof leaf away from neutral, so
 *                   the poses reach further (the action is bolder). 1 = off.
 *   anticipation  — wind-up against the action: the lead channels dip the OTHER
 *                   way `lead` frames before a move (subtract a fraction of the
 *                   upcoming change). false to skip.
 *   followThrough — damped-spring `drag` on the distal channels: the limbs/head
 *                   lag the body and settle (overlapping action). false to skip.
 *   idle          — additive breath (subtle arch, 2×/loop) + weight-sway (1×/loop,
 *                   head counter) summed onto every frame: a held pose still lives.
 *
 * @param {(phase:number)=>object} move
 * @param {{frames?:number, loop?:boolean, exaggerate?:number,
 *          anticipation?:false|{channels?:string[],amount?:number,lead?:number},
 *          followThrough?:false|{channels?:string[],k?:number,c?:number},
 *          idle?:false|{breath?:number,sway?:number}}} [opts]
 */
export function performance(move, { frames = 30, loop = true, exaggerate = 1, anticipation = null, followThrough = {}, idle = null } = {}) {
  const table = [];
  for (let i = 0; i < frames; i++) table.push(cloneDof(move(i / frames)));
  const n = table.length;

  if (exaggerate !== 1) for (const d of table) scaleLeaves(d, exaggerate);

  if (anticipation) {
    const { channels = LEAD, amount = 0.3, lead = 3 } = anticipation;
    for (const path of channels) {
      const s = table.map((d) => getCh(d, path));
      const wound = s.map((v, i) => v - amount * (s[(i + lead) % n] - v));   // dip before the upcoming change
      table.forEach((d, i) => setCh(d, path, wound[i]));
    }
  }

  if (followThrough) {
    const { channels = DISTAL, k = 0.5, c = 0.5 } = followThrough;
    for (const path of channels) {
      const lagged = dragCyclic(table.map((d) => getCh(d, path)), k, c, loop ? 3 : 1);
      table.forEach((d, i) => setCh(d, path, lagged[i]));
    }
  }
  if (idle) {
    const { breath = 0.04, sway = 0.05 } = idle;
    table.forEach((d, i) => {
      const ph = i / frames;
      const sp = d.spine || (d.spine = { sagittal: 0, lateral: 0, axial: 0 });
      sp.sagittal = (sp.sagittal || 0) - breath * SM.sin(TAU * 2 * ph);   // inhale = slight lift/arch
      sp.lateral = (sp.lateral || 0) + sway * SM.sin(TAU * ph);            // slow weight-shift
      const hd = d.head || (d.head = {});
      hd.yaw = (hd.yaw || 0) - 7 * sway * SM.sin(TAU * ph);                // head holds level against the sway
    });
  }

  return (phase) => table[(((Math.round(((phase % 1) + 1) % 1 * n)) % n) + n) % n];
}

// ── resolveMotion: the motion front door (the phase→dof analog of resolvePose) ──
// resolvePose compiles a static pose SPEC into a dof; resolveMotion compiles a motion
// SPEC into a `phase → dof`, so the parameterized gait, keyframe motions (whose
// keyposes ARE resolvePose specs — the same body-relative word vocabulary), and the
// 12-principles `performance()` layer are all described in ONE family and reachable
// from one MCP `motion` field. This is the link: a walk is a parameterized spec in
// the same language as a hand-authored pose, not a separate procedural island.
//
//   'walk'                         → gait()                      (defaults)
//   { walk:{ strideLength, … } }   → gait({ … })                 (tuned dials)
//   { keyframes:[poseSpec, …], loop } → keyframeMotion(...)      (animate in posing words)
//   a function                     → used as-is
//   …any of the above + { perform:{ exaggerate, followThrough, idle, … } }
//                                  → wrapped with the performance layers
// ── the MINT tables: the gait a recipe is authored with from now on ──────────
// WALK_DEFAULTS and SPRINT_DEFAULTS are what a dial a stored recipe LEAVES OUT resolves to, so a recipe minted with
// 'walk' or a partial { walk } keeps its bytes for good: never tune them. Tune these instead. Authoring writes them
// into each new recipe BY VALUE (stampMotion), as a cast preset resolves to its numbers at mint, so changing a
// mint table moves what is made next and never what was made before.
// Calibrated against measured human gait (scaled to one standing hip height; the bands are published adult gait, the
// local motion-capture comparison cross-checks them):
// - stepWidth 0.05 — the feet land about 8 cm apart, not hip-width (23 cm): the body then shifts about 8 cm side to
//   side over each stance foot (it shifted 29 cm), the waddle gone with no change to the balance solve.
// - heelRise 30 — the heel peels off through late stance and the foot rolls onto its toes (the ankle 30°
//   plantarflexed at toe-off): the hips bounce about 4 cm, as people's do, instead of 6.4, and the leg reaches about 28°
//   forward (people 31°, before 40°). The trailing thigh still swings about 26° back where a person's bends the knee
//   and stays near 10°: that needs the stance re-timed, not a dial.
// - seconds — one stride in real time (a gait dial the pose ignores; the GIF and the exported clip play at it).
//   A walk's stride takes about 1.1 s (110 steps a minute), a run's about 0.7 s; a bare gait plays one stride per
//   GIF loop (1.67 s at 30 frames, 18 fps), a sad walk's pace.
export const WALK_MINT = Object.freeze({ ...WALK_DEFAULTS, stepWidth: 0.05, heelRise: 30, seconds: 1.1 });
// The run as minted now: the girdles twist against each other (pelvisRot 8, shoulderRot 14: the hip line turns about
// 16° and the shoulder line about 29° the other way, people 15 … 18° and 23 … 36°; the frozen run keeps a square
// trunk), and the arms pump about 100° (armSwing 40; people 64 jogging … 105 sprinting, the frozen run 124).
// The feet land about 5 cm apart (stepWidth 0.03; people 3 … 6 cm, the frozen run 28 cm, under the hip joints).
export const SPRINT_MINT = Object.freeze({ ...SPRINT_DEFAULTS, stepWidth: 0.03, pelvisRot: 8, shoulderRot: 14, armSwing: 40, seconds: 0.7 });
// The wave (figure-render.js waveMotion) as minted now: one loop of `seconds` (hand from the hip, waving, back), the
// hand swept side to side `waves` times at an even pace (about 1.9 a second inside the wave, people wave at 0.8 … 2;
// the frozen wave flutters 5.4 times in 1.67 s, accelerating, 6 cm wide), `swing` degrees each way at the shoulder
// (the hand travels about 17 cm, a normal wave about 18).
export const WAVE_MINT = Object.freeze({ seconds: 3.2, waves: 2.8, swing: 50 });
// Emotes as minted now: the loop length in seconds and, where it matters, each beat's seconds (`beats`, one per
// keyframe segment). The bow: 1.25 s going down, 0.7 s held (it reads about 1.2 s with the eases), 1.65 s coming up,
// 0.6 s at rest, which measures 0.78 s down, 1.17 s held and 1.06 s up (people: 0.8, 1.1, 1.07; the frozen bow is down
// and up in 0.28 s). An emote not listed keeps the GIF loop and even beats.
export const EMOTE_MINT = Object.freeze({ bow: Object.freeze({ seconds: 4.2, beats: Object.freeze([1.25, 0.7, 1.65, 0.6]) }) });

/**
 * A motion spec as it is STORED when authored: a gait by name or a partial gait gets every dial of its mint table
 * written in ('walk' → { walk: { …WALK_MINT } }, { walk: { armSwing: 30 } } → { walk: { …WALK_MINT, armSwing: 30 } },
 * 'sprint' / 'run' → { sprint: { …SPRINT_MINT } }); every other spec (keyframes, emotes, 'wave', a function, null) is
 * returned as given. Pure; never called at render, only where a recipe is written.
 */
export function stampMotion(spec) {
  if (spec === 'walk') return { walk: { ...WALK_MINT } };
  if (spec === 'sprint' || spec === 'run') return { sprint: { ...SPRINT_MINT } };
  if (spec === 'wave') return { wave: { ...WAVE_MINT } };
  if (typeof spec === 'string' && EMOTE_MINT[spec]) return { emote: spec, ...EMOTE_MINT[spec] };
  if (!spec || typeof spec !== 'object' || Array.isArray(spec)) return spec;
  if (spec.wave && typeof spec.wave === 'object') return { ...spec, wave: { ...WAVE_MINT, ...spec.wave } };
  if (typeof spec.emote === 'string' && EMOTE_MINT[spec.emote]) return { ...EMOTE_MINT[spec.emote], ...spec };
  const walkKey = spec.walk ? 'walk' : spec.gait ? 'gait' : null;
  if (walkKey && typeof spec[walkKey] === 'object') return { ...spec, [walkKey]: { ...WALK_MINT, ...spec[walkKey] } };
  const runKey = spec.sprint ? 'sprint' : spec.run ? 'run' : null;
  if (runKey && typeof spec[runKey] === 'object') return { ...spec, [runKey]: { ...SPRINT_MINT, ...spec[runKey] } };
  return spec;
}

/**
 * How long one loop of a STAMPED motion takes, in real seconds, or null for a motion that names no time (a bare gait,
 * a bare wave, an emote with no `seconds`: those keep the GIF's loop). A gait loop is `cadence` strides.
 */
export function motionSeconds(spec) {
  if (!spec || typeof spec !== 'object') return null;
  const g = [spec.walk, spec.gait, spec.sprint, spec.run].find((x) => x && typeof x === 'object');
  if (g) return Number.isFinite(g.seconds) && g.seconds > 0 ? g.seconds * (Number.isFinite(g.cadence) && g.cadence > 0 ? g.cadence : 1) : null;
  if (spec.wave && typeof spec.wave === 'object') return Number.isFinite(spec.wave.seconds) && spec.wave.seconds > 0 ? spec.wave.seconds : null;
  if (typeof spec.emote === 'string') return Number.isFinite(spec.seconds) && spec.seconds > 0 ? spec.seconds : null;
  return null;
}

const isMotionSpec = (s) => s === 'walk' || s === 'sprint' || s === 'run' || typeof s === 'function'
  || !!(s && typeof s === 'object' && (s.walk || s.gait || s.sprint || s.run || Array.isArray(s.keyframes)));

/**
 * Compile a motion spec into a `phase → dof` function (or null if it isn't a motion).
 * @param {string|function|object} spec  see the table above
 * @param {{frames?:number}} [opts]  frame count for the `perform` bake (match the render)
 * @returns {?(phase:number)=>object}
 */
export function resolveMotion(spec, { frames, base = null } = {}) {
  if (typeof spec === 'function') return spec;
  if (spec === 'walk') return gait({}, base);
  if (spec === 'sprint' || spec === 'run') return sprint({}, base);
  if (!spec || typeof spec !== 'object') return null;
  const { perform, ...m } = spec;
  let move = null;
  if (m.walk || m.gait) move = gait(m.walk || m.gait, base);
  else if (m.sprint || m.run) move = sprint(m.sprint || m.run, base);
  else if (Array.isArray(m.keyframes)) move = keyframeMotion(m.keyframes, { loop: m.loop !== false });
  if (!move) return null;
  if (perform) move = performance(move, { frames, ...(perform === true ? {} : perform) });
  return move;
}
export { isMotionSpec };
