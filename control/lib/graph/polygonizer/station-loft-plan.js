import { fitGarmentTransitions } from './garment-transitions.js';
import { finishOutfit } from './garment-finish.js';
import { gradePetalWaist, shapePetalDress } from './petal-dress.js';
/**
 * station-loft-plan — the RING PLAN: the compact, species-free authoring form of a layered recipe.
 *
 * A layered recipe is coordinates (every ring point of every part, every detail's offsets). A plan is
 * what the seed scripts wrote by hand to produce those coordinates: a joint table, segments along the
 * joints with ring radii, details placed on faces, and the dials / rig / clips as data. `expandPlan`
 * turns a plan into a recipe deterministically; the recipe stays the compatibility promise (compileLayered
 * is untouched), the plan is the authoring record stored beside it.
 *
 * plan = {
 *   schema: 'layered-plan-v1',
 *   frame: { up: '+z', front: '+y', note? },  symmetry?: { plane, policy },
 *   slotFamilies?: { <name>: [slots] },                       // over the built-ins: ring6, ring8, ring10, ring12, limb6
 *   style?: { slots?, limbSlots?, e?, drawn? },                // the ART STYLE: the ring family of every trunk (`slots`),
 *                                                              //   of every segment and chain (`limbSlots`), and the superellipse
 *                                                              //   exponent of every ring that names none (2 round … 12 box)
 *   joints: { <name>: [x, y, z] },                             // authored on the RIGHT (or the midline)
 *   segments: [                                                // L1 parts, in recipe order
 *     { name, kind: 'trunk',   slots?, stations: [{ z, r, yc?, e? }], caps: { back, tip }, group, tint, mirror: 'plane' },
 *     { name, kind: 'segment', from, to, rA, rB, slots?, e?, over?, mid?, rMid?, cap?, shape?, group, tint, mirror: 'plane' | 'name' | null, bind? },
 *     { name, kind: 'chain',   joints: [names], r: [radii], over: { first, last, inner }, group, tint, mirror: 'plane', bind? },
 *     { name, kind: 'loft',    stations: [{ at: [x, y, z], r, e? }], caps?: { back, tip }, slots?, e?, frame?: 'keep' | 'up', group, tint, mirror: 'plane' | 'name' | null, bind? },
 *       (`frame: 'keep'`: every ring's front on the side of the last, for a loft that runs near level along y: ringFront;
 *       `frame: 'up'`: kept so too, and the front +z off the axis on any run mostly level, a plate standing on its edge)
 *       // explicit stations along a polyline, each ring ⟂ the local direction: a thigh that starts at the hip crest
 *       // and carries the pelvis with it, a limb that bends; caps default to a pinch beyond the end rings
 *   ],
 *   include?: [ { name, parts, dials?, creases?, palette?, shift: [x, y, z] } ],   // a baked layered fragment worn at a shift
 *   heads?: [ { name, plan, expression?, on: <joint> (its `nape` landmark sits there) | shift: [x, y, z], at?: <landmark>, pitch?: <deg about x at that landmark>, bind? } ],
 *     // a head as PLAN DATA (station-loft-head.js), expanded to an include; it exposes ANCHORS read from its own geometry
 *     // (`<part>.back|tip` caps, `<hinge dial>.pivot`, its landmarks) that rig joints name as `at: '<head>.<anchor>'`
 *   details?: [ { name, kind: 'claw', base, dir, length, radius, pin, group, tint, stretch?, mirror? } ],
 *   dials: { <name>: <dial spec> | { op: 'include', name } },  // `parts` entries may carry `$S` (→ R then L)
 *   body?: { refine, volume, creases, tiles, pads, spurs, rows, collars, rigid },   // BODY DETAIL passes (station-loft-body.js):
 *                                                              //   density, masses, bend creases, rigid tiles, pads, rows, collars,
 *                                                              //   baked as pinned L2 parts on the refined rest L1
 *   adorn?: [ { id, mode: 'shell' | 'band' | 'strap', part, …, signature: { kind, … } } ],   // ADORNMENT (station-loft-adorn.js):
 *                                                              //   worn over the detailed figure, baked as pinned L3 parts
 *   creases?, palette?, rig?, clips?,                          // rig joints / bones may carry `$S` and `perSide` blocks
 *   motion?,                                                   // a fauna species' gaits (fauna/rig.js), carried to the recipe
 * }
 *
 * `mirror: 'plane'` — a midline part: the right half is authored, the left half is its mirror by slot name.
 * `mirror: 'name'` — a right-side part: the whole left part is generated with `R ↔ L` renamed on the part
 * and the slot (so `thighL/st0.frontL` is the mirror of `thighR/st0.frontR`), including its bind.
 * `bind: { bone, prev?, next? }` — the segment belongs to `bone`; the overshoot ring at each joint is shared
 * half and half with the neighbour and the cap beyond it belongs to the neighbour outright.
 *
 * Every coordinate is rounded to the micrometre (`r6`), so mirror symmetry is exact after rounding.
 * Pure, deterministic, no dice. Refusals name the plan field and the fix.
 */
import { compileLayered, pinFrame, surfaceLocalOffset, mirrorPid, mirrorFaceId } from './station-loft.js';
import { headFromPlan, resolveExpression, insidePart } from './station-loft-head.js';
import { bakeLayered } from './station-loft-detail.js';
import { bakeBody, validateBody } from './station-loft-body.js';
import { bakeAdorn, validateKit } from './station-loft-adorn.js';
import { paintParts, validatePaint } from './body-paint.js';
import { validateSkin } from './skin-paint.js';
import { garmentParts, validateGarments } from './body-garment.js';
import { validateMaterialRef } from './materials.js';
import * as dmath from '../../util/dmath.js';

const sub = (a, b) => a.map((x, i) => x - b[i]); const add = (a, b) => a.map((x, i) => x + b[i]); const mul = (a, s) => a.map((x) => x * s);
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2]; const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const len = (v) => dmath.hypot(...v); const unit = (v) => { const l = len(v); if (!(l > 1e-12)) throw new Error('layered plan: degenerate direction'); return mul(v, 1 / l); };
const mean = (ps) => mul(ps.reduce(add, [0, 0, 0]), 1 / ps.length);
export const r6 = (x) => Math.round(x * 1e6) / 1e6 + 0;   // + 0 folds -0
export const mirrorX = (p) => [-p[0] + 0, p[1], p[2]];
export const mirrorPartName = (n) => n.replace(/([RL])$/, (m) => (m === 'R' ? 'L' : 'R'));
export const mirrorId = (id) => { const [part, rest] = id.split('/'); return `${mirrorPartName(part)}/${mirrorPid(rest)}`; };
const isVec = (v) => Array.isArray(v) && v.length === 3 && v.every(Number.isFinite);
const fail = (msg) => { throw new Error(`layered plan: ${msg}`); };

export const SLOT_FAMILIES = {
  ring6: ['front', 'frontR', 'backR', 'back', 'backL', 'frontL'],
  ring8: ['front', 'frontR', 'sideR', 'backR', 'back', 'backL', 'sideL', 'frontL'],
  ring10: ['front', 'frontR', 'sideFrontR', 'sideBackR', 'backR', 'back', 'backL', 'sideBackL', 'sideFrontL', 'frontL'],
  ring12: ['front', 'frontR', 'frontSideR', 'sideR', 'backSideR', 'backR', 'back', 'backL', 'backSideL', 'sideL', 'frontSideL', 'frontL'],
  limb6: ['front', 'frontR', 'backR', 'back', 'backL', 'frontL'],
  // a garment's dense ring over a ring8 part (body-garment.js `dense`): the body's slots at every other place
  ring16: ['front', 'f1R', 'f2R', 'f3R', 'sideR', 'b3R', 'b2R', 'b1R', 'back', 'b1L', 'b2L', 'b3L', 'sideL', 'f3L', 'f2L', 'f1L'],
  // a fine ring for a form sampled point by point (a `rings` part: the breast's lens)
  ring20: ['front', 'a1R', 'a2R', 'a3R', 'a4R', 'sideR', 'b4R', 'b3R', 'b2R', 'b1R', 'back', 'b1L', 'b2L', 'b3L', 'b4L', 'sideL', 'a4L', 'a3L', 'a2L', 'a1L'],
};
const STYLE_KEYS = ['slots', 'limbSlots', 'e', 'drawn', 'body'];   // (`body`: the figure's style, 'chibi' | 'child': hero-form.js CHIBI_FORM / CHILD_FORM, read by what it wears)
export const PLAN_SCHEMA = 'layered-plan-v1';
const SEGMENT_KINDS = ['trunk', 'segment', 'chain', 'loft', 'rings', 'mesh'];
const DETAIL_KINDS = ['claw'];

// ── ring geometry (the seeds' rules, verbatim) ──
const R2 = (r) => (Array.isArray(r) ? r : [r, r]);
/** A superellipse ring perpendicular to axis `d` at centre `c`: `front` toward +y (or +z when d ∥ y), R toward +x.
 * r = [along R, along front]; e = 2 is an ellipse, more is boxier. The right half is generated and the left half is
 * its exact mirror in the ring's own front plane, so mirror-by-name holds inside the part. */
export function ringPoints(c, d, r, slots, e = 2, front = null) {   // `front`: the ring's front, already chosen (a keep loft's)
  d = unit(d); let f = front ?? ringFront(d);
  let s = cross(f, d); if (Math.abs(s[0]) < 1e-9) fail('a ring whose axis runs along x has no R side'); if (s[0] < 0) s = mul(s, -1);
  const [rs, rf] = R2(r); const n = slots.length; const pts = {};
  const sg = (x) => (x < 0 ? -1 : 1); const pw = (x) => sg(x) * dmath.pow(Math.abs(x), 2 / e);
  for (let k = 0; k <= n / 2; k++) { const t = 2 * Math.PI * k / n; const F = mul(f, rf * pw(dmath.cos(t))), S = mul(s, rs * pw(dmath.sin(t))); pts[slots[k]] = add(c, add(F, S)); if (k && k < n / 2) pts[slots[n - k]] = add(c, sub(F, S)); }
  return pts;
}
/** a ring's FRONT direction for axis `d`: +y off the axis, else +z (a ring whose axis runs along y). `ref` (a loft's
 * previous ring's front) keeps it from turning over: on a near-level run along y the front is +z or −z by the sign of a
 * station's small rise, so it would flip half a turn wherever the centre line turns from rising to falling and the tube
 * would twist through itself; with `ref` it keeps the side the last ring had. `keep` (a `frame: 'keep'` loft) also takes
 * +z for any run mostly along y, where +y off the axis is a short sideways sliver (a tail along a flank). Absent both,
 * the old frame. `up` (a `frame: 'up'` loft) takes +z for any run mostly level, whichever way it heads (a jaw's body
 * turning to its chin, an arch along a cheek), so the radius along the front stands tall; +y off a steep run. */
export function ringFront(d, ref = null, keep = false, up = false) {   // `d` a unit axis
  let f = sub([0, 1, 0], mul(d, dot([0, 1, 0], d))); if (len(f) < 1e-6 || (keep && Math.abs(d[1]) > 0.7) || (up && Math.abs(d[2]) < 0.7)) f = sub([0, 0, 1], mul(d, dot([0, 0, 1], d))); f = unit(f);
  if (ref && dot(f, ref) < 0) f = mul(f, -1);
  return f;
}
/** a shaping ring's name at address `u`, as the body refine pass names the ring it inserts there (`st1_st2_35`) */
export const shapeId = (u) => { const i = Math.floor(u); return `st${i}_st${i + 1}_${Math.round((u - i) * 100)}`; };
/** A segment's SHAPING rings placed: each `{ at, … }` of `shape` (a fraction of A → B) between the two of its own rings
 * it lies within (st0 overshoots A, st1 at `mid`, st2 overshoots B), named as a refine names the ring it inserts there
 * (`st1_st2_35`: 35 % of the way from st1 to st2) and addressed at that `u`, so a dial's blend and the skin reach it by
 * name (station-loft.js reads `st…` ids) and every address on the part keeps its meaning. */
export function segmentShape(A, B, rA, rB, { over = [0.6, 0.6], mid = 0.5, shape = [] } = {}) {
  const L = len(sub(B, A)); const rad = (r) => (Array.isArray(r) ? Math.max(...r) : r);
  const T = [-over[0] * rad(rA), mid * L, L + over[1] * rad(rB)];
  return shape.map((s) => { const t = s.at * L, i = t < T[1] ? 0 : 1, f = (t - T[i]) / (T[i + 1] - T[i]);
    if (!(t > T[0] && t < T[2]) || t === T[1]) fail(`a segment's shaping ring at ${s.at} must lie between its end rings, off its mid ring`);
    return { ...s, t, i, f, u: i + f, id: shapeId(i + f) }; });
}
/** A straight segment from joint A to joint B: three rings ⟂ (B − A) at A, mid and B, the ends overshooting the
 * joints by `over` × radius so neighbours fuse across the bend; caps pinched on the axis beyond the end rings, `cap` ×
 * radius beyond them ([A end, B end]; 0.45 each by default: a taller cap turns the rim's corner less, a deltoid's dome).
 * `shape` adds SHAPING rings between those three (segmentShape): [{ at, r, yc?, xc? }], `yc` and `xc` the ring's centre
 * moved toward its front and its R side (m): a muscle's mass to one side. */
export function segmentPart(A, B, rA, rB, { slots = SLOT_FAMILIES.limb6, e = 2, over = [0.6, 0.6], mid = 0.5, rMid, cap = [0.45, 0.45], shape } = {}) {
  const d = unit(sub(B, A)); const L = len(sub(B, A)); const rad = (r) => (Array.isArray(r) ? Math.max(...r) : r);
  const at = (t) => add(A, mul(d, t));
  const st = [[-over[0] * rad(rA), rA], [mid * L, rMid ?? R2(rA).map((x, i) => (x + R2(rB)[i]) / 2)], [L + over[1] * rad(rB), rB]];
  const caps = { back: at(st[0][0] - cap[0] * rad(rA)), tip: at(st[2][0] + cap[1] * rad(rB)) };
  if (!shape?.length) return { slots, stations: st.map(([t, r], i) => ({ id: `st${i}`, points: ringPoints(at(t), d, r, slots, e) })), caps };
  let f = sub([0, 1, 0], mul(d, d[1])); if (len(f) < 1e-6) f = sub([0, 0, 1], mul(d, d[2])); f = unit(f);   // ringPoints' front and R side
  let side = cross(f, d); if (side[0] < 0) side = mul(side, -1);
  const own = st.map(([t, r], i) => ({ t, id: `st${i}`, u: i, points: ringPoints(at(t), d, r, slots, e) }));
  const added = segmentShape(A, B, rA, rB, { over, mid, shape }).map((s) => ({ t: s.t, id: s.id, u: s.u, points: ringPoints(add(at(s.t), add(mul(f, s.yc ?? 0), mul(side, s.xc ?? 0))), d, s.r, slots, e) }));
  return { slots, stations: [...own, ...added].sort((a, b) => a.t - b.t).map(({ t: _t, ...s }) => s), caps };
}
/** Explicit stations for a midline trunk: [{ z, r: [rx, ry], yc, e, id?, u? }] along +z. A station may name its `id` and
 * its address parameter `u` (station-loft.js addressPin): a SHAPING ring between two addressed ones carries a fractional
 * `u`, so every address on the part keeps its meaning. Without them a station is `st<i>` at u = i. `push` moves named
 * slots of the right half and the midline by [dx, dy, dz] (m) off the ring (the left half mirrors them): a form in the
 * surface itself (a bust on the chest rings), with no part of its own to carry an outline. */
export function trunkPart(stations, caps, slots = SLOT_FAMILIES.ring8, e = 2) {
  const pushed = (pts, push) => { if (push) for (const [sl, d] of Object.entries(push)) pts[sl] = pts[sl].map((x, k) => x + d[k]); return pts; };
  return { slots, stations: stations.map((s, i) => ({ id: s.id ?? `st${i}`, ...(s.u !== undefined ? { u: s.u } : {}), points: pushed(ringPoints([0, s.yc ?? 0, s.z], [0, 0, 1], s.r, slots, s.e ?? e), s.push) })), caps };
}
/** A loft along a polyline of explicit stations: each ring ⟂ the local direction at its centre (the chord between its
 * neighbours), caps pinched beyond the end rings unless given. A SHAPING station carries a fractional `u` and is named
 * as a refine names the ring it inserts there (`st3_st4_55`); the others stay `st<k>` at u = k, so every address on
 * the part keeps its meaning. */
export function loftPart(stations, caps, slots = SLOT_FAMILIES.limb6, e = 2, { keep = false, up = false } = {}) {
  const C = stations.map((s) => s.at); const n = C.length; const rad = (r) => (Array.isArray(r) ? Math.max(...r) : r);
  const dirAt = (i) => unit(sub(C[Math.min(i + 1, n - 1)], C[Math.max(i - 1, 0)]));
  const shaped = stations.some((s) => s.u !== undefined); let k = 0;
  const idOf = (s) => { if (s.u === undefined) return { id: `st${k}`, ...(shaped ? { u: k++ } : (k++, {})) };
    return { id: shapeId(s.u), u: s.u }; };
  // `keep` (the loft's `frame: 'keep'`): each ring's front kept on the side of the last (ringFront); absent, each ring
  // takes its own (the frame every loft minted before had); `up` (`frame: 'up'`) keeps it so, standing on level runs
  let ref = null;
  const sts = stations.map((s, i) => { const d = dirAt(i); if (keep || up) ref = ringFront(unit(d), ref, !up, up); return { ...idOf(s), points: ringPoints(s.at, d, s.r, slots, s.e ?? e, keep || up ? ref : null) }; });
  const back = caps?.back ?? add(C[0], mul(dirAt(0), -0.45 * rad(stations[0].r))), tip = caps?.tip ?? add(C[n - 1], mul(dirAt(n - 1), 0.45 * rad(stations[n - 1].r)));
  return { slots, stations: sts, caps: { back, tip } };
}
/** Finish an L1 part: round every coordinate; a midline part (`mirrorPlane: 'x'`) takes its left half from the
 * rounded right half by name, so the figure's mirror symmetry is exact after rounding. */
function finish(part, { group, tint, mirrorPlane, slotT, bandGroups, capGroups }) {
  const n = part.slots.length; const stations = part.stations.map((s) => { const pts = {};
    for (let k = 0; k < n; k++) pts[part.slots[k]] = s.points[part.slots[k]].map(r6);
    if (mirrorPlane === 'x') for (let k = n / 2 + 1; k < n; k++) pts[part.slots[k]] = mirrorX(pts[part.slots[n - k]]);
    return { id: s.id, ...(s.u !== undefined ? { u: s.u } : {}), points: pts }; });
  return { layer: 1, closure: 'closed', slots: part.slots, stations, caps: { back: part.caps.back.map(r6), tip: part.caps.tip.map(r6) }, ...(group ? { group } : {}), ...(tint ? { tint } : {}),
    ...(slotT ? { slotT: { ...slotT } } : {}), ...(bandGroups ? { bandGroups: Object.fromEntries(Object.entries(bandGroups).map(([k, v]) => [k, [...v]])) } : {}), ...(capGroups ? { capGroups: { ...capGroups } } : {}) };
}
/** The left limb: every point mirrored in x, every slot renamed R ↔ L. */
function mirrorPart(p) { return { ...p, ...(p.slotT ? { slotT: Object.fromEntries(Object.entries(p.slotT).map(([k, v]) => [mirrorPid(k), v])) } : {}), stations: p.stations.map((s) => ({ id: s.id, ...(s.u !== undefined ? { u: s.u } : {}), points: Object.fromEntries(Object.entries(s.points).map(([k, v]) => [mirrorPid(k), mirrorX(v)])) })), caps: { back: mirrorX(p.caps.back), tip: mirrorX(p.caps.tip) } }; }
/** A segment's bind: it belongs to `bone`; the overshoot ring at each joint is shared half and half with the
 * neighbour, and the cap beyond it belongs to the neighbour outright. */
export const segmentBind = (prev, self, next) => ({ bone: self, blend: { ...(prev ? { back: { [prev]: 1 }, st0: { [prev]: 0.5, [self]: 0.5 } } : {}), ...(next ? { st2: { [self]: 0.5, [next]: 0.5 }, tip: { [next]: 1 } } : {}) } });
// a point's blend (`station.slot`) names the slot, which the left part carries mirrored (and a hard limb's `zone`)
const mirrorBind = (b) => (typeof b === 'string' ? mirrorPartName(b) : { bone: mirrorPartName(b.bone), blend: Object.fromEntries(Object.entries(b.blend).map(([st, w]) => [st.includes('.') ? mirrorPid(st) : st, Object.fromEntries(Object.entries(w).map(([bone, x]) => [mirrorPartName(bone), x]))])), ...(b.zone !== undefined ? { zone: b.zone } : {}) });
const resolveBind = (bind, self) => (bind == null ? undefined : typeof bind === 'string' ? bind : bind.blend ? bind : bind.bone || bind.prev || bind.next ? segmentBind(bind.prev || null, bind.bone || self, bind.next || null) : fail(`bind of '${self}' must be a bone name, { bone, prev?, next? } or { bone, blend }`));

// ── `$S` templates: a name carrying `$S` stands for its R and L twins ──
const hasS = (s) => typeof s === 'string' && s.includes('$S');
const side = (s, S) => (typeof s === 'string' ? s.replaceAll('$S', S) : s);
const sideDeep = (v, S) => (typeof v === 'string' ? side(v, S) : Array.isArray(v) ? v.map((x) => sideDeep(x, S)) : v && typeof v === 'object' ? Object.fromEntries(Object.entries(v).map(([k, x]) => [side(k, S), sideDeep(x, S)])) : v);
const expandList = (list) => list.flatMap((p) => (hasS(p) ? [side(p, 'R'), side(p, 'L')] : [p]));
const expandDial = (d) => {
  const out = { ...d };
  if (Array.isArray(d.parts)) out.parts = expandList(d.parts);
  if (Array.isArray(d.links)) out.links = d.links.flatMap((l) => (l.perSide ? ['R', 'L'].flatMap((S) => sideDeep(l.perSide, S)) : [{ ...l, ...(Array.isArray(l.parts) ? { parts: expandList(l.parts) } : {}) }]));
  return out;
};

// ── heads: a head plan (JSON) interpreted and baked at its expression, then worn exactly as an include ──
const headCache = new WeakMap();
function headInclude(h, plan) {
  if (headCache.has(h)) return headCache.get(h);
  if (!h || typeof h.name !== 'string' || !h.name) fail('every head needs { name, plan, on | shift }');
  let head, baked; try { head = headFromPlan(h.plan); baked = bakeLayered(head, resolveExpression(h.expression)); } catch (err) { fail(`head '${h.name}': ${err.message}`); }
  // ATTACH BY NAME: the head's landmark (default `nape`) sits on the named joint; an explicit shift is the fallback
  let shift;
  if (h.on != null) { if (h.shift != null) fail(`head '${h.name}' gives both on and shift; give one`); const J = (plan.joints || {})[h.on]; if (!isVec(J)) fail(`head '${h.name}' attaches on joint '${h.on}', which the joint table lacks`);
    const lm = h.at || 'nape'; const p = head.landmarks[lm]; if (!p) fail(`head '${h.name}' attaches by its '${lm}' landmark, which its plan does not declare (have ${Object.keys(head.landmarks).join(', ') || 'none'})`); shift = sub(J, p).map(r6); }
  else if (isVec(h.shift)) shift = h.shift; else fail(`head '${h.name}' needs on: <joint> or shift: [x, y, z]`);
  // PITCH (opt-in): the baked head turned `pitch` degrees about x through its attach landmark (+ lifts the nose, − drops
  // it); its L1 rings and caps turn, every L2 part (eyes, ears, nose, horns) rides its pins, the landmarks turn with it
  if (h.pitch) { if (!Number.isFinite(h.pitch)) fail(`head '${h.name}' pitch is degrees about x`);
    const o = head.landmarks[h.at || 'nape'] || [0, 0, 0], a = h.pitch * Math.PI / 180, ca = dmath.cos(a), sa = dmath.sin(a);
    const turn = (q) => { const y = q[1] - o[1], z = q[2] - o[2]; return [q[0], o[1] + y * ca - z * sa, o[2] + y * sa + z * ca].map(r6); };
    for (const P of Object.values(baked.parts)) if (P.layer === 1) { for (const st of P.stations) for (const k of Object.keys(st.points)) st.points[k] = turn(st.points[k]); P.caps = { back: turn(P.caps.back), tip: turn(P.caps.tip) }; }
    head = { ...head, landmarks: Object.fromEntries(Object.entries(head.landmarks).map(([k, q]) => [k, turn(q)])) }; }
  // ANCHORS, read from the head's own geometry after placement: caps, hinge pivots, landmarks
  const at = (p) => add(p, shift).map(r6); const anchors = {};
  for (const [n, P] of Object.entries(baked.parts)) if (P.layer === 1) { anchors[`${n}.back`] = at(P.caps.back); anchors[`${n}.tip`] = at(P.caps.tip); }
  for (const [k, d] of Object.entries(baked.dials)) if (d.op === 'hinge' && typeof d.pivot === 'string') { const [pn, rest] = d.pivot.split('/'); const [st, sl] = rest.split('.'); const pt = baked.parts[pn]?.stations.find((x) => x.id === st)?.points[sl]; if (pt) anchors[`${k}.pivot`] = at(pt); }
  for (const [k, p] of Object.entries(head.landmarks)) anchors[k] = at(p);
  const inc = { name: h.name, parts: baked.parts, dials: baked.dials, creases: baked.creases, palette: baked.palette, shift, ...(h.bind ? { bind: h.bind } : {}), anchors };
  headCache.set(h, inc); return inc;
}
const includesOf = (plan) => [...(plan.include || []), ...(plan.heads || []).map((h) => headInclude(h, plan))];
/** a rig joint's `at`: a point, or `'<head>.<anchor>'` read from a worn head */
function anchorAt(plan, ref, joint) { if (Array.isArray(ref)) return ref; const i = ref.indexOf('.'); const inc = includesOf(plan).find((x) => x.name === ref.slice(0, i));
  const p = inc?.anchors?.[ref.slice(i + 1)]; if (!p) fail(`rig joint '${joint}' is at '${ref}', which names no head anchor (have ${includesOf(plan).flatMap((x) => Object.keys(x.anchors || {}).map((a) => `${x.name}.${a}`)).join(', ') || 'none'})`); return p; }

// ── validation ──
export function validatePlan(plan) {
  if (!plan || typeof plan !== 'object') fail('a plan is an object { schema, frame, joints, segments, … }');
  if (plan.schema !== PLAN_SCHEMA) fail(`schema must be '${PLAN_SCHEMA}' (got ${JSON.stringify(plan.schema)})`);
  if (!plan.frame || typeof plan.frame !== 'object') fail('frame is required: { up: "+z", front: "+y" }');
  const families = { ...SLOT_FAMILIES, ...(plan.slotFamilies || {}) };
  for (const [k, s] of Object.entries(families)) if (!Array.isArray(s) || s.length < 4 || s.length % 2) fail(`slot family '${k}' needs an even list of at least 4 slot names`);
  if (plan.style != null) {
    if (typeof plan.style !== 'object' || Array.isArray(plan.style)) fail('style must be an object { slots?, limbSlots?, e? }');
    for (const k of Object.keys(plan.style)) if (!STYLE_KEYS.includes(k)) fail(`style.${k} is not a style key (have ${STYLE_KEYS.join(', ')})`);
    for (const k of ['slots', 'limbSlots']) if (plan.style[k] != null && !families[plan.style[k]]) fail(`style.${k} names slot family '${plan.style[k]}', which is not defined (have ${Object.keys(families).join(', ')})`);
    if (plan.style.e != null && !(Number.isFinite(plan.style.e) && plan.style.e >= 1)) fail('style.e must be a number ≥ 1 (2 is round, 12 reads as a box)');
    // `drawn` (creature-drawn.js, applied by the door before expansion): the body built for its target, bridged at its joints
    if (plan.style.body !== undefined && !['chibi', 'child'].includes(plan.style.body)) fail("style.body is 'chibi' or 'child' (the chibi or the child form's figure) or absent");
    const d = plan.style.drawn;
    if (d != null && d !== true && !(d && typeof d === 'object' && !Array.isArray(d) && Object.keys(d).every((k) => ['target', 'markings', 'eyes'].includes(k)))) fail("style.drawn is true or { target?, markings? } (the creature drawn for its target: bridged joints, rings by its outline rule; markings { pattern: 'countershade' | 'points' | 'both' | 'none', colour? } or false)");
    if (d?.eyes !== undefined && !(Number.isFinite(d.eyes) && d.eyes >= 0.5 && d.eyes <= 2)) fail('style.drawn.eyes is a ratio 0.5–2 (the eyes against the head plan\'s own; absent, they grow to read at the target)');
    if (d?.markings && !(d.markings === false || (typeof d.markings === 'object' && ['countershade', 'points', 'both', 'none', undefined].includes(d.markings.pattern) && (d.markings.colour === undefined || /^#[0-9a-f]{6}$/i.test(d.markings.colour)) && [undefined, 'panel'].includes(d.markings.ventral)))) fail("style.drawn.markings is { pattern: 'countershade' | 'points' | 'both' | 'none', colour?: '#rrggbb', ventral?: 'panel' } or false");
  }
  const joints = plan.joints || {};
  for (const [k, v] of Object.entries(joints)) if (!isVec(v)) fail(`joint '${k}' must be [x, y, z]`);
  if (!Array.isArray(plan.segments) || !plan.segments.length) fail('segments must be a non-empty list');
  const names = new Set();
  const claim = (n, what) => { if (typeof n !== 'string' || !n) fail(`${what} needs a name`); if (names.has(n)) fail(`part name '${n}' is used twice`); names.add(n); };
  const joint = (n, seg) => { if (!(n in joints)) fail(`segment '${seg.name}' names joint '${n}', which the joint table lacks (have ${Object.keys(joints).join(', ') || 'none'})`); return joints[n]; };
  for (const seg of plan.segments) {
    if (!SEGMENT_KINDS.includes(seg.kind)) fail(`segment '${seg.name}' kind must be one of ${SEGMENT_KINDS.join(' / ')}`);
    if (seg.slots != null && !(typeof seg.slots === 'string' ? seg.slots in families : Array.isArray(seg.slots))) fail(`segment '${seg.name}' slots must name a family (${Object.keys(families).join(', ')}) or list slot names`);
    if (seg.mirror != null && !['plane', 'name'].includes(seg.mirror)) fail(`segment '${seg.name}' mirror must be 'plane', 'name' or absent`);
    // a slot's address parameter and a group per band: over the segment's family (its own, else the style's for its kind)
    if (seg.capGroups != null && !(typeof seg.capGroups === 'object' && !Array.isArray(seg.capGroups) && Object.entries(seg.capGroups).every(([k, v]) => ['back', 'tip'].includes(k) && typeof v === 'string' && v))) fail(`segment '${seg.name}' capGroups is { back?, tip?: a group name }`);
    if (seg.slotT != null || seg.bandGroups != null) {
      const f = seg.slots ?? plan.style?.[seg.kind === 'trunk' ? 'slots' : 'limbSlots'] ?? (seg.kind === 'trunk' ? 'ring8' : 'limb6'), fam = typeof f === 'string' ? families[f] ?? [] : f, half = fam.slice(0, fam.length / 2 + 1);
      if (seg.slotT != null) { const T = half.map((sl) => seg.slotT[sl]); if (typeof seg.slotT !== 'object' || Object.keys(seg.slotT).length !== half.length || T[0] !== 0 || T.some((t, k) => !Number.isFinite(t) || (k && !(t > T[k - 1])))) fail(`segment '${seg.name}' slotT names each right-half and midline slot of its family (${half.join(', ')}) with a parameter rising from 0`); }
      if (seg.bandGroups != null) { if (typeof seg.bandGroups !== 'object' || Array.isArray(seg.bandGroups)) fail(`segment '${seg.name}' bandGroups is { '<station>-<station>': [a group per right-half band] }`); for (const [k, v] of Object.entries(seg.bandGroups)) if (!/^[^-]+-[^-]+$/.test(k) || !Array.isArray(v) || v.length !== half.length - 1 || !v.every((x) => typeof x === 'string' && x)) fail(`segment '${seg.name}' bandGroups.${k}: a group name for each of the ${half.length - 1} right-half bands`); }
    }
    if (seg.kind === 'trunk') { claim(seg.name, 'a trunk'); if (!Array.isArray(seg.stations) || seg.stations.length < 2) fail(`trunk '${seg.name}' needs at least two stations`); for (const s of seg.stations) if (!Number.isFinite(s.z) || s.r == null) fail(`trunk '${seg.name}': every station needs z and r`); const U = seg.stations.map((s, i) => s.u ?? i), ids = seg.stations.map((s, i) => s.id ?? `st${i}`); if (U.some((u, i) => !Number.isFinite(u) || (i && !(u > U[i - 1])))) fail(`trunk '${seg.name}': station u must be finite and increasing`); if (new Set(ids).size !== ids.length) fail(`trunk '${seg.name}': station ids must be unique`); const fam = (() => { const f = seg.slots ?? plan.style?.slots ?? 'ring8'; return typeof f === 'string' ? families[f] ?? [] : f; })(); for (const st of seg.stations) for (const [sl, d] of Object.entries(st.push ?? {})) { const k = fam.indexOf(sl); if (k < 0 || k > fam.length / 2 || !(Array.isArray(d) && d.length === 3 && d.every(Number.isFinite))) fail(`trunk '${seg.name}': push names a right-half or midline slot of its family with [dx, dy, dz] (got ${sl})`); } if (!seg.caps || !isVec(seg.caps.back) || !isVec(seg.caps.tip)) fail(`trunk '${seg.name}' needs caps { back, tip }`); if (seg.mirror === 'name') fail(`trunk '${seg.name}' is a midline part; mirror 'name' is for a side part`); }
    const midline = (n, seg) => { if (Math.abs(joint(n, seg)[0]) > 1e-9) fail(`segment '${seg.name}' mirrors in the plane, so joint '${n}' must sit on x = 0 (a side part mirrors by 'name')`); };
    if (seg.kind === 'segment') { claim(seg.name, 'a segment'); joint(seg.from, seg); joint(seg.to, seg); if (seg.rA == null || seg.rB == null) fail(`segment '${seg.name}' needs rA and rB`); if (seg.mirror === 'name' && !/[RL]$/.test(seg.name)) fail(`segment '${seg.name}' mirrors by name, so its name must end in R or L`); if (seg.mirror === 'plane') { midline(seg.from, seg); midline(seg.to, seg); } }
    if (seg.kind === 'loft') { claim(seg.name, 'a loft'); if (!Array.isArray(seg.stations) || seg.stations.length < 2) fail(`loft '${seg.name}' needs at least two stations`); for (const s of seg.stations) if (!isVec(s.at) || s.r == null) fail(`loft '${seg.name}': every station needs at [x, y, z] and r`); if (seg.caps && !(isVec(seg.caps.back) && isVec(seg.caps.tip))) fail(`loft '${seg.name}' caps need back and tip`); if (seg.frame !== undefined && seg.frame !== 'keep' && seg.frame !== 'up') fail(`loft '${seg.name}' frame must be 'keep' or 'up' (or omitted)`); if (seg.mirror === 'name' && !/[RL]$/.test(seg.name)) fail(`loft '${seg.name}' mirrors by name, so its name must end in R or L`); if (seg.mirror === 'plane') for (const s of seg.stations) if (Math.abs(s.at[0]) > 1e-9) fail(`loft '${seg.name}' mirrors in the plane, so every station must sit on x = 0`); }
    // RINGS: a closed loft whose rings are given point by point (every slot of its family, in loop order), for a form
    // that hugs another part's surface where no ring of radii can (a muscle's layer over the chest)
    if (seg.kind === 'rings') { claim(seg.name, 'a rings part'); const f = seg.slots ?? plan.style?.slots ?? 'ring8', fam = typeof f === 'string' ? families[f] ?? [] : f; if (!Array.isArray(seg.stations) || seg.stations.length < 2) fail(`rings '${seg.name}' needs at least two stations`); for (const st of seg.stations) for (const sl of fam) if (!isVec(st.points?.[sl])) fail(`rings '${seg.name}': every station gives points for every slot of its family (${fam.join(', ')})`); if (!seg.caps || !isVec(seg.caps.back) || !isVec(seg.caps.tip)) fail(`rings '${seg.name}' needs caps { back, tip }`); if (seg.mirror === 'plane') fail(`rings '${seg.name}' is given point by point; mirror it by 'name'`); if (seg.mirror === 'name' && !/[RL]$/.test(seg.name)) fail(`rings '${seg.name}' mirrors by name, so its name must end in R or L`); }
    if (seg.kind === 'mesh') { claim(seg.name, 'a mesh part'); if (!seg.mesh || typeof seg.mesh.points !== 'object' || typeof seg.mesh.faces !== 'object' || !Object.keys(seg.mesh.faces).length) fail(`mesh '${seg.name}' needs mesh { points, faces }`); if (seg.mirror != null) fail(`mesh '${seg.name}' is given whole; it does not mirror`); if (seg.closure != null && !['open', 'closed'].includes(seg.closure)) fail(`mesh '${seg.name}' closure is 'open' or 'closed'`); }
    if (seg.kind === 'chain') { if (!Array.isArray(seg.joints) || seg.joints.length < 2) fail(`chain '${seg.name}' needs at least two joints`); seg.joints.forEach((j) => joint(j, seg)); if (!Array.isArray(seg.r) || seg.r.length !== seg.joints.length) fail(`chain '${seg.name}' needs one radius per joint`); for (let i = 0; i + 1 < seg.joints.length; i++) claim(`${seg.name}${i}`, 'a chain link'); if (seg.mirror === 'name') fail(`chain '${seg.name}' is a midline part; mirror 'name' is for a side part`); if (seg.mirror === 'plane') seg.joints.forEach((j) => midline(j, seg)); }
  }
  for (const inc of includesOf(plan)) { if (!inc.name || !inc.parts || typeof inc.parts !== 'object') fail('every include needs { name, parts, shift }'); if (!isVec(inc.shift)) fail(`include '${inc.name}' needs shift [x, y, z]`); for (const n of Object.keys(inc.parts)) claim(n, `include '${inc.name}' part`); }
  for (const det of plan.details || []) {
    if (!DETAIL_KINDS.includes(det.kind)) fail(`detail '${det.name}' kind must be one of ${DETAIL_KINDS.join(' / ')}`);
    claim(det.name, 'a detail'); if (det.mirror) claim(det.mirror, `the mirror of '${det.name}'`);
    if (!isVec(det.base) || !isVec(det.dir) || !(det.length > 0) || !(det.radius > 0)) fail(`claw '${det.name}' needs base, dir, length > 0, radius > 0`);
    if (!det.pin || !names.has(det.pin.parent) || typeof det.pin.face !== 'string' || !Array.isArray(det.pin.weights) || !Array.isArray(det.pin.tangentEdge)) fail(`claw '${det.name}' needs pin { parent (a segment), face, weights, tangentEdge, handedness }`);
    if (det.stretch != null && !(plan.dials && plan.dials[det.stretch]?.op === 'stretch')) fail(`claw '${det.name}' names stretch dial '${det.stretch}', which must be declared with op 'stretch'`);
  }
  if (plan.body != null && (typeof plan.body !== 'object' || Array.isArray(plan.body))) fail('body must be an object of detail passes { refine?, volume?, creases?, tiles?, pads?, spurs?, rows?, collars? } (station-loft-body.js)');
  if (plan.adorn != null && !Array.isArray(plan.adorn)) fail('adorn must be a list of adornments [{ id, mode, part, …, signature }] (station-loft-adorn.js)');
  for (const e of validatePaint(plan.paint)) fail(e);
  for (const e of validateSkin(plan.skin)) fail(e);
  for (const e of validateGarments(plan.garments)) fail(e);
  if (plan.emissive != null && !(Array.isArray(plan.emissive) && plan.emissive.every((g) => typeof g === 'string'))) fail('emissive must be a list of palette group names (they render full-bright: a lens, a visor slit, a reactor)');
  // `surfaces` (opt-in): palette group → a shelf material (`'*'` every other group), carried to the recipe as a statue's are
  if (plan.surfaces != null) { if (typeof plan.surfaces !== 'object' || Array.isArray(plan.surfaces)) fail("surfaces must be { <group> | '*': <material> }");
    for (const [g, m] of Object.entries(plan.surfaces)) { const e = validateMaterialRef(m); if (e) fail(`surfaces.${g}: ${e}`); } }
  for (const [k, d] of Object.entries(plan.dials || {})) { if (!d || typeof d !== 'object') fail(`dial '${k}' must be an object`); if (d.op === 'include' && !includesOf(plan).some((i) => i.name === d.name)) fail(`dial '${k}' includes '${d.name}', which no include declares`); }
  return true;
}

// ── expansion ──
/** `body`: a re-sampled body (a recipe whose layer-1 parts stand in for the plan's own, the realistic form's slice, its
 * parts absent there dropped): placed where the plan's body is, after the head's seam, so the dress (garments, paint,
 * details, body detail and adornment) is made on it. Absent, the plan's own body.
 * `kit`: `(recipe, adorn, { tailoring }) → { parts, taken }`, run on the dressed recipe before the adornment bake (the
 * game body's kit and jacket as pieces: authored-kit.js), when the plan has an adornment, a tailoring or a garment: its parts put in
 * the recipe (a garment it reshaped, its own), the adornments it `taken` left to it, the rest baked. Absent, the
 * adornment baked whole */
export function expandPlan(plan, { body = null, kit = null } = {}) {
  validatePlan(plan);
  const families = { ...SLOT_FAMILIES, ...(plan.slotFamilies || {}) };
  const style = { slots: 'ring8', limbSlots: 'limb6', e: 2, ...(plan.style || {}) };
  const slotsOf = (seg, which) => (seg.slots == null ? families[style[which]] : typeof seg.slots === 'string' ? families[seg.slots] : seg.slots);
  const eOf = (seg) => seg.e ?? style.e;
  const J = plan.joints || {};
  const parts = {};
  const place = (name, part, seg, bind) => { parts[name] = part; const b = resolveBind(bind, name); if (b !== undefined) parts[name].bind = b; };
  for (const seg of plan.segments) {
    const look = { group: seg.group, tint: seg.tint, mirrorPlane: seg.mirror === 'plane' ? 'x' : undefined, slotT: seg.slotT, bandGroups: seg.bandGroups, capGroups: seg.capGroups };
    if (seg.kind === 'trunk') place(seg.name, finish(trunkPart(seg.stations, seg.caps, slotsOf(seg, 'slots'), eOf(seg)), look), seg, seg.bind);
    else if (seg.kind === 'segment' || seg.kind === 'loft') {
      const raw = seg.kind === 'loft' ? loftPart(seg.stations, seg.caps, slotsOf(seg, 'limbSlots'), eOf(seg), { keep: seg.frame === 'keep', up: seg.frame === 'up' }) : segmentPart(J[seg.from], J[seg.to], seg.rA, seg.rB, { slots: slotsOf(seg, 'limbSlots'), e: eOf(seg), over: seg.over, mid: seg.mid, rMid: seg.rMid, ...(seg.cap ? { cap: seg.cap } : {}), ...(seg.shape ? { shape: seg.shape } : {}) });
      const right = finish(raw, look); place(seg.name, right, seg, seg.bind);
      if (seg.mirror === 'name') { const left = mirrorPart(right); parts[mirrorPartName(seg.name)] = left; const b = resolveBind(seg.bind, seg.name); if (b !== undefined) left.bind = mirrorBind(b); }
    } else if (seg.kind === 'rings') {
      const right = finish({ slots: slotsOf(seg, 'slots'), stations: seg.stations.map((st, i) => ({ id: st.id ?? `st${i}`, points: st.points })), caps: seg.caps }, look); place(seg.name, right, seg, seg.bind);
      if (seg.mirror === 'name') { const left = mirrorPart(right); parts[mirrorPartName(seg.name)] = left; const b = resolveBind(seg.bind, seg.name); if (b !== undefined) left.bind = mirrorBind(b); }
    } else if (seg.kind === 'mesh') {
      place(seg.name, { layer: 1, closure: seg.closure ?? 'closed', ...(seg.group ? { group: seg.group } : {}), ...(seg.tint ? { tint: seg.tint } : {}), ...(seg.coverChart ? { coverChart: true } : {}), mesh: seg.mesh }, seg, seg.bind);
    } else if (seg.kind === 'chain') {
      const n = seg.joints.length - 1; const ov = { first: 0.4, last: 0.3, inner: 0.6, ...(seg.over || {}) };
      for (let i = 0; i < n; i++) {
        const name = `${seg.name}${i}`; const raw = segmentPart(J[seg.joints[i]], J[seg.joints[i + 1]], seg.r[i], seg.r[i + 1], { slots: slotsOf(seg, 'limbSlots'), e: eOf(seg), over: [i === 0 ? ov.first : ov.inner, i === n - 1 ? ov.last : ov.inner] });
        const bind = seg.bind ? segmentBind(i ? `${seg.name}${i - 1}` : seg.bind.root || null, `${seg.name}${i}`, i < n - 1 ? `${seg.name}${i + 1}` : null) : undefined;
        place(name, finish(raw, look), seg, bind);
      }
    }
  }
  // includes: a baked layered fragment worn at a shift (its L1 points translated, L2 offsets rounded and riding their pins)
  const creases = { ...(plan.creases || {}) }; let palette = plan.palette ? { ...plan.palette } : undefined; const includeDials = {};
  for (const inc of includesOf(plan)) {
    const shift = (p) => add(p, inc.shift).map(r6);
    for (const [name, part] of Object.entries(inc.parts)) {
      parts[name] = part.layer === 1
        ? { ...part, stations: part.stations.map((s) => ({ ...s, points: Object.fromEntries(Object.entries(s.points).map(([k, v]) => [k, shift(v)])) })), caps: { back: shift(part.caps.back), tip: shift(part.caps.tip) } }
        : { ...part, offsets: Object.fromEntries(Object.entries(part.offsets).map(([k, o]) => [k, o.map(r6)])) };
    }
    for (const [name, b] of Object.entries(inc.bind || {})) { if (!parts[name]) fail(`include '${inc.name}' binds '${name}', which it does not carry`); parts[name].bind = b; }
    includeDials[inc.name] = Object.fromEntries(Object.entries(inc.dials || {}).map(([k, d]) => [k, d.op === 'scale' && Number.isFinite(d.pivot) ? { ...d, pivot: r6(d.pivot + inc.shift[['x', 'y', 'z'].indexOf(d.axis)]) } : d]));
    Object.assign(creases, inc.creases || {}); if (inc.palette) palette = { ...(palette || {}), ...inc.palette };
  }
  // dials, in plan order; an `include` entry splices that include's dials in place
  const dials = {};
  for (const [k, d] of Object.entries(plan.dials || {})) { if (d.op === 'include') Object.assign(dials, includeDials[d.name]); else dials[k] = expandDial(d); }
  // THE SEAM: a head worn `on` a joint seals the segment that ends there. That segment's last ring is shrunk about its
  // centre by the largest scale (bisection) that keeps every ring point, 5 % beyond, and its tip inside the head's L1 parts, at rest
  // and at each head dial's min and max, so no gap shows whatever the head's shape dials do. Rings that already fit
  // are untouched.
  for (const h of plan.heads || []) { if (h.on == null) continue; const inc = headInclude(h, plan); const hp = Object.keys(inc.parts).filter((n) => parts[n]?.layer === 1);
    const hd = Object.fromEntries(Object.entries(includeDials[inc.name] || {}).filter(([, d]) => (d.parts || [d.part]).some((n) => hp.includes(n))));
    const sets = [{}, ...Object.entries(hd).flatMap(([k, d]) => (Number.isFinite(d.min) && Number.isFinite(d.max) ? [{ [k]: d.min }, { [k]: d.max }] : []))];
    const heads = sets.map((d) => compileLayered({ schema: 'layered-v1', frame: plan.frame, dials: hd, parts: Object.fromEntries(hp.map((n) => [n, parts[n]])) }, d, { details: false, creases: false }).parts);
    const inside = (q) => heads.every((H) => hp.some((n) => insidePart(H[n], q)));
    for (const seg of plan.segments.filter((x) => x.kind === 'segment' && x.to === h.on)) { const P = parts[seg.name]; const st = P.stations[P.stations.length - 1];
      const c = mean(P.slots.map((sl) => st.points[sl])); const ring = (k) => P.slots.map((sl) => add(c, mul(sub(st.points[sl], c), k)));
      const SLACK = 1.05; const fits = (k) => [...ring(k * SLACK), P.caps.tip].every(inside); if (fits(1)) continue;   // sealed with slack: a ring 5 % larger would still be buried
      let lo = 0.2, hi = 1; if (!fits(lo)) continue;   // cannot seal by shrinking: left as authored (the seam gate reports it)
      for (let it = 0; it < 24; it++) { const m = (lo + hi) / 2; if (fits(m)) lo = m; else hi = m; }
      const R = ring(lo); P.slots.forEach((sl, i) => { st.points[sl] = R[i].map(r6); }); } }
  if (body) {
    // (its parts, all of them: a part it dropped (the pectorals; a head it swapped, and that head's pinned features) left
    // out, its own in place of the plan's; its dials only, and its creases)
    for (const k of Object.keys(parts)) if (!body.parts[k]) delete parts[k];
    // (and a part the plan has no name for, the relational head's visage and nose, taken in with the rest: kept to the
    // plan's names, the dressed hero lost its face's parts and wore the cranium let down under them)
    for (const [k, p] of Object.entries(body.parts)) parts[k] = JSON.parse(JSON.stringify(p));
    for (const k of Object.keys(dials)) if (body.dials && !body.dials[k]) delete dials[k];
    for (const k of Object.keys(creases)) delete creases[k]; Object.assign(creases, JSON.parse(JSON.stringify(body.creases || {})));
    // (its dials: the parts it dropped left out, its blends over its own stations)
    for (const [k, d] of Object.entries(dials)) {
      const b = body.dials?.[k];
      dials[k] = { ...d, ...(Array.isArray(d.parts) ? { parts: d.parts.filter((n) => parts[n]) } : {}), ...(b?.blend ? { blend: { ...(d.blend || {}), ...b.blend } } : {}) };
    }
  }
  // garments with volume (body-garment.js): copied from the sealed body rings, beside their body part in every dial
  if (plan.garments?.length) { for (const k of Object.keys(dials)) dials[k] = { ...dials[k] }; try { garmentParts(parts, plan.garments, dials); } catch (err) { fail(err.message); } }
  // second-skin paint (body-paint.js) on the expanded rings — a segment's generated rings take it like a loft's, and a
  // garment's, so an outfit's trims paint its hems and cuffs
  if (plan.paint?.length) { try { paintParts(parts, plan.paint); } catch (err) { fail(err.message); } }
  // Finalize the garment topology before any surface pins are resolved.
  const petalDress = plan.garments?.find(g => g.drapeCut === 'petal');
  if (petalDress) shapePetalDress(parts, plan.garments.some(g => g.id === 'top' && g.contourFront));
  const recipe = { schema: 'layered-v1', frame: plan.frame, symmetry: plan.symmetry || { plane: 'x=0', policy: 'midline parts: right half authored, left half mirrored by name; side parts: right authored, left mirrored in x with R ↔ L renamed on the part and the slot' }, dials, parts, creases };
  if (palette) recipe.palette = palette;
  if (plan.emissive?.length) recipe.emissive = [...plan.emissive];   // groups that glow: baked full-bright, unshaded
  if (plan.surfaces) recipe.surfaces = structuredClone(plan.surfaces);   // groups' materials (opt-in; absent ⇒ none)
  // details: authored in world space on the L1 form at rest; stored as local offsets in their pin frames
  if ((plan.details || []).length) {
    const l1 = Object.fromEntries(Object.entries(parts).filter(([, p]) => p.layer === 1));
    const base = compileLayered({ schema: 'layered-v1', frame: plan.frame, dials: {}, parts: l1 }, {}, { details: false, creases: false });
    const mirrorFace = (id) => { const [part, rest] = id.split('/'); return mirrorFaceId(`${mirrorPartName(part)}/${rest}`, parts[part].slots.length); };
    const outward = (pts, tris, centre) => tris.map((t) => { const p = t.map((k) => pts[k]); const n = cross(sub(p[1], p[0]), sub(p[2], p[0])); return dot(n, sub(mean(p), centre)) < 0 ? [t[0], t[2], t[1]] : t; });
    const ringAround = (c, r, axis, n) => { const a = unit(axis); let u = cross(a, [0, 0, 1]); if (len(u) < 1e-6) u = cross(a, [0, 1, 0]); u = unit(u); const v = cross(a, u); return Array.from({ length: n }, (_, i) => { const t = 2 * Math.PI * i / n; return add(c, mul(add(mul(u, dmath.cos(t)), mul(v, dmath.sin(t))), r)); }); };
    const detail = (name, { layer, closure, pin, group, tint, points, faces, stretch, loft, rootOf }, mirror) => {
      if (!base.parts[pin.parent]) fail(`detail '${name}' pins to '${pin.parent}', which is not an L1 part`);
      let f; try { f = pinFrame(base.parts[pin.parent], pin); } catch (err) { fail(`detail '${name}': ${err.message}`); }
      const offsets = Object.fromEntries(Object.entries(points).map(([id, p]) => [id, surfaceLocalOffset(f, p).map(r6)]));
      if (rootOf) offsets.root = mean(rootOf.map((k) => offsets[k]));
      const fs = Object.fromEntries(faces.map((t, i) => [`f${String(i).padStart(2, '0')}`, t])); const groups = Object.fromEntries(Object.keys(fs).map((k) => [k, group]));
      const st = stretch && { dial: stretch.dial, origin: offsets[stretch.origin], axis: unit(sub(offsets[stretch.tip], offsets[stretch.origin])).map(r6) };
      const common = { layer, closure, offsets, groups, tint, ...(st ? { stretch: st } : {}), ...(loft ? { loft } : {}) };
      recipe.parts[name] = { ...common, pin, faces: fs };
      if (mirror) recipe.parts[mirror] = { ...common, pin: { parent: mirrorPartName(pin.parent), face: mirrorFace(pin.face), weights: [...pin.weights].reverse(), tangentEdge: pin.tangentEdge.map(mirrorId), handedness: -1 }, faces: Object.fromEntries(Object.entries(fs).map(([k, t]) => [k, [...t].reverse()])) };
    };
    for (const det of plan.details) {
      if (det.kind === 'claw') {
        const pts = {}; ringAround(det.base, det.radius, det.dir, 3).forEach((p, i) => { pts[`b${i}`] = p; }); pts.apex = add(det.base, mul(unit(det.dir), det.length)); pts.root = mean([pts.b0, pts.b1, pts.b2]);
        const tris = outward(pts, [['b0', 'b1', 'b2'], ['b0', 'b1', 'apex'], ['b1', 'b2', 'apex'], ['b2', 'b0', 'apex']], mean([pts.root, pts.apex]));
        detail(det.name, { layer: 2, closure: 'closed', group: det.group || 'Claws', tint: det.tint, points: pts, faces: tris, stretch: det.stretch ? { dial: det.stretch, origin: 'root', tip: 'apex' } : undefined, loft: { rings: [['b0', 'b1', 'b2']], from: 'root', to: 'apex', axis: 'ring-normal', pinch: { tip: 'apex' } }, pin: det.pin, rootOf: ['b0', 'b1', 'b2'] }, det.mirror);
        if (det.stretch) { const d = dials[det.stretch]; d.parts = [...(d.parts || []), det.name, ...(det.mirror ? [det.mirror] : [])]; }
      }
    }
  }
  // body detail, then adornment: the dragon's passes as data, baked as pinned parts on the refined rest carrier (a
  // pinned part inherits its pin face's weights; refinement extends the bind blends so skinning is unchanged)
  // the KIT as pieces (the `kit` hook): made on the dressed recipe, the kernel baking what it leaves
  const tailoring = petalDress && plan.tailoring?.transitions
    ? { ...plan.tailoring, transitions: null } : plan.tailoring ?? null;
  if (tailoring?.transitions) fitGarmentTransitions(recipe.parts, tailoring.transitions);
  let adorn = plan.adorn;
  if (kit && (adorn?.length || plan.tailoring || plan.garments?.length)) {
    const errs = adorn ? validateKit(adorn, recipe.parts) : []; if (errs.length) fail(`adorn: ${errs.join('; ')}`);
    let K; try { K = kit(recipe, adorn ?? [], { tailoring }); } catch (err) { fail(`adorn: ${err.message}`); }
    Object.assign(recipe.parts, K.parts);
    if (adorn) adorn = adorn.filter((A) => !K.taken.has(A.id));
  }
  // The kit adds the hidden waist facing and belt. Fit the full stack before baking adornments.
  if (plan.tailoring?.finish && !petalDress) finishOutfit(recipe.parts, plan.tailoring.finish);
  if (petalDress) gradePetalWaist(recipe.parts, petalDress.petalTrim, petalDress.petalCloth);
  if (plan.body || adorn?.length) {
    const errs = [...(plan.body ? validateBody(plan.body, recipe.parts) : []), ...(adorn ? validateKit(adorn, recipe.parts) : [])];
    if (errs.length) fail(errs.join('; '));
    const source = JSON.parse(JSON.stringify(recipe)); let fig;
    try {
      if (plan.body) { const { recipe: baked, built } = bakeBody(recipe, plan.body, { under: adorn || [] }); Object.assign(recipe, baked); fig = { mesh: built.mesh, parts: built.parts, anchors: built.anchors }; }
      else fig = { mesh: compileLayered(recipe, {}), parts: {} };
      if (adorn?.length) bakeAdorn(recipe, fig, adorn, { source });
    } catch (err) { fail(`${plan.body && adorn?.length ? 'body / adorn' : plan.body ? 'body' : 'adorn'}: ${err.message}`); }
  }
  // rig: joints and bones may carry `$S`; a `perSide` bone block expands to its R bones then its L bones
  if (plan.rig) {
    const R = plan.rig; const joints = {};
    for (const [k, v] of Object.entries(R.joints || {})) {
      const p = anchorAt(plan, v.at, k);
      if (hasS(k)) { for (const S of ['R', 'L']) { const at = S === 'R' ? p : mirrorX(p); joints[side(k, S)] = { ...sideDeep(v, S), at: at.map(r6) }; } }
      else joints[k] = { ...v, at: p.map(r6) };
    }
    const bones = (R.bones || []).flatMap((b) => (b.perSide ? ['R', 'L'].flatMap((S) => b.perSide.map((x) => sideDeep(x, S))) : [b]));
    const chains = Object.fromEntries(Object.entries(R.chains || {}).map(([k, c]) => [k, { ...c, links: (c.links || []).flatMap((l) => (l.perSide ? ['R', 'L'].flatMap((S) => sideDeep(l.perSide, S)) : [l])) }]));
    // folds (station-loft-rig.js): a `$S` fold expands to its R and L twins
    // (the left twin's directions mirrored across the plane: its `inAxis` and `front`)
    const foldOf = (f, S) => { const o = sideDeep(f, S); if (S === 'L') for (const v of ['inAxis', 'front']) if (Array.isArray(o[v])) o[v] = mirrorX(o[v]); return o; };
    const folds = R.folds ? Object.fromEntries(Object.entries(R.folds).flatMap(([k, f]) => (hasS(k) ? ['R', 'L'].map((S) => [side(k, S), foldOf(f, S)]) : [[k, f]]))) : null;
    recipe.rig = { ...R, joints, bones, ...(R.chains ? { chains } : {}), ...(folds ? { folds } : {}) };
  }
  if (plan.clips) recipe.clips = plan.clips;
  // motion (opt-in, fauna/rig.js): a minted animal's gaits, packed at read time from its skeleton; absent ⇒ byte-identical
  if (plan.motion) recipe.motion = plan.motion;
  // locomotion (opt-in, hero-motion.js): a hero's gaits from the door's `motion`, compiled on the rig where its clips are
  // packed; absent ⇒ byte-identical
  if (plan.locomotion) recipe.locomotion = plan.locomotion;
  return recipe;
}
