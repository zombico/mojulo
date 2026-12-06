/**
 * versus compile — a character recipe → the fighter the sim reads.
 *
 * The recipe is words a designer (or the moveset solver) writes: a cast, a few movement dials, a family per normal
 * slot, a special per direction, a super. The compiler turns it into frames: per move, per frame, the pose, the
 * hurtboxes (the trunk, each leg, the striking limb while it is out) and, on active frames, the hitbox, all solved
 * from the rig, so reach, height and whiff windows follow the body. Frame data is derived from the strength row
 * and the designer's intended advantage; nothing in the output is hand-placed.
 *
 *   recipe = {
 *     id, name, cast?: 'heroic' | 'brute' | 'lithe' | 'stout', body?: { …dials },
 *     hp?, walk?: { f, b }, dash?: { f, b }, jump?: { vy, g, vx },
 *     tradition?: 'boxing' | 'karate' | …,   // its guard, crouch, walk and rhythm (versus-traditions.js TRADITIONS)
 *     stance?: { open, hips, tilt, stoop? },   // stoop: a beast's head carried low, its rests sunk (degrees)
 *     normals: { 'stand.L': { family, strength? }, … },     // the nine slots (versus-library NORMAL_SLOTS), any family
 *                                                          // of any tradition (versus-traditions.js FAMILIES)
 *     specials?: { neutral | forward | back | down: { id, motion?, tune? } },
 *     super?: { id, tune? },
 *     throw?: { tune? },
 *     weapon?: 'sword' | … | { kind?, grip?, length?, width?, butt?, angle?, tempo?, damage?, hurt? },
 *     element?: 'fire' | 'lightning' | 'frost' | 'void' | { kind, on? },   // what its limbs carry (versus-fx.js): drawn only
 *     library?: { specials?: { <id>: record }, supers?: { <id>: record } },
 *   }
 *
 * Extending a fighter is editing its recipe, never code:
 *   tune      on any normal, special (flat, or per strength `{ L, M, H }`), the super or the throw: startup, active,
 *             recovery, damage, adv { hit, block }, guard, knock, hitstop, push, chip, meter, travel, priority (0 … 5,
 *             who wins a trade: versus-library.js PRIORITY), and the primitives below. The stun is still solved from the advantage, the frames re-laid from the poses.
 *   library   the recipe's own specials and supers, the shipped record's shape (versus-library.js SPECIALS, SUPERS),
 *             optionally `from` a shipped one; poses by name ('crouch'), by name and overrides ({ from, armF }), or
 *             written out. Its id goes in a special slot like any other.
 *   primitives (a special's record or row, or a tune): projectile, travel, airborne + vel, invuln [[from, to, kind]],
 *             armor [from, to, hits] (absorbs strikes), profile { low | high: mm, from?, to? } (the hurtboxes
 *             clipped: under a fireball, over a low), riposte [from, to, damage, knock?] (a catch: struck in its
 *             window, it answers), hits, knock, juggle, a command throw (throw: true, reach).
 *   weapon    a blade on the grip hand; its strikes hit with it. The blade is disjointed (no hurtbox while it
 *             swings) and pays for that: its length is taxed in frames, mostly recovery, and its `hurt` leaves it
 *             hurtable through a whiff's recovery unless it says 'none'. Blades that meet clash (versus-core.js).
 *
 * Boxes are [x0, y0, x1, y1] in integer mm, facing +x, relative to the fighter's origin on the ground. The output is
 * plain data (no functions), so a page can compile in the browser from the stored recipe.
 */

import { VERSUS_CASTS, versusBody, rigJoints, seenJoints, lerpPose, stoopPose, segmentBox, pointsBox, roundBox, weaponLine, STRIKE_SEGMENTS } from './versus-rig.js';
import { POSES, STRENGTHS, NORMAL_SLOTS, LIMB_SLOTS, THROW, SPECIALS, SPECIAL_SLOTS, COMMAND_SLOTS, SUPERS, SUPER_COST, WEAPONS, WEAPON_HURT, PRIORITY, PRIORITY_MAX, STATES, STATE_IDS } from './versus-library.js';
import { FAMILIES, TRADITIONS, traditionRests } from './versus-traditions.js';
import { readElement } from './versus-fx.js';
import { plantPose, downFeet, stepOf, stepAt, PLANT } from './versus-balance.js';

// movement defaults (mm per frame, frames)
export const MOVEMENT = Object.freeze({
  hp: 1000,
  walk: { f: 52, b: 40 },
  dash: { f: { frames: 18, dist: 1100 }, b: { frames: 22, dist: 850, invuln: 8 } },
  jump: { prejump: 4, vy: 124, g: 6, vx: 38, landing: 3 },
});

// air normals' stun (hitstun, blockstun) by strength: a jump-in lands before the target recovers
const AIR_STUN = { L: [14, 10], M: [17, 13], H: [20, 16] };
const PROJECTILE_STUN = [22, 18];

const ease = (t) => t * t * (3 - 2 * t);
// a strike accelerates into contact: slow out of the load, fastest at the hit
const accel = (t) => t * t;
// the share of a recovery the follow-through takes (the body carried on past contact before it comes home)
const FOLLOW_SHARE = 0.4;
// and where a kick's landing is (the knee coming down folded before the foot steps back into the guard)
const LAND_SHARE = 0.7;
// a SWITCH KICK: a standing rear-leg kick is thrown by the far leg, the one the camera sees the front of the body behind
// (the round body's lead side is the far one, versus-figure.js): its keys mirrored, front leg for rear, and the rear foot
// stepping up behind the front foot first (over the first `shift` + `frames` of its startup: the hips shifting over the front foot over
// `shift` frames, then the rear foot lifted up behind it, the front foot holding the weight), the front leg then kicking
// round from where the front foot stood (the rear foot stepped up behind it as far as keeps the hips where they were, so
// its reach is as it was);
// coming home, the kicking foot down in front first, the rear foot steps back and the hips settle between them.
const SWITCH = Object.freeze({ frames: 3, shift: 2 });
// the side view mirrored, front for rear: the legs, the arms, their across (`hands`, `feet`), and the turns, which go
// toward the camera for a far leg where they went away from it for a near one
const MIRROR_TURNS = ['sway', 'twist', 'spin'];
function mirrorKey(p) {
  if (!p) return p;
  const out = { ...p };
  for (const [a, b] of [['legF', 'legB'], ['armF', 'armB']]) { out[a] = p[b]; out[b] = p[a]; if (out[a] === undefined) delete out[a]; if (out[b] === undefined) delete out[b]; }
  for (const k of ['hands', 'feet']) if (p[k]) out[k] = [p[k][1], p[k][0]];
  for (const k of MIRROR_TURNS) if (p[k] !== undefined) out[k] = -p[k];
  return out;
}
/** a family thrown as a switch kick (a standing rear-leg kick, not a spinning one: a body turned its back shows itself
 * as it turns; a turn carried on past contact is mirrored with the rest), or null */
export function switchKick(fam) {
  if (fam.stance !== 'stand' || fam.switch === false || !/^(toe|ankle)B$/.test(fam.limb ?? '')) return null;
  if ([fam.load, fam.strike, fam.follow].some((p) => p && Math.abs(p.spin ?? 0) >= 90)) return null;
  return { ...fam, limb: fam.limb.replace(/B$/, 'F'), switch: true, load: mirrorKey(fam.load), strike: mirrorKey(fam.strike), ...(fam.follow ? { follow: mirrorKey(fam.follow) } : {}), ...(fam.land ? { land: mirrorKey(fam.land) } : {}) };
}
// a push box's half-width in trunk radii in the air (a body in flight is pushed as a column about its pelvis)
const PUSH_HALF = 1.45;
// on the ground two bodies stop where their trunks would touch, as the round body stands them, and this much apart (mm)
const PUSH_GAP = 40;

/** The trunk and leg boxes of a pose, plus the box of a limb when it is out. */
function hurtOf(body, J, limb) {
  const trunk = pointsBox([J.pelvis, J.neck, J.head], body.bodyR);
  trunk[3] = Math.max(trunk[3], J.head[1] + body.head);
  const boxes = [trunk, pointsBox([J.pelvis, J.kneeF, J.ankleF], body.limbR), pointsBox([J.pelvis, J.kneeB, J.ankleB], body.limbR)];
  if (limb) {
    const [a, b] = STRIKE_SEGMENTS[limb];
    boxes.push(segmentBox(J[a], J[b], body.limbR));
  }
  return boxes.map(roundBox);
}

/**
 * A pose's push box. On the ground it is the TRUNK AS THE ROUND BODY STANDS IT (versus-figure.js): the line from the
 * pelvis through the shoulders to the head, fattened by the trunk's half-thickness along the plane, which the stance
 * widens (the chest opened `open` degrees to the camera puts the lead shoulder forward and the rear one back, the
 * shoulder's own thickness, a limb and a half, beyond them); a body leaning into its guard pushes from where its chest
 * is, not from its feet, so two trunks stop short of each other. In the air it is a column about the pelvis, so a jump
 * still crosses over.
 */
function pushOf(body, J, air, open, legs = false) {
  const top = Math.round(J.neck[1]);
  if (air) {
    const half = Math.round(body.bodyR * PUSH_HALF);
    return [-half, Math.round(Math.min(J.ankleF[1], J.ankleB[1], J.pelvis[1] - body.thigh * 0.5)), half, top];
  }
  const t = Math.max(body.bodyR, body.bodyR * 1.2 * Math.sin(open * Math.PI / 180) + body.limbR * 1.5);
  const xs = [J.pelvis, J.shoulder, J.neck, J.head].map((q) => q[0]);
  let lo = Math.min(...xs) - t, hi = Math.max(...xs) + t;
  // (a character drawn as it was made: its legs too, since its body stands its stance, a boxer's bladed guard the lead
  // knee a third of a metre ahead of the pelvis, a karateka's longer, and two at the trunks' contact had legs crossed)
  if (legs) {
    lo = Math.min(lo, ...[J.kneeB, J.ankleB].map((q) => q[0] - body.limbR));
    hi = Math.max(hi, ...[J.kneeF, J.ankleF].map((q) => q[0] + body.limbR));
  }
  return [Math.round(lo), 0, Math.round(hi + PUSH_GAP / 2), top];
}

/** A stance's idle boxes (stand, crouch, air, fall), the push boxes as its stance stands it, at the fighter's rests. */
function idleOf(body, stance, rests = REST_POSES, legs = false) {
  const out = {};
  for (const [k, pose] of [['stand', rests.stand], ['crouch', rests.crouch], ['air', POSES.jump], ['fall', POSES.fall]]) {
    const J = rigJoints(body, pose);
    out[k] = { hurt: hurtOf(body, J), push: pushOf(body, J, !!pose.air, stance.open, legs && (k === 'stand' || k === 'crouch')) };
  }
  return out;
}

// what a move starts from and comes home to, by its stance: the genre's own, or a tradition's (versus-traditions.js)
const REST_POSES = Object.freeze({ stand: POSES.guard, crouch: POSES.crouch, air: POSES.jump });
const stanceRest = (stance, rests = REST_POSES) => rests[stance] ?? REST_POSES[stance] ?? POSES.guard;

/** Clip boxes to a profile: `low` keeps what is under it (a slide), `high` what is over it (a hop). */
function clipProfile(boxes, pr) {
  const out = [];
  for (const b of boxes) {
    if (pr.low !== undefined) { if (b[1] < pr.low) out.push([b[0], b[1], b[2], Math.min(b[3], pr.low)]); }
    else if (pr.high !== undefined) { if (b[3] > pr.high) out.push([b[0], Math.max(b[1], pr.high), b[2], b[3]]); }
    else out.push(b);
  }
  return out;
}

/**
 * Lay a move's frames: the pose eases guard → load, then accelerates load → strike over startup, holds through the
 * active frames, is carried on to its `follow` (if it has one) over the first part of recovery, down through its
 * `land` (a kick's knee coming down folded), and eases back over the rest (a spinning move's whole turns kept, so it comes home facing as it went); the limb's hurtbox is out from the load to the end of the active frames plus a third of
 * recovery (the whiff window a poke is punished in); an armed move's, through all of it. An armed move hits with
 * its blade too (and marks it, for clashes); the blade is a hurtbox only where the weapon's `hurt` says. A profile clips the hurtboxes in its window.
 */
function layFrames(body, m, shape, weapon = null, rests = REST_POSES) {
  const rest = shape.rest ?? stanceRest(m.stance, rests);
  const last = shape.follow ?? shape.strike;
  const turns = Math.round((last.spin ?? 0) / 360) * 360;
  const home = turns ? { ...(shape.after ?? rest), spin: turns } : shape.after ?? rest;
  const lastActive = m.startup + m.active - 1;
  const n = m.total;
  const frames = [null];
  const loadAt = Math.max(m.switch ? SWITCH.frames + 2 : 1, Math.round((m.startup - 1) * 0.6));
  const blade = m.armed ? weapon : null;
  // an armed swing's arm and blade stay out through the whole recovery: the blade's reach is punished at its tip
  const limbOut = blade ? n : lastActive + Math.ceil(m.recovery / 3);
  const pr = m.profile;
  // a kick's leg strikes from the floor or off it, and its trunk leans against it (versus-balance.js plantPose)
  const kick = KICK_LIMB.exec(m.limb ?? ''), keys = [shape.load, shape.strike, shape.follow, shape.land, shape.after];
  const plant = { down: downFeet(body, rest, keys), ...(kick ? { free: [kick[2]], lean: true } : {}) };
  // (a strike that would be pulled back off its mark by its feet steps into it instead: versus-balance.js stepOf)
  let step = m.stance !== 'air' && !m.travel ? stepOf(body, rest, shape.strike, plant) : null;
  // (a family that says `glide` slides its step along the floor, a boxer's step-in: the foot never off it, so the weight
  // is never left on the other foot alone while it moves)
  if (step && shape.glide) step = { ...step, slide: true };
  // a switch kick's rear foot steps up behind the front one over its first frames and back home over its last, lifted
  // as it moves, the front foot held down meanwhile (its slide-up, if it has one, less the step it has already made).
  // It steps up as far as keeps the hips where they stood at the strike, standing on it: no further, or the kick would
  // land a step ahead of the near leg's, out of reach of a body close in (at most up beside the front foot)
  const sw = m.switch ? SWITCH.frames + SWITCH.shift : 0, back = n - sw;
  let swDx = 0, swHip = 0;
  if (sw) {
    const JR = rigJoints(body, rest), hip0 = rest.hip?.[0] ?? 0;
    const struck = (dx) => plantPose(body, shape.strike, rest, { ...plant, step: { B: [dx, 0] } }).hip?.[0] ?? hip0;
    let lo = 0, hi = Math.max(0, JR.toeF[0] - JR.toeB[0]);
    if (struck(hi) <= hip0) lo = hi;
    else for (let i = 0; i < 12; i++) { const mid = (lo + hi) / 2; if (struck(mid) > hip0) hi = mid; else lo = mid; }
    swDx = Math.round(lo);
    if (step?.side === 'B') step = step.dx > swDx ? { ...step, dx: step.dx - swDx } : null;
    // (the hips over the front foot alone: where they stand while the rear foot is in the air)
    swHip = plantPose(body, rest, rest, { down: ['F', 'B'], step: { B: [swDx / 2, PLANT.up * 2] } }).hip[0];
  }
  // (the step's share and the hips' share over the front foot: the hips first, then the foot, and home the other way)
  const swStep = (f) => (f <= sw ? (f <= SWITCH.shift ? 0 : ease((f - SWITCH.shift) / (sw - SWITCH.shift))) : f < back ? 1 : f > n - SWITCH.shift ? 0 : ease((n - SWITCH.shift - f) / (sw - SWITCH.shift)));
  const swShift = (f) => (f <= sw ? ease(Math.min(1, f / SWITCH.shift)) : f <= n - SWITCH.shift ? 1 : ease((n - f) / SWITCH.shift));
  const switchAt = (f) => {
    const w = swStep(f);
    return [swDx * w, (f < sw || f > back) ? Math.min(PLANT.lift, swDx * 0.25) * Math.sin(Math.PI * w) : 0];
  };
  const held = sw ? { ...plant, down: ['F', 'B'], free: [], lean: false } : null;
  for (let f = 1; f <= n; f++) {
    let pose;
    if (f <= sw) pose = rest;
    else if (f < m.startup) pose = f <= loadAt ? lerpPose(rest, shape.load, ease((f - sw) / (loadAt - sw))) : lerpPose(shape.load, shape.strike, accel((f - loadAt) / (m.startup - loadAt)));
    else if (f <= lastActive) pose = shape.strike;
    else {
      // the recovery's keys: past contact to the follow, down through the landing (if it has them), home
      const k = f - lastActive, span = Math.max(1, n - lastActive);
      const keys = [[0, shape.strike]];
      if (shape.follow) keys.push([Math.min(span - 1, Math.max(1, Math.round(span * FOLLOW_SHARE))), shape.follow]);
      if (shape.land) keys.push([Math.min(span - 1, Math.max(keys[keys.length - 1][0] + 1, Math.round(span * LAND_SHARE))), shape.land]);
      // (a switch kick is home before its rear foot steps back, and holds there while it does)
      keys.push([sw ? Math.max(keys[keys.length - 1][0] + 1, span - sw) : span, home]);
      let i = 1;
      while (i < keys.length - 1 && k > keys[i][0]) i++;
      const [k0, a] = keys[i - 1], [k1, b] = keys[i];
      pose = lerpPose(a, b, ease(Math.min(1, (k - k0) / Math.max(1, k1 - k0))));
    }
    // (standing where it stood: a foot down stays down, its leg reaching it, the weight kept over the feet; a move that
    // travels carries its feet over the floor, a slide or a lunge, and stands where it goes)
    if (m.stance !== 'air' && !m.travel) {
      let at = stepAt(step, f, { startup: m.startup, lastActive, total: n });
      if (sw) {
        const [dx, lift] = switchAt(f), o = at?.B ?? [0, 0];
        at = { ...(at ?? {}), B: [o[0] + dx, o[1] + lift] };
        if (f <= sw || f >= back) pose = { ...pose, hip: [(pose.hip?.[0] ?? 0) + swHip * swShift(f), pose.hip?.[1] ?? 0] };
      }
      pose = plantPose(body, pose, rest, { ...(sw && (f <= sw || f >= back) ? held : plant), step: at });
    }
    // (its boxes as the side sees the body: a spin's turn shortens or turns over its reach)
    const J = seenJoints(rigJoints(body, pose), pose.spin);
    const out = f >= loadAt && f <= limbOut;
    let hurt = hurtOf(body, J, out ? m.limb : null);
    const W = blade ? weaponLine(J, blade) : null;
    if (W && out && (blade.hurt === 'always' || (blade.hurt === 'recovery' && f > lastActive))) hurt.push(roundBox(segmentBox(W.grip, W.tip, blade.width)));
    if (pr && f >= (pr.from ?? 1) && f <= (pr.to ?? lastActive)) hurt = clipProfile(hurt, pr);
    const fr = { pose, hurt };
    if (f >= m.startup && f <= lastActive && !m.throw && !m.projectile) {
      const [a, b] = STRIKE_SEGMENTS[m.limb];
      const limb = segmentBox(J[a], J[b], body.limbR * 1.5);
      if (W) {
        const edge = segmentBox(W.grip, W.tip, blade.width);
        fr.blade = roundBox(edge);
        fr.hit = roundBox([Math.min(limb[0], edge[0]), Math.min(limb[1], edge[1]), Math.max(limb[2], edge[2]), Math.max(limb[3], edge[3])]);
      } else fr.hit = roundBox(limb);
    }
    if (m.projectile && f === m.startup) fr.spawn = [Math.round(J.fistF[0]), Math.round(J.fistF[1])];
    frames.push(fr);
  }
  return frames;
}

const reachOf = (frames) => frames.reduce((r, fr) => (fr && fr.hit ? Math.max(r, fr.hit[2]) : r), 0);

/** The stun that makes a move's advantage what the designer meant, measured from its last hit. */
function stunFor(m, adv) {
  const lastHit = m.startup + (m.hits - 1) * m.rehit;
  return adv + (m.total - lastHit);
}

function baseMove(slot, kind, stance, limb) {
  return {
    slot, kind, stance, limb, hits: 1, rehit: 0, juggle: false, knock: 'none', guard: 'mid', chip: 0,
    invuln: [], airborne: null, vel: null, travel: 0, landing: 0, cancel: [], chain: [], meter: 0, cost: 0,
  };
}

// ── tune and primitives ──────────────────────────────────────────────────────────────────────────────────────

const GUARDS = ['mid', 'low', 'overhead'];
const KNOCKS = ['none', 'down', 'launch'];
const INVULN_KINDS = ['strike', 'projectile', 'throw'];
// a tune's integer keys and their floors
const TUNE_INTS = { startup: 1, active: 1, recovery: 1, damage: 0, hitstop: 0, push: 0, chip: 0, meter: 0, travel: -200, landing: 0, speed: 1, hits: 1 };
const TUNE_KEYS = new Set([...Object.keys(TUNE_INTS), 'adv', 'guard', 'knock', 'invuln', 'armor', 'profile', 'riposte', 'juggle', 'vel', 'reach', 'priority', 'L', 'M', 'H']);

const isInt = (v) => Number.isInteger(v);

/** Check a tune (or a record's primitives); throws on a key or value the compiler cannot read. */
export function readTune(T, where) {
  if (T === undefined || T === null) return {};
  if (typeof T !== 'object' || Array.isArray(T)) throw new Error(`versus: ${where} tune is an object`);
  for (const [k, v] of Object.entries(T)) {
    if (!TUNE_KEYS.has(k)) throw new Error(`versus: ${where} tune has no '${k}' (one of ${[...TUNE_KEYS].join(', ')})`);
    if (k in TUNE_INTS && !(isInt(v) && v >= TUNE_INTS[k] && v <= 999)) throw new Error(`versus: ${where} tune.${k} is a whole number from ${TUNE_INTS[k]} to 999`);
    if (k === 'L' || k === 'M' || k === 'H') readTune(v, `${where}.${k}`);
    if (k === 'priority' && !(isInt(v) && v >= 0 && v <= PRIORITY_MAX)) throw new Error(`versus: ${where} tune.priority is a whole number from 0 (a reversal's) to ${PRIORITY_MAX}`);
  }
  if (T.adv !== undefined) {
    if (typeof T.adv !== 'object') throw new Error(`versus: ${where} tune.adv is { hit?, block? }`);
    for (const k of Object.keys(T.adv)) if (!['hit', 'block'].includes(k) || !isInt(T.adv[k]) || Math.abs(T.adv[k]) > 99) throw new Error(`versus: ${where} tune.adv.${k} is a whole number of frames (hit, block)`);
  }
  if (T.guard !== undefined && !GUARDS.includes(T.guard)) throw new Error(`versus: ${where} tune.guard is one of ${GUARDS.join(', ')}`);
  if (T.knock !== undefined && !KNOCKS.includes(T.knock)) throw new Error(`versus: ${where} tune.knock is one of ${KNOCKS.join(', ')}`);
  return T;
}

/** A tune key that this move would carry and never read is refused, so a recipe never says what the fight ignores. */
function refuse(T, keys, where, what) {
  for (const k of keys) if (T[k] !== undefined) throw new Error(`versus: ${where} tune.${k} does nothing on ${what}`);
}
// what only some moves read: a projectile its speed, an airborne move its vel and landing, a throw its reach
const SHAPE_KEYS = ['speed', 'vel', 'landing', 'reach'];
const STRENGTH_ROWS = ['L', 'M', 'H'];
// what a throw never reads: it is unblockable and lands when the clinch ends
const THROW_IGNORES = ['hitstop', 'push', 'chip', 'guard', 'knock', 'juggle', 'adv', 'hits', 'speed', 'vel', 'landing'];

/** A tune row for one strength: the flat keys, then the strength's own. */
const tuneAt = (T, st) => {
  const { L, M, H, ...flat } = T;
  return { ...flat, ...(({ L, M, H })[st] ?? {}) };
};

/** invuln as written ([[from, to, kind | 'all']]) → the record's triples. */
function readInvuln(v, where) {
  if (v === undefined) return [];
  if (!Array.isArray(v)) throw new Error(`versus: ${where} invuln is [[from, to, kind], …]`);
  const out = [];
  for (const w of v) {
    const [a, b, k = 'all'] = w ?? [];
    if (!isInt(a) || !isInt(b) || a < 1 || b < a) throw new Error(`versus: ${where} invuln window [${a}, ${b}] is frames from 1`);
    if (k !== 'all' && !INVULN_KINDS.includes(k)) throw new Error(`versus: ${where} invuln kind '${k}' is one of ${INVULN_KINDS.join(', ')}, all`);
    for (const kind of k === 'all' ? INVULN_KINDS : [k]) out.push([a, b, kind]);
  }
  return out;
}

/** The primitives a record or a tune carries, onto a compiled move (invuln adds; the rest replace). */
function primitives(m, R, where) {
  if (!R) return;
  m.invuln.push(...readInvuln(R.invuln, where));
  if (R.armor !== undefined) {
    const [a, b, n = 1] = R.armor;
    if (!isInt(a) || !isInt(b) || a < 1 || b < a || !isInt(n) || n < 1) throw new Error(`versus: ${where} armor is [from, to, hits]`);
    m.armor = [a, b, n];
  }
  if (R.profile !== undefined) {
    const pr = R.profile;
    if (!pr || (pr.low === undefined) === (pr.high === undefined)) throw new Error(`versus: ${where} profile is { low: mm } or { high: mm } (and from?, to?)`);
    m.profile = { ...pr };
  }
  if (R.riposte !== undefined) {
    const [a, b, dmg = 100, knock = 'down'] = R.riposte;
    if (!isInt(a) || !isInt(b) || a < 1 || b < a || !isInt(dmg) || !KNOCKS.includes(knock)) throw new Error(`versus: ${where} riposte is [from, to, damage?, knock?]`);
    m.riposte = [a, b, dmg, knock];
  }
}

/** A tune's frame and hit keys onto a compiled move; → the advantage it asks for (merged over `adv`). */
function applyTune(m, T, adv) {
  for (const k of ['startup', 'active', 'recovery', 'damage', 'hitstop', 'push', 'chip', 'meter', 'travel']) if (T[k] !== undefined) m[k] = T[k];
  if (T.guard) m.guard = T.guard;
  if (T.knock) m.knock = T.knock;
  if (T.juggle !== undefined) m.juggle = !!T.juggle;
  if (T.priority !== undefined) m.priority = T.priority;
  const keys = Object.keys(T).filter((k) => k !== 'L' && k !== 'M' && k !== 'H');
  if (keys.length) m.tuned = keys;
  return { ...adv, ...(T.adv ?? {}) };
}

// ── weapons ──────────────────────────────────────────────────────────────────────────────────────────────────

/** A recipe's weapon (a word or dials) → the compiled weapon, lengths in mm on this body; null if none. */
export function readWeapon(w, body) {
  if (w === undefined || w === null || w === false) return null;
  const spec = typeof w === 'string' ? { kind: w } : w;
  if (typeof spec !== 'object') throw new Error('versus: weapon is a word or { kind?, … }');
  const base = spec.kind ? WEAPONS[spec.kind] : WEAPONS.sword;
  if (!base) throw new Error(`versus: weapon '${spec.kind}' is one of ${Object.keys(WEAPONS).join(', ')}`);
  const W = { ...base, ...spec };
  if (W.grip !== 'F' && W.grip !== 'B') throw new Error("versus: weapon grip is 'F' (lead hand) or 'B' (rear)");
  if (!WEAPON_HURT.includes(W.hurt)) throw new Error(`versus: weapon hurt is one of ${WEAPON_HURT.join(', ')}`);
  for (const k of ['length', 'tempo', 'damage']) if (!(typeof W[k] === 'number' && W[k] > 0 && W[k] <= 3)) throw new Error(`versus: weapon ${k} is a number above 0 (up to 3)`);
  const k = body.height / 1800;
  return {
    kind: spec.kind ?? 'sword', grip: W.grip, limb: `fist${W.grip}`,
    length: Math.round(W.length * body.height), butt: Math.round((W.butt ?? 0) * body.height), width: Math.round((W.width ?? 45) * k),
    angle: W.angle ?? 0, tempo: W.tempo, damage: W.damage, hurt: W.hurt, color: W.color ?? '#dde2ea',
  };
}

/** Does this move swing the weapon? A strike with the grip hand, unless its shape says `armed: false`. */
const armedFor = (m, shape, weapon) => !!weapon && m.limb === weapon.limb && shape.armed !== false && !m.throw && !m.projectile;

/** The blade's frames: a frame of startup per 0.36 of the height it reaches past the fist, one of recovery per 0.12. */
export const bladeTax = (body, weapon) => ({
  startup: Math.round(weapon.length / (body.height * 0.36)),
  recovery: Math.round(weapon.length / (body.height * 0.12)),
});

// ── library ──────────────────────────────────────────────────────────────────────────────────────────────────

/** A pose as written: a name, { from: name, …overrides }, or angles. */
export function readPose(v, where) {
  if (typeof v === 'string') {
    if (!POSES[v]) throw new Error(`versus: ${where} pose '${v}' is one of ${Object.keys(POSES).join(', ')}`);
    return POSES[v];
  }
  if (!v || typeof v !== 'object') throw new Error(`versus: ${where} is a pose (a name, { from, … }, or angles)`);
  const { from, ...rest } = v;
  if (from !== undefined && !POSES[from]) throw new Error(`versus: ${where} pose from '${from}' is one of ${Object.keys(POSES).join(', ')}`);
  return from ? { ...POSES[from], ...rest } : rest;
}

const STRENGTH_KEYS = ['L', 'M', 'H'];
const perStrength = (at) => (at && STRENGTH_KEYS.some((k) => at[k]) ? at : { L: at ?? {}, M: at ?? {}, H: at ?? {} });

/** A classic motion as written: numpad digits, 2 to 8 of them ('236', '623', '41236'). */
export function readMotion(v, where) {
  // (a CHARGE: a direction held, then another: `[4]6` back held then forward, `[2]8` down held then up)
  if (typeof v === 'string' && /^\[[1-9]\][1-9]$/.test(v)) return v;
  if (typeof v !== 'string' || !/^[1-9]{2,8}$/.test(v)) throw new Error(`versus: ${where} motion is 2 to 8 numpad digits (6 toward the opponent: '236', '623', '214'), or a charge: '[4]6' (back held, then forward), '[2]8' (down held, then up)`);
  return v;
}
/** Is a motion a charge (a direction held, then another)? */
export const isCharge = (motion) => typeof motion === 'string' && motion[0] === '[';

/** A recipe's own special (maybe `from` a shipped one) → a record compileSpecial reads. */
function readSpecial(id, rec, specials) {
  const where = `special '${id}'`;
  const base = rec.from ? specials[rec.from] : {};
  if (rec.from && !base) throw new Error(`versus: ${where} from '${rec.from}' is not a special`);
  const at = perStrength(rec.at);
  const baseAt = base.at ?? {};
  const out = {
    rps: 'rush', motion: '236', guard: 'mid', hitstop: 10, push: 180, meter: 40,
    ...base, ...rec,
    at: Object.fromEntries(STRENGTH_KEYS.map((k) => [k, { ...(baseAt[k] ?? {}), ...(at[k] ?? {}) }])),
    custom: true,
  };
  delete out.from;
  for (const k of ['load', 'strike', 'after', 'rest']) if (rec[k] !== undefined) out[k] = readPose(rec[k], `${where} ${k}`);
  if (!out.load || !out.strike) throw new Error(`versus: ${where} needs a load and a strike pose`);
  readMotion(out.motion, where);
  if (!STRIKE_SEGMENTS[out.limb]) throw new Error(`versus: ${where} limb is one of ${Object.keys(STRIKE_SEGMENTS).join(', ')}`);
  if (out.projectile && !(out.projectile.w > 0 && out.projectile.h > 0)) throw new Error(`versus: ${where} projectile is { w, h, y?, life? }`);
  if (out.projectile) out.projectile = { y: 0, life: 150, ...out.projectile };
  for (const k of STRENGTH_KEYS) {
    const row = out.at[k];
    readTune(row, `${where} at.${k}`);
    if (!isInt(row.startup)) throw new Error(`versus: ${where} at.${k} needs a startup`);
    if (!out.airborne && !isInt(row.recovery)) throw new Error(`versus: ${where} at.${k} needs a recovery (or the move is airborne)`);
    if (out.airborne && !(Array.isArray(row.vel) && isInt(row.landing))) throw new Error(`versus: ${where} at.${k} is airborne: it needs vel [x, y] and landing`);
    if (out.projectile && !isInt(row.speed)) throw new Error(`versus: ${where} at.${k} throws a projectile: it needs a speed`);
    if (row.damage === undefined && out.damage === undefined && !out.throw) throw new Error(`versus: ${where} at.${k} needs damage`);
  }
  return out;
}

/** A recipe's own super (from a shipped super, or the shape of a special) → a record compileSuper reads. */
function readSuper(id, rec, specials) {
  const where = `super '${id}'`;
  const like = SUPERS[rec.from];
  const out = { freeze: 40, invuln: 8, ...(like ?? {}), ...rec, from: like ? like.from : rec.from, custom: true };
  if (!specials[out.from]) throw new Error(`versus: ${where} from '${rec.from}' is a super or a special`);
  for (const k of ['startup', 'damage']) if (!isInt(out[k])) throw new Error(`versus: ${where} needs ${k}`);
  return out;
}

/** The shelves a recipe compiles against: the shipped ones plus its own. */
export function libraryOf(recipe = {}) {
  const lib = recipe.library ?? {};
  const specials = { ...SPECIALS };
  for (const [id, rec] of Object.entries(lib.specials ?? {})) specials[id] = readSpecial(id, rec, specials);
  const supers = { ...SUPERS };
  for (const [id, rec] of Object.entries(lib.supers ?? {})) supers[id] = readSuper(id, rec, specials);
  return { specials, supers };
}

/**
 * Reach costs frames: a strike that lands beyond an arm's length (relative to the body's height) pays a frame of
 * startup and of recovery per step of extra reach, so a long kick is slower than a jab on every body.
 */
export function reachTax(body, fam) {
  if (fam.stance === 'air') return 0;
  const J = seenJoints(rigJoints(body, fam.strike), fam.strike.spin);
  const [a, b] = STRIKE_SEGMENTS[fam.limb];
  const reach = segmentBox(J[a], J[b], body.limbR * 1.5)[2];
  return Math.max(0, Math.round((reach - body.height * 0.48) / (body.height * 0.09)));
}

// ── the body behind a strike ─────────────────────────────────────────────────────────────────────────────────

const KICK_LIMB = /^(toe|ankle|knee)([FB])$/, HAND_LIMB = /^(fist|elbow)([FB])$/;
// a thrust kick in a LINE (a family's `line`): the trunk set against the leg so the head, the hips and the heel stand
// within `bend` of one straight line (180), the head kept toward the target by `head` of the trunk's lean
const KICK_LINE = Object.freeze({ bend: 160, head: 0.45 });
// where a leg points, pelvis to ankle (degrees: 0 down, +90 forward), from its thigh's and shin's lines in the body's
// own proportion (a thigh to a shin and its ankle)
const legLine = (leg) => {
  const r = Math.PI / 180, x = 0.47 * Math.sin(leg[0] * r) + 0.53 * Math.sin(leg[1] * r), y = 0.47 * Math.cos(leg[0] * r) + 0.53 * Math.cos(leg[1] * r);
  return Math.atan2(x, y) / r;
};
const sameKey = (a, b) => JSON.stringify(a) === JSON.stringify(b);
// a knee bent by d degrees: the thigh forward, the shin back (the foot stays under it)
const kneeBent = (leg, d) => [leg[0] + d, leg[1] - d * 1.6, ...leg.slice(2)];

/**
 * A strike's keys with the whole body behind them, so every family moves as a body and not as a limb (a crouching
 * one by lowBody, a jumping one by airBody). Standing:
 *   a kick: THE KNEE LEADS. Its load is raised to a chamber at least the strike's height, the shin folded under it,
 *     and after contact it re-chambers before the foot comes down (unless it swings `through`, or is a `straight`-leg
 *     kick that rises with the knee locked). The trunk leans away from a high kick, the head kept on the target; a
 *     thrust kick (`line`) leans it until the head, the hips and the heel stand in a line (KICK_LINE). The
 *     weight comes over the standing leg (its foot under the hips, flat, the knee giving), the hips turn into the kick (a lead-leg kick opens the far hip forward, toward
 *     the camera; a rear-leg kick turns them over, away from it), and a rear-leg kick swings its arm down against
 *     the leg; coming home, its knee comes down folded (a `land` key) before the foot steps back into the guard.
 *     A turn or an arm the family authored is kept; an authored standing leg keeps its line, bent at least
 *     as far. (A rear-leg kick comes here already mirrored as a switch kick, by compileNormal: switchKick.)
 *   a punch: the drive is the body's, on top of whatever the arm does. The body coils back in the load; at the
 *     strike its hips drive forward and down onto the bending lead knee, and a rear hand brings the back knee in and
 *     its heel up.
 * The side view changes with it (the boxes follow the body, as they follow every pose).
 */
export function strikeBody(fam, rests = REST_POSES) {
  if (fam.stance === 'crouch') return lowBody(fam, rests.crouch ?? POSES.crouch);
  if (fam.stance === 'air') return airBody(fam);
  const rest = rests.stand ?? POSES.guard;
  const k = KICK_LIMB.exec(fam.limb), h = HAND_LIMB.exec(fam.limb);
  if (!k && !h) return fam;
  // a key the family left as a guard has it (the genre's or the fighter's own)
  const left = (p, key) => p[key] === undefined || sameKey(p[key], rest[key]) || sameKey(p[key], POSES.guard[key]);
  const load = { ...fam.load }, strike = { ...fam.strike };
  let follow = fam.follow ? { ...fam.follow } : undefined, land;
  if (k) {
    const S = k[2], K = `leg${S}`, U = `leg${S === 'F' ? 'B' : 'F'}`;
    const high = strike[K][0] >= 60 && k[1] !== 'knee';
    if (high) {
      // (a straight-leg kick, an axe kick, rises with the knee locked: no chamber to fold)
      const t = Math.max(load[K][0], Math.min(strike[K][0] + 8, 125));
      if (!fam.straight) load[K] = [t, Math.min(load[K][1], t - 115), load[K][2] ?? 90];
      const lean = -0.32 * (strike[K][0] - 40), torso = strike.torso ?? 0;
      if (torso < 30 && torso > lean) { strike.torso = lean; strike.head = Math.max(strike.head ?? torso, lean * 0.3); }
      if (!fam.through && !fam.straight) {
        if (!follow) follow = { ...load };
        else if (follow[K][0] < t - 10) follow[K] = [t - 6, Math.min(follow[K][1], t - 120), follow[K][2] ?? 90];
      } else if (fam.through && follow) {
        // swung through, the leg still folds before it comes home (a straight leg swung down would land under the
        // standing foot, and the body would stand on it)
        follow[K] = [follow[K][0], Math.min(follow[K][1], follow[K][0] - 110), follow[K][2] ?? 90];
      }
    }
    // a thrust kick in a line: the trunk leans away from the leg until the head, the hips and the heel line up (a side
    // kick's lean back, a back kick's pitch over the standing leg, its heel driven out behind)
    if (fam.line) {
      const a = legLine(strike[K]);
      strike.torso = Math.round(-a + Math.sign(a) * (180 - KICK_LINE.bend));
      strike.head = Math.round(strike.torso * KICK_LINE.head);
    }
    // the weight comes over the standing leg: its foot under the hips, flat, the knee giving under the kick (an
    // authored standing leg keeps its line, and gives at least as much)
    const stand = (d) => [2 + d, -10 - d * 1.6, 92];
    const gives = (leg, least) => { const short = least - (leg[0] - leg[1]); return short > 0 ? kneeBent(leg, short / 2.6) : leg; };
    if (left(load, U)) load[U] = stand(4); else load[U] = gives(load[U], 10);
    for (const p of [strike, ...(follow ? [follow] : [])]) p[U] = left(p, U) ? stand(high ? 10 : 6) : gives(p[U], high ? 16 : 10);
    if (strike.sway === undefined && high) {
      const turn = S === 'F' ? 45 : -60;
      strike.sway = turn; load.sway ??= -turn * 0.3;
      if (follow && follow.sway === undefined) follow.sway = turn * 0.8;
      if (S === 'B' && strike.twist === undefined) strike.twist = -20;
    }
    if (S === 'B' && high && left(strike, 'armB')) strike.armB = [-35, -20];
    // coming home, the knee comes down folded before the foot steps back into the guard: a leg swung straight down
    // from a high kick would pass under the standing foot and the body would stand on it
    if (high && !fam.land) {
      const r = rest[K] ?? POSES.guard[K], from = (follow ?? strike)[K];
      land = { ...rest, [U]: (follow ?? strike)[U], [K]: [(from[0] + r[0]) / 2, Math.min(r[1], (from[0] + r[0]) / 2 - 100), r[2] ?? 90] };
    }
  } else {
    // (on top of what the punch says: the drive is the body's, whatever the arm does)
    const S = h[2], hip = (p) => p.hip ?? rest.hip ?? [0, 0];
    const at = (p, key) => p[key] ?? rest[key] ?? POSES.guard[key];
    load.hip = [hip(load)[0] - 25, hip(load)[1] - 10];
    load.torso = (load.torso ?? rest.torso ?? 0) - 3;
    strike.hip = [hip(strike)[0] + 45, hip(strike)[1] - 20];
    strike.legF = kneeBent(at(strike, 'legF'), 7);
    if (S === 'B') { const b = at(strike, 'legB'); strike.legB = [b[0] + 6, b[1] - 8, Math.min(b[2] ?? 90, 64)]; }
    if (follow) follow.hip = [hip(follow)[0] + 35, hip(follow)[1] - 15];
  }
  return { ...fam, load, strike, ...(follow ? { follow } : {}), ...(land ? { land } : {}) };
}

/**
 * A crouching strike's body: it stays low. A kick (a low kick, a sweep) raises its knee before the shin swings and
 * folds it again after contact, keeps the trunk over it, the standing knee folds deeper, the hips turn into it by its leg, and the hand on the far side of the kick goes down to the floor; a
 * punch (or a head) drives the hips forward and the trunk over it, coiled back first. A key the family authored is
 * kept, and the drive goes on top.
 */
function lowBody(fam, rest) {
  const k = KICK_LIMB.exec(fam.limb), h = HAND_LIMB.exec(fam.limb) ?? (fam.limb === 'head' ? [, , 'F'] : null);
  if (!k && !h) return fam;
  const left = (p, key) => p[key] === undefined || sameKey(p[key], rest[key]) || sameKey(p[key], POSES.crouch[key]);
  const load = { ...fam.load }, strike = { ...fam.strike };
  let follow = fam.follow ? { ...fam.follow } : undefined;
  const hip = (p) => p.hip ?? rest.hip ?? [0, 0];
  if (k) {
    const S = k[2], K = `leg${S}`, U = `leg${S === 'F' ? 'B' : 'F'}`, A = `arm${S === 'F' ? 'B' : 'F'}`;
    // the knee comes up before the shin swings: a leg swung through straight down would reach under the standing
    // foot, and the body (standing on its lowest foot) would pop up off the floor
    // (low as the body is, the knee comes level with the hip before the shin passes under it)
    const t = Math.max(load[K][0], 96);
    load[K] = [t, Math.min(load[K][1], t - 100), load[K][2] ?? 90];
    // and folds again after contact, on the way home, for the same reason
    follow = follow ?? { ...strike };
    follow[K] = [t - 4, Math.min(follow[K][1], t - 105), follow[K][2] ?? 90];
    strike.torso = Math.max(strike.torso ?? rest.torso ?? 0, 30);
    for (const p of [strike, ...(follow ? [follow] : [])]) {
      p[U] = kneeBent(p[U] ?? rest[U], 6);
      if (left(p, A)) p[A] = [8, 4];
    }
    if (strike.sway === undefined) { strike.sway = S === 'F' ? 40 : -50; load.sway ??= -strike.sway * 0.3; }
  } else {
    load.hip = [hip(load)[0] - 20, hip(load)[1]];
    load.torso = (load.torso ?? rest.torso ?? 0) - 4;
    strike.hip = [hip(strike)[0] + 40, hip(strike)[1] - 10];
    strike.torso = (strike.torso ?? rest.torso ?? 0) + 6;
    if (h[2] === 'B' && strike.twist === undefined) strike.twist = -40;
  }
  return { ...fam, load, strike, ...(follow ? { follow } : {}) };
}

/**
 * A jumping strike's body: a kick tucks both knees in the load (the striking one chambered, the other drawn up) and
 * keeps the other knee tucked at contact; a punch turns the shoulders into it, the rear hand the furthest. A key the
 * family authored is kept.
 */
function airBody(fam) {
  const k = KICK_LIMB.exec(fam.limb), h = HAND_LIMB.exec(fam.limb);
  if (!k && !h) return fam;
  const left = (p, key) => p[key] === undefined || sameKey(p[key], POSES.jump[key]);
  const load = { ...fam.load }, strike = { ...fam.strike };
  if (k && k[1] !== 'knee') {
    const S = k[2], K = `leg${S}`, U = `leg${S === 'F' ? 'B' : 'F'}`;
    const t = Math.max(load[K][0], Math.min(strike[K][0] + 6, 120));
    load[K] = [t, Math.min(load[K][1], t - 120), load[K][2] ?? 90];
    if (left(load, U)) load[U] = [S === 'F' ? 50 : 80, S === 'F' ? -80 : -50, 70];
    if (left(strike, U)) strike[U] = [S === 'F' ? 40 : 70, S === 'F' ? -90 : -60, 70];
  } else if (h) {
    if (strike.twist === undefined) strike.twist = h[2] === 'B' ? -45 : 12;
    if (load.twist === undefined) load.twist = h[2] === 'B' ? 15 : -6;
    strike.torso = (strike.torso ?? 0) + 8;
  }
  return { ...fam, load, strike };
}

/** A recipe's strings → each as its slots joined by '>' (versus-core.js reads a string's next press off them). */
function readStrings(list, moves, id) {
  if (!Array.isArray(list) || !list.every((s) => Array.isArray(s) && s.length >= 2 && s.length <= 10 && s.every((slot) => typeof slot === 'string' && moves[slot] && moves[slot].kind === 'normal'))) {
    throw new Error(`versus: ${id} strings is a list of strings, each 2 to 10 of its normals' slots in order`);
  }
  return list.map((s) => s.join('>'));
}

/** A normal slot (`stand.M`) with its family, strength and tune → a compiled move. */
export function compileNormal(body, slot, { family, strength, tune, hero } = {}, weapon = null, rests = REST_POSES) {
  if (hero !== undefined) return compileHeroNormal(body, slot, { hero, strength, tune }, rests);
  if (!FAMILIES[family]) throw new Error(`versus: ${slot} family '${family}' is not one of ${Object.keys(FAMILIES).join(', ')}`);
  // (a rear-leg kick thrown as a switch kick, the far leg kicking; but not on a limbs scheme's button, which names its limb)
  const fam = strikeBody((LIMB_SLOTS.includes(slot) ? null : switchKick(FAMILIES[family])) ?? FAMILIES[family], rests);
  const [stance, letter] = slot.split('.');
  if (fam.stance !== stance) throw new Error(`versus: ${slot} wants a ${stance} family; '${family}' is a ${fam.stance} move`);
  const T = readTune(tune, slot);
  refuse(T, [...SHAPE_KEYS, ...STRENGTH_ROWS], slot, 'a normal');
  if (stance === 'air') refuse(T, ['adv', 'travel', 'armor', 'riposte'], slot, 'an air normal (a jump-in flies its arc; its stun is its strength\'s)');
  const st = STRENGTHS[strength ?? letter];
  const m = baseMove(slot, 'normal', stance, fam.limb);
  m.id = family;
  m.strength = strength ?? letter;
  const armed = armedFor(m, fam, weapon);
  if (armed) m.armed = true;
  const tax = reachTax(body, fam);
  const tempo = fam.tempo * (armed ? weapon.tempo : 1);
  const blade = armed && stance !== 'air' ? bladeTax(body, weapon) : { startup: 0, recovery: 0 };
  m.startup = Math.max(3, Math.round(st.startup * tempo) + tax + blade.startup);
  m.active = st.active;
  m.recovery = Math.max(4, Math.round(st.recovery * tempo) + tax + blade.recovery);
  // (a switch kick's step up and back is laid inside the kick's own frames: it costs a frame only where its startup or
  // its recovery is too short to hold the step, so a kick keeps the frame data it had thrown by the near leg)
  if (fam.switch) { m.switch = true; m.startup = Math.max(m.startup, SWITCH.frames + SWITCH.shift + 3); m.recovery = Math.max(m.recovery, SWITCH.frames + SWITCH.shift + 4); }
  // (a family may hit harder than its strength, push further, or carry the body in: a haymaker, a teep, a charge)
  m.damage = Math.round(st.damage * (armed ? weapon.damage : 1) * (fam.damage ?? 1));
  m.hitstop = st.hitstop;
  m.push = fam.push ?? st.push;
  if (fam.travel) m.travel = fam.travel;
  m.meter = st.meter;
  m.guard = fam.guard ?? (stance === 'air' ? 'overhead' : 'mid');
  m.knock = fam.knock ?? 'none';
  m.antiAir = !!fam.antiAir;
  // (its level in a trade: its strength's, versus-library.js PRIORITY)
  m.priority = st.priority;
  if (armed) m.disjoint = weapon.length;
  const adv = applyTune(m, T, { ...st.adv, ...(fam.adv ?? {}) });
  primitives(m, T, slot);
  if (T.hits !== undefined) {
    // a multi-hit normal: its damage is the total, shared, one hit every active / hits frames
    if (T.hits > m.active) throw new Error(`versus: ${slot} tune.hits ${T.hits} needs at least as many active frames (${m.active})`);
    m.hits = T.hits;
    m.rehit = m.hits > 1 ? Math.floor(m.active / m.hits) : 0;
    m.damage = Math.round(m.damage / m.hits);
  }
  m.total = m.startup + m.active - 1 + m.recovery;
  if (stance === 'air') {
    [m.hitstun, m.blockstun] = AIR_STUN[m.strength];
  } else {
    m.hitstun = stunFor(m, adv.hit);
    m.blockstun = stunFor(m, adv.block);
    m.cancel = ['special', 'super'];
    if (m.strength === 'L') m.chain = ['stand.L', 'crouch.L'];
  }
  m.frames = layFrames(body, m, fam, weapon, rests);
  m.reach = reachOf(m.frames);
  return m;
}

/**
 * A normal that is a CHARACTER'S OWN STRIKE (versus-hero.js: its clip solved on its rig and laid into the plane, a track
 * of poses over the clip's phase): the slot's strength row's frame data, the track RETIMED to it as a fighting game's
 * animation is authored to its frames: from the guard to its contact over the startup (slow out of the guard, fastest
 * into the hit), the contact held through the active frames, the rest of the clip over the recovery. Its boxes are
 * laid on the fighter's own body as every move's are (the trunk and the legs, the striking arm while it is out; on the
 * active frames the hit, the forearm and the fist). A tune moves its frame data as any normal's.
 */
export function compileHeroNormal(body, slot, { hero, strength, tune } = {}, rests = REST_POSES) {
  const T = readTune(tune, slot);
  refuse(T, [...SHAPE_KEYS, ...STRENGTH_ROWS, 'hits'], slot, "a character's own strike");
  const [stance, letter] = slot.split('.');
  if (stance === 'air') throw new Error(`versus: ${slot} is an air normal; a character's own strikes are thrown from the ground`);
  if (!hero || !Array.isArray(hero.poses) || hero.poses.length < 3 || !(hero.contact > 0 && hero.contact < 1) || !['F', 'B'].includes(hero.hand)) throw new Error(`versus: ${slot} hero is a track { word, hand: 'F' | 'B', contact (0 … 1), poses: [the fight's poses over the clip] } (versus-hero.js heroTrack)`);
  const st = STRENGTHS[strength ?? letter], limb = hero.hand === 'F' ? 'fistF' : 'fistB';
  const m = baseMove(slot, 'normal', stance, limb);
  m.id = hero.word ?? 'strike'; m.strength = strength ?? letter; m.hero = true;
  m.startup = st.startup; m.active = st.active; m.recovery = st.recovery;
  m.damage = st.damage; m.hitstop = st.hitstop; m.push = st.push; m.meter = st.meter; m.guard = 'mid'; m.knock = 'none'; m.priority = st.priority;
  const adv = applyTune(m, T, st.adv);
  primitives(m, T, slot);
  m.total = m.startup + m.active - 1 + m.recovery;
  m.hitstun = stunFor(m, adv.hit); m.blockstun = stunFor(m, adv.block);
  m.cancel = ['special', 'super'];
  if (m.strength === 'L') m.chain = ['stand.L', 'crouch.L'];
  // the clip at a share of its phase, between its samples
  const P = hero.poses, N = P.length - 1, at = (u) => { const f = Math.max(0, Math.min(1, u)) * N, i = Math.min(N - 1, Math.floor(f)); return lerpPose(P[i], P[i + 1], f - i); };
  const c = hero.contact, hold = Math.min(0.04, (1 - c) / 4), lastActive = m.startup + m.active - 1, n = m.total;
  const shareOf = (f) => (f < m.startup ? c * accel(f / m.startup) : f <= lastActive ? c + hold * ((f - m.startup) / Math.max(1, m.active - 1)) : c + hold + (1 - c - hold) * ease((f - lastActive) / Math.max(1, n - lastActive)));
  const frames = [null], loadAt = Math.max(1, Math.round((m.startup - 1) * 0.6)), limbOut = lastActive + Math.ceil(m.recovery / 3);
  for (let f = 1; f <= n; f++) {
    const u = shareOf(f), pose = at(u), J = rigJoints(body, pose);
    // (`u`: the share of the character's own clip this frame shows, so an arena drawing its own body plays the clip there)
    const fr = { pose, u: Math.round(u * 1e4) / 1e4, hurt: hurtOf(body, J, f >= loadAt && f <= limbOut ? limb : null) };
    if (f >= m.startup && f <= lastActive) { const [a, b] = STRIKE_SEGMENTS[limb]; fr.hit = roundBox(segmentBox(J[a], J[b], body.limbR * 1.5)); }
    frames.push(fr);
  }
  m.frames = frames;
  m.reach = reachOf(frames);
  return m;
}

/** The throw: its reach a short arm's length from the body, shorter than any normal. */
export function compileThrow(body, slot = 'throw', over = {}) {
  const m = baseMove(slot, 'throw', 'stand', THROW.limb);
  Object.assign(m, { id: 'throw', startup: THROW.startup, active: THROW.active, recovery: THROW.recovery, damage: THROW.damage, hitstop: 0, push: 0, meter: THROW.meter });
  const T = readTune(over.tune, slot);
  refuse(T, [...THROW_IGNORES, ...STRENGTH_ROWS], slot, 'a throw');
  m.throw = { range: Math.round(body.bodyR * PUSH_HALF + body.upper * 0.9 * (T.reach ?? over.reach ?? 1)), tech: over.techable === false ? 0 : THROW.tech, clinch: over.clinch ?? THROW.clinch };
  if (over.damage) m.damage = over.damage;
  applyTune(m, T, {});
  primitives(m, T, slot);
  m.total = m.startup + m.active - 1 + m.recovery;
  m.frames = layFrames(body, m, THROW, null, over.rests);
  m.reach = m.throw.range;
  return m;
}

/** A special's or a super's level in a trade (versus-library.js PRIORITY): its record's, a number or one per strength;
 * else its kind's (a reversal 0); else its strength's, or a super's. */
function priorityOf(rec, strength, rps) {
  const v = rec !== null && typeof rec === 'object' ? rec[strength] : rec;
  if (v !== undefined) {
    if (!(isInt(v) && v >= 0 && v <= PRIORITY_MAX)) throw new Error(`versus: priority is a whole number from 0 to ${PRIORITY_MAX}, or one per strength { L, M, H }`);
    return v;
  }
  if (PRIORITY.rps[rps] !== undefined) return PRIORITY.rps[rps];
  return strength ? STRENGTHS[strength].priority : PRIORITY.super;
}

/**
 * A special at a strength (L / M / H) → a compiled move. o: { lib (the specials shelf, libraryOf), tune, weapon }.
 */
export function compileSpecial(body, slot, id, strength = 'M', o = {}) {
  const lib = o.lib ?? SPECIALS;
  const base = lib[id];
  if (!base) throw new Error(`versus: special '${id}' is not one of ${Object.keys(lib).join(', ')}`);
  const T = tuneAt(readTune(o.tune, slot), strength);
  if (base.throw) refuse(T, [...THROW_IGNORES, 'speed'], slot, `${id} (a command throw)`);
  else {
    if (!base.projectile) refuse(T, ['speed'], slot, `${id} (it throws no projectile)`);
    else refuse(T, ['adv', 'hits', 'active', 'guard', 'knock', 'juggle'], slot, `${id} (a projectile is blocked mid, hits once and its stun is its own)`);
    if (!base.airborne) refuse(T, ['vel', 'landing'], slot, `${id} (it does not leave the ground)`);
    else refuse(T, ['recovery', 'adv'], slot, `${id} (airborne: it ends on landing, a tune sets landing)`);
    refuse(T, ['reach'], slot, `${id} (only a throw reaches)`);
  }
  // a tune rides the strength's row (frames, damage, travel, …) and the record (guard, chip, hitstop, …)
  const at = { ...base.at[strength], ...T, adv: { ...(base.adv ?? {}), ...(base.at[strength].adv ?? {}), ...(T.adv ?? {}) } };
  const sp = { ...base, ...T, knock: base.knock };
  if (sp.throw) {
    const m = compileThrow(body, slot, { reach: at.reach, techable: false, clinch: sp.clinch, damage: at.damage, rests: o.rests });
    Object.assign(m, { id, kind: 'special', strength, rps: sp.rps, startup: at.startup, active: at.active ?? 3, recovery: at.recovery, meter: sp.meter ?? m.meter });
    if (at.travel) m.travel = at.travel;
    primitives(m, at, `${slot}.${strength}`);
    if (T.invuln === undefined && base.invuln) primitives(m, { invuln: base.invuln }, slot);
    m.total = m.startup + m.active - 1 + m.recovery;
    m.frames = layFrames(body, m, sp, null, o.rests);
    if (m.tuned === undefined && Object.keys(T).length) m.tuned = Object.keys(T);
    return m;
  }
  const m = baseMove(slot, 'special', 'stand', sp.limb);
  Object.assign(m, { id, strength, rps: sp.rps, guard: sp.guard ?? 'mid', knock: at.knock ?? sp.knock ?? 'none', chip: sp.chip ?? 0, hitstop: sp.hitstop ?? 10, push: sp.push ?? 180, meter: sp.meter ?? 40 });
  m.damage = at.damage ?? sp.damage;
  m.priority = priorityOf(at.priority ?? base.priority, strength, sp.rps);
  m.startup = at.startup;
  m.active = at.active ?? 1;
  m.hits = sp.hits ?? 1;
  m.rehit = m.hits > 1 ? Math.max(1, Math.floor(m.active / m.hits)) : 0;
  m.damage = Math.round(m.damage / m.hits); // a multi-hit's damage is its total, shared
  m.juggle = !!sp.juggle;
  m.cancel = ['super'];
  if (isInt(at.invuln)) m.invuln.push([1, at.invuln, 'strike'], [1, at.invuln, 'projectile']);
  else primitives(m, { invuln: at.invuln }, `${slot}.${strength}`);
  primitives(m, { armor: at.armor ?? sp.armor, profile: at.profile ?? sp.profile, riposte: at.riposte ?? sp.riposte }, `${slot}.${strength}`);
  if (sp.airborne) {
    m.airborne = [sp.airborne, 999];
    m.vel = { [sp.airborne]: at.vel };
    m.landing = at.landing;
    m.recovery = 20; // the fall after the active frames; the move ends on landing
    m.invuln.push([sp.airborne, 999, 'throw']);
  } else {
    m.recovery = at.recovery;
  }
  if (at.travel) m.travel = at.travel;
  if (armedFor(m, sp, o.weapon)) m.armed = true;
  if (m.armed) { m.damage = Math.round(m.damage * o.weapon.damage); m.disjoint = o.weapon.length; }
  m.total = m.startup + m.active - 1 + m.recovery;
  if (sp.projectile) {
    m.projectile = { ...sp.projectile, speed: at.speed, damage: m.damage, chip: m.chip, hitstun: PROJECTILE_STUN[0], blockstun: PROJECTILE_STUN[1], hits: 1, rehit: 0, hitstop: m.hitstop, push: m.push };
    m.active = 1;
    m.hitstun = PROJECTILE_STUN[0];
    m.blockstun = PROJECTILE_STUN[1];
  } else if (m.airborne) {
    m.hitstun = 60; // launched: the fall and the knockdown take over
    m.blockstun = 20;
  } else {
    const adv = { hit: 0, block: -4, ...at.adv };
    m.hitstun = stunFor(m, adv.hit);
    m.blockstun = stunFor(m, adv.block);
  }
  if (Object.keys(T).length) m.tuned = Object.keys(T);
  // THE TRAVERSAL's: a move that strikes nothing (`nohit`: a roll, a blink, a hop), untouchable by `invuln`'s kinds while
  // it moves, and passing `through` the opponent while it travels (the push boxes off)
  if (Array.isArray(sp.invuln) && sp.invuln.every((k) => typeof k === 'string')) for (const k of sp.invuln) m.invuln.push([1, m.startup + m.active - 1, k]);
  if (sp.through) m.through = [2, m.startup + m.active - 1];
  m.frames = layFrames(body, m, { ...sp, after: sp.after ?? (m.airborne ? POSES.fall : undefined) }, o.weapon, o.rests);
  if (sp.nohit) {
    for (const fr of m.frames) if (fr && fr.hit) delete fr.hit;
    m.nohit = true; m.damage = 0; m.chip = 0;
  }
  m.reach = reachOf(m.frames);
  // ALL ROUND (`around`: the desperation's spin): its box reaches behind the body as far as in front of it
  if (sp.around) for (const fr of m.frames) if (fr && fr.hit) fr.hit = [-fr.hit[2], fr.hit[1], fr.hit[2], fr.hit[3]];
  // its PRICE (`price`): the health it costs the one who throws it, the first time it lands (never the last of it)
  if (sp.price !== undefined) {
    if (!(isInt(sp.price) && sp.price > 0)) throw new Error(`versus: special '${id}' price is whole health points, over 0`);
    m.price = sp.price;
  }
  return m;
}

/**
 * A REKKA's stages (a special with `stages`): stage 1 the special as it is, each later one its record over the first's
 * (its limb, its strike, its knock), its frame rows scaled (`scale`: damage, startup, recovery). → the stage records,
 * each a special compileSpecial reads.
 */
export function rekkaStages(base) {
  return base.stages.map((st, k) => {
    if (!k) return { ...base, stages: undefined };
    const sc = st.scale ?? {}, row = (r) => ({ ...r, ...Object.fromEntries(['damage', 'startup', 'recovery'].filter((f) => sc[f] !== undefined && r[f] !== undefined).map((f) => [f, Math.max(f === 'damage' ? 1 : 2, Math.round(r[f] * sc[f]))])), ...(st.adv ? { adv: { ...(r.adv ?? {}), ...st.adv } } : {}) });
    const { scale: _s, adv: _a, ...own } = st;
    return { ...base, ...own, stages: undefined, at: Object.fromEntries(Object.entries(base.at).map(([k2, r]) => [k2, row(r)])) };
  });
}

/**
 * A lock super's script (versus-core.js lockStep): `kind` 'combo' (in the fight) or 'cutscene' (the clock stops, the
 * page cuts away), `hits` blows (the catch the first) one every `every` frames, the caught body held `gap` mm in
 * front, the `finish` down or launch. Its damage is the super's, split over the blows (the last takes what is left).
 * A grounded strike's only: a projectile, a throw or a leap lands its own way. Blocked, the catch is one blocked blow.
 */
export const LOCK_KINDS = Object.freeze(['combo', 'cutscene']);
function readLock(L, id, m, damage) {
  const where = `super '${id}' lock`;
  if (!L || typeof L !== 'object' || Array.isArray(L)) throw new Error(`versus: ${where} is { kind, hits, every, finish?, gap? }`);
  if (m.projectile || m.throw || m.airborne) throw new Error(`versus: ${where}: only a grounded strike locks (a projectile, a throw or a leap lands its own way)`);
  if (!LOCK_KINDS.includes(L.kind)) throw new Error(`versus: ${where}.kind is one of ${LOCK_KINDS.join(', ')}`);
  for (const [k, lo, hi] of [['hits', 2, 20], ['every', 2, 60], ['gap', 300, 1500]]) {
    if (L[k] !== undefined && (!isInt(L[k]) || L[k] < lo || L[k] > hi)) throw new Error(`versus: ${where}.${k} is a whole number from ${lo} to ${hi}`);
  }
  if (!isInt(L.hits) || !isInt(L.every)) throw new Error(`versus: ${where} needs hits and every`);
  if (L.finish !== undefined && L.finish !== 'down' && L.finish !== 'launch') throw new Error(`versus: ${where}.finish is down or launch`);
  // the catch is one blow, so a blocked lock super is one blocked blow
  m.hits = 1; m.rehit = 0; m.damage = damage;
  const per = Math.floor(damage / L.hits), beats = Array.from({ length: L.hits }, () => per);
  beats[L.hits - 1] += damage - per * L.hits;
  return { kind: L.kind, every: L.every, gap: L.gap ?? 650, finish: L.finish ?? 'down', beats };
}

/** The super: its special's shape at full meter, invincible to start, with a freeze. o: { lib, supers, tune, weapon }. */
export function compileSuper(body, id, o = {}) {
  const supers = o.supers ?? SUPERS;
  const lib = o.lib ?? SPECIALS;
  const base = supers[id];
  if (!base) throw new Error(`versus: super '${id}' is not one of ${Object.keys(supers).join(', ')}`);
  const T = readTune(o.tune, 'super');
  const su = { ...base, ...T };
  const sp = lib[su.from];
  refuse(T, STRENGTH_ROWS, 'super', 'a super (it has one strength)');
  const shot = !!(su.projectile ?? (sp.projectile && su.speed));
  if (sp.throw) refuse(T, [...THROW_IGNORES, 'speed'], 'super', `${id} (a throw)`);
  else {
    if (!shot) refuse(T, ['speed'], 'super', `${id} (it throws no projectile)`);
    else refuse(T, ['adv', 'active', 'guard', 'knock', 'juggle'], 'super', `${id} (a projectile is blocked mid, knocks down and its stun is its own)`);
    if (!sp.airborne) refuse(T, ['vel', 'landing'], 'super', `${id} (it does not leave the ground)`);
    else refuse(T, ['recovery', 'adv'], 'super', `${id} (airborne: it ends on landing, a tune sets landing)`);
    refuse(T, ['reach'], 'super', `${id} (only a throw reaches)`);
  }
  let m;
  if (sp.throw) {
    m = compileThrow(body, 'super', { reach: su.reach, techable: false, clinch: su.clinch, damage: su.damage, rests: o.rests });
    Object.assign(m, { startup: su.startup, active: su.active ?? 4, recovery: su.recovery });
    if (su.travel) m.travel = su.travel;
  } else {
    m = baseMove('super', 'super', 'stand', sp.limb);
    Object.assign(m, { guard: su.guard ?? sp.guard ?? 'mid', knock: su.knock ?? 'down', chip: su.chip ?? 30, hitstop: su.hitstop ?? 6, push: su.push ?? 120, damage: su.damage, startup: su.startup, active: su.active ?? 1 });
    m.hits = su.hits ?? 1;
    m.rehit = su.rehit ?? 0;
    m.juggle = su.juggle ?? true;
    if (sp.airborne) {
      m.airborne = [sp.airborne, 999];
      m.vel = { [sp.airborne]: su.vel };
      m.landing = su.landing;
      m.recovery = 24;
    } else m.recovery = su.recovery;
    if (su.travel) m.travel = su.travel;
  }
  Object.assign(m, { id, kind: 'super', cost: SUPER_COST, freeze: su.freeze, rps: sp.rps });
  if (!m.throw) m.priority = priorityOf(su.priority, null, sp.rps);
  if (su.meter !== undefined) m.meter = su.meter;
  if (isInt(su.invuln)) m.invuln = [...m.invuln, [1, su.invuln, 'strike'], [1, su.invuln, 'projectile'], [1, su.invuln, 'throw']];
  else primitives(m, { invuln: su.invuln }, 'super');
  primitives(m, { armor: su.armor, profile: su.profile, riposte: su.riposte }, 'super');
  if (armedFor(m, sp, o.weapon)) m.armed = true;
  if (m.armed) { m.damage = Math.round(m.damage * o.weapon.damage); m.disjoint = o.weapon.length; }
  m.total = m.startup + m.active - 1 + m.recovery;
  const projectile = su.projectile ?? (sp.projectile && su.speed ? { ...sp.projectile } : null);
  if (projectile) {
    const hits = su.hits ?? 1;
    m.projectile = { y: 0, life: 90, ...projectile, speed: su.speed, damage: Math.round(su.damage / hits), chip: Math.round((su.chip ?? 30) / hits), hitstun: 30, blockstun: 20, hits, rehit: su.rehit ?? 0, hitstop: su.hitstop ?? 4, push: su.push ?? 60 };
    m.active = 1;
    m.total = m.startup + m.recovery;
  }
  if (!m.throw) {
    if (m.hits > 1 && !m.projectile) m.damage = Math.round(m.damage / m.hits);
    const adv = { hit: 20, block: -16, ...(T.adv ?? {}) };
    m.hitstun = m.airborne ? 60 : stunFor(m, adv.hit);
    m.blockstun = stunFor(m, adv.block);
  }
  if (su.lock !== undefined) m.lock = readLock(su.lock, id, m, su.damage);
  if (Object.keys(T).length) m.tuned = Object.keys(T);
  m.frames = layFrames(body, m, { ...sp, after: sp.after ?? (m.airborne ? POSES.fall : undefined) }, o.weapon, o.rests);
  // an INSTALL (`install`, a STATES row): the super strikes nothing (`nohit`) and grants the state as it starts
  if (su.nohit) { for (const fr of m.frames) if (fr && fr.hit) delete fr.hit; m.nohit = true; m.damage = 0; m.chip = 0; }
  if (su.install !== undefined) {
    if (!STATES[su.install]) throw new Error(`versus: super '${id}' install is a state (${STATE_IDS.join(', ')})`);
    m.install = su.install;
  }
  m.reach = m.throw ? m.throw.range : reachOf(m.frames);
  return m;
}

/** Derived advantage on hit and on block, from the first active frame (what a frame-data table prints). */
export function frameAdvantage(m) {
  if (m.stance === 'air') return { hit: null, block: null }; // a jump-in's advantage is the height it hits at
  if (m.throw || m.projectile || m.knock !== 'none' || m.airborne) return { hit: null, block: m.airborne ? -(m.landing + 20) : (m.throw ? null : m.blockstun - (m.total - m.startup)) };
  const after = m.total - (m.startup + (m.hits - 1) * m.rehit);
  return { hit: m.hitstun - after, block: m.blockstun - after };
}

// the movement a recipe may set: whole numbers from a floor to a ceiling (the sim's state stays integers)
const MOVEMENT_DIALS = {
  walk: { f: [0, 400], b: [0, 400] },
  jump: { prejump: [1, 30], vy: [1, 400], g: [1, 100], vx: [0, 400], landing: [0, 60] },
  dashF: { frames: [1, 99], dist: [0, 9999] },
  dashB: { frames: [1, 99], dist: [0, 9999], invuln: [0, 99] },
};
// the STANCE a fighter stands in (degrees; versus-figure.js reads it, the sim never does): how far the chest opens to
// the camera, how far the hips follow, and the SIDE TILT, the trunk bent toward the camera so the shoulder line runs on
// a diagonal and the torso reads in the silhouette
export const STANCE_DIALS = { open: [0, 70], hips: [0, 60], tilt: [-20, 25], stoop: [0, 30] };
export const DEFAULT_STANCE = Object.freeze({ open: 45, hips: 28, tilt: 8 });
export const BODY_DIALS = { height: [1000, 2600], arm: [0.5, 2], leg: [0.5, 2], torso: [0.5, 2], girth: [0.5, 2] };

function readDials(v, dials, where) {
  if (v === undefined) return;
  if (!v || typeof v !== 'object' || Array.isArray(v)) throw new Error(`versus: ${where} is { ${Object.keys(dials).join(', ')} }`);
  for (const [k, n] of Object.entries(v)) {
    if (!dials[k]) throw new Error(`versus: ${where} has no '${k}' (one of ${Object.keys(dials).join(', ')})`);
    const [lo, hi] = dials[k];
    if (!(isInt(n) && n >= lo && n <= hi)) throw new Error(`versus: ${where}.${k} is a whole number from ${lo} to ${hi}`);
  }
}

/** A recipe's cast, body and movement; throws naming what it cannot read. */
export function readMovement(recipe) {
  const id = recipe.id ?? 'fighter';
  if (recipe.cast !== undefined && !VERSUS_CASTS[recipe.cast]) throw new Error(`versus: ${id} cast '${recipe.cast}' is one of ${Object.keys(VERSUS_CASTS).join(', ')}`);
  if (recipe.body !== undefined) {
    if (!recipe.body || typeof recipe.body !== 'object' || Array.isArray(recipe.body)) throw new Error(`versus: ${id} body is { ${Object.keys(BODY_DIALS).join(', ')} }`);
    for (const [k, n] of Object.entries(recipe.body)) {
      if (!BODY_DIALS[k]) throw new Error(`versus: ${id} body has no '${k}' (one of ${Object.keys(BODY_DIALS).join(', ')})`);
      const [lo, hi] = BODY_DIALS[k];
      if (!(typeof n === 'number' && n >= lo && n <= hi)) throw new Error(`versus: ${id} body.${k} is a number from ${lo} to ${hi}`);
    }
  }
  if (recipe.stance !== undefined) {
    if (!recipe.stance || typeof recipe.stance !== 'object' || Array.isArray(recipe.stance)) throw new Error(`versus: ${id} stance is { ${Object.keys(STANCE_DIALS).join(', ')} } (degrees)`);
    for (const [k, n] of Object.entries(recipe.stance)) {
      if (!STANCE_DIALS[k]) throw new Error(`versus: ${id} stance has no '${k}' (one of ${Object.keys(STANCE_DIALS).join(', ')})`);
      const [lo, hi] = STANCE_DIALS[k];
      if (!(typeof n === 'number' && n >= lo && n <= hi)) throw new Error(`versus: ${id} stance.${k} is degrees from ${lo} to ${hi}`);
    }
  }
  if (recipe.tradition !== undefined && !TRADITIONS[recipe.tradition]) throw new Error(`versus: ${id} tradition '${recipe.tradition}' is one of ${Object.keys(TRADITIONS).join(', ')}`);
  if (recipe.hp !== undefined && !(isInt(recipe.hp) && recipe.hp >= 1 && recipe.hp <= 99999)) throw new Error(`versus: ${id} hp is a whole number from 1 to 99999`);
  readDials(recipe.walk, MOVEMENT_DIALS.walk, `${id} walk`);
  readDials(recipe.jump, MOVEMENT_DIALS.jump, `${id} jump`);
  if (recipe.dash !== undefined) {
    if (!recipe.dash || typeof recipe.dash !== 'object' || Array.isArray(recipe.dash)) throw new Error(`versus: ${id} dash is { f?, b? }`);
    for (const k of Object.keys(recipe.dash)) if (k !== 'f' && k !== 'b') throw new Error(`versus: ${id} dash has no '${k}' (f, b)`);
    readDials(recipe.dash.f, MOVEMENT_DIALS.dashF, `${id} dash.f`);
    readDials(recipe.dash.b, MOVEMENT_DIALS.dashB, `${id} dash.b`);
  }
}

// a fighter's rests stooped (the air's left as it is: a jump's tuck is its own)
const stoopRests = (R, stoop, body) => Object.fromEntries(Object.entries(R).map(([k, pose]) => [k, k === 'air' ? pose : stoopPose(pose, stoop, body)]));

/** A recipe → the compiled fighter (plain data). */
export function compileFighter(recipe) {
  if (!recipe || typeof recipe !== 'object') throw new Error('versus: a fighter recipe is an object');
  readMovement(recipe);
  const body = versusBody(recipe.cast ?? 'heroic', recipe.body ?? {});
  const weapon = readWeapon(recipe.weapon, body);
  // (the element its limbs carry, versus-fx.js: drawn, never read by the sim)
  const element = readElement(recipe.element, `${recipe.id ?? 'fighter'} element`);
  // a tradition's guard is where every move starts and comes home (none: the genre's own)
  const trad = traditionRests(recipe.tradition);
  // (a character's own guard, versus-hero.js: where its moves start and come home, its idle's stand)
  // (its walk the guard's, its legs striding as the walk's: the arms held up as it stands)
  const heroGuard = recipe.guard ? readPose(recipe.guard, `${recipe.id ?? 'fighter'} guard`) : null;
  const made = heroGuard ? { ...(trad ?? { crouch: POSES.crouch, air: POSES.jump }), stand: heroGuard, walkA: { ...heroGuard, legF: POSES.walkA.legF, legB: POSES.walkA.legB }, walkB: { ...heroGuard, legF: POSES.walkB.legF, legB: POSES.walkB.legB } } : trad;
  // (a stance that STOOPS, a beast's head carried low: its rests sunk, the stand, the crouch and the walk, its moves'
  // own poses as they are; versus-rig.js stoopPose)
  const stoop = recipe.stance?.stoop ?? 0;
  const own = stoop > 0 ? stoopRests(made ?? { ...REST_POSES, walkA: POSES.walkA, walkB: POSES.walkB }, stoop, body) : made;
  const rests = own ?? REST_POSES;
  const { specials, supers } = libraryOf(recipe);
  const moves = {};
  for (const slot of NORMAL_SLOTS) {
    const n = recipe.normals?.[slot];
    if (!n) throw new Error(`versus: ${recipe.id ?? 'fighter'} has no ${slot} (normals: ${NORMAL_SLOTS.join(', ')})`);
    moves[slot] = compileNormal(body, slot, n, weapon, rests);
  }
  // the four limbs (system 'limbs'): a normal per limb at each ground stance, when the recipe carries them
  if (recipe.limbs !== undefined) {
    if (!recipe.limbs || typeof recipe.limbs !== 'object') throw new Error(`versus: ${recipe.id ?? 'fighter'} limbs is { ${LIMB_SLOTS.join(', ')} }`);
    for (const slot of LIMB_SLOTS) {
      const n = recipe.limbs[slot];
      if (!n || !n.strength) throw new Error(`versus: ${recipe.id ?? 'fighter'} limbs has no ${slot} ({ family, strength })`);
      moves[slot] = compileNormal(body, slot, n, weapon, rests);
    }
  }
  moves.throw = compileThrow(body, 'throw', { tune: recipe.throw?.tune, rests });
  // its COMMAND NORMALS (forward + a button: an overhead, COMMAND_SLOTS), each a stand normal read off the stick
  if (recipe.commands !== undefined) {
    if (!recipe.commands || typeof recipe.commands !== 'object' || Array.isArray(recipe.commands)) throw new Error(`versus: ${recipe.id ?? 'fighter'} commands is { ${COMMAND_SLOTS.join(', ')} }`);
    for (const [slot, n] of Object.entries(recipe.commands)) {
      if (!COMMAND_SLOTS.includes(slot)) throw new Error(`versus: ${recipe.id ?? 'fighter'} commands.${slot} is not a command (${COMMAND_SLOTS.join(', ')}: forward + a button)`);
      const st = slot.split('.')[1];
      const m = compileNormal(body, `stand.${st}`, { ...n, strength: n?.strength ?? st }, weapon, rests);
      m.slot = slot; m.command = 'forward';
      // (an overhead is slow on purpose: its level a heavy's, so no faster button outranks it, versus-laws.js priority-pays)
      if (n?.tune?.priority === undefined) m.priority = STRENGTHS.H.priority;
      moves[slot] = m;
    }
  }
  for (const dir of SPECIAL_SLOTS) {
    const s = recipe.specials?.[dir];
    if (!s) continue;
    const motion = readMotion(s.motion ?? specials[s.id].motion, `special.${dir}`);
    for (const st of ['L', 'M', 'H']) {
      // (a rekka: each later stage its own move, the one before naming it: the same motion again goes on to it)
      if (specials[s.id].stages) {
        const stages = rekkaStages(specials[s.id]);
        stages.forEach((rec, k) => {
          const key = k ? `special.${dir}.${st}~${k + 1}` : `special.${dir}.${st}`;
          const m = compileSpecial(body, k ? `special.${dir}~${k + 1}` : `special.${dir}`, s.id, st, { lib: { [s.id]: rec }, tune: s.tune, weapon, rests });
          m.motion = motion;
          if (k + 1 < stages.length) m.rekka = `special.${dir}.${st}~${k + 2}`;
          if (k) m.stage = k + 1;
          moves[key] = m;
        });
        continue;
      }
      const m = compileSpecial(body, `special.${dir}`, s.id, st, { lib: specials, tune: s.tune, weapon, rests });
      m.motion = motion;
      moves[`special.${dir}.${st}`] = m;
    }
  }
  if (recipe.super) moves.super = compileSuper(body, recipe.super.id, { lib: specials, supers, tune: recipe.super.tune, weapon, rests });
  for (const m of Object.values(moves)) m.adv = frameAdvantage(m);
  // its strings (system 'strings'): slot lists, each press of the next following on from the last
  const strings = recipe.strings === undefined ? null : readStrings(recipe.strings, moves, recipe.id ?? 'fighter');
  const jump = { ...MOVEMENT.jump, ...(recipe.jump ?? {}) };
  const stance = { ...DEFAULT_STANCE, ...(recipe.stance ?? {}) };
  // (a character drawn as it was made pushes with its legs: its own guard's, or a tradition's stance on its body)
  const idle = idleOf(body, stance, rests, !!heroGuard || recipe.bodyPush === 'legs');
  // a grab reaches an arm's length past the chest: from the push box's front as the stance stands it
  const chest = idle.stand.push[2] - Math.round(body.bodyR * PUSH_HALF);
  for (const m of Object.values(moves)) if (m.throw) { m.throw.range += chest; m.reach = m.throw.range; }
  return {
    id: recipe.id ?? 'fighter',
    name: recipe.name ?? recipe.id ?? 'Fighter',
    archetype: recipe.archetype ?? null,
    cast: recipe.cast ?? 'heroic',
    body: Object.fromEntries(Object.entries(body).map(([k, v]) => [k, Math.round(v * 1000) / 1000])),
    hp: recipe.hp ?? MOVEMENT.hp,
    walk: { ...MOVEMENT.walk, ...(recipe.walk ?? {}) },
    dash: { f: { ...MOVEMENT.dash.f, ...(recipe.dash?.f ?? {}) }, b: { ...MOVEMENT.dash.b, ...(recipe.dash?.b ?? {}) } },
    jump,
    idle,
    stance,
    ...(strings ? { strings } : {}),
    ...(own ? { ...(recipe.tradition ? { tradition: recipe.tradition } : {}), poses: { guard: own.stand, crouch: own.crouch, walkA: own.walkA, walkB: own.walkB }, ...(recipe.tradition ? { rhythm: TRADITIONS[recipe.tradition].rhythm } : {}) } : {}),
    ...(weapon ? { weapon } : {}),
    ...(element ? { element } : {}),
    // (a fighter with a CHARGE special keeps how long it has held back and down: versus-core.js chargeStep)
    ...(Object.values(moves).some((m) => isCharge(m.motion)) ? { charge: true } : {}),
    moves,
  };
}
