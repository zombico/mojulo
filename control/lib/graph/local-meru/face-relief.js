/**
 * THE FACE'S RELIEF: a wall of rock's own relief, at any scale (lifted out of the massif, local-meru/massif.js `face`,
 * where it was made for a mech's walls, so a trail's cliff wears the same; era/isekai.js).
 *
 * The bed column parted into THIN BEDS (each `beds` lo..hi metres thick, its hardness its own), and a wall's corners pushed
 * along the wall out of the rock: a hard bed BULGES at its middle (up to `bulge`), a parting recesses, a bed's foot is
 * UNDERCUT (up to `undercut`), a GRAIN of noise in all three directions (`grain`), the bulge wandering along the wall and
 * the country swinging between massive and ledged. A function of place alone, so shared corners still meet; the floor
 * and a cap are no wall (the push weighted by how steep the rock is there).
 *
 *   readTrailFace(v)  a trail's `face` (true, or { beds?, bulge?, undercut?, grain? } over TRAIL_FACE) → the words | null
 *   faceRelief(face, { seed, floor?, rock, scale?, nearness?, column? }) → { partings(lo, hi), warp(x, y, z) → [dx, dy], still }
 *     face: { beds: [lo, hi], bulge, undercut, grain } in the land's metres; rock(x, y): the rock's height there (its slope
 *     is read over `3 × scale` metres); scale: how big the country is against a mech's (1: the massif's own lengths, its
 *     noise and swing; a trail's cliffs some 0.15); nearness(x, y) → 0..1: how much of the push a place keeps (the
 *     massif's horizon fades it out); column: metres of beds laid from the floor (420 × scale)
 *   partings(lo, hi)  the thin beds' partings and middles between two heights: the levels a wall is cut at
 *   bandAt(f, levels) a face cut at those levels (era/substrate.js cutFace), bottom up: its corners where a bulge can be
 *   reliefLand(faces, relief, { isWall })  the land's faces with their walls cut at the partings and every corner pushed
 *                     (in place of the faces; a corner shared by two faces moves once, so the land stays closed), each
 *                     moved face's normal taken again by Newell's sum
 *
 * Pure and seeded: the same words, the same rock.
 */
import { fractal2, smoothstep } from '../noise/noise.js';
import { hash3 } from '../era/dirt.js';
import { cutFace } from '../era/substrate.js';
import { P } from '../era/geom.js';

const r3 = (v) => Math.round(v * 1000) / 1000 + 0;

/** A TRAIL'S cliffs' face, at a trail's scale (the massif's card's lengths × about 0.15): thin beds under a metre and a
 *  half, a hand's bulge and undercut. */
export const TRAIL_FACE = Object.freeze({ beds: Object.freeze([0.7, 1.5]), bulge: 0.32, undercut: 0.36, grain: 0.24 });
export const TRAIL_FACE_SCALE = 0.15;
/** What of a trail's face the form render (gen-7) keeps: its light shows a fold the paint hides, so no undercut and half
 *  the bulge (a thin ledge's top otherwise reads as grass and an undercut's underside as sky, at a trail's scale). */
export const FORM_FACE = Object.freeze({ bulge: 0.5, undercut: 0 });

/** A trail's `face` word, read: true (TRAIL_FACE), or { beds?, bulge?, undercut?, grain? } over it; false/absent → null.
 *  Throws naming the word. */
export function readTrailFace(v, at = 'face') {
  if (v === undefined || v === null || v === false) return null;
  if (v === true) return { ...TRAIL_FACE, beds: [...TRAIL_FACE.beds] };
  if (typeof v !== 'object' || Array.isArray(v)) throw new Error(`stage: ${at} is true, false, or { beds?, bulge?, undercut?, grain? }: the cliffs' own relief, thin beds bulging and undercut`);
  for (const k of Object.keys(v)) if (!['beds', 'bulge', 'undercut', 'grain'].includes(k)) throw new Error(`stage: ${at}.${k} is not a setting (beds, bulge, undercut, grain)`);
  const F = { ...TRAIL_FACE, ...v };
  if (!(Array.isArray(F.beds) && F.beds.length === 2 && F.beds[0] >= 0.3 && F.beds[1] >= F.beds[0] && F.beds[1] <= 6)) throw new Error(`stage: ${at}.beds is [lo, hi] metres a thin bed stands, 0.3..6`);
  for (const [k, hi] of [['bulge', 1.5], ['undercut', 1.5], ['grain', 1]]) if (!(typeof F[k] === 'number' && F[k] >= 0 && F[k] <= hi)) throw new Error(`stage: ${at}.${k} is metres, 0..${hi}`);
  return { beds: [...F.beds], bulge: F.bulge, undercut: F.undercut, grain: F.grain };
}

export function faceRelief(FC, { seed: sd, floor = 0, rock, scale: k = 1, nearness = null, column = 420 * k }) {
  const wn = (x, y, s, o) => fractal2(x / s, y / s, { seed: sd + o, octaves: 3 })[0];
  const thin = [];
  for (let z = 0, i = 0; z < column; i++) { const t = FC.beds[0] + (FC.beds[1] - FC.beds[0]) * hash3(i, 11, sd + 1101); thin.push({ z0: z, t, hard: 0.35 + 0.65 * hash3(i, 13, sd + 1103) }); z += t; }
  const bedAt = (h) => { let lo = 0, hi = thin.length - 1; while (lo < hi) { const m = (lo + hi + 1) >> 1; if (thin[m].z0 <= h) lo = m; else hi = m - 1; } return thin[lo]; };
  const partings = (lo, hi) => {
    const out = [];
    for (const b of thin) { const a = floor + b.z0, m = a + b.t / 2; if (a > hi) break; if (a > lo) out.push(r3(a)); if (m > lo && m < hi) out.push(r3(m)); }
    return out;
  };
  const still = !FC.bulge && !FC.undercut && !FC.grain;
  const warp = (x, y, z) => {
    if (still) return [0, 0];
    const nr = nearness ? nearness(x, y) : 1;
    if (nr <= 0) return [0, 0];
    // (the wall's way out of the rock and how much of a wall it is here: the rock's slope over a few metres)
    const S = 3 * k, gx = (rock(x + S, y) - rock(x - S, y)) / (2 * S), gy = (rock(x, y + S) - rock(x, y - S)) / (2 * S), g = Math.hypot(gx, gy);
    const w = smoothstep(0.9, 2.6, g);
    if (w <= 0) return [0, 0];
    const h = z - floor, b = bedAt(h), u = Math.min(1, Math.max(0, (h - b.z0) / b.t));
    // (a hard bed bulges at its middle; its parting recesses; its foot is cut in under it; the bulge wanders along the wall)
    // (and the country's own swing over a few hundred metres: one jebel massive and smooth, the next ledged bed on bed)
    const along = (0.55 + 0.45 * wn(x, y, 38 * k, 1201 + ((b.z0 / k) | 0))) * (0.45 + 0.55 * smoothstep(-0.6, 0.6, wn(x, y, 260 * k, 1207)));
    const bulge = FC.bulge * b.hard * along * (4 * u * (1 - u) - 0.45), under = FC.undercut * b.hard * (1 - u) ** 6;
    const grain = FC.grain * (0.6 * fractal2((x + y) / (11 * k), h / (7 * k), { seed: sd + 1301, octaves: 2 })[0] + 0.4 * fractal2((x - y) / (6 * k), h / (4 * k), { seed: sd + 1303, octaves: 2 })[0]);
    // (the floor and a cap are no wall: their corners stay where the land has them, the slope's weight easing to none)
    const d = (bulge - under + grain) * w * nr, ox = -gx / g, oy = -gy / g;
    return [r3(ox * d), r3(oy * d)];
  };
  return { partings, warp, still };
}

/** A face cut at the given levels, bottom up (each part keeps the face's own fields). */
export function bandAt(f, levels) {
  const zs = f.corners.map((c) => c[2]), lo = Math.min(...zs), hi = Math.max(...zs), L = levels.filter((l) => l > lo + 1e-6 && l < hi - 1e-6);
  if (!L.length) return [f];
  const out = [];
  let rest = f;
  for (const level of L) {
    if (!rest) break;
    const parts = cutFace(rest, rest.corners.map((c) => c[2] - level), '__up');
    rest = null;
    for (const q of parts) { if (q.group === '__up') rest = { ...q, group: f.group }; else out.push(q); }
  }
  if (rest) out.push(rest);
  return out;
}

// a polygon's normal by Newell's sum, turned to agree with `was`
function newell(cs, was) {
  let x = 0, y = 0, z = 0;
  for (let i = 0; i < cs.length; i++) { const a = cs[i], b = cs[(i + 1) % cs.length]; x += (a[1] - b[1]) * (a[2] + b[2]); y += (a[2] - b[2]) * (a[0] + b[0]); z += (a[0] - b[0]) * (a[1] + b[1]); }
  const l = Math.hypot(x, y, z) || 1, s = was && x * was[0] + y * was[1] + z * was[2] < 0 ? -1 : 1;
  return [x, y, z].map((v) => r3((s * v) / l));
}

/** The land's faces with its walls cut at the partings and every corner pushed, as the place says. `isWall(f)`: the faces
 *  to cut (a cliff's); every face's corners are pushed (the push is none on the flat), so the land stays closed.
 *  `normals`: the fields a moved face renews from its corners (its `normal`, a cliff's `celN`). */
export function reliefLand(faces, R, { isWall, normals = ['normal'] }) {
  if (R.still) return faces;
  const moved = new Map(), at = (c) => {
    const key = `${c[0]},${c[1]},${c[2]}`;
    let q = moved.get(key);
    if (!q) { const [dx, dy] = R.warp(c[0], c[1], c[2]); q = dx || dy ? P([c[0] + dx, c[1] + dy, c[2]]) : c; moved.set(key, q); }
    return q;
  };
  const out = [];
  for (const f0 of faces) {
    const parts = isWall(f0) ? bandAt(f0, R.partings(Math.min(...f0.corners.map((c) => c[2])), Math.max(...f0.corners.map((c) => c[2])))) : [f0];
    for (const f of parts) {
      const corners = f.corners.map(at);
      if (corners.every((c, i) => c === f.corners[i]) && parts.length === 1) { out.push(f); continue; }
      const n = newell(corners, f.normal);
      out.push({ ...f, corners, ...Object.fromEntries(normals.filter((k) => f[k] !== undefined).map((k) => [k, n])) });
    }
  }
  return out;
}
