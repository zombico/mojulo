/**
 * station-loft — the LAYERED station/slot grammar: a solid whose primary form is named rings along a
 * spine, whose details are pinned to named faces, and whose dials regenerate everything.
 *
 * L0  frame: +z up, +y front, x = 0 the mirror plane. Units are the recipe's (metres by convention).
 * L1  parts (`layer: 1`): `slots` (an even count, ordered so slot j mirrors slot (n − j) % n: a midline
 *     slot first, the right half, a midline slot, the left half), `stations` (each `{ id, points: { slot:
 *     [x,y,z] } }`, in spine order), `caps: { back, tip }`. Faces are generated for the RIGHT half
 *     (slots 0 … n/2 − 1 bands) and mirrored BY NAME (mirrored slot names, reversed winding), so the
 *     left half is the exact mirror when the points are, and stays well-formed when they are not.
 *     Every point is `<part>/<station>.<slot>` or `<part>/back|tip`; every face
 *     `<part>/<stA>-<stB>.k<slot>.<a|b>` or `<part>/<back|tip>.k<slot>`. Identity is the name.
 * L2/L3 parts (`layer: 2 | 3`): geometry as local offsets in the frame of a PIN on a lower layer's named
 *     face (surface-pin.js; `pin.mirror` makes a symmetric pin for a midline detail: the average of a
 *     face frame and its mirror). `stretch: { dial, origin, axis }` scales the part along its own local
 *     axis under a dial. `closure: 'closed' | 'open'` (+ `boundary` for open patches). `loft` (optional)
 *     tells the workbench lowering how to express the part as one loft.
 * Dials (`recipe.dials`): `{ name: { min, max, rest, doc, op, … } }`, applied in recipe order:
 *     scale   { axis, pivot?, parts, blend: { <station|back|tip>: w } }  v' = pivot + (v − pivot)(1 + (d − 1)w)
 *     offset  { axis, slots, parts, blend }                               v' = v + d·w  (for the named slots)
 *     hinge   { part | parts, pivot: <pointId>, axis, sign? }             rigid rotation of a part, or of a chain of parts together
 *     chain   { links: [{ pivot, parts, weight? }], axis, sign? }         sequential hinges off one dial: link k rotates its parts
 *                                                                         about its pivot (read after links < k moved it) by d·weight
 *     stretch { parts }                                                   each part's own `stretch` axis
 *     brush   { parts: [carrier], entries: [{ at: [s, t], side?, r?, w? }], amp }   push the skin at addresses along the
 *                                                                         surface normal with a falloff (a drawn brush)
 * Creases (`recipe.creases`): `{ id: { parent, edge: [pointId, pointId] } }` → feature edges.
 * Channels: `details` (L2/L3 geometry) and `creases`; off ⇒ zero bytes from that channel.
 *
 * Pure, deterministic, no dice. Output: the compiled mesh (indexed vertices/faces/groups, point and
 * face ids, provenance, feature edges, pins, parts) that wire-svg.js draws and station-loft-workbench.js
 * lowers. The reference recipe is docs/examples/dragon-layered; its species rules live in its seed.
 */
import { fitGarments } from '../outfit/fit-garments.js';
import { fitTank } from './tank-fit.js';
import { surfacePinFrame, placeSurfaceOffset, surfaceLocalOffset } from './surface-pin.js';
import * as dmath from '../../util/dmath.js';
import { joinShorts } from './anime-hip.js';
import { stitchHips } from './hip-stitch.js';
import { stitchWrists } from './figure-continuity.js';
import { stitchShoulders } from './shoulder-stitch.js';
import { stitchHinges } from './hinge-support.js';
import { stitchAnkles } from './ankle-stitch.js';
import { stitchElbows } from './anime-elbow.js';
import { stitchKnees } from './anime-knee.js';
import { stitchNeck } from './neck-stitch.js';
import { stitchWaist } from './waist-stitch.js';
import { smoothBody, bodyPartsOf } from './body-smooth.js';

const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
const mul = (a, s) => [a[0] * s, a[1] * s, a[2] * s];
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const unit = (v) => { const l = dmath.hypot(v[0], v[1], v[2]); if (!(l > 1e-12)) throw new Error('station-loft: degenerate vector'); return mul(v, 1 / l); };
const mean = (ps) => mul(ps.reduce(add, [0, 0, 0]), 1 / ps.length);
const AXIS = { x: 0, y: 1, z: 2 };
const byName = ([a], [b]) => (a < b ? -1 : a > b ? 1 : 0);

/** `…R` ↔ `…L` on a point id's last segment (the slot name or a local point name). */
export const mirrorPid = (p) => p.replace(/([RL])$/, (m) => (m === 'R' ? 'L' : 'R'));
/** The mirror of a generated L1 face id for a part with `n` slots. */
export const mirrorFaceId = (id, n) => id.replace(/\.k(\d+)(\.[ab])?$/, (m, k, ab) => `.k${n - 1 - Number(k)}${ab || ''}`);

export function resolveLayeredDials(spec = {}, values = {}) {
  if (!spec || typeof spec !== 'object') throw new Error('station-loft: recipe.dials must be an object');
  for (const k of Object.keys(values || {})) if (!(k in spec)) throw new Error(`station-loft: unknown dial '${k}' (have ${Object.keys(spec).join(', ') || 'none'})`);
  const out = {};
  for (const [k, s] of Object.entries(spec)) {
    const v = values?.[k] ?? s.rest;
    if (!Number.isFinite(v) || v < s.min || v > s.max) throw new Error(`station-loft: dial ${k}=${v} outside [${s.min}, ${s.max}]`);
    out[k] = v;
  }
  return out;
}

const stationOf = (id) => { const m = id.match(/\/(st[^.]+)\.[^.]+$/); if (m) return m[1]; const c = id.match(/\/(back|tip)$/); return c ? c[1] : null; };
const slotOf = (id) => id.match(/\/[^.]+\.([^.]+)$/)?.[1] ?? null;

/**
 * A layer-1 part given as a MESH (`mesh: { points: { <id>: [x, y, z] }, faces: { <fid>: [id, id, id] }, groups?,
 * boundary?: [[id, id]] }`), compiled as given, not lofted: its points named as one station's slots (`<name>/st0.<id>`),
 * so a `bind.blend` keyed `st0.<id>` weighs each point, a station's `normals` are its own (`mesh.normals`), and the
 * audit reads its declared boundary (an open part) by the same ids. A part with no `mesh` lofts as before.
 */
function meshPart(name, part) {
  const M = part.mesh, pid = (id) => `${name}/st0.${id}`, points = {}, faces = {}, groups = {};
  for (const [id, p] of Object.entries(M.points || {})) { if (!Array.isArray(p) || p.length !== 3 || !p.every(Number.isFinite)) throw new Error(`station-loft: ${name}.mesh point ${id} missing or not finite`); points[pid(id)] = [p[0], p[1], p[2]]; }
  for (const [fid, f] of Object.entries(M.faces || {})) {
    if (!Array.isArray(f) || f.length !== 3 || f.some((id) => !points[pid(id)])) throw new Error(`station-loft: ${name}.mesh face ${fid} names a point it lacks`);
    faces[`${name}/${fid}`] = f.map(pid); groups[`${name}/${fid}`] = M.groups?.[fid] ?? part.group ?? 'Body';
  }
  return { points, faces, groups, ...(M.boundary ? { boundary: M.boundary.map((e) => e.map(pid)) } : {}) };
}

/** A closed station loft: right half generated, left half mirrored by name; outward winding per family. (Exported as
 * `loftPart` for a pass that re-addresses pins on a part it re-sampled: musculature/passes.js repinned) */
export { loft as loftPart };
function loft(name, part) {
  const slots = part.slots; const n = slots.length; const half = n / 2;
  if (!Array.isArray(slots) || n < 4 || n % 2) throw new Error(`station-loft: ${name}.slots must be an even list of ≥ 4 slot names`);
  if (!Array.isArray(part.stations) || part.stations.length < 2) throw new Error(`station-loft: ${name} needs ≥ 2 stations`);
  if (!part.caps?.back || !part.caps?.tip) throw new Error(`station-loft: ${name} needs caps.back and caps.tip`);
  const points = {}; const faces = {}; const groups = {};
  for (const st of part.stations) for (const s of slots) { const p = st.points?.[s]; if (!Array.isArray(p) || p.length !== 3 || !p.every(Number.isFinite)) throw new Error(`station-loft: ${name}/${st.id}.${s} missing or not finite`); points[`${name}/${st.id}.${s}`] = [p[0], p[1], p[2]]; }
  points[`${name}/back`] = [...part.caps.back]; points[`${name}/tip`] = [...part.caps.tip];
  const rings = part.stations; const pid = (i, k) => `${name}/${rings[i].id}.${slots[k % n]}`;
  const bandGroup = (i, k) => part.bandGroups?.[`${rings[i].id}-${rings[i + 1].id}`]?.[k] ?? part.group ?? 'Body';
  const capGroup = (c) => part.capGroups?.[c] ?? part.group ?? 'Body';
  const right = [];
  for (let i = 0; i + 1 < rings.length; i++) for (let k = 0; k < half; k++) {
    const band = `${rings[i].id}-${rings[i + 1].id}`; const g = bandGroup(i, k);
    right.push({ id: `${name}/${band}.k${k}.a`, tri: [pid(i, k), pid(i, k + 1), pid(i + 1, k + 1)], family: 'band', ring: i, group: g });
    right.push({ id: `${name}/${band}.k${k}.b`, tri: [pid(i, k), pid(i + 1, k + 1), pid(i + 1, k)], family: 'band', ring: i, group: g });
  }
  const L = rings.length - 1;
  for (let k = 0; k < half; k++) {
    right.push({ id: `${name}/back.k${k}`, tri: [pid(0, k), pid(0, k + 1), `${name}/back`], family: 'back', ring: 0, group: capGroup('back') });
    right.push({ id: `${name}/tip.k${k}`, tri: [pid(L, k), pid(L, k + 1), `${name}/tip`], family: 'tip', ring: L, group: capGroup('tip') });
  }
  const ringCentre = (i) => mean(slots.map((s) => points[`${name}/${rings[i].id}.${s}`]));
  // (the bands face out by their geometry; each cap winds against the ring edges it shares with them, so a flat cap,
  // its point on the ring's own plane, closes the part the same way a pointed one does)
  const f = right[0], p = f.tri.map((id) => points[id]), nrm = cross(sub(p[1], p[0]), sub(p[2], p[0]));
  const band = dot(nrm, sub(mean(p), mean([ringCentre(0), ringCentre(1)]))) < 0;
  const flip = { band, tip: band, back: !band };
  for (const f of right) {
    const tri = flip[f.family] ? [...f.tri].reverse() : f.tri; faces[f.id] = tri; groups[f.id] = f.group;
    // (`mirrorGroup`: the left half's bands in a group of their own: an open slab's inner face, body-garment.js capePart)
    const mid = mirrorFaceId(f.id, n); faces[mid] = [...tri].reverse().map(mirrorPid); groups[mid] = part.mirrorGroup && f.family === 'band' ? part.mirrorGroup : f.group;
  }
  return { points, faces, groups };
}

/**
 * The PIN at a surface ADDRESS (s, t) of a layer-1 part: stations carry a continuous `u` (default: index), the
 * right-half slots a `t` (`slotT`, default: index); the address lands on one generated face with barycentric
 * weights, `side: 'L'` takes the mirrored face by name. station-loft-detail.js builds every detail on this.
 */
export function addressPin(part, name, s, t, side = 'R') {
  const slots = part.slots, ids = part.stations.map((x) => x.id), n = slots.length, half = n / 2;
  const U = part.stations.map((st, i) => st.u ?? i), T = slots.slice(0, half + 1).map((sl, k) => part.slotT?.[sl] ?? k);
  if (!(s >= U[0] && s <= U[U.length - 1] && t >= T[0] && t <= T[half])) throw new Error(`address (${s},${t}) off ${name}`);
  let i = 0; while (i < U.length - 2 && s > U[i + 1]) i++; let k = 0; while (k < half - 1 && t > T[k + 1]) k++;
  const u = (s - U[i]) / (U[i + 1] - U[i]), v = (t - T[k]) / (T[k + 1] - T[k]);
  const P = (j, kk) => `${name}/${ids[j]}.${slots[kk % n]}`; const band = `${name}/${ids[i]}-${ids[i + 1]}.k${k}`;
  const p00 = P(i, k), p01 = P(i, k + 1), p10 = P(i + 1, k), p11 = P(i + 1, k + 1);
  const [id, w, edge] = u <= v ? [`${band}.a`, { [p00]: 1 - v, [p01]: v - u, [p11]: u }, [p01, p11]] : [`${band}.b`, { [p00]: 1 - u, [p11]: v, [p10]: u - v }, [p00, p10]];
  const pin = { parent: name, face: id, weights: part.faces[id].map((p) => w[p]), tangentEdge: edge, handedness: 1 };
  return side === 'R' ? pin : { ...pin, face: mirrorFaceId(pin.face, n), weights: [...pin.weights].reverse(), tangentEdge: pin.tangentEdge.map(mirrorPid), handedness: -1 };
}

/** A pin's frame; `pin.mirror` averages the frame with its mirror so a midline detail stays on x = 0. */
export function pinFrame(parent, pin) {
  const f = surfacePinFrame(parent, pin);
  if (!pin.mirror) return f;
  const g = surfacePinFrame(parent, { face: pin.mirror.face, weights: [...pin.weights].reverse(), tangentEdge: pin.mirror.tangentEdge, handedness: -1 });
  const normal = unit(add(f.normal, g.normal)); const tangent = unit(add(f.tangent, g.tangent)); const bitangent = unit(cross(normal, tangent));
  return { origin: mean([f.origin, g.origin]), tangent, bitangent, normal, handedness: 1, symmetric: true };
}

/** FOLLOWERS of a parent part: pinned parts with `follow`, placed on the parent's rest frame, each carrying its
 * pin face's vertex ids (so a dial reads the surface's own weight under the pin). */
const followersOf = (follow, parentName) => follow?.[parentName] || [];
function applyDial(op, name, d, built, recipe, follow) {
  const parts = (op.parts || []).map((p) => { if (!built[p]) throw new Error(`station-loft: dial '${name}' names unknown part '${p}'`); return built[p]; });
  if (op.op === 'scale' || op.op === 'offset') {
    const ax = AXIS[op.axis]; if (ax === undefined) throw new Error(`station-loft: dial '${name}' axis must be x|y|z`);
    const blend = op.blend || {}; const pivot = Number.isFinite(op.pivot) ? op.pivot : 0; const slots = op.slots ? new Set(op.slots) : null;
    const move = (p, w) => { const q = [...p]; q[ax] = op.op === 'scale' ? pivot + (q[ax] - pivot) * (1 + (d - 1) * w) : q[ax] + d * w; return q; };
    for (const part of parts) for (const [id, p] of Object.entries(part.points)) {
      const w = blend[stationOf(id)] ?? 0; if (!w) continue;
      if (slots && !slots.has(slotOf(id))) continue;
      part.points[id] = move(p, w);
    }
    // a follower moves as the surface under its pin: the pin's barycentric blend of its face's vertex weights
    for (const pn of op.parts || []) for (const F of followersOf(follow, pn)) {
      const w = F.face.reduce((s, id, k) => s + F.weights[k] * ((slots && !slots.has(slotOf(id))) ? 0 : (blend[stationOf(id)] ?? 0)), 0); if (!w) continue;
      for (const [id, p] of Object.entries(F.part.points)) F.part.points[id] = move(p, w);
    }
  } else if (op.op === 'hinge' || op.op === 'chain') {
    if (d === 0) return; const ax = AXIS[op.axis]; if (ax === undefined) throw new Error(`station-loft: ${op.op} '${name}' axis must be x|y|z`);
    const links = op.op === 'chain' ? op.links : [{ pivot: op.pivot, parts: op.parts || [op.part] }];
    if (!Array.isArray(links) || !links.length) throw new Error(`station-loft: chain '${name}' needs links`);
    for (const link of links) {
      const chain = (link.parts || []).map((n) => { const part = built[n]; if (!part) throw new Error(`station-loft: ${op.op} '${name}' names unknown part '${n}'`); return part; });
      const h = built[link.pivot?.split('/')[0]]?.points?.[link.pivot]; if (!h) throw new Error(`station-loft: ${op.op} '${name}' pivot '${link.pivot}' is not a point`);
      const a = (op.sign ?? 1) * d * (link.weight ?? 1) * Math.PI / 180; const c = dmath.cos(a), s = dmath.sin(a); const [i, j] = [(ax + 1) % 3, (ax + 2) % 3]; const hp = [...h];   // the pivot is read once per link: a link may contain its own pivot's part
      const riders = (link.parts || []).flatMap((n) => followersOf(follow, n).map((F) => F.part));   // followers turn with their parent
      for (const part of [...chain, ...riders]) for (const [id, p] of Object.entries(part.points)) { const u = p[i] - hp[i], v = p[j] - hp[j]; const q = [...p]; q[i] = hp[i] + u * c - v * s; q[j] = hp[j] + u * s + v * c; part.points[id] = q; }
    }
  } else if (op.op === 'brush') {
    // BRUSH (stroke-affordances S5): push the skin at surface addresses. Each entry `{ at: [s, t], side, r, w }` moves
    // every point of the part within `r` (recipe units) of the address's origin along that address's surface normal
    // by d · amp · w · (1 − (dist / r)²)², the skin-map falloff station-loft-detail's carriers use. Frames are read
    // on the part as the earlier dials left it, so a brush replays on a widened or lifted form. Followers move by the
    // displacement at their own pin origin.
    if (d === 0) return; const amp = Number.isFinite(op.amp) ? op.amp : 0.01;
    (op.parts || []).forEach((pn, pi) => {
      const part = parts[pi]; if (part.layer !== 1) throw new Error(`station-loft: brush '${name}' pushes a layer-1 part (${pn} is layer ${part.layer})`);
      const moved = {};
      for (const e of op.entries || []) {
        if (!Array.isArray(e.at) || e.at.length !== 2) throw new Error(`station-loft: brush '${name}' entry needs at: [s, t]`);
        const r = e.r > 0 ? e.r : 0.02; const f = pinFrame(part, addressPin(part, pn, e.at[0], e.at[1], e.side === 'L' ? 'L' : 'R'));
        const push = mul(f.normal, d * amp * (e.w ?? 1));
        for (const [id, p] of Object.entries(part.points)) { const dist = dmath.hypot(...sub(p, f.origin)); if (dist >= r) continue; const k = (1 - (dist / r) ** 2) ** 2; moved[id] = add(moved[id] || part.points[id], mul(push, k)); }
        for (const F of followersOf(follow, pn)) { const o = F.face.map((id, k) => mul(part.points[id], F.weights[k])).reduce(add, [0, 0, 0]); const dist = dmath.hypot(...sub(o, f.origin)); if (dist >= r) continue; const k = (1 - (dist / r) ** 2) ** 2; for (const [id, p] of Object.entries(F.part.points)) F.part.points[id] = add(p, mul(push, k)); }
      }
      for (const [id, p] of Object.entries(moved)) part.points[id] = p;
    });
  } else if (op.op !== 'stretch') throw new Error(`station-loft: dial '${name}' has unknown op '${op.op}'`);
}

/**
 * compileLayered(recipe, dials?, channels?) → the compiled mesh.
 * A pinned part with `follow: true` (on a layer-1 parent) moves with the dials as the surface under its pin moves —
 * scaled and offset by its pin's own station weight, turned by a hinge or chain that turns its parent — instead of
 * riding the dialed pin frame rigidly (which translates and turns but never scales). Worn things use it.
 * @param recipe { frame, parts, creases?, dials? }
 * @param dials dial values (missing ⇒ rest); unknown or out-of-range throws
 * @param channels { details = true, creases = true }
 */
export function compileLayered(recipe, dials = {}, { details = true, creases = true } = {}) {
  if (!recipe || typeof recipe !== 'object' || !recipe.parts || typeof recipe.parts !== 'object') throw new Error('station-loft: recipe needs a parts object');
  const D = resolveLayeredDials(recipe.dials || {}, dials);
  const built = {};
  for (const [name, part] of Object.entries(recipe.parts)) if (part.layer === 1) built[name] = { ...part, ...(part.mesh ? meshPart(name, part) : loft(name, part)) };
  if (!Object.keys(built).length) throw new Error('station-loft: recipe has no layer-1 part');
  const place = (name, part, parent) => {   // a pinned part's points on its parent's frame (stretch in pin-local coords)
    const frame = pinFrame(parent, part.pin); pins[name] = { ...frame, parent: part.pin.parent, face: part.pin.face };
    const k = part.stretch ? D[part.stretch.dial] : 1; if (part.stretch && !(part.stretch.dial in D)) throw new Error(`station-loft: ${name}.stretch names unknown dial ${part.stretch.dial}`);
    const points = {};
    for (const [id, o] of Object.entries(part.offsets || {})) {
      let local = o;
      if (part.stretch && k !== 1) { const { origin, axis } = part.stretch; const rel = sub(o, origin); const along = dot(rel, axis); local = add(add(origin, sub(rel, mul(axis, along))), mul(axis, along * k)); }
      points[id] = placeSurfaceOffset(frame, local);
    }
    return { ...part, points };
  };
  const pins = {};
  // FOLLOW: a pinned part with `follow` is placed on its L1 parent's REST frame, then moved by every dial exactly as the
  // surface under its pin moves (see applyDial), so a worn thing grows and turns with what it is worn over. At rest the
  // placement is the same; recipes without `follow` compile byte-identically.
  let follow = null; const followed = {};
  if (details) for (const [name, part] of Object.entries(recipe.parts)) {
    if (part.layer === 1 || !part.follow) continue;
    if (!part.pin) throw new Error(`station-loft: ${name} (layer ${part.layer}) needs a pin`);
    const parent = built[part.pin.parent]; if (!parent) throw new Error(`station-loft: ${name}.follow needs a layer-1 parent (${part.pin.parent} is not one)`);
    const face = parent.faces[part.pin.face]; if (!face) throw new Error(`station-loft: ${name}: missing pin face ${part.pin.face}`);
    followed[name] = place(name, part, parent); (follow ??= {})[part.pin.parent] ??= []; follow[part.pin.parent].push({ part: followed[name], face, weights: part.pin.weights });
  }
  for (const [name, op] of Object.entries(recipe.dials || {})) if (op.op !== 'stretch') applyDial(op, name, D[name], built, recipe, follow);
  for (const [name, part] of Object.entries(recipe.parts).sort(([a, x], [b, y]) => x.layer - y.layer || byName([a], [b]))) {
    if (part.layer === 1) continue;
    if (!details) continue;
    if (followed[name]) { built[name] = followed[name]; continue; }
    if (!part.pin) throw new Error(`station-loft: ${name} (layer ${part.layer}) needs a pin`);
    const parent = built[part.pin.parent]; if (!parent) throw new Error(`station-loft: ${name}: missing parent ${part.pin.parent}`);
    if (parent.layer >= part.layer) throw new Error(`station-loft: ${name} must address a lower layer`);
    built[name] = place(name, part, parent);
  }
  const vertices = [], pointIds = [], provenance = [], faces = [], faceIds = [], groups = [], index = {};
  for (const [name, part] of Object.entries(built)) {
    const gid = (id) => (part.layer === 1 ? id : `${name}/${id}`);
    // (an alpha card's points' places on it, a pinned part's `cardUV`: hair-depict.js stripMesh `card`; absent, nothing)
    const cardUV = part.layer > 1 ? recipe.parts[name]?.cardUV : null;
    for (const [id, v] of Object.entries(part.points).sort(byName)) {
      index[gid(id)] = vertices.length; pointIds.push(gid(id)); vertices.push(v);
      const st = part.layer === 1 ? stationOf(id) : null; const sl = part.layer === 1 ? slotOf(id) : null;
      provenance.push({ id: gid(id), layer: part.layer, part: name, ...(st && sl ? { station: st, slot: sl } : {}), anchor: part.pin ? part.pin.face : gid(id), ...(cardUV?.[id] ? { card: cardUV[id] } : {}) });
    }
    for (const [id, f] of Object.entries(part.faces || {}).sort(byName)) { faceIds.push(gid(id)); faces.push(f.map((p) => { if (index[gid(p)] === undefined) throw new Error(`station-loft: missing point ${p} in ${gid(id)}`); return index[gid(p)]; })); groups.push(part.groups?.[id] ?? part.group ?? 'Detail'); }
  }
  const featureEdges = [], featureIds = [];
  if (creases) for (const [id, c] of Object.entries(recipe.creases || {})) {
    const parent = built[c.parent]; if (!parent) throw new Error(`station-loft: missing crease parent ${c.parent}`);
    if (!Object.values(parent.faces).some((f) => c.edge.every((v) => f.includes(v)))) throw new Error(`station-loft: crease ${id} is not a surface edge`);
    featureEdges.push(c.edge.map((p) => index[p])); featureIds.push(id);
  }
  let mesh = { schema: 'layered-compiled-v1', frame: recipe.frame || { up: '+z', front: '+y' }, dials: D, channels: { details, creases }, vertices, faces, groups, pointIds, faceIds, provenance, featureEdges, featureIds, pins, parts: built };
  // (a recipe that rounds its body, `smoothBody: { rounds }`: its body's skin split on the curved patch, body-smooth.js;
  // absent, the mesh as built)
  if (recipe.parts.foreArmR?.sharedElbow || recipe.parts.foreArmL?.sharedElbow) mesh = stitchElbows(mesh, recipe.parts);
  if (recipe.parts.shankR?.sharedKnee || recipe.parts.shankL?.sharedKnee) mesh = stitchKnees(mesh, recipe.parts, index);
  if (recipe.parts.neck?.sharedBase && recipe.parts.torso) mesh = stitchNeck(mesh, recipe.parts);
  if (recipe.parts.footR?.sharedAnkle || recipe.parts.footL?.sharedAnkle) mesh = stitchAnkles(mesh, recipe.parts);
  if (recipe.parts.torso?.sockets) mesh = stitchShoulders(mesh,recipe.parts);
  mesh = stitchHinges(mesh,recipe.parts);
  if (recipe.parts.foreArmR?.sharedWrist || recipe.parts.foreArmL?.sharedWrist) mesh = stitchWrists(mesh, recipe.parts);
  if (recipe.rig?.pelvicRoll && !recipe.parts.pelvis?.sharedHip) mesh = joinShorts(mesh, recipe.parts, index);
  if (recipe.parts.pelvis?.sharedHip) {
    mesh = stitchHips(mesh, recipe.parts);
    if (recipe.parts.torso?.sharedWaist) mesh = stitchWaist(mesh, recipe.parts);
  }
  if (!recipe.parts.pelvis?.sharedHip && recipe.smoothBody?.rounds) mesh = smoothBody(mesh, bodyPartsOf(recipe));
  if (recipe.parts.top_body?.scoopTank) mesh = fitTank(mesh, recipe);
  if (recipe.tailoring?.version !== 1) return mesh;
  const fitted = fitGarments(mesh, recipe, recipe.tailoring);
  return { ...fitted.mesh, garmentFit: { fit: recipe.tailoring.fit, applied: fitted.applied, review: fitted.review } };
}

/** Per-part topology audit: declared closure, non-manifold, winding balance, degenerate triangles. */
export function auditLayered(mesh) {
  const report = {};
  for (const [name, p] of Object.entries(mesh.parts)) {
    const edges = new Map(); let degenerate = 0;
    for (const f of Object.values(p.faces || {})) {
      const [a, b, c] = f.map((k) => p.points[k]); if (dmath.hypot(...cross(sub(b, a), sub(c, a))) < 1e-12) degenerate++;
      for (let i = 0; i < 3; i++) { const u = f[i], v = f[(i + 1) % 3], key = [u, v].sort().join('|'); const e = edges.get(key) || { count: 0, balance: 0 }; e.count++; e.balance += u < v ? 1 : -1; edges.set(key, e); }
    }
    const boundary = [...edges].filter(([, e]) => e.count === 1).map(([k]) => k).sort(); const expected = (p.boundary || []).map((e) => [...e].sort().join('|')).sort();
    const nonManifold = [...edges.values()].filter((e) => e.count > 2).length; const windingErrors = [...edges.values()].filter((e) => e.count === 2 && e.balance !== 0).length;
    const boundaryValid = p.closure === 'closed' ? boundary.length === 0 : JSON.stringify(boundary) === JSON.stringify(expected);
    report[name] = { layer: p.layer, closure: p.closure, boundaryEdges: boundary.length, boundaryValid, nonManifold, windingErrors, degenerate, pass: boundaryValid && !nonManifold && !windingErrors && !degenerate };
  }
  return report;
}

export { surfaceLocalOffset };
