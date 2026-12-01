// hero-gear — equipment on the hero: `gear: { right?, left?, back?, hip? }` on the hero door, each slot the same build
// words an item takes (equipment/expand.js). An item is placed by its sockets at true size (cm → m, times the figure's
// height over the canonical cast's), held by its class, and rigid on one bone:
//   blade   (dagger, sword, greatsword, knife) the grip through the fist, the tip forward and 45° down out of the fingers'
//           perpendicular (less when the tip would reach the floor), the edge in the plane the arm swings in. The hand
//           bone has no roll, so the rest hold is chosen for where the arc carries it: tip-down at the side swings to
//           upright when the forearm is raised (a guard), where a tip-up rest hold would swing over the shoulder
//   haft    (staff) the same grip, the shaft leaning forward 15° off upright, its heel just above the floor; a staff of
//           the `arm` or `wand` reach (an axe, a mace, a sceptre, a wand) is held as a blade
//   bow     the riser in the fist, leaning forward off upright until its lower tip clears the floor, the string toward
//           the body
//   forearm (shield) its height along the forearm, its face outward, its back grip at the hand
//   back    across the shoulder blades on the torso: a blade hilt-up over the right shoulder, anything else head-up
//   hip     at the left hip on the pelvis, hilt forward and up, the tip back and down
//   firearm (pistol, carbine, shotgun, rifle, smg, launcher) at LOW READY in the hand: the grip's line along the fist's (the thumb's side up
//           the grip toward the bore), the muzzle down along the arm and forward out of it, its end kept above the
//           floor; on the back slung across the shoulder blades muzzle down, its side flat to the back; a pistol on the
//           hip in a holster at the RIGHT thigh (the strong side), muzzle down, the grip back. A long gun has no hip.
// Gear is placed at the REST pose and carried by its bone's frame, so the stand, the clips, the rig preview and the
// skinned export carry it the same way. The mounting rules come from the mecha arm's hold families (a fixed rotation
// per class, the grip on the wrist line, attach at rest then pose). Pure: no dice, no clock.
import { expandEquipment, validateBuild, LAWS_VERSION, withEquipment, stampArms, isArmsBuild } from '../equipment/expand.js';
import { ARMS_LAWS_VERSION } from '../equipment/arms/laws.js';
import { fitRest, holdsByLaws } from './hero-hold.js';
import { tierMonomers } from '../equipment/tier.js';
import { heroTarget } from '../era/cast-light.js';
import { readTarget, pxPerMetre, DEFAULT_TARGET } from '../era/target.js';
import { lowerObjectFaces } from '../worlds/workbench.js';
import { faceColorLinear } from '../figures/face-mesh.js';
import * as dmath from '../../util/dmath.js';
import { rigNodesAt } from './station-loft-rig.js';
import { DEFAULT_LIGHT } from './vexar.js';

export const GEAR_SLOTS = Object.freeze(['right', 'left', 'back', 'hip']);
const HOLD_OF = Object.freeze({ dagger: 'blade', sword: 'blade', greatsword: 'blade', knife: 'blade', staff: 'haft', bow: 'bow', shield: 'forearm', pistol: 'firearm', carbine: 'firearm', shotgun: 'firearm', rifle: 'firearm', smg: 'firearm', launcher: 'firearm' });
/** the firearm's muzzle forward of straight down along the arm at low ready (°), more when the floor asks */
const READY = 25;
/** the firearms carried on the hip (a holster): the pistol alone */
const HOLSTERED = new Set(['pistol']);
const TILT = Object.freeze({ blade: 45, haft: 75, bow: 78 });
/** the staff reaches held as a blade is (equipment/items.js REACH) */
const SWUNG = new Set(['arm', 'wand']);
const FLOOR = 0.03;   // m a lower end keeps above the rest floor
const BLADES = new Set(['dagger', 'sword', 'greatsword', 'knife']);
/** the canonical cast's head top (m): gear scales with the figure's height over it */
import { CANON_HEIGHT } from './hero-canon.js';
export { CANON_HEIGHT };
/** an anime hero's gear takes this stylize when its build names none (read at plan time, never stored) */
export const ANIME_STYLIZE = 0.7;

const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
const mul = (a, s) => [a[0] * s, a[1] * s, a[2] * s];
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const unit = (a) => { const l = dmath.hypot(a[0], a[1], a[2]); return l > 1e-12 ? mul(a, 1 / l) : [0, 0, 1]; };
const lerp3 = (a, b, t) => add(a, mul(sub(b, a), t));
const perp = (v, a) => unit(sub(v, mul(a, dot(v, a))));
/** the centre of the circle through three points */
const circumcentre = (a, b, c) => { const ab = sub(b, a), ac = sub(c, a), n = cross(ab, ac), n2 = dot(n, n); return add(a, mul(add(mul(cross(ac, n), dot(ab, ab)), mul(cross(n, ab), dot(ac, ac))), 1 / (2 * n2))); };
/** where a hand with digits (the rig's `hands`) holds a grip: the centre its middle finger curls round in the `grip` hand
 * word (its knuckle, middle and last joints on a circle), at rest; null for a mitten */
export function gripCentre(R, S) {
  if (!R.hands?.[S] || !R.joints[`middleMcp${S}`]) return null;
  const n = rigNodesAt(R, { [`fingers${S}`]: 'grip' }).nodes;
  return circumcentre(n[`middleMcp${S}`], n[`middlePip${S}`], n[`middleDip${S}`]);
}
// a 3×3 as rows; M·v, Mᵀ·v, A·B; columns → rows
const mv = (m, v) => [dot(m[0], v), dot(m[1], v), dot(m[2], v)];
const mtv = (m, v) => [m[0][0] * v[0] + m[1][0] * v[1] + m[2][0] * v[2], m[0][1] * v[0] + m[1][1] * v[1] + m[2][1] * v[2], m[0][2] * v[0] + m[1][2] * v[1] + m[2][2] * v[2]];
const mm = (a, b) => a.map((row) => [0, 1, 2].map((j) => row[0] * b[0][j] + row[1] * b[1][j] + row[2] * b[2][j]));
const fromColumns = (X, Y, Z) => [[X[0], Y[0], Z[0]], [X[1], Y[1], Z[1]], [X[2], Y[2], Z[2]]];
const r5 = (v) => Math.round(v * 1e5) / 1e5;

/** Why a `gear` is invalid (sentences naming the choices); empty when valid or absent. */
export function validateGear(gear) {
  if (gear === undefined || gear === null) return [];
  if (typeof gear !== 'object' || Array.isArray(gear)) return [`gear: { ${GEAR_SLOTS.map((s) => `${s}?`).join(', ')} }, each an item's build words ({ item, style?, dials?, parts?, gem?, seed? })`];
  const errs = [];
  for (const [slot, spec] of Object.entries(gear)) {
    if (!GEAR_SLOTS.includes(slot)) { errs.push(`gear.${slot}: not a slot — use ${GEAR_SLOTS.join(', ')}`); continue; }
    if (spec === null) continue;
    if (!spec || typeof spec !== 'object' || Array.isArray(spec)) { errs.push(`gear.${slot}: an item's build words { item, style?, dials?, parts?, gem?, seed? }`); continue; }
    // (its HOLD, `hold`: how the hand takes it over the item's own (a spear gripped as a blade, its head leading from the
    // fist along the arm, where a pole is held as a staff, its head up past the hand): gearMounts)
    const { hold: holdAsk, ...build } = spec;
    if (holdAsk !== undefined && !['blade', 'haft'].includes(holdAsk)) errs.push(`gear.${slot}.hold: 'blade' (its head leading from the fist along the arm) or 'haft' (its head up past the hand, as a staff is held)`);
    errs.push(...validateBuild({ ...build, type: 'equipment' }).map((e) => `gear.${slot}: ${e}`));
    if (slot === 'hip' && HOLD_OF[spec.item] === 'firearm' && !HOLSTERED.has(spec.item)) errs.push(`gear.hip: a ${spec.item} is a long gun, carried in a hand or slung on the back (only a pistol is holstered)`);
  }
  return errs;
}
/** The stored gear: each slot's words with the laws stamped (a later refinement never moves a stored hero's gear), an
 * arm with its item's default model (equipment/arms/index.js stampArms: a new hero's guns are the arms kernel's). */
export function gearRecord(gear) {
  const out = {};
  for (const slot of GEAR_SLOTS) {
    const s = gear?.[slot]; if (!s) continue;
    const { type: _t, ...words } = s; const w = stampArms(words);
    out[slot] = { ...w, laws: w.laws ?? (isArmsBuild(w) ? ARMS_LAWS_VERSION : LAWS_VERSION) };
  }
  return Object.keys(out).length ? out : null;
}
/** A slot's build as the kernel reads it; an anime hero's gear leans stylized unless the build says otherwise. */
export function gearBuild(spec, hero = {}) {
  // (the hand's `hold` is the mount's, never the item's own build)
  const { hold: _hold, ...words } = spec;
  const b = { type: 'equipment', seed: 3, ...words };
  if (hero.head === 'anime' && b.dials?.stylize === undefined) b.dials = { ...(b.dials || {}), stylize: ANIME_STYLIZE };
  return b;
}

/**
 * Where each slot's item sits at REST: its bone, the rotation M from the item's frame (cm, +z along the item) into the
 * figure's, the item-space anchor `o` that lands on the rest point `t`, and the scale `k` (cm → m × height ratio).
 * A rest point p in the figure is t + M·(k·(q − o)) for an item point q. `head`: the head's girth read off its skin
 * (hero-hold.js headGirth), which laws-2 gear clears in place of the canonical head (a beast's skull and muzzle).
 */
export function gearMounts(hero, R, { head = null } = {}) {
  const gear = hero?.gear; if (!gear) return [];
  const J = R.joints; const bone = (id) => R.bones.findIndex((b) => b.id === id);
  const height = J.headTop ? J.headTop[2] : CANON_HEIGHT; const k = 0.01 * height / CANON_HEIGHT;
  // the tiered form draws each item for the pixels it covers at the hero's target (equipment/tier.js); absent, as built
  const detail = hero.form === 'tiered' ? ((T) => ({ ppm: pxPerMetre(T, height), error: T.error }))(readTarget(heroTarget(hero) ?? DEFAULT_TARGET)) : null;
  const out = [];
  for (const slot of GEAR_SLOTS) {
    const spec0 = gear[slot]; if (!spec0) continue;
    const { hold: holdAsk, ...spec } = spec0;
    // (a staff short enough to swing, a haft or a wand (its `reach`), is held as a blade is: grip in the fist, the head
    // forward and down; only the long staff walks with its heel by the floor)
    const build = gearBuild(spec, hero); const e = expandEquipment(build); const item = build.item;
    // laws 2 says how its hilt is held (equipment/compose.js trace.hold: a sword hilt or a short haft swung as a blade,
    // a long haft or a pole as a haft); laws 1 by the item and its reach
    const hold = holdAsk ?? (e.trace.hold === 'blade' || e.trace.hold === 'haft' ? e.trace.hold : HOLD_OF[item] === 'haft' && SWUNG.has(e.trace.variants?.reach) ? 'blade' : HOLD_OF[item]);
    const grip = e.sockets.grip; const len = e.trace.length;
    let M, o, t, b;
    if (slot === 'right' || slot === 'left') {
      const S = slot === 'right' ? 'R' : 'L';
      const w = J[`wrist${S}`], kn = J[`knuckles${S}`], el = J[`elbow${S}`];
      // through the fist: a mitten's middle, or the hand's own grip (the circle its fingers close on)
      const a = unit(sub(kn, w)); const f = perp([0, 1, 0], a); const h = gripCentre(R, S) ?? lerp3(w, kn, 0.55);
      if (hold === 'firearm') {
        // low ready: the bore down the arm (a) and forward (f) by READY, more until the muzzle clears the floor; the
        // grip's line (item +y) forward along the fist's hole, so the item's x falls across
        const muzzle = e.sockets.tip.origin, o0 = grip.origin; let deg = READY;
        for (; deg < 80; deg += 5) { const th = deg * Math.PI / 180, Zt = unit(add(mul(a, dmath.cos(th)), mul(f, dmath.sin(th)))); if (h[2] + dot(Zt, [0, 0, 1]) * k * (muzzle[2] - o0[2]) - Math.abs(k * (muzzle[1] - o0[1])) > FLOOR) break; }
        const th = deg * Math.PI / 180, Z = unit(add(mul(a, dmath.cos(th)), mul(f, dmath.sin(th)))), Y = perp(f, Z), X = cross(Y, Z);
        M = fromColumns(X, Y, Z); o = o0; t = h; b = `hand${S}`;
      } else if (hold === 'forearm') {
        const u = unit(sub(el, w)); const out0 = perp([S === 'R' ? 1 : -1, 0, 0], u);
        const Z = u, Y = mul(out0, -1), X = cross(Y, Z);   // the face (item −y) outward, the height up the forearm
        M = fromColumns(X, Y, Z); o = grip.origin; t = h; b = `foreArm${S}`;
      } else {
        // the tilt out of the fingers' perpendicular: down for a blade (tip forward-down), up for a haft or a bow; the
        // drop from the hand to the lower end (in the fingers' direction, ≈ down) kept above the floor
        const below = (dist) => dmath.asin(Math.min(1, Math.max(0, (h[2] - FLOOR) / Math.max(1e-6, dist * k)))) * 180 / Math.PI;
        const g0 = grip.origin[2]; let deg = TILT[hold]; o = grip.origin;
        if (hold === 'blade') deg = Math.min(deg, below((e.sockets.tip?.origin?.[2] ?? len) - g0));
        if (hold === 'bow') deg = Math.min(deg, below(g0 + 2));
        if (hold === 'haft') o = [0, 0, Math.min(len, (h[2] - FLOOR) / (k * dmath.sin(deg * Math.PI / 180)))];   // slide the grip up the shaft
        const th = deg * Math.PI / 180, sg = hold === 'blade' ? 1 : -1;
        const Z = unit(add(mul(f, dmath.cos(th)), mul(a, sg * dmath.sin(th)))); const X = unit(sub(mul(a, dmath.cos(th)), mul(f, sg * dmath.sin(th))));
        M = fromColumns(X, cross(Z, X), Z); t = h; b = `hand${S}`;
      }
    } else if (slot === 'back' && hold === 'firearm') {
      // slung across the shoulder blades, muzzle down to the left, its side (item x) flat to the back
      const c = add(lerp3(J.navel, J.neckHub, 0.62), [0, -0.13 * height / CANON_HEIGHT, 0]);
      const Z = unit([-0.5, 0, -0.866]), X = [0, 1, 0], Y = cross(Z, X);
      M = fromColumns(X, Y, Z); o = [0, 0, (e.trace.back + e.trace.back + len) / 2]; t = c; b = 'torso';
    } else if (slot === 'hip' && hold === 'firearm') {
      // a holster at the right thigh: muzzle down, the grip back (item +y forward), the slide's middle at the hip's side
      const hip = J.hipR, out = Math.sign(hip[0] || 1); const c = add(hip, mul([out * 0.12, 0, -0.1], height / CANON_HEIGHT));
      const Z = [0, 0, -1], Y = [0, 1, 0], X = cross(Y, Z);
      M = fromColumns(X, Y, Z); o = [0, 0, (e.trace.back + e.trace.back + len) / 2]; t = c; b = 'pelvis';
    } else if (slot === 'back') {
      const c = add(lerp3(J.navel, J.neckHub, 0.62), [0, -0.15 * height / CANON_HEIGHT, 0]);
      const Z = BLADES.has(item) ? unit([-0.5, 0, -0.866]) : item === 'shield' ? [0, 0, 1] : unit([0.4, 0, 0.917]);
      const Y = [0, 1, 0]; const X = cross(Y, Z);
      M = fromColumns(X, Y, Z); o = item === 'shield' ? [0, 0, len / 2] : [0, 0, BLADES.has(item) ? len * 0.55 : len / 2]; t = c; b = 'torso';
    } else {
      const hip = J.hipL; const c = add(hip, mul([-0.11, 0.05, 0.03], height / CANON_HEIGHT));
      const Z = unit([0, -0.5, -0.866]); const Y = [-1, 0, 0]; const X = cross(Y, Z);
      M = fromColumns(X, Y, Z); o = e.sockets.guard?.origin || grip.origin; t = c; b = 'pelvis';
    }
    const bi = bone(b); if (bi < 0) continue;
    let G = { slot, item, hold: slot === 'back' || slot === 'hip' ? slot : hold, build, sockets: e.sockets, trace: e.trace, bone: b, boneIndex: bi, M, o, t, k, length: r5(len * k), ...(detail ? { detail: { ppu: detail.ppm * k, error: detail.error } } : {}) };
    // laws-2 gear is fitted at rest so it clears the body (hero-hold.js rule 1): a haft out past the head, a blade off
    // the thigh, a shield off the arm; gear minted before keeps the hold it was minted with
    if (holdsByLaws(build) && (slot === 'right' || slot === 'left')) {
      const S = slot === 'right' ? 'R' : 'L', a = unit(sub(J[`knuckles${S}`], J[`wrist${S}`]));
      const fit = fitRest(G, R, { out: [S === 'R' ? 1 : -1, 0, 0], f: perp([0, 1, 0], a), a, h: height, head });
      G = { ...fit.G, restClearance: r5(fit.clearance.d) };
    }
    out.push(G);
  }
  return out;
}

/** A rest point of the item (cm) → the figure's rest frame (m). */
export const gearRestPoint = (G, q) => add(G.t, mv(G.M, mul(sub(q, G.o), G.k)));
const ride = (frame, p) => add(frame.head, mv(frame.m, sub(p, frame.restHead)));
/** The light turned into the item's own frame, for a rotation W from item to world: the baked shading reads true. */
function lightIn(light, W) {
  const L = { ...light };
  for (const k of ['dir', 'toLight', 'fillToLight']) if (Array.isArray(light[k])) L[k] = unit(mtv(W, light[k]));
  return L;
}
/** One face carried by (scale k about o, then M and t, then the bone frame when posed), with every geometric field. */
function carry(f, G, frame, dz) {
  const P = (q) => { const p = gearRestPoint(G, q); const w = frame ? ride(frame, p) : p; return [w[0], w[1], w[2] + dz]; };
  const V = (v) => { const w = mv(G.M, v); return frame ? mv(frame.m, w) : w; };
  // (a mirrored attachment, hero-attach.js, is reflected: its faces wound back so they still face out)
  const out = { ...f, corners: G.flip ? f.corners.map(P).reverse() : f.corners.map(P) };
  if (Array.isArray(f.outNormal)) out.outNormal = unit(V(f.outNormal));
  if (f.crystal && Array.isArray(f.crystal.c)) out.crystal = { ...f.crystal, c: P(f.crystal.c), ...(Array.isArray(f.crystal.axis) ? { axis: unit(V(f.crystal.axis)) } : {}), ...(Number.isFinite(f.crystal.r) ? { r: f.crystal.r * G.k } : {}) };
  if (f.metal && Array.isArray(f.metal.p)) out.metal = { ...f.metal, p: f.metal.p.map((c) => c.map((v) => r5(v * G.k))) };   // the billet in metres
  return out;
}
function lowered(G, light, W) {
  // a worn object of the operator's own (hero-attach.js): its recipe lowered as it is, a failure costing only itself
  if (G.object) { try { return lowerObjectFaces({ kind: 'workbench', ...G.object }, lightIn(light, W)).filter((f) => Array.isArray(f?.corners) && f.corners.length >= 3); } catch { return []; } }
  const m = { kind: 'workbench', units: 'cm', build: G.build };
  return lowerObjectFaces(G.detail ? tierMonomers(withEquipment(m), G.detail) : m, lightIn(light, W));
}

/**
 * The gear's faces for the static solid: posed by `frames` (boneFrames at the stand; null = the rest pose), seated by
 * `dz`, each face in `group` (the body's, so a clip preview hides it with the body and the pack carries it instead).
 */
export function gearFaces(mounts, { frames = null, light, dz = 0, group = null } = {}) {
  const faces = [];
  for (const G of mounts) {
    const frame = frames ? frames[G.boneIndex] : null; const W = frame ? mm(frame.m, G.M) : G.M;
    for (const f of lowered(G, light, W)) { const c = carry(f, G, frame, dz); faces.push(group ? { ...c, group } : c); }
  }
  return faces;
}
/** The gear for the rig pack: per mount, its bone and its rest triangles (seated by dz) with their baked colours. */
export function gearPackParts(mounts, { light, dz = 0 } = {}) {
  return mounts.map((G) => {
    const tris = [];
    for (const f of lowered(G, light, G.M)) {
      const c = carry(f, G, null, dz).corners; const col = faceColorLinear(f);
      for (let i = 1; i + 1 < c.length; i++) tris.push({ p: [c[0], c[i], c[i + 1]], col });
    }
    return { bone: G.boneIndex, tris };
  });
}
/** Per mount, the triangles its item draws (a face of n corners is n − 2): what the gear spends (era/cast-spend.js). */
export const gearTriangles = (mounts) => mounts.map((G) => ({ slot: G.slot, item: G.item, triangles: lowered(G, DEFAULT_LIGHT, G.M).reduce((n, f) => n + f.corners.length - 2, 0) }));
/** The readout: per slot, the item, its hold and bone, its length in metres and as a share of the figure's height. */
export function gearReadout(mounts, R) {
  const height = R.joints.headTop ? R.joints.headTop[2] : CANON_HEIGHT;
  return Object.fromEntries(mounts.map((G) => [G.slot, { item: G.item, style: typeof G.build.style === 'string' ? G.build.style : G.build.style?.id ?? null, hold: G.hold, bone: G.bone, lengthM: G.length, share: r5(G.length / height), ...(G.trace.focal ? { focal: G.trace.focal.gem } : {}) }]));
}
