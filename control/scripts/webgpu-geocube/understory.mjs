// THE UNDERSTORY — the plants between the grass and the trees, for the geocube page to stand in arrangements
// (ikebana's: era/out-ikebana.js is the rule's source; the page places them, this builds what it places).
//
//   understory({ foliage, grass })  (rgb 0..255: the pack's own leaf green and its grass)
//     → { shapes: [{ name, height, tris: [{ p: [a, b, c], n, c: [rgb, rgb, rgb] }] }],
//         sets:   [{ id, stems: [{ role, first, n, k, r: [lo, hi], lean: [lo, hi] }] }] }
//
// A shape is one plant at its own size in metres, its root at the origin. A set is an arrangement's materials: what
// plays its three principals (shin the tallest, soe three quarters of it, hikae three quarters of soe), its fillers
// in tiers and the one bloom at its foot (ne); a stem names a run of shapes (`first`, `n`: the page picks one by its
// dice), how big it stands against the shape's own size (`k`), how far from the root (`r`, metres) and how far it
// leans (`lean`, degrees). The greens are one harmony solved from the pack's foliage (era/flora-colours.js), a role a
// colour, so an arrangement reads as composed; the flowers take mojulo's wildflowers (vegetation/wildflowers.js) and
// their ramps. Seeded; pure.
import { wildflower, WILDFLOWERS } from '../../lib/graph/vegetation/wildflowers.js';
import { harmonyColours } from '../../lib/graph/era/flora-colours.js';
import { SWATCHES } from '../../lib/graph/era/style/swatches.js';
import { mulberry32 } from '../../lib/graph/vegetation/grow.js';

const add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]], sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], mul = (a, k) => [a[0] * k, a[1] * k, a[2] * k];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const unit = (a) => { const l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
const shade = (c, k) => c.map((v) => Math.max(0, Math.min(255, v * k)));
const lerp = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);
// (a leaf's normal: its face's, turned most of the way to the sky, so a thin thing takes the light as a mass does)
const soft = (a, b, c) => { let n = unit(cross(sub(b, a), sub(c, a))); if (n[2] < 0) n = mul(n, -1); return unit([n[0] * 0.45, n[1] * 0.45, n[2] * 0.45 + 0.75]); };

// A fern: fronds from one root, each a spine arching up and out, a pair of pinnae a segment shrinking to its tip
// (the rock flora's crevice fern, grown to a forest's: more fronds, more of each). `size`: a frond's length, metres.
export const FERN = Object.freeze({ fronds: [7, 11], segments: 9, rise: [70, 85], droop: 0.22, pinna: 0.22 });
function fern(seed, size, green) {
  const rng = mulberry32((seed * 2654435761 + 4307) >>> 0), tris = [], n = FERN.fronds[0] + Math.floor(rng() * (FERN.fronds[1] - FERN.fronds[0] + 1));
  for (let f = 0; f < n; f++) {
    const az = (2 * Math.PI * f) / n + 0.6 * (rng() - 0.5), L = size * (0.7 + 0.3 * rng()), rise = (FERN.rise[0] + (FERN.rise[1] - FERN.rise[0]) * rng()) * Math.PI / 180, dir = [Math.cos(az), Math.sin(az), 0];
    // (the spine: its slope falling from `rise` at the root to below the level at the tip)
    const pts = [[0, 0, 0]]; let at = [0, 0, 0];
    for (let q = 1; q <= FERN.segments; q++) { const t = (q - 0.5) / FERN.segments, el = rise * (1 - t * (1 + FERN.droop)), d = L / FERN.segments; at = add(at, [dir[0] * Math.cos(el) * d, dir[1] * Math.cos(el) * d, Math.sin(el) * d]); pts.push(at); }
    const side = [-dir[1], dir[0], 0], value = 0.95 + 0.25 * rng();
    for (let q = 0; q < FERN.segments; q++) {
      const a = pts[q], b = pts[q + 1], t = q / FERN.segments, w = L * FERN.pinna * Math.sin(Math.PI * Math.min(1, 0.12 + t * 0.95)) * (1 - 0.35 * t), mid = lerp(a, b, 0.5), up = unit(cross(sub(b, a), side));
      const col = [shade(green, value * (0.62 + 0.3 * t)), shade(green, value * (0.7 + 0.3 * t)), shade(green, value * (0.95 + 0.25 * t))];
      for (const sg of [1, -1]) {
        const tip = add(add(mid, mul(side, sg * w)), mul(up, -0.22 * w)), lead = add(lerp(a, b, 0.9), mul(side, sg * w * 0.18));
        tris.push({ p: sg > 0 ? [a, lead, tip] : [a, tip, lead], n: soft(a, lead, tip), c: col });
      }
    }
  }
  return tris;
}

// A flower: mojulo's wildflower of a kind at `height` metres, its head `size` times its own (a forest floor is seen
// from standing: a head its true size is a pixel), a rosette of leaves at its foot in the role's green.
const RAMPS = Object.assign({}, ...Object.values(Object.values(SWATCHES)[0]).filter((g) => g && typeof g === 'object' && !Array.isArray(g)));
const rampOf = (kind, part) => (WILDFLOWERS[kind].colours[part] || []).map((n) => RAMPS[n]).find(Boolean) ?? null;
let SAT = 1;
const toned = (c) => { const l = 0.3 * c[0] + 0.59 * c[1] + 0.11 * c[2]; return c.map((v) => l + (v - l) * SAT); };
const stop = (ramp, v) => { const x = Math.max(0, Math.min(1, v)) * (ramp.length - 1), i = Math.min(ramp.length - 2, Math.floor(x)); return lerp(ramp[i], ramp[i + 1], x - i); };
function flower(kind, seed, height, size, green) {
  const raw = wildflower(kind, { seed, level: 'L2', size }), top = Math.max(...raw.flatMap((t) => t.p.map((p) => p[2]))), k = height / top, rng = mulberry32((seed * 2246822519 + 911) >>> 0), tris = [];
  for (const t of raw) {
    const ramp = t.part === 'stem' ? null : rampOf(kind, t.part), p = t.p.map((q) => mul(q, k));
    tris.push({ p, n: soft(...p), c: t.v.map((v) => (ramp ? toned(stop(ramp, 0.45 + 0.55 * v)) : shade(green, 0.7 + 0.3 * v))) });
  }
  const leaves = 6 + Math.floor(rng() * 4);
  for (let i = 0; i < leaves; i++) {
    const az = (2 * Math.PI * i) / leaves + rng(), L = Math.max(0.14, height * (0.34 + 0.2 * rng())), d = [Math.cos(az), Math.sin(az), 0], s = [-d[1], d[0], 0], w = L * 0.2;
    const a = [0, 0, 0], m1 = add(add(mul(d, L * 0.5), mul(s, w)), [0, 0, L * 0.42]), m2 = add(add(mul(d, L * 0.5), mul(s, -w)), [0, 0, L * 0.42]), tip = add(mul(d, L), [0, 0, L * 0.38]);
    const c0 = shade(green, 0.6), c1 = shade(green, 0.85), c2 = shade(green, 1.02);
    tris.push({ p: [a, m1, m2], n: soft(a, m1, m2), c: [c0, c1, c1] }, { p: [m1, tip, m2], n: soft(m1, tip, m2), c: [c1, c2, c1] });
  }
  return tris;
}

/** The arrangement's shape: its principals' leans and the fillers' ring (degrees, metres), after ikebana's upright style. */
export const ARRANGE = Object.freeze({ variants: 3, fillers: 7, step: 0.75,
  shin: { r: [0, 0.06], lean: [3, 8] }, soe: { r: [0.28, 0.42], lean: [14, 22] }, hikae: { r: [0.3, 0.48], lean: [20, 30] }, filler: { r: [0.5, 1.25], lean: [0, 12] }, ne: { r: [0.16, 0.26], lean: [0, 8] } });

export function understory({ foliage, grass }) {
  // (a leaf green: the pack's foliage where it is one, else its grass, deepened: a blossom's pink is no fern's)
  const green = (c) => c[1] >= c[0] && c[1] > c[2], leaf = green(foliage) ? foliage : green(grass) ? shade(grass, 0.72) : [grass[0] * 0.6, grass[1] * 0.72, grass[2] * 0.6];
  // (how much colour the world has: a grey world's flowers are nearly grey too)
  SAT = Math.max(0.12, Math.min(1, (Math.max(...grass) - Math.min(...grass)) / Math.max(1, Math.max(...grass)) / 0.22));
  const H = harmonyColours({ foliage: leaf, grass }, 'analogous'), shapes = [], runs = new Map();
  // (a run: a plant in a role's green, a few seeds of it)
  const run = (key, build) => { if (!runs.has(key)) { const first = shapes.length; for (let v = 0; v < ARRANGE.variants; v++) { const tris = build(v + 1); shapes.push({ name: `understory:${key}:${v}`, height: Math.max(...tris.flatMap((t) => t.p.map((p) => p[2]))), tris }); } runs.set(key, { first, n: ARRANGE.variants }); } return runs.get(key); };
  const F = (role, size) => run(`fern:${role}`, (s) => fern(s * 17 + role.length, size, H[role]));
  const W = (kind, role, height, size) => run(`${kind}:${role}`, (s) => flower(kind, s * 31 + kind.length, height, size, H[role]));
  const stem = (role, R, k = 1) => ({ role, ...R, k, r: ARRANGE[role === 'shin' || role === 'soe' || role === 'hikae' || role === 'ne' ? role : 'filler'].r, lean: ARRANGE[role === 'shin' || role === 'soe' || role === 'hikae' || role === 'ne' ? role : 'filler'].lean });
  const s = ARRANGE.step;
  // (the fillers of a set: its tiers in turn, the page standing an odd count of them, the tall behind)
  const fill = (list) => Array.from({ length: ARRANGE.fillers }, (_, i) => stem('filler', list[i % list.length]));
  const sets = [
    // a fernery, the wood's shade: three ferns of three sizes, small ferns and low flowers round them, one bloom
    { id: 'fernery', stems: [stem('shin', F('shin', 1.7)), stem('soe', F('soe', 1.7), s), stem('hikae', F('hikae', 1.7), s * s),
      ...fill([F('filler', 0.9), W('speedwell', 'filler', 0.34, 3.2), W('buttercup', 'filler', 0.5, 3)]), stem('ne', W('lupine', 'hikae', 0.85, 3))] },
    // a glade, where the grass has the light: a spire over an umbel over a daisy, low flowers and a fern, a poppy
    { id: 'glade', stems: [stem('shin', W('lupine', 'shin', 1.25, 3.2)), stem('soe', W('yarrow', 'soe', 1.25 * s, 3)), stem('hikae', W('daisy', 'hikae', 1.25 * s * s, 3.2)),
      ...fill([W('buttercup', 'filler', 0.5, 3), F('filler', 0.9), W('speedwell', 'filler', 0.34, 3.2), W('daisy', 'filler', 0.58, 3)]), stem('ne', W('poppy', 'hikae', 0.66, 3.4))] },
  ];
  return { shapes, sets };
}
