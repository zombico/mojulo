/**
 * OUT-TILE — one square tile of a glyph map (level/grid.js) as a SITE, in the shape every outdoor builder reads (the
 * trail site's and nature.js natureSite's: ground, trailDist, halfWAt, trailX, the grid…), so the kit's own builder
 * lays a tile's grass, rocks and trees as it lays a trail's. A tile is the square [0, size] × [0, size] of its own frame
 * (x east, y north), its south-west corner at `origin` on the level's frame; tiles are never turned.
 *
 *   THE PATH: from the middle of each open edge to the tile's centre (an END stops there, an I runs straight through, a
 *             T and an X meet at the centre); an L is a quarter arc round the corner its two edges share, so it reads
 *             as a bend, never a kink. A tile with no open edge (open land, a place's ground) has no path.
 *   THE GROUND: one height over the whole level (levelHeight: rolling land at the level's scale, a little roll on it),
 *             read at the tile's own place, so every tile meets its neighbours at their shared edge by construction. The
 *             path's bed eases level across it (its height the land's at the nearest point of the path), as a trail's
 *             does: so where two tiles' paths meet at an edge's middle, they meet at one height.
 *
 *   outTileSite(st, tile, seed) → a site; tile: { size, open: ['n' | 'e' | 's' | 'w'], origin: [x, y], cell?, level?: { seed,
 *                                 hills, roll, rise } }
 *   tilePath(size, open)        → the path's polylines in the tile's frame
 *   levelHeight(x, y, L)        → the level's land at (x, y) of the level's frame (L.rise: the regions' rise, riseAt)
 * Pure.
 */
import { vnoise, hash3 } from './dirt.js';
import { landformGrid, bakeGrid, gridSample } from '../polygonizer/landform.js';
import { tileWater } from './out-tile-water.js';

const smooth = (a, b, v) => { const t = Math.max(0, Math.min(1, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
const mix = (a, b, t) => a + (b - a) * t;

/** The level's land: rolling hills a long stride apart, a gentle roll over them (metres). */
export const LEVEL_LAND = Object.freeze({ hills: 5, stride: 90, roll: 0.8, rollStride: 18 });
/** A TOWN's land (`rise.flat`, level/grid.js: a region that says `town`): its hills and its roll kept to these shares of
 *  the level's, eased to the level's own across the half tile out from its edge, so a village stands on level ground. */
export const TOWN_LAND = Object.freeze({ hills: 0.06, roll: 0.12 });
export function levelHeight(x, y, L = {}) {
  // (`rise.hills`: a terraced map's gentler hills, level/map-cliffs.js)
  const s = (L.seed ?? 1) | 0, H0 = L.hills ?? L.rise?.hills ?? LEVEL_LAND.hills, R0 = L.roll ?? LEVEL_LAND.roll;
  // (a town's tiles laid level: the flat mask eased between tile middles as the rise is)
  const w = L.rise?.flat ? riseAt(x, y, { tile: L.rise.tile, cols: L.rise.cols, rows: L.rise.rows, z: L.rise.flat }) : 0;
  const H = w ? H0 * (1 - w * (1 - TOWN_LAND.hills)) : H0, R = w ? R0 * (1 - w * (1 - TOWN_LAND.roll)) : R0;
  return H * (vnoise(x / LEVEL_LAND.stride, y / LEVEL_LAND.stride, s + 501) - 0.5) * 2 + R * (vnoise(x / LEVEL_LAND.rollStride, y / LEVEL_LAND.rollStride, s + 503) - 0.5) * 2 + (L.rise ? riseAt(x, y, L.rise) : 0);
}

/**
 * A region's RISE (level/grid.js regions): each tile's rise stands at its centre and eases to its neighbours' between
 * them (smoothstep across each pair of centres, so the land is level round a tile's middle and climbs between): one
 * continuous height over the whole map, whatever the regions. rise: { tile, cols, rows, z: [per tile, north row first] }.
 */
export function riseAt(x, y, R) {
  const T = R.tile, u = Math.max(0, Math.min(R.cols - 1, x / T - 0.5)), v = Math.max(0, Math.min(R.rows - 1, -y / T - 0.5));
  const i = Math.min(R.cols - 2, Math.floor(u)), j = Math.min(R.rows - 2, Math.floor(v));
  const at = (r, c) => R.z[Math.max(0, Math.min(R.rows - 1, r)) * R.cols + Math.max(0, Math.min(R.cols - 1, c))];
  const ease = (t) => t * t * (3 - 2 * t), fu = R.cols > 1 ? ease(u - Math.max(0, i)) : 0, fv = R.rows > 1 ? ease(v - Math.max(0, j)) : 0;
  const c0 = Math.max(0, i), r0 = Math.max(0, j);
  if (R.scarps) return scarpRise(x, y, R, at, r0, c0, u - c0, v - r0, ease);
  const top = mix(at(r0, c0), at(r0, c0 + 1), fu), bot = mix(at(r0 + 1, c0), at(r0 + 1, c0 + 1), fu);
  return mix(top, bot, fv);
}

/**
 * A SCARP (`rise.scarps`, level/map-cliffs.js: the edges between two tiles the land stands as a cliff on): there the
 * rise does not ease from one tile's middle to the next's but steps at their shared edge, over SCARP.face metres, its
 * line wandered on the level's frame (one wander down a whole column or row of edges) so no cliff is ruled. Each pair of tile middles has its own step (eased, or a
 * scarp's); between two pairs the step turns from one to the other, so a cliff ends by easing into the slope beside it
 * and the land stays one height over the whole map. scarps: { e: [per tile: the edge to its east], s: [to its south] }.
 */
export const SCARP = Object.freeze({ face: 2.4, wander: 2.2, stride: 13 });
function scarpRise(x, y, R, at, r0, c0, tu, tv, ease) {
  const T = R.tile, S = R.scarps, w = SCARP.face / 2 / T, cols = R.cols, rows = R.rows;
  const sharp = (t, along, k) => { const j = (SCARP.wander / T) * (2 * vnoise(along / SCARP.stride, k * 7.31, 977) - 1); return smooth(0.5 + j - w, 0.5 + j + w, t); };
  // (the step across a pair: east from (r, c) at the fraction `t`, read along y; south from (r, c), read along x)
  const east = (r, c) => (cols > 1 && r < rows && S.e[r * cols + c] ? sharp(tu, y, c) : cols > 1 ? ease(tu) : 0);
  const south = (r, c) => (rows > 1 && c < cols && S.s[r * cols + c] ? sharp(tv, x, 4096 + r) : rows > 1 ? ease(tv) : 0);
  const r1 = Math.min(rows - 1, r0 + 1), c1 = Math.min(cols - 1, c0 + 1);
  const top = mix(at(r0, c0), at(r0, c0 + 1), east(r0, c0)), bot = mix(at(r0 + 1, c0), at(r0 + 1, c0 + 1), east(r1, c0));
  return mix(top, bot, mix(south(r0, c0), south(r0, c1), ease(tu)));
}

// an edge's middle in the tile's frame
const MID = (T) => ({ n: [T / 2, T], s: [T / 2, 0], e: [T, T / 2], w: [0, T / 2] });
const CORNER = (T) => ({ ne: [T, T], nw: [0, T], se: [T, 0], sw: [0, 0] });

/**
 * THE WAY'S SHAPE (`tile.shape`, level/path-ranks.js wayShape): a map's ways laid as ways are worn, not ruled.
 *   wander  a share of the tile the way strays across its line (a C or an S, from the level's frame and seed), held to
 *           its line in place and in heading at every edge's middle, so two tiles' ways meet straight across their seam
 *   half    the way's half width: a T's and an X's inside corners are rounded by a FILLET, a way of radius WAY_FILLET ×
 *           half round each (tangent to both legs, so the ways flare into one another), marked `fillet` on its polyline
 * An I and a T's through way are one line edge to edge (a T's stem runs to where its through way's middle has strayed),
 * an X two; an end strays free at its tip (its cul-de-sac, CUL_DE_SAC, is the site's: outTileSite).
 */
export const WAY_FILLET = 2.5;
/** A dead end's CUL-DE-SAC: its way opening into a round turning place at its end (a circle `radius` × its half width
 *  round the end, `least` metres at the least, so a trace's is a clearing too; joined to the way by a fillet `neck`
 *  metres soft), so a way that starts or ends there starts from a
 *  place, not from nothing. Read as a way of rank's widths are (the grass, the grade and the ribbon's cap see it). */
export const CUL_DE_SAC = Object.freeze({ radius: 1.9, least: 2.4, neck: 1.2 });
/** A way's half width `h` at `d` metres from its dead end: the way's own, swelling into the cul-de-sac's circle. */
export function culDeSac(h, d) {
  const R = Math.max(CUL_DE_SAC.radius * h, CUL_DE_SAC.least), c = d < R ? Math.sqrt(R * R - d * d) : 0, k = CUL_DE_SAC.neck, t = Math.max(0, Math.min(1, 0.5 + (0.5 * (c - h)) / k));
  return h + (c - h) * t + k * t * (1 - t);
}

/** The path's polylines in the tile's frame (points every half metre); shaped when `shape` says (above). */
export function tilePath(T, open, shape = null) {
  const M = MID(T), C = [T / 2, T / 2], step = 0.5, line = (a, b) => { const n = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / step)); return Array.from({ length: n + 1 }, (_, k) => [a[0] + ((b[0] - a[0]) * k) / n, a[1] + ((b[1] - a[1]) * k) / n]); };
  if (!open.length) return [];
  if (shape && (shape.wander > 0 || shape.half > 0)) return shapedPath(T, open, shape, { M, C, line, arc: () => tilePath(T, open)[0] });
  if (open.length === 2 && !(open.includes('n') && open.includes('s')) && !(open.includes('e') && open.includes('w'))) {
    // an L: a quarter arc round the shared corner, radius half the tile
    const key = (open.includes('n') ? 'n' : 's') + (open.includes('e') ? 'e' : 'w'), K = CORNER(T)[key], a = M[open[0]], b = M[open[1]];
    const a0 = Math.atan2(a[1] - K[1], a[0] - K[0]), a1 = Math.atan2(b[1] - K[1], b[0] - K[0]);
    let d = a1 - a0; if (d > Math.PI) d -= 2 * Math.PI; if (d < -Math.PI) d += 2 * Math.PI;
    const n = Math.ceil((Math.abs(d) * T) / 2 / step);
    return [Array.from({ length: n + 1 }, (_, k) => { const t = a0 + (d * k) / n; return [K[0] + (T / 2) * Math.cos(t), K[1] + (T / 2) * Math.sin(t)]; })];
  }
  return open.map((s) => line(M[s], C));
}

// a polyline strayed off its line along its normal: `amp` metres at most, a C or an S picked by `h1`, `h2` (0..1), held
// to its line in place and heading at its start, and at its end too unless `free`
function strayed(P, amp, h1, h2, free) {
  if (!(amp > 0) || P.length < 3) return P;
  let a = (h1 - 0.5) * 2, b = (h2 - 0.5) * 1.2;
  const k = Math.abs(a) + Math.abs(b); if (k > 1) { a /= k; b /= k; }
  const L = [0]; for (let i = 1; i < P.length; i++) L.push(L[i - 1] + Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]));
  const len = L.at(-1) || 1;
  return P.map((p, i) => {
    const u = L[i] / len, q = P[Math.max(0, i - 1)], r = P[Math.min(P.length - 1, i + 1)], dx = r[0] - q[0], dy = r[1] - q[1], l = Math.hypot(dx, dy) || 1;
    const env = free ? Math.sin((Math.PI * u) / 2) ** 2 : Math.sin(Math.PI * u) ** 2, o = amp * (a + b * Math.sin(2 * Math.PI * u)) * env;
    return [p[0] + (dy / l) * o, p[1] - (dx / l) * o];
  });
}
// the point `d` metres along a polyline from its start, and its unit heading from the start there
function along(P, d) {
  let acc = 0;
  for (let i = 1; i < P.length; i++) { const s = Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]); if (acc + s >= d) { const t = (d - acc) / (s || 1); return [P[i - 1][0] + (P[i][0] - P[i - 1][0]) * t, P[i - 1][1] + (P[i][1] - P[i - 1][1]) * t]; } acc += s; }
  return P.at(-1);
}
// the fillet between two legs leaving J with unit headings a and b: an arc of radius R tangent to both, every half metre
function fillet(J, a, b, R) {
  const cos = Math.max(-0.999, Math.min(0.999, a[0] * b[0] + a[1] * b[1])), th = Math.acos(cos);
  if (th > (150 * Math.PI) / 180) return null;
  const d = R / Math.tan(th / 2), bis = [a[0] + b[0], a[1] + b[1]], bl = Math.hypot(...bis) || 1, K = [J[0] + (bis[0] / bl) * (R / Math.sin(th / 2)), J[1] + (bis[1] / bl) * (R / Math.sin(th / 2))];
  const A = [J[0] + a[0] * d, J[1] + a[1] * d], B = [J[0] + b[0] * d, J[1] + b[1] * d], a0 = Math.atan2(A[1] - K[1], A[0] - K[0]), a1 = Math.atan2(B[1] - K[1], B[0] - K[0]);
  let sw = a1 - a0; if (sw > Math.PI) sw -= 2 * Math.PI; if (sw < -Math.PI) sw += 2 * Math.PI;
  const n = Math.max(2, Math.ceil((Math.abs(sw) * R) / 0.5)), out = Array.from({ length: n + 1 }, (_, k) => { const t = a0 + (sw * k) / n; return [K[0] + R * Math.cos(t), K[1] + R * Math.sin(t)]; });
  out.fillet = true;
  return out;
}
function shapedPath(T, open, { wander = 0, half = 0, origin = [0, 0], seed = 1 }, { M, C, line, arc }) {
  const amp = wander * T, o = [Math.round(origin[0]), Math.round(origin[1])], h = (k) => hash3(o[0] + k * 17, o[1] - k * 31, (seed | 0) + 1951);
  const OPP = { n: 's', s: 'n', e: 'w', w: 'e' }, has = (q) => open.includes(q);
  // (the ways' lines, each strayed; the junction J where a T's or an X's legs meet)
  if (open.length === 1) return [strayed(line(M[open[0]], C), amp, h(1), h(2), true)];
  if (open.length === 2 && !has(OPP[open[0]])) return [strayed(arc(), amp * 0.6, h(1), h(2), false)];
  const through = ['n', 'e'].filter((q) => has(q) && has(OPP[q])).map((q, k) => strayed(line(M[OPP[q]], M[q]), amp, h(3 + 2 * k), h(4 + 2 * k), false));
  if (open.length === 2) return through;
  const midOf = (P) => P[Math.floor(P.length / 2)];
  let J, legs, lines;
  if (open.length === 3) {
    const stemSide = open.find((q) => !has(OPP[q])), Tw = through[0];
    J = midOf(Tw);
    const stem = strayed(line(M[stemSide], J), amp * 0.7, h(7), h(8), false);
    const i = Math.floor(Tw.length / 2);
    legs = [Tw.slice(0, i + 1).reverse(), Tw.slice(i), [...stem].reverse()];
    lines = [Tw, stem];
  } else {
    const [A, B] = through;
    J = [midOf(A)[0], midOf(B)[1]];
    const ia = Math.floor(A.length / 2), ib = Math.floor(B.length / 2);
    legs = [A.slice(0, ia + 1).reverse(), A.slice(ia), B.slice(0, ib + 1).reverse(), B.slice(ib)];
    lines = through;
  }
  if (!(half > 0)) return lines;
  // (each leg's heading out of J, read a fillet's reach along it; the legs in turn round J, each pair of neighbours rounded)
  const R = WAY_FILLET * half, heads = legs.map((P) => { const q = along(P, R); const dx = q[0] - J[0], dy = q[1] - J[1], l = Math.hypot(dx, dy) || 1; return [dx / l, dy / l]; });
  const order = heads.map((d, k) => [Math.atan2(d[1], d[0]), k]).sort((p, q) => p[0] - q[0]).map(([, k]) => k);
  const fillets = order.map((k, i) => fillet(J, heads[k], heads[order[(i + 1) % order.length]], R)).filter(Boolean);
  return [...lines, ...fillets];
}

// the distance from (x, y) to the polylines, and the nearest point on them
function nearest(paths, x, y) {
  let best = Infinity, at = null;
  for (const P of paths) for (let i = 0; i < P.length - 1; i++) {
    const [ax, ay] = P[i], [bx, by] = P[i + 1], dx = bx - ax, dy = by - ay, L2 = dx * dx + dy * dy || 1e-9;
    const t = Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / L2)), px = ax + t * dx, py = ay + t * dy, d = Math.hypot(x - px, y - py);
    if (d < best) { best = d; at = [px, py]; }
  }
  return { d: best, at };
}

// the nearest point on the polylines with where it lies: its polyline, its segment and how far along it
function nearestAt(paths, x, y) {
  let best = { d: Infinity, at: null, p: 0, i: 0, t: 0 };
  for (let p = 0; p < paths.length; p++) {
    const P = paths[p];
    for (let i = 0; i < P.length - 1; i++) {
      const [ax, ay] = P[i], [bx, by] = P[i + 1], dx = bx - ax, dy = by - ay, L2 = dx * dx + dy * dy || 1e-9;
      const t = Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / L2)), px = ax + t * dx, py = ay + t * dy, d = Math.hypot(x - px, y - py);
      if (d < best.d) best = { d, at: [px, py], p, i, t };
    }
  }
  return best;
}

/**
 * A WAY OF RANK on a tile (level/path-ranks.js): its width and verge at the tile's middle, each open edge's at the edge,
 * eased between over the outer three quarters of each half (TAPER), and wandering a little (WAY_WANDER, a share of the
 * width) on the level's frame, so two tiles read one width where their ways meet. → per polyline, per point { w, f }
 * (the whole width and the verge).
 */
export const TAPER = 0.25;
export const WAY_WANDER = Object.freeze({ share: 0.1, stride: 7 });
function wayWidths(T, open, paths, way, [ox, oy], seed, shaped = false) {
  const C = [T / 2, T / 2], ease = (a, b, v) => { const t = Math.max(0, Math.min(1, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
  const edge = (s) => way.edges?.[s] ?? { width: way.width, fringe: way.fringe };
  const wander = (x, y) => 1 + WAY_WANDER.share * (2 * vnoise((ox + x) / WAY_WANDER.stride, (oy + y) / WAY_WANDER.stride, seed + 911) - 1);
  const at = (p, e, t) => { const k = ease(TAPER, 1, t); return { w: mix(way.width, e.width, k) * wander(p[0], p[1]), f: mix(way.fringe, e.fringe, k) }; };
  const L = open.length === 2 && paths.length === 1;
  // (a shaped way, `tile.shape`: its lines no longer one an open side, each point reads its width from the open edge
  // nearest it, eased from the tile's middle out to that edge)
  if (shaped) {
    const M = MID(T);
    return paths.map((P) => P.map((p) => { const s = open.reduce((b, q) => (Math.hypot(p[0] - M[q][0], p[1] - M[q][1]) < Math.hypot(p[0] - M[b][0], p[1] - M[b][1]) ? q : b), open[0]); return at(p, edge(s), Math.min(1, Math.hypot(p[0] - C[0], p[1] - C[1]) / (T / 2))); }));
  }
  return paths.map((P) => {
    if (L) {
      // (an L's arc, from one edge to the other: each end its edge's, the middle the tile's)
      const n = P.length - 1;
      return P.map((p, k) => { const u = n ? k / n : 0; return at(p, edge(u < 0.5 ? open[0] : open[1]), Math.abs(1 - 2 * u)); });
    }
    // (a branch from an edge's middle to the tile's: open[i] its edge, `t` how far out from the middle)
    const s = open[paths.indexOf(P)];
    return P.map((p) => at(p, edge(s), Math.min(1, Math.hypot(p[0] - C[0], p[1] - C[1]) / (T / 2))));
  });
}

export function outTileSite(st, tile, seed = 1) {
  const T = tile.size, open = tile.open ?? [], [ox, oy] = tile.origin ?? [0, 0], L = { seed: tile.level?.seed ?? seed, ...(tile.level ?? {}) };
  // (its ways shaped as worn, `tile.shape` (a map's, level/path-ranks.js wayShape): strayed, a junction's corners rounded)
  const SH = tile.shape && (tile.shape.wander > 0 || tile.shape.half > 0) ? { ...tile.shape, origin: [ox, oy], seed: L.seed } : null;
  const paths = tilePath(T, open, SH), land0 = (x, y) => levelHeight(ox + x, oy + y, L);
  // (THE MAP'S WATER, `tile.water` (era/out-tile-water.js): its bodies cut into the level's one land, a beach or a cliff
  // at their edge; the land the rest of the tile reads is the land with the water in it)
  const WT = tile.water ? tileWater({ ...tile.water, seed: tile.water.seed ?? L.seed }, { size: T, origin: [ox, oy], land: land0, fill: st.water?.fill ?? '#3a8cb8' }) : null;
  const land = WT ? (x, y) => WT.carve(x, y, land0(x, y)) : land0;
  // (a way of rank, `tile.way`: its width read where it is, the walk's tests against its edge kept true by `trailDist`
  // standing that much nearer or further; absent, the kit's one width, as it always was)
  const WW0 = tile.way && paths.length ? wayWidths(T, open, paths, tile.way, [ox, oy], L.seed, !!SH) : null;
  const halfW = WW0 ? tile.way.width / 2 : st.trail.width / 2, fringe0 = WW0 ? tile.way.fringe : st.trail.fringe;
  // (a shaped END: its way opening into a cul-de-sac at its end (CUL_DE_SAC), so a dead end, where a map's walk most often
  // starts, is a place; read as a way of rank's widths are, so the grass and the grade see it, and the ribbon rounds it)
  const tipAt = SH && open.length === 1 && paths.length ? paths[0].at(-1) : null;
  const WW = tipAt ? (WW0 ?? paths.map((P) => P.map(() => ({ w: halfW * 2, f: fringe0 })))).map((Q, p) => Q.map((A, i) => { const q = paths[p][i]; return { w: 2 * culDeSac(A.w / 2, Math.hypot(q[0] - tipAt[0], q[1] - tipAt[1])), f: A.f }; })) : WW0;
  const halfWAt = () => halfW, fringeAt = () => fringe0;
  // (the way's half-width and verge at the point of it nearest (x, y))
  const wayAt = WW ? (N) => { const A = WW[N.p][N.i], B = WW[N.p][Math.min(WW[N.p].length - 1, N.i + 1)]; return { h: mix(A.w, B.w, N.t) / 2, f: mix(A.f, B.f, N.t) }; } : null;
  const halfAt = WW ? (x, y) => wayAt(nearestAt(paths, x, y)).h : () => halfW;
  const fringeAtXY = WW ? (x, y) => wayAt(nearestAt(paths, x, y)).f : () => fringe0;
  const trailDist = WW ? (x, y) => { const N = nearestAt(paths, x, y); return Math.max(0, N.d - (wayAt(N).h - halfW)); } : (x, y) => (paths.length ? nearest(paths, x, y).d : Infinity);
  // the path's line across the tile at a depth y: where its points stand nearest that depth (the middle with no path)
  const trailX = (y) => { let bx = T / 2, bd = Infinity; for (const P of paths) for (const p of P) { const d = Math.abs(p[1] - y) + 0.01 * Math.abs(p[0] - T / 2); if (d < bd) { bd = d; bx = p[0]; } } return bx; };
  // the ground: the land, its path's bed eased level across it at the land's height on the path
  const valley = (x, y) => {
    if (!paths.length) return land(x, y);
    // (a way's bed is the land's where it runs, never the water's: a way beside the shore keeps its bank)
    if (WW) { const N = nearestAt(paths, x, y), A = wayAt(N), k = smooth(A.h + A.f + 0.8, A.h * 0.5, N.d); return mix(land(x, y), Math.max(land(N.at[0], N.at[1]), land0(N.at[0], N.at[1])) - 0.08, k); }
    const N = nearest(paths, x, y), k = smooth(halfW + st.trail.fringe + 0.8, halfW * 0.5, N.d);
    return mix(land(x, y), land(N.at[0], N.at[1]) - 0.08, k);
  };
  // (`cell`: a tile's own ground cell, coarser where nobody walks; else the kit's)
  const Lf = st.landform, g = landformGrid({ x0: 0, x1: T, y0: 0, y1: T, res: Math.round(T / (tile.cell ?? Lf.cell)) + 1 });
  bakeGrid(g, valley);
  const ground = (x, y) => gridSample(g, x, y), apronAt = () => 0;
  // (open ground: no cliff in the tile; its line past the tile's west edge, out of every placement's reach)
  const cliffX = () => -40;
  // the composition's foci: the path's middle, where a tile has one
  const foci = paths.length ? [{ name: 'tile', x: T / 2, y: T / 2, r: Math.min(10, T / 4) }] : [];
  const inRadius = (x, y) => foci.some((f) => Math.hypot(x - f.x, y - f.y) < f.r);
  // (`boulders`: how many the tile strews along its path, a sketched rocky tile's: level/map-sketch.js; absent, the kit's)
  return { W: T, D: T, halfW, halfWAt, fringeAt, trailX, trailDist, cliffX, ground, valley, apronAt, grid: g, scree: [], foci, inRadius, open: true, ...(tile.boulders !== undefined ? { boulders: tile.boulders } : {}),
    ...(WT ? { water: WT, wet: WT.bare, clear: WT.clear } : {}), tile: { size: T, open, origin: [ox, oy], paths, seed: L.seed, ...(WW ? { halfAt, fringeAt: fringeAtXY, way: tile.way } : {}), ...(tipAt ? { tip: tipAt } : {}) } };
}

/** A point `u` (0…1) of the way along a site's path, and its right hand ({ c: [x, y], n }): a trail's line by depth; a
 *  tile's polylines (era/out-tile.js) by their length, one after another (a way of rank's half-width and verge there,
 *  `h` and `f`). `length` its metres (0: no path). */
export function pathAlong(site) {
  // (a trail's: its line at a depth, its right hand straight across x, as its stones were always laid)
  if (!site.tile) return { length: site.D, at: (u) => { const y = site.D * u; return { c: [site.trailX(y), y], n: [1, 0] }; } };
  const segs = [];
  let total = 0;
  for (const P of site.tile.paths) for (let i = 0; i + 1 < P.length; i++) { const l = Math.hypot(P[i + 1][0] - P[i][0], P[i + 1][1] - P[i][1]); if (l > 0) { segs.push({ a: P[i], b: P[i + 1], l, s: total }); total += l; } }
  return {
    length: total,
    at: (u) => {
      const s = Math.max(0, Math.min(1, u)) * total, k = segs.findIndex((g) => s <= g.s + g.l), g = segs[k < 0 ? segs.length - 1 : k], t = (s - g.s) / g.l;
      const dx = (g.b[0] - g.a[0]) / g.l, dy = (g.b[1] - g.a[1]) / g.l;
      const c = [g.a[0] + (g.b[0] - g.a[0]) * t, g.a[1] + (g.b[1] - g.a[1]) * t];
      // (a way of rank: its half-width and verge there, `h` and `f`, for what is set along its edge)
      return { c, n: [dy, -dx], ...(site.tile.halfAt ? { h: site.tile.halfAt(c[0], c[1]), f: site.tile.fringeAt(c[0], c[1]) } : {}) };
    },
  };
}
