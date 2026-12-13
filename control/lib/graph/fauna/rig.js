import { attentionFor } from './attention.js';
import { SPECIES } from './species.js';
import { dogStyleOf, dogCoat } from './dog-styles.js';
import { eyeMotion } from './eye-motion.js';
import { expressionMotion } from './expression-motion.js';
import { jointMotion } from './joint-motion.js';
import { flightWings } from './flight-wings.js';
import { naturalSurface } from './natural-surface.js';
import { coatOptions } from './coat-study.js';
/**
 * rig — a species' skeleton and gaits carried into the layered solid it mints: the plan binds every part to the
 * skeleton's bones, and the World / skinned GLB / Godot read the gait clips as a packed rig figure.
 *
 * Opt-in by `motion`: `withMotion(plan, id, gaits)` returns a copy of the species' plan with
 *  - a `bind` on every plan segment (a limb segment to its bone, its joint rings shared with the bones either side; an
 *    axis loft station by station, each blended with the next bone along its region as it nears that bone's end;
 *    a one-side decoration to its bone), and `heads[0].bind` (the skull and jaw ride `head`);
 *  - `motion: { species, gaits, keys }`, which expandPlan carries onto the recipe; with behaviors (./behavior/), also
 *    `behaviors: [<word>]` and, where one is done another way from its repertoire, `variants: { <word>: <strategy> }`.
 * Without `motion` the plan is untouched: every species builds byte-identically; a motion without behaviors carries
 * neither key.
 *
 * At read time `packFaunaRig` packs the mesh through packLayeredRig (no clips, a stand-in rig of the skeleton's bones,
 * so the humanoid path is untouched) and appends a clip per gait from gait.js: per key per bone the absolute rest →
 * posed quaternion and the posed head, seated like the rest. Each clip carries its stride's duration (`s`), from the
 * speed the stride implies, so a walk plays at a walk's pace. In place: the World's walkers move the body. A behavior
 * packs the same way, a clip named for its word (`relax`, `sleep`): one loop of the pose its strategy resolves to, from
 * behavior/pose.js, lasting as long as its loop's motion takes on a body that size (`behaviorSeconds`). A floating
 * behavior's surface is the ground's level. A `strike` (true, or its attack's `{ startup, active, recovery }`) packs the
 * one-shot a beast deals a blow by (behavior/strike.js), clip `strike`; absent, nothing. Its other ways at a foe
 * (`strikes: { snap?, maul?, roar?, channel?: true | timing }`, a party battle's beast) each a one-shot the same way, a clip of its
 * way's name; absent, nothing. `gaitStride(id, gait)` says how
 * far one stride goes and how fast, for the walker that moves the body (a level's fauna, era/biocube-fauna.js).
 */
import { faunaSkeleton } from './skeleton.js';
import { gaitFrames, prepare } from './gait.js';
import { BEHAVIORS, resolveBehavior, repertoire } from './behavior/index.js';
import { posable, behaviorFrames, prepare as preparePose } from './behavior/pose.js';
import { reactsOf, reactionFrames, REACTION_SECONDS } from './behavior/react.js';
import { strikesOf, strikeWaysOf, strikeFrames, strikeSeconds, strikeTiming, STRIKE_WAYS } from './behavior/strike.js';
import { familyTint, finMotion } from './family-motion.js';
import { armMotion } from './arm-motion.js';
import { shellFinish, withFinishes } from './animal-finish.js';
import { packLayeredRig } from '../polygonizer/station-loft-rig.js';
import { shapeId } from '../polygonizer/station-loft-plan.js';
import { bodyPlan, bodyLocomotion } from './body.js';

const AXIS = /^(spine|neck|tail)\d+$|^head$/;
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const r4 = (v) => Math.round(v * 1e4) / 1e4 + 0;
const r6 = (v) => Math.round(v * 1e6) / 1e6 + 0;

/** The skeleton as bindLayered and the pack read it: bones in order and their index. */
export function faunaBones(id) {
  const S = faunaSkeleton(id); if (!S) return null;
  return { bones: S.bones, boneIndex: Object.fromEntries(S.bones.map((b, i) => [b.id, i])) };
}

/** A part's station ids and centres, as expandPlan names them: a ring's own id, else its place among the part's WHOLE
 *  stations (st0…), a SHAPING ring (one with an address `u` between two of them) by that address (`st1_st2_50`,
 *  station-loft-plan.js loftPart). Counted any other way a shaped loft's rings miss their binds: each whole station takes
 *  the bone of the one before it, and a shaping ring, named by none, falls to the part's first bone. */
export function stationsOf(part, joints) {
  let k = 0;
  return (part.stations || []).map((s) => {
    const c = s.at || (() => { const v = Object.values(s.points); return [0, 1, 2].map((q) => v.reduce((t, p) => t + p[q], 0) / v.length); })();
    return { id: s.id ?? (s.u === undefined ? `st${k++}` : shapeId(s.u)), c };
  });
}

/**
 * The plan-level binds for a species: `{ segments: { <name>: bind }, head: { cranium, jaw } }`. An axis station rides
 * its bone, blending linearly toward the neighbour at the end it is near (half and half at a joint), never across
 * regions; a limb segment shares its end rings with the bones either side (segmentBind).
 */
export function faunaBinds(id) {
  const S = faunaSkeleton(id), by = Object.fromEntries(S.bones.map((b) => [b.id, b]));
  const kids = {}; for (const b of S.bones) if (b.parent) (kids[b.parent] ??= []).push(b.id);
  const region = (bid) => bid.replace(/\d+$/, '');
  const blendAt = (bid, c) => {
    const b = by[bid], d = sub(b.tail, b.head), L2 = dot(d, d) || 1;
    const u = Math.max(0, Math.min(1, dot(sub(c, b.head), d) / L2));
    const nb = u < 0.5 ? (b.parent && AXIS.test(b.parent) && region(b.parent) === region(bid) ? b.parent : null)
      : (kids[bid] || []).find((k) => AXIS.test(k) && region(k) === region(bid)) || null;
    if (!nb) return { [bid]: 1 };
    const w = r6(u < 0.5 ? 0.5 - u : u - 0.5);
    return w > 0 ? { [bid]: r6(1 - w), [nb]: w } : { [bid]: 1 };
  };
  const P = bodyPlan(id), J = P.joints, segments = {};   // the plan the skeleton was derived from
  for (const p of P.segments) {
    const b = S.bind[p.name];
    if (typeof b === 'string') {
      // a limb segment: its joint rings shared with its parent bone and its main-chain child
      if (p.kind === 'segment' && by[b] && !AXIS.test(b)) {
        const next = (kids[b] || []).find((k) => by[k].role) || null;
        segments[p.name] = { bone: b, ...(by[b].parent ? { prev: by[b].parent } : {}), ...(next ? { next } : {}) };
      } else segments[p.name] = b;
      continue;
    }
    if (b.stations) {
      const st = stationsOf(p, J), blend = {};
      st.forEach((s, i) => { blend[s.id] = blendAt(b.stations[i], s.c); });
      if (st.length) { blend.back = { [b.stations[0]]: 1 }; blend.tip = { [b.stations[st.length - 1]]: 1 }; }
      segments[p.name] = { bone: b.stations[0], blend };
      continue;
    }
    // a joint-to-joint axis part: its ends ride the bones at its ends, its middle half and half
    segments[p.name] = b.from === b.to ? b.from : { bone: b.from, blend: { back: { [b.from]: 1 }, st0: { [b.from]: 1 }, st1: { [b.from]: 0.5, [b.to]: 0.5 }, st2: { [b.to]: 1 }, tip: { [b.to]: 1 } } };
  }
  return { segments, head: { cranium: 'head', jaw: 'head' } };
}

/** The gaits a species can be minted with, and the default (all of them). */
export const motionGaits = (id) => Object.keys(bodyLocomotion(id).gaits);

/** The behaviors a species can be minted with: those whose strategy is posed (behavior/pose.js `posable`). */
export const motionBehaviors = (id) => Object.keys(BEHAVIORS).filter((b) => posable(id, b).ok);
/** The reactions species `id` can take a blow with (behavior/react.js): a flinch, a fall and a rise; none for a swimmer. */
export const motionReactions = (id) => reactsOf(id);

/**
 * Check a motion's behaviors (and their `variants`) against what the species can do; throws naming them. A variant is a
 * strategy id from the behavior's repertoire, and must be posed too.
 */
export function checkBehaviors(id, behaviors = [], variants = {}) {
  const have = motionBehaviors(id);
  for (const b of behaviors) {
    if (!BEHAVIORS[b]) throw new Error(`no behavior '${b}' (the behaviors: ${Object.keys(BEHAVIORS).join(', ')})`);
    if (!have.includes(b)) throw new Error(`'${id}' ${b} is not posed yet (it can: ${have.join(', ') || 'none yet'})`);
  }
  for (const [b, v] of Object.entries(variants || {})) {
    if (!behaviors.includes(b)) throw new Error(`a variant for '${b}', which the motion does not carry`);
    const ways = repertoire(id, b).map((r) => r.strategy);
    if (!ways.includes(v)) throw new Error(`'${id}' does not ${b} by '${v}' (its ways: ${ways.join(', ')})`);
    if (!posable(id, b, { variant: v }).ok) throw new Error(`'${id}' ${b} by '${v}' is not posed yet`);
  }
}

/**
 * A copy of `plan` (the species' own) bound to its skeleton and carrying `motion`. Throws on a gait it does not have,
 * or a behavior it cannot be posed doing. `extra`: `{ behaviors, variants }`.
 */
export function withMotion(plan, id, gaits = motionGaits(id), keys = 24, { behaviors = [], variants = {}, reactions = [], strike, strikes } = {}) {
  const have = motionGaits(id);
  for (const g of gaits) if (!have.includes(g)) throw new Error(`'${id}' has no gait '${g}' (it can: ${have.join(', ')})`);
  if (!Number.isInteger(keys) || keys < 4 || keys > 96) throw new Error('motion keys must be an integer in [4, 96]');
  checkBehaviors(id, behaviors, variants);
  for (const w of reactions) if (!reactsOf(id).includes(w)) throw new Error(`'${id}' has no reaction '${w}' (it can: ${reactsOf(id).join(', ') || 'none yet'})`);
  if (strike !== undefined && !strikesOf(id).length) throw new Error(`'${id}' cannot strike yet (a swimmer and a body on folded wings have no strike)`);
  const struck = strike === undefined ? undefined : strike === true ? true : strikeTiming(strike);
  const ways = readWays(id, strikes);
  if (!gaits.length && !behaviors.length && !reactions.length && !struck) throw new Error('motion carries no clip: name a gait, a behavior, a reaction or the strike');
  const B = faunaBinds(id), out = structuredClone(plan);
  for (const s of out.segments) if (B.segments[s.name] !== undefined) s.bind = B.segments[s.name];
  // The separate cat skull and lower jaw share a head frame at rest.
  if (plan.bodyForm === "sculpted") for (const segment of out.segments) {
    if (segment.name === "headCore" || segment.name === "jawCore") segment.bind = "head";
  }
  if (out.heads?.length) out.heads[0] = { ...out.heads[0], bind: B.head };
  out.motion = { species: id, gaits: [...gaits], keys };
  if (plan.bodyForm === "sculpted") out.motion.bodyForm = plan.bodyForm;
  if (plan.bodyForm === 'family' || plan.bodyForm === 'mantle') out.motion.bodyForm = plan.bodyForm;
  // The swim wave straightens the spine. A nautilus shell is rigid and
  // rides the neck at the aperture instead of stretching along that wave.
  if (plan.bodyForm === 'mantle' && id === 'nautilus') out.segments.find(s=>s.name==='torso').bind = 'neck0';
  if (behaviors.length) out.motion.behaviors = [...behaviors];
  if (Object.keys(variants || {}).length) out.motion.variants = { ...variants };
  if (reactions.length) out.motion.reactions = [...reactions];
  if (struck) out.motion.strike = struck;
  if (ways) out.motion.strikes = ways;
  return out;
}

// the other ways at a foe (behavior/strike.js): { <way>: true | its timing }, each one the species can take; none: undefined
function readWays(id, strikes) {
  if (strikes === undefined) return undefined;
  if (!strikes || typeof strikes !== 'object' || Array.isArray(strikes)) throw new Error('motion strikes is { snap?, maul?, roar?, channel?: true | { startup, active, recovery } }');
  const can = strikeWaysOf(id), out = {};
  for (const [w, t] of Object.entries(strikes)) {
    if (w === 'strike' || !STRIKE_WAYS.includes(w)) throw new Error(`motion strikes: no way '${w}' (${STRIKE_WAYS.slice(1).join(', ')}; the lunge is \`strike\`)`);
    if (!can.includes(w)) throw new Error(`'${id}' has no ${w} (it can: ${can.join(', ') || 'none: it cannot strike yet'})`);
    out[w] = t === true ? true : strikeTiming(t, w);
  }
  return Object.keys(out).length ? out : undefined;
}

/** Row-major rotation → quaternion [x, y, z, w] (the rig pack's convention: v' = h + R(q)(v − restHead)). */
export function quatOfRows(m) {
  const t = m[0][0] + m[1][1] + m[2][2];
  let x, y, z, w;
  if (t > 0) { const s = 0.5 / Math.sqrt(t + 1); w = 0.25 / s; x = (m[2][1] - m[1][2]) * s; y = (m[0][2] - m[2][0]) * s; z = (m[1][0] - m[0][1]) * s; }
  else if (m[0][0] > m[1][1] && m[0][0] > m[2][2]) { const s = 2 * Math.sqrt(1 + m[0][0] - m[1][1] - m[2][2]); w = (m[2][1] - m[1][2]) / s; x = 0.25 * s; y = (m[0][1] + m[1][0]) / s; z = (m[0][2] + m[2][0]) / s; }
  else if (m[1][1] > m[2][2]) { const s = 2 * Math.sqrt(1 + m[1][1] - m[0][0] - m[2][2]); w = (m[0][2] - m[2][0]) / s; x = (m[0][1] + m[1][0]) / s; y = 0.25 * s; z = (m[1][2] + m[2][1]) / s; }
  else { const s = 2 * Math.sqrt(1 + m[2][2] - m[0][0] - m[1][1]); w = (m[1][0] - m[0][1]) / s; x = (m[0][2] + m[2][0]) / s; y = (m[1][2] + m[2][1]) / s; z = 0.25 * s; }
  const n = Math.hypot(x, y, z, w) || 1;
  return w < 0 ? [-x / n, -y / n, -z / n, -w / n] : [x / n, y / n, z / n, w / n];
}

/** One stride of a gait on the ground: its length (m), how long it lasts (s, strideSeconds) and the speed that makes
 *  (m/s), so a body moved at that speed plants its feet where the clip does. A gait with no stride: null. */
export function gaitStride(id, gait) {
  const ctx = prepare(id), g = ctx.L.gaits[gait];
  if (!g?.stride) return null;
  const length = r4(g.stride * ctx.h), seconds = strideSeconds(id, gait);
  return { length, seconds, speed: r4(length / seconds) };
}

/** How long one stride of a gait lasts, seconds: stride ÷ the speed it implies (stride/h ≈ 2.3·Fr^0.3). */
export function strideSeconds(id, gait) {
  const ctx = prepare(id), g = ctx.L.gaits[gait];
  if (!g?.stride) return 1;
  const Fr = Math.pow(g.stride / 2.3, 1 / 0.3), v = Math.sqrt(Fr * 9.81 * ctx.h);
  return r4(Math.max(0.25, Math.min(4, (g.stride * ctx.h) / v)));
}

/**
 * How long one loop of a behavior lasts, seconds: its loop motion's own period (a breath, a chew, a scan round), slower
 * on a bigger body (physiological time runs about as the square root of size here, from a half-metre hip, clamped to
 * 0.6–1.8×). Swimming on lasts its swim stride.
 */
const LOOP_SECONDS = { breathe: 3, stare: 3, chew: 2, crop: 1.5, strip: 2, peck: 1.2, scan: 4, tongue: 2, fins: 2, snap: 1.5, sway: 3, nibble: 1.5, gnaw: 2, root: 2, tear: 1.5, gape: 2 };
export function behaviorSeconds(id, behavior, { variant } = {}) {
  const r = resolveBehavior(id, behavior, { variant });
  if (r.support === 'cruise') {
    const gaits = motionGaits(id);
    return strideSeconds(id, gaits.includes('swim') ? 'swim' : gaits.includes('fly') ? 'fly' : gaits[0]);
  }
  const size = Math.max(0.6, Math.min(1.8, Math.sqrt(preparePose(id).h / 0.5)));
  return r4((LOOP_SECONDS[r.loop] ?? 3) * size);
}

/**
 * Pack a minted animal's mesh and gait clips as a rig figure (the shape packLayeredRig returns): `motion` is the
 * recipe's `{ species, gaits, keys }`, `skin` bindLayered's result over `faunaBones`, `opts` packLayeredRig's
 * (dz, normals, light, …).
 */
export function packFaunaRig(mesh, skin, motion, opts = {}) {
  const { species: id, gaits = [], behaviors = [], variants = {}, reactions = [], strike, strikes, keys = 24 } = motion, dz = opts.dz || 0;
  const S = faunaSkeleton(id);
  const attention = motion.bodyForm === 'sculpted' && behaviors.includes('alert')
    ? attentionFor(SPECIES[id]?.family) : undefined;
  const deformation = motion.bodyForm === 'sculpted'
    ? eyeMotion(mesh, expressionMotion(mesh, jointMotion(mesh, skin, S.bones, quatOfRows), behaviors, attention), behaviors, attention)
    : motion.bodyForm === 'family' ? finMotion(S.bones)
    : motion.bodyForm === 'mantle' ? armMotion(mesh,skin,S.bones)
    : gaits.some(g => g === 'fly' || g === 'glide') && flightWings(id, mesh, skin, S.bones);
  const bones = deformation?.bones ?? S.bones;
  const stand = { joints: {}, bones: bones.map((b) => ({ id: b.id, head: `${b.id}:h`, tail: `${b.id}:t` })) };
  for (const b of bones) { stand.joints[`${b.id}:h`] = b.head; stand.joints[`${b.id}:t`] = b.tail; }
  if (deformation?.groups && deformation.groups !== mesh.groups) mesh = { ...mesh, groups:deformation.groups };
  const dog = dogStyleOf(id);
  if (motion.surface === 'natural-v1') opts = naturalSurface(mesh, dog ? 'dog' : id, opts);
  else if (motion.surface) opts = coatOptions(mesh, id, motion.surface, opts, motion.catStyle);
  if (dog) ({mesh,opts}=dogCoat(mesh,dog,opts));
  if (motion.bodyForm === 'family' || motion.bodyForm === 'mantle') opts = familyTint(mesh,id,opts);
  if (mesh.groups.includes('ShellSeam')) opts = { ...opts, finishAt: shellFinish };
  const pack = packLayeredRig(mesh, deformation?.skin ?? skin, stand, { ...opts, clips: {} });
  if (opts.finishAt) withFinishes(pack);
  const clips = {};
  const packed = (frames, loop) => {
    const flat = [];
    for (const [i,f] of frames.entries()) {
      const posed = deformation ? deformation.pose(f,loop,i/frames.length,frames.length) : f.bones;
      for (const b of bones) {
        const p = posed[b.id];
        flat.push(...quatOfRows(p.m).map(r4), r4(p.head[0]), r4(p.head[1]), r4(p.head[2] + dz));
      }
    }
    return flat;
  };
  for (const g of gaits) clips[g] = { k: keys, b: packed(gaitFrames(id, g, keys, { support: motion.bodyForm === 'sculpted' }), ['family','mantle'].includes(motion.bodyForm) ? g : undefined), s: strideSeconds(id, g) };
  for (const w of behaviors) {
    const variant = variants?.[w];
    const loop = w === 'eat' ? resolveBehavior(id,w,{variant}).loop : w;
    clips[w] = { k: keys, b: packed(behaviorFrames(id, w, keys, { variant, attention: w === 'alert' ? attention : undefined }),loop), s: behaviorSeconds(id, w, { variant }) };
  }
  // a reaction (behavior/react.js): a one-shot, its keys 0 … 1 inclusive, at its own seconds
  for (const w of reactions) clips[w] = { k: keys, b: packed(reactionFrames(id, w, keys)), s: REACTION_SECONDS[w] };
  // the strike (behavior/strike.js): a one-shot at its attack's timing (`true`, the default jab)
  if (strike) { const t = strike === true ? undefined : strike; clips.strike = { k: keys, b: packed(strikeFrames(id, t, keys)), s: strikeSeconds(t) }; }
  // (its other ways at a foe: a snap, a maul, its roar, each at its own timing)
  for (const [w, T] of Object.entries(strikes || {})) { const t = T === true ? undefined : T; clips[w] = { k: keys, b: packed(strikeFrames(id, t, keys, w)), s: strikeSeconds(t, w) }; }
  return { ...pack, clips };
}
