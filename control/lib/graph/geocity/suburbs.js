/**
 * THE GEOTOWN ADAPTER — a played outskirts block's houses in its town's own words (geocity `suburbs: 'geotown'`): the
 * metro's outskirts pattern (geotown/pattern.js PATTERNS, `metro.outskirts`) read as a geotown reads it, each of its
 * house TYPES its own language, dress, storeys and front (geotown/houses.js buildingKits, era/out-anchor-structure.js
 * speak, geotown/fronts.js), in place of the metro's plain gabled pairs. A whole geotown is heavy on a page (its trees
 * and its cars each its own copy); this is the town's houses alone, each TYPE at each FOOTPRINT and each FACING spoken
 * once and stood as a repeat at every house that takes it, so a suburb of hundreds of houses carries a few dozen designs.
 * No two neighbours of a row share a type (the kit's own pick).
 *
 *   suburbsOf({ pattern, cube, seed, colours, shade }) → { pick(R, prev), fit(f), design(type, w, side), DEPTH } | null
 *       (null where the pattern has no types: a written style is one language, the metro's own houses stand)
 *   design(type, w, side) → { key, faces, top, depth }: its faces in the world's axes (a facing baked, never turned, so its
 *       light is its own), the origin its front's middle on its pad; `top` its height over the pad
 *   SUBURBS  the footprint ladder and the side yards
 *
 * Pure; the dice are the caller's.
 */
import { buildingKits } from '../geotown/houses.js';
import { housePaint, fitFront } from '../geotown/scene.js';
import { frontOf } from '../geotown/fronts.js';
import { speak } from '../era/out-anchor-structure.js';
import { hasStructureRails } from '../era/out-structures.js';
import { dressTownFace } from '../era/town-dress.js';
import { strHash } from '../city/plan/dice.js';

// a house's width off its lot's (`side`: its side yards, each), on a ladder of `step` so that houses share designs; its
// depth one, `depth`, set back `setback` (the metro's own, scene.js SETBACK) with its front's room in it
export const SUBURBS = Object.freeze({ side: 0.8, step: 2, least: 7, most: 16, depth: 11, setback: 3.5 });

const r5 = (v) => Math.round(v * 1e5) / 1e5 + 0;
const unit = (v) => { const l = Math.hypot(v[0], v[1], v[2]) || 1; return [v[0] / l, v[1] / l, v[2] / l]; };
const newell = (c) => { const n = [0, 0, 0]; for (let i = 0; i < c.length; i++) { const a = c[i], b = c[(i + 1) % c.length]; n[0] += (a[1] - b[1]) * (a[2] + b[2]); n[1] += (a[2] - b[2]) * (a[0] + b[0]); n[2] += (a[0] - b[0]) * (a[1] + b[1]); } return unit(n); };
// each street side's turn of the house's frame (x along its front, y into its lot from the street, z up) into the world's
const TURN = { s: [1, 0], n: [-1, 0], w: [0, -1], e: [0, 1] };

/** The adapter over a metro's outskirts pattern `pattern` on the cube `cube`; `colours` the town's (geotown/scene.js
 *  coloursOf: its glass, its doors), `shade(hex, normal)` the metro's light on a face. → null where the pattern has no types. */
export function suburbsOf({ pattern: P, cube, seed, colours: col, shade }) {
  if (!P?.types || typeof P.style !== 'string') return null;
  const kitId = hasStructureRails(cube.outside.base) ? cube.outside.base : 'isekai-meadow';
  const kits = buildingKits(P, P.style, cube, kitId, seed);
  if (!kits.typed) return null;
  const Pt = housePaint(kitId), made = new Map();
  // (each kit's dress its colours alone: a repeat carries no tiles)
  const tint = (K) => Object.fromEntries(Object.entries(K.dress ?? {}).filter(([, e]) => e.colour).map(([g, e]) => [g, { colour: e.colour }]));
  /** A lot `f` wide → the house's width on the ladder, or 0 where none fits. */
  const fit = (f) => { const w = Math.min(SUBURBS.most, Math.floor((f - 2 * SUBURBS.side) / SUBURBS.step) * SUBURBS.step); return w >= SUBURBS.least ? w : 0; };
  const design = (type, w, side) => {
    const key = `${type}:${w}:${side}`;
    if (made.has(key)) return made.get(key);
    const K = kits.kit('houses', type), d = SUBURBS.depth, [cx, sx] = TURN[side];
    // (the frame turned: x along the front about its middle, y into the lot)
    const to = ([x, y, z]) => { const u = x - w / 2; return [r5(u * cx - y * sx), r5(u * sx + y * cx), r5(z)]; };
    const turn = (n) => unit([n[0] * cx - n[1] * sx, n[0] * sx + n[1] * cx, n[2]]);
    const dz = speak(K.L, K.use, { w, d }, kits.sStyle, (strHash(`${seed}:${type}:${w}`) % 1e6) + 1, { ring: 'near', band: K.band, ...(K.accent ? { accent: true } : {}), over: { front: 0, side: 0, rear: 0, area: w * d * K.band[0] } });
    const Dr = tint(K), faces = [];
    let top = 0;
    const face = (cs, n, hex, group) => {
      const F0 = dressTownFace({ corners: cs, normal: n, fill: hex }, group, Dr);
      for (const c of cs) top = Math.max(top, c[2]);
      faces.push({ corners: cs, normal: n.map(r5), fill: shade(F0.fill, n) });
    };
    for (const f of dz.faces) face(f.corners.map(to), turn(f.normal ?? newell(f.corners)), Pt(f.group, f.value ?? 0.6), f.group);
    // its front: a bay and a porch, in its own frame, fitted to its setback (geotown/scene.js does the same)
    const door = dz.faces.find((f) => f.part === 'door' || f.part === 'accent'), dx = door ? door.corners.reduce((a, c) => a + c[0], 0) / door.corners.length : w / 2;
    const front = K.front && Object.keys(K.front).length ? frontOf(fitFront(K.front, SUBURBS.setback), { W: dz.dims.W0, n: dz.dims.n, storeyH: dz.dims.storeyH, doorX: dx, doorW: dz.dims.doorW }) : null;
    if (front) {
      const wallOf = new Map();
      for (const f of dz.faces) if (f.part === 'wall') { const s0 = Math.floor((Math.min(...f.corners.map((c) => c[2])) + 0.05) / dz.dims.storeyH); if (!wallOf.has(s0)) wallOf.set(s0, { group: f.group, value: f.value ?? 0.5 }); }
      for (const f of front.faces) {
        const cs = f.corners.map(to), o = turn(f.out), n0 = newell(cs), flip = n0[0] * o[0] + n0[1] * o[1] + n0[2] * o[2] < 0, cw = flip ? cs.slice().reverse() : cs, n = flip ? n0.map((x) => -x) : n0;
        const W0 = wallOf.get(Math.min(f.storey ?? 0, dz.dims.n - 1)) ?? wallOf.get(0) ?? { group: dz.dims.ground, value: 0.5 };
        const [grp, v] = f.hex ? [null, 0] : f.role === 'wall' ? [W0.group, W0.value] : f.role === 'roof' ? [dz.dims.covering, 0.34] : f.role === 'trim' ? ['str:paint', 0.92] : f.role === 'deck' ? ['str:timber', 0.5] : [null, 0];
        const own = f.hex ?? (f.role === 'door' ? col.door : f.role === 'canopy' ? col.metal : f.role === 'sign' ? col.door : f.role === 'canvas' ? col.canvas : col.glass);
        face(cw, n, grp ? Pt(grp, v) : own, grp ?? 'none');
      }
    }
    const out = { key, faces, top: r5(top), depth: d };
    made.set(key, out);
    return out;
  };
  return { pick: (R, prev) => kits.pick('houses', R, prev), fit, design, DEPTH: SUBURBS.depth };
}
