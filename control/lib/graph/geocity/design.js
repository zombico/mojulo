/**
 * THE GEOCITY, DESIGNED — a metro's map at its widest grain, laid before anything inside it, layer by layer, pure. Its
 * major streets come first and carve it; each layer reads only the layers before it and rolls only its own dice
 * (city/plan/dice.js `streamOf`, a stream per layer and key).
 *
 *   1 land        the water along the sides its card names, the land inside it; the natural ground N (the fall toward
 *                 its side, the hills over it) and the streets' ground S (N smoothed, so a street keeps the land's
 *                 grade and not its every hummock)
 *   2 arterials   the SPINE through the core's seat each way, then arterials stepped outward from it to the land's
 *                 edge, each step rolled inside the rail at its distance (tight at the core, looser past `reach`); each
 *                 its own cross-section (roads.js: four lanes, a spacer on some, one-way pairs by the core, streetcar
 *                 tracks; its bands, its lanes' ways) between the grammar's walks, its profile along S (its ends'
 *                 heights, its steepest grade)
 *   3 regions     the NEIGHBOURHOODS the arterials enclose, each its rect inside their rights-of-way, its RING by its
 *                 middle's distance from the seat (the four round the seat always the core), its sides (an arterial,
 *                 the water, or the BEYOND past the map's land edge, where a geotown joins later) and its PORTS
 *   4 green       the city park(s) reserved whole (a frame neighbourhood clear of the map's edge, by dice); the rest of
 *                 the city's green share given out to the other neighbourhoods as quotas, by area times their ring's
 *                 weight
 *   5 graph       the REGION GRAPH: each neighbourhood a node, each pair across an arterial an edge with its PORTAL
 *                 (the middle of their shared run) and its height: what a Quest Open World streams as it is passed
 *   6 heights     the HEIGHT FIELD (heights.js): each ring's median by distance inside its rail, the secondary NODES on
 *                 the spines past the core (the neighbourhoods round one built a ring inward), the arterials' FRONTAGE
 *                 rising to its corridor's storeys; each neighbourhood the ring it `builds` as, its interior's storeys and
 *                 each arterial frontage's
 *   7 parks       each neighbourhood's own PARK out of its quota (parks.js): along its shore on the water, else inside its
 *                 interior clear of its frontages, laid before its streets so they go round it
 *   8 blocks      the GEOTOWNS it composes (towns.js: a neighbourhood laid by the geotown, fitted by its ring or its
 *                 own recipe, on the metro's land); inside each other neighbourhood (blocks.js) its collectors, its
 *                 park's edges, its locals, the blocks they leave, each given to a block segment by its ring
 *                 (segments.js), its storeys and its ground shared out; the park fitted to the streets
 *   9 ledger      water, the arterials' rights-of-way (each crossing once), parks and neighbourhoods: the frame's every
 *                 square metre once; inside each neighbourhood its streets, blocks and park, every block's ground by
 *                 surface; the green budget, reserved, given out as quotas, placed as parks and grown as soft ground
 *
 *  10 evoked      an EVOCATION's (metro.js EVOKES, at game scale unless it says): what it is centred on and what it draws
 *                 at a building's detail (`blocks`), as massing round it (`regions`), and the rest its skyline; the
 *                 `evokes` law holding it to the metro to scale (designed beside it, the same seed)
 *
 *   designGeocity(spec, { seed, field? }) → { spec, seed, metro, grammar, frame, land, seat, section, lines, crossings,
 *     regions (each its `streets`, `blocks`, `ledger`), graph, heights: { reach, nodes, storeysAt }, ledger, landmarks?, evoked?,
 *     laws }   (`landmarks`: [{ id, block, scale }], the metro's, each on its core square, `scale` 1 at its real size)
 *     (`field`: (x, y) → metres, the natural ground in place of fall and hills)
 *   geocityLand(read, land, seed, field?) → { N, S, range }
 *
 * Metres, x east, y north, z up, the map's south-west corner the origin. Every rect is [x0, y0, x1, y1].
 */
import { readGeocity } from './metro.js';
import { geocityLaws, evokesLaw } from './laws.js';
import { heightsOf } from './heights.js';
import { parksOf } from './parks.js';
import { blocksOf } from './blocks.js';
import { roadKinds, layoutOf } from './roads.js';
import { townsOf, blockTownsOf } from './towns.js';
import { isSoft } from './segments.js';
import { streamOf } from '../city/plan/dice.js';
import { highwaysOf, highwayLaws, highwayPlan, corridorHalf, rampsOf, diamondsOf, rampsLaw, RAMP } from './highways.js';
import { waterfrontOf, waterfrontLaws } from './waterfront.js';
import { terrainField } from '../terrain/terrain-field.js';
import { profileStreets, climbLift } from '../geotown/profile.js';
import { assignYards } from './fleets.js';
import { landmarkMass } from '../city/plan/landmarks.js';

const r3 = (v) => Math.round(v * 1000) / 1000 + 0;
const lerp = (a, b, t) => a + (b - a) * t;
const area = (r) => (r[2] - r[0]) * (r[3] - r[1]);
/** A neighbourhood's column name on the board: A… west to east, then AA… */
export const columnName = (i) => (i < 26 ? String.fromCharCode(65 + i) : columnName(Math.floor(i / 26) - 1) + String.fromCharCode(65 + (i % 26)));

// ── 1 the land ──────────────────────────────────────────────────────────────────────────────────────────────
// the streets' ground: N on a grid this fine (m), blurred this far, so an arterial keeps the land's grade
const S_CELL = 20, S_BLUR = 120;
// a profile is read along its arterial every this many metres
const PROFILE_STEP = 20;
// the least a neighbourhood at the land's edge runs past its last arterial, a share of the rail's least there
const FRINGE = 0.8;
const MEMO = new Map();
function hillsField(H, seed) {
  const key = JSON.stringify([H.from, H.span, seed]);
  let f = MEMO.get(key);
  if (!f) { f = terrainField({ from: H.from, span: H.span, detail: false, seed: H.from.seed ?? seed }); MEMO.set(key, f); if (MEMO.size > 6) MEMO.delete(MEMO.keys().next().value); }
  return f;
}

/** The natural ground N (its FALL toward its side plus its hills, the shore side at 0) and the streets' ground S over
 *  the land, (x, y) → metres. */
export function geocityLand(T, land, seed = 1, field = null) {
  const [x0, y0, x1, y1] = land, W = x1 - x0, D = y1 - y0, { drop, toward } = T.metro.fall;
  let N;
  if (field) N = field;
  else {
    // the fall: 0 at the side it falls toward, `drop` at the side across from it
    const fall = { s: (x, y) => drop * (y - y0) / D, n: (x, y) => drop * (y1 - y) / D, w: (x, y) => drop * (x - x0) / W, e: (x, y) => drop * (x1 - x) / W }[toward];
    let hills = () => 0;
    if (T.hills) {
      const f = hillsField(T.hills, seed), b = f.bounds, cx = (b.x[0] + b.x[1]) / 2, cy = (b.y[0] + b.y[1]) / 2;
      const raw = (x, y) => f.heightAt(cx + x - (x0 + x1) / 2, cy + y - (y0 + y1) / 2);
      let lo = Infinity, hi = -Infinity;
      for (let y = y0; y <= y1; y += S_CELL * 4) for (let x = x0; x <= x1; x += S_CELL * 4) { const z = raw(x, y); if (z < lo) lo = z; if (z > hi) hi = z; }
      const k = hi > lo ? T.hills.height / (hi - lo) : 0;
      hills = (x, y) => (raw(x, y) - lo) * k;
    }
    N = (x, y) => fall(x, y) + hills(x, y);
    // (THE SHORE, opt-in `shore` metres, a hill city's: within it of a side its water lies along, the land eased down to
    // the water's edge, so its waterfront stands at the water and its hills rise inland, never a cliff into the sea)
    const ease = T.metro.shore, wet = T.metro.water?.sides ?? [];
    if (ease > 0 && wet.length) {
      const N0 = N, edge = { w: (x) => x - x0, e: (x) => x1 - x, s: (x, y) => y - y0, n: (x, y) => y1 - y };
      N = (x, y) => { const d = Math.min(...wet.map((w) => edge[w](x, y))), t = Math.max(0, Math.min(1, d / ease)); return N0(x, y) * t * t * (3 - 2 * t); };
    }
  }
  // S: N on the grid, box-blurred twice each way (near a gaussian of S_BLUR), clamped at the edges, read bilinearly
  const nx = Math.ceil(W / S_CELL) + 1, ny = Math.ceil(D / S_CELL) + 1;
  let g = new Float64Array(nx * ny);
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) g[j * nx + i] = N(Math.min(x1, x0 + i * S_CELL), Math.min(y1, y0 + j * S_CELL));
  const rad = Math.max(1, Math.round(S_BLUR / S_CELL / 2));
  const blur = (src, along) => {
    const out = new Float64Array(src.length), n = along ? nx : ny, m = along ? ny : nx;
    for (let b = 0; b < m; b++) for (let a = 0; a < n; a++) {
      let s = 0;
      for (let t = -rad; t <= rad; t++) { const c = Math.max(0, Math.min(n - 1, a + t)); s += src[along ? b * nx + c : c * nx + b]; }
      out[along ? b * nx + a : a * nx + b] = s / (2 * rad + 1);
    }
    return out;
  };
  for (let p = 0; p < 2; p++) g = blur(blur(g, true), false);
  const S = (x, y) => {
    const fx = Math.max(0, Math.min(nx - 1 - 1e-9, (x - x0) / S_CELL)), fy = Math.max(0, Math.min(ny - 1 - 1e-9, (y - y0) / S_CELL));
    const i = Math.floor(fx), j = Math.floor(fy), u = fx - i, v = fy - j, at = (a, b) => g[b * nx + a];
    return (at(i, j) * (1 - u) + at(i + 1, j) * u) * (1 - v) + (at(i, j + 1) * (1 - u) + at(i + 1, j + 1) * u) * v;
  };
  let lo = Infinity, hi = -Infinity;
  for (const z of g) { if (z < lo) lo = z; if (z > hi) hi = z; }
  return { N, S, range: [r3(lo), r3(hi)] };
}

// ── 2 the arterials ─────────────────────────────────────────────────────────────────────────────────────────
/** A landmark's site in a neighbourhood: its footprint at its real size, ringed by the forecourt the library seats it in
 *  (city/plan/landmarks.js), at the neighbourhood's middle, turned to its longer side; clipped to the neighbourhood. */
function siteOf(id, rect) {
  const m = landmarkMass(id, { x0: rect[0], y0: rect[1], x1: rect[2], y1: rect[3] });
  const fw = (m.x1 - m.x0) / m.scale, fd = (m.y1 - m.y0) / m.scale, short = Math.min(fw, fd);
  const ring = short >= 66 ? 22 : short / 3, cx = (rect[0] + rect[2]) / 2, cy = (rect[1] + rect[3]) / 2, hw = fw / 2 + ring + 0.5, hd = fd / 2 + ring + 0.5;
  return [Math.max(rect[0], cx - hw), Math.max(rect[1], cy - hd), Math.min(rect[2], cx + hw), Math.min(rect[3], cy + hd)].map(r3);
}

/** The arterials along one axis: the spine at the seat, then stepped outward each way to the land's edge, each step
 *  rolled inside the rail at its distance from the seat on its own dice (`${axis}:${dir}:${i}`); a step that would leave
 *  a fringe under FRINGE of its rail's least is not taken (the last neighbourhood runs on to the land's edge). → [{ at, spine? }] sorted. */
function linesOf(a, b, s, A, seed, axis) {
  const out = [{ at: r3(s), spine: true }];
  for (const dir of [-1, 1]) {
    let p = s;
    for (let i = 0; ; i++) {
      const t = A.reach > 0 ? Math.min(1, Math.abs(p - s) / A.reach) : 1, lo = lerp(A.core[0], A.outer[0], t), hi = lerp(A.core[1], A.outer[1], t);
      const q = p + dir * (lo + (hi - lo) * streamOf(seed, 'arterials', `${axis}:${dir}:${i}`)());
      if ((dir < 0 ? q - a : b - q) < FRINGE * lo) break;
      out.push({ at: r3(q) }); p = q;
    }
  }
  return out.sort((p, q) => p.at - q.at);
}

/** An arterial's profile along the streets' ground, over the land: its ends' heights and its steepest grade. */
function profileOf(S, axis, at, lo, hi) {
  const zs = [];
  for (let t = lo; t < hi; t += PROFILE_STEP) zs.push(axis === 'ns' ? S(at, t) : S(t, at));
  zs.push(axis === 'ns' ? S(at, hi) : S(hi, at));
  let grade = 0;
  for (let k = 1; k < zs.length; k++) grade = Math.max(grade, Math.abs(zs[k] - zs[k - 1]) / PROFILE_STEP);
  return { ends: [r3(zs[0]), r3(zs[zs.length - 1])], grade: r3(grade) };
}

// ── the design ──────────────────────────────────────────────────────────────────────────────────────────────
export function designGeocity(spec = {}, { seed = 1, field = null } = {}) {
  const T = readGeocity(spec), M = T.metro, G = T.grammar, [W, D] = M.extent;

  // 1 the land inside its water; the water's bands (south and north the whole width, west and east between them)
  const wd = (s) => (M.water.sides.includes(s) ? M.water.depth : 0);
  const land = [wd('w'), wd('s'), W - wd('e'), D - wd('n')];
  const water = [
    ...(wd('s') ? [{ side: 's', rect: [0, 0, W, land[1]] }] : []),
    ...(wd('n') ? [{ side: 'n', rect: [0, land[3], W, D] }] : []),
    ...(wd('w') ? [{ side: 'w', rect: [0, land[1], land[0], land[3]] }] : []),
    ...(wd('e') ? [{ side: 'e', rect: [land[2], land[1], W, land[3]] }] : []),
  ];
  let L = geocityLand(T, land, seed, field);

  // 2 the arterials, in the grammar's major section (its carriageway, a walk each side)
  const sec = G.street.major, half = r3(sec.road / 2 + sec.walk), section = { road: sec.road, walk: sec.walk, half, row: r3(2 * half) };
  const clampSeat = (lo, hi, u) => Math.max(lo + half + M.arterials.core[0] * 0.5, Math.min(hi - half - M.arterials.core[0] * 0.5, lo + u * (hi - lo)));
  const seat = [r3(clampSeat(land[0], land[2], M.core[0])), r3(clampSeat(land[1], land[3], M.core[1]))];
  const xs = linesOf(land[0], land[2], seat[0], M.arterials, seed, 'ns'), ys = linesOf(land[1], land[3], seat[1], M.arterials, seed, 'ew');
  const lines = [
    ...xs.map((l, k) => ({ id: `ns-${k}`, axis: 'ns', at: l.at, rank: l.spine ? 'spine' : 'arterial', rect: [r3(l.at - half), land[1], r3(l.at + half), land[3]], ...profileOf(L.S, 'ns', l.at, land[1], land[3]) })),
    ...ys.map((l, j) => ({ id: `ew-${j}`, axis: 'ew', at: l.at, rank: l.spine ? 'spine' : 'arterial', rect: [land[0], r3(l.at - half), land[2], r3(l.at + half)], ...profileOf(L.S, 'ew', l.at, land[0], land[2]) })),
  ];
  // each arterial's cross-section (roads.js): its kind (one-way, a spacer, streetcars), its bands and its tracks, its
  // right-of-way its own road and the grammar's walks
  const kinds = roadKinds(lines, M, seed, seat);
  // (a city asked for a subway runs streetcars on its two-way spines: one crosses the line over it)
  if (T.subway) for (const l of lines) if (l.rank === 'spine' && !kinds[l.id].oneway) kinds[l.id].streetcar = true;
  for (const l of lines) {
    const lay = layoutOf(kinds[l.id], l.axis, M.roads, G.traffic), h = r3(lay.road / 2 + sec.walk);
    Object.assign(l, { kind: kinds[l.id], road: lay.road, half: h, bands: lay.bands, tracks: lay.tracks, rect: l.axis === 'ns' ? [r3(l.at - h), land[1], r3(l.at + h), land[3]] : [land[0], r3(l.at - h), land[2], r3(l.at + h)] });
  }
  // (an arterial that carries a highway, highways.js: laid to its corridor, the deck's half and its clearance each side,
  // so no block is cut under or against the deck; the right-of-way's walks wide under it)
  for (const p of highwayPlan(M, { lines, water, seat, frame: { W, D } })) {
    // (a district with a dock, its highways driven: room each side for a ramp, highways.js RAMP)
    const l = lines.find((x) => x.id === p.along), c = r3(corridorHalf(M.highways.lanes) + (T.dock || T.ramps ? RAMP.room : 0));
    if (!l || l.half >= c) continue;
    Object.assign(l, { half: c, rect: l.axis === 'ns' ? [r3(l.at - c), land[1], r3(l.at + c), land[3]] : [land[0], r3(l.at - c), land[2], r3(l.at + c)] });
  }
  const widest = Math.max(...lines.map((l) => l.half));
  section.half = widest; section.road = r3(Math.max(...lines.map((l) => l.road))); section.row = r3(2 * widest);
  const NS = lines.filter((l) => l.axis === 'ns'), EW = lines.filter((l) => l.axis === 'ew');
  // (THE STREETS' PROFILE, `profile`, geotown/profile.js: the arterials laid as a hill town lays them, their crossings
  // level, each block between them graded on one ramp, the land's edges kept on its ground (the shore where it falls to
  // the water); an arterial the slope names climbing at its grade. Its profiles read again on the ground they make)
  // (an arterial that climbs lifts the land under it and its blocks to its climb, eased out to its neighbours)
  const lift = T.slope ? climbLift(T.slope.streets, { x: [{ id: 'edge-w', at: land[0] }, ...NS, { id: 'edge-e', at: land[2] }], y: [{ id: 'edge-s', at: land[1] }, ...EW, { id: 'edge-n', at: land[3] }] }) : null;
  if (lift) { const L0 = L; L = { ...L0, N: (x, y) => L0.N(x, y) + lift(x, y, L0.N), S: (x, y) => L0.S(x, y) + lift(x, y, L0.S) }; }
  let S = L.S, PFA = null;
  if (T.profile) {
    const edge = { half: 0 };
    PFA = profileStreets({ S: L.S, X: [land[0], ...NS.map((l) => l.at), land[2]], Y: [land[1], ...EW.map((l) => l.at), land[3]], SX: [edge, ...NS, edge], SY: [edge, ...EW, edge], frame: { W, D } },
      { ...T.profile, keep: true, ids: { x: ['edge-w', ...NS.map((l) => l.id), 'edge-e'], y: ['edge-s', ...EW.map((l) => l.id), 'edge-n'] }, ...(T.slope ? { climb: T.slope.streets } : {}) });
    S = PFA.S;
    for (const l of lines) Object.assign(l, l.axis === 'ns' ? profileOf(S, 'ns', l.at, land[1], land[3]) : profileOf(S, 'ew', l.at, land[0], land[2]));
  }
  const crossings = NS.flatMap((a) => EW.map((b) => ({ id: `${a.id}×${b.id}`, at: [a.at, b.at], z: r3(S(a.at, b.at)), ranks: [a.rank, b.rank], seat: a.rank === 'spine' && b.rank === 'spine' })));

  // 3 the regions: the cells between the arterials (or the land's edge), inside their rights-of-way
  const bx = [land[0], ...NS.map((l) => l.at), land[2]], by = [land[1], ...EW.map((l) => l.at), land[3]];
  const sideOf = (lineAt, edge) => (lineAt ? { kind: 'arterial', street: lineAt.id, rank: lineAt.rank } : { kind: M.water.sides.includes(edge) ? 'water' : 'beyond' });
  const regions = [];
  for (let j = 0; j + 1 < by.length; j++) for (let i = 0; i + 1 < bx.length; i++) {
    const w = NS[i - 1], e = NS[i], s = EW[j - 1], n = EW[j];
    const rect = [r3(bx[i] + (w ? w.half : 0)), r3(by[j] + (s ? s.half : 0)), r3(bx[i + 1] - (e ? e.half : 0)), r3(by[j + 1] - (n ? n.half : 0))];
    const mid = [(rect[0] + rect[2]) / 2, (rect[1] + rect[3]) / 2], dist = r3(Math.hypot(mid[0] - seat[0], mid[1] - seat[1]));
    const sides = { n: sideOf(n, 'n'), e: sideOf(e, 'e'), s: sideOf(s, 's'), w: sideOf(w, 'w') };
    // the four round the seat are the core whatever their size; the rest by their middles' distance
    const atSeat = [w, e].some((l) => l?.rank === 'spine') && [s, n].some((l) => l?.rank === 'spine');
    const ring = atSeat || dist <= M.rings.core ? 'core' : dist <= M.rings.frame ? 'frame' : 'outskirts';
    // a port: an arterial side, its run along the region, the streets' ground at the run's two ends
    const ports = Object.entries(sides).filter(([, v]) => v.kind === 'arterial').map(([side, v]) => {
      const run = side === 'n' || side === 's' ? [[rect[0], side === 's' ? by[j] : by[j + 1]], [rect[2], side === 's' ? by[j] : by[j + 1]]] : [[side === 'w' ? bx[i] : bx[i + 1], rect[1]], [side === 'w' ? bx[i] : bx[i + 1], rect[3]]];
      return { side, street: v.street, rank: v.rank, run: run.map((p) => p.map(r3)), ends: run.map(([x, y]) => r3(S(x, y))) };
    });
    regions.push({ id: `${columnName(i)}${j + 1}`, i, j, rect, area: r3(area(rect)), mid: mid.map(r3), dist, ring, sides, ports,
      beyond: Object.entries(sides).filter(([, v]) => v.kind === 'beyond').map(([k]) => k), waterfront: Object.values(sides).some((v) => v.kind === 'water'),
      height: r3(S(mid[0], mid[1])), park: false, green: 0 });
  }

  // 4 the green: the city park(s) reserved whole, a frame neighbourhood clear of the map's edge first (else an
  // outskirts one), by dice; the rest of the share given out as quotas by area times the ring's weight
  const landArea = area(land), budget = r3(M.green.share * landArea);
  const interior = (r) => !r.waterfront && !r.beyond.length;
  for (const ring of ['frame', 'outskirts']) {
    const pool = regions.filter((r) => r.ring === ring && interior(r) && !r.park);
    const R = streamOf(seed, 'green', `parks:${ring}`);
    while (pool.length && regions.filter((r) => r.park).length < M.green.parks) pool.splice(Math.floor(R() * pool.length), 1)[0].park = true;
  }
  const reserved = regions.filter((r) => r.park).reduce((s, r) => s + r.area, 0);
  const rest = regions.filter((r) => !r.park), weigh = (r) => r.area * M.green.weights[r.ring], total = rest.reduce((s, r) => s + weigh(r), 0);
  for (const r of regions) r.green = r.park ? r.area : total > 0 ? r3(Math.max(0, budget - reserved) * weigh(r) / total) : 0;

  // 5 the region graph: an edge across every arterial run two neighbourhoods share, its portal the run's middle
  const at = new Map(regions.map((r) => [`${r.i}:${r.j}`, r]));
  const edges = [];
  for (const r of regions) {
    const e = at.get(`${r.i + 1}:${r.j}`), n = at.get(`${r.i}:${r.j + 1}`);
    if (e) { const x = NS[r.i].at, y = r3((r.rect[1] + r.rect[3]) / 2); edges.push({ id: `${r.id}~${e.id}`, a: r.id, b: e.id, street: NS[r.i].id, rank: NS[r.i].rank, portal: [x, y], z: r3(S(x, y)) }); }
    if (n) { const y = EW[r.j].at, x = r3((r.rect[0] + r.rect[2]) / 2); edges.push({ id: `${r.id}~${n.id}`, a: r.id, b: n.id, street: EW[r.j].id, rank: EW[r.j].rank, portal: [x, y], z: r3(S(x, y)) }); }
  }
  const graph = { nodes: regions.map((r) => r.id), edges, beyond: regions.filter((r) => r.beyond.length).map((r) => r.id) };

  // 6 the heights, 7 the parks: each neighbourhood the ring it builds as, its storeys, its frontages' and its own park
  const dd = { seed, metro: M, seat, section, lines, regions };
  const Hs = heightsOf(dd);
  for (const r of regions) Object.assign(r, Hs.regions[r.id]);
  const parks = parksOf(dd);
  for (const r of regions) if (parks[r.id]) r.parkRect = parks[r.id];

  // 8 the geotowns it composes (towns.js): a neighbourhood laid by the geotown on the metro's land, its own park the
  // town's; then the blocks inside every other neighbourhood, the park fitted to its streets
  const towns = townsOf({ seed, regions, metro: M }, T, L.N, S);
  for (const r of regions) if (towns[r.id]) { r.geotown = towns[r.id]; delete r.parkRect; }
  // (its INDUSTRY: a share of its outskirts' neighbourhoods, the land's edge's and the shore's first, far from the seat,
  // each one after the first drawn toward those already given; their blocks the industrial segments, blocks.js)
  for (const id of industryOf(regions, M, seed)) { const r = regions.find((x) => x.id === id); r.industrial = true; delete r.parkRect; }
  const Bs = blocksOf({ seed, metro: M, grammar: G, spec: T, regions, seat, heights: { storeysAt: Hs.storeysAt } });
  // (its LANDMARKS, the metro's `landmarks`, in the order named: each of the library's on the core square nearest the seat
  // that seats it largest; one no square holds at its real size given a site of its own in the core neighbourhood nearest
  // the seat that does, its streets laid round it as round a park; the square kept, its kiosk and planting its landmark's)
  const landmarks = [];
  for (const id of M.landmarks ?? []) {
    const fit = (q) => landmarkMass(id, { x0: q[0], y0: q[1], x1: q[2], y1: q[3] }).scale;
    const near = (q) => Math.hypot((q[0] + q[2]) / 2 - seat[0], (q[1] + q[3]) / 2 - seat[1]);
    const core = regions.filter((r) => r.ring === 'core' && !r.park && !r.geotown && !r.industrial);
    const free = core.flatMap((r) => Bs[r.id].blocks).filter((b) => b.kind === 'square' && !b.landmark);
    let at = free.sort((p, q) => fit(q.rect) - fit(p.rect) || near(p.rect) - near(q.rect))[0];
    if (!at || fit(at.rect) < 1) {
      const r = core.filter((x) => !x.parkRect && !x.landmark).sort((p, q) => fit(q.rect) - fit(p.rect) || near(p.rect) - near(q.rect))[0];
      if (r && (!at || fit(r.rect) > fit(at.rect))) {
        r.landmark = { id, rect: siteOf(id, r.rect) };
        Bs[r.id] = blocksOf({ seed, metro: M, grammar: G, spec: T, regions: [r], seat, heights: { storeysAt: Hs.storeysAt } })[r.id];
        at = Bs[r.id].blocks.find((b) => b.landmark === id);
      }
    }
    if (!at) continue;
    at.landmark = id;
    landmarks.push({ id, block: at.id, scale: fit(at.rect) });
  }
  // (profiled: inside each neighbourhood its collectors and locals laid the same, its edges kept on its arterials'
  // ground; the metro's streets' ground its neighbourhood's where one is profiled, its arterials' elsewhere)
  const inner = {};
  if (PFA) {
    for (const r of regions) {
      const st = Bs[r.id]?.streets ?? [], xs = st.filter((q) => q.axis === 'ns'), ys = st.filter((q) => q.axis === 'ew'), e = { half: 0 };
      if (!xs.length && !ys.length) continue;
      inner[r.id] = profileStreets({ S, X: [r.rect[0], ...xs.map((q) => q.at), r.rect[2]], Y: [r.rect[1], ...ys.map((q) => q.at), r.rect[3]], SX: [e, ...xs.map((q) => ({ half: q.w / 2 })), e], SY: [e, ...ys.map((q) => ({ half: q.w / 2 })), e], frame: {} },
        { ...T.profile, keep: true, ids: { x: [`${r.id}:w`, ...xs.map((q) => q.id), `${r.id}:e`], y: [`${r.id}:s`, ...ys.map((q) => q.id), `${r.id}:n`] } });
    }
    const Sa = S, cellOf = (Ls, v) => { let i = 0; while (i + 2 < Ls.length && v > Ls[i + 1]) i++; return i; }, byCell = new Map(regions.map((r) => [`${r.i}:${r.j}`, r]));
    S = (x, y) => { const r = byCell.get(`${cellOf(bx, x)}:${cellOf(by, y)}`), Pn = r && inner[r.id]; return Pn && x >= r.rect[0] && x <= r.rect[2] && y >= r.rect[1] && y <= r.rect[3] ? Pn.S(x, y) : Sa(x, y); };
  }
  // (and the blocks given to the geotown: each one of its block segments, its ground the town block's)
  const blockTowns = blockTownsOf({ seed, regions: regions.map((r) => ({ ...r, blocks: Bs[r.id].blocks })), metro: M }, T, L.N, S);
  for (const r of regions) {
    const B = Bs[r.id];
    if (!B.blocks.some((b) => blockTowns[b.id])) continue;
    B.blocks = B.blocks.map((b) => (blockTowns[b.id] ? { ...b, kind: 'geotown', geotown: blockTowns[b.id], surfaces: blockTowns[b.id].surfaces } : b));
    B.ledger.surfaces = {};
    for (const b of B.blocks) for (const [k, v] of Object.entries(b.surfaces)) B.ledger.surfaces[k] = r3((B.ledger.surfaces[k] ?? 0) + v);
  }
  for (const r of regions) {
    const b = Bs[r.id];
    Object.assign(r, { streets: b.streets, blocks: b.blocks, ledger: b.ledger, ...(b.alleys ? { alleys: b.alleys } : {}) });
    if (r.parkRect && b.park) r.parkRect = { ...r.parkRect, rect: b.park, area: r3(area(b.park)) };
    r.soft = r3(Object.entries(b.ledger.surfaces).filter(([k]) => isSoft(k)).reduce((s, [, v]) => s + v, 0));
  }

  // (its YARDS, fleets.js: each parking block a role's (a car park, a bus depot, a works yard, an emergency station), a
  // vacant block by a neighbourhood's sites its contractor's, by the metro's own dice)
  const yards = assignYards(regions, seed);

  // 9 the ledger: every square metre of the frame once (a crossing counted on one arterial)
  const waterArea = water.reduce((s, w) => s + area(w.rect), 0);
  const rowArea = NS.reduce((a, l) => a + 2 * l.half * (land[3] - land[1]), 0) + EW.reduce((a, l) => a + 2 * l.half * (land[2] - land[0]), 0) - NS.reduce((a, p) => a + EW.reduce((b, q) => b + 4 * p.half * q.half, 0), 0);
  const byRing = Object.fromEntries(['core', 'frame', 'outskirts'].map((k) => [k, r3(regions.filter((r) => r.ring === k && !r.park).reduce((s, r) => s + r.area, 0))]));
  const ledger = { total: W * D, land: r3(landArea), water: r3(waterArea), arterials: r3(rowArea), parks: r3(reserved), neighbourhoods: r3(regions.filter((r) => !r.park).reduce((s, r) => s + r.area, 0)), rings: byRing,
    green: { budget, reserved: r3(reserved), quotas: r3(rest.reduce((s, r) => s + r.green, 0)), placed: r3(regions.reduce((s, r) => s + (r.parkRect?.area ?? 0), 0)), soft: r3(regions.reduce((s, r) => s + r.soft, 0)) } };
  ledger.surfaces = {};
  for (const r of regions) for (const [k, v] of Object.entries(r.ledger.surfaces)) ledger.surfaces[k] = r3((ledger.surfaces[k] ?? 0) + v);
  ledger.streets = r3(regions.reduce((s, r) => s + r.ledger.streets, 0));

  const d = { spec: T, seed, metro: M, grammar: G, frame: { W, D }, land: { rect: land, ...L, ...(PFA ? { S } : {}) }, water, seat, section, lines, crossings, regions, graph,
    heights: { reach: Hs.reach, nodes: Hs.nodes, storeysAt: Hs.storeysAt }, ledger, ...(Object.keys(yards).length ? { yards } : {}), ...(landmarks.length ? { landmarks } : {}) };
  // (its streets' profiles: the arterials', each neighbourhood's, and the stairs a stretch past walkable wants)
  if (PFA) d.profile = { arterials: PFA.streets, neighbourhoods: Object.fromEntries(Object.entries(inner).map(([id, Pn]) => [id, Pn.streets])) };
  // (its WATERFRONT, waterfront.js: its shores reclaimed, a boulevard along its main one, its segments out past it)
  const wf = waterfrontOf(d);
  if (wf.length) d.waterfront = wf;
  // (its HIGHWAYS, highways.js: elevated over its arterials and along its shore, joining its far neighbourhoods)
  const hws = highwaysOf(d);
  if (hws.length) d.highways = hws;
  d.laws = geocityLaws(d);
  d.laws.push(...highwayLaws(d, hws), ...waterfrontLaws(d));
  // 10 an evocation: what it centres on and draws at detail, and the metro to scale it is held to
  if (T.evoke !== 'metro') {
    d.evoked = evokedOf(d, T);
    // (a DOCK, `dock`: the main shore's segment before the evocation's middle a working port, its ramps down from the
    // highways; waterfront.js `port`, highways.js rampsOf)
    if (T.dock && d.waterfront) {
      const ER = d.regions.filter((r) => d.evoked.regions?.includes(r.id)), c = ER.length ? [ER.reduce((s, r) => s + (r.rect[0] + r.rect[2]) / 2, 0) / ER.length, ER.reduce((s, r) => s + (r.rect[1] + r.rect[3]) / 2, 0) / ER.length] : d.seat;
      const Wm = d.waterfront.find((w) => w.main), along = Wm && (Wm.side === 's' || Wm.side === 'n') ? c[0] : c[1];
      const g = Wm?.segments.find((x) => along >= x.a0 && along <= x.a1) ?? Wm?.segments.reduce((m, x) => (!m || Math.abs((x.a0 + x.a1) / 2 - along) < Math.abs((m.a0 + m.a1) / 2 - along) ? x : m), null);
      if (g) { g.kind = 'port'; delete g.shore; delete g.piers; }
    }
    // (`ramps: 'diamond'`: each crossing's interchange, its slip roads with it, what would not fit said)
    if (T.ramps === 'diamond' && d.highways) { const X = diamondsOf(d, { dock: !!T.dock }); d.ramps = X.ramps; d.slips = X.slips; d.laws.push(rampsLaw(d, X)); }
    else if (T.dock && d.highways) d.ramps = rampsOf(d);
    const told = ['evoke', 'at', 'along', 'round', 'play', 'under', 'subway'];
    const ref = designGeocity(Object.fromEntries(Object.entries(spec).filter(([k]) => !told.includes(k))), { seed, field });
    d.laws.push(evokesLaw(d, ref));
  }
  return d;
}

/** The neighbourhoods built as industry: `share` of the outskirts' (none a park or a geotown), each scored by its
 *  edge to the country beyond, its shore and its distance from the seat, the dice a little, a neighbour of one given
 *  more. → [id] */
export function industryOf(regions, M, seed) {
  const pool = regions.filter((r) => (r.builds ?? r.ring) === 'outskirts' && !r.park && !r.geotown), n = Math.round((M.industry?.share ?? 0) * pool.length);
  if (n <= 0 || !pool.length) return [];
  const far = Math.max(...pool.map((r) => r.dist)), R = streamOf(seed, 'industry', 'metro'), dice = new Map(pool.map((r) => [r.id, R()])), out = [];
  const score = (r) => (r.beyond.length ? 2 : 0) + (r.waterfront ? 1 : 0) + r.dist / far + 0.6 * dice.get(r.id) + (out.some((id) => { const o = regions.find((x) => x.id === id); return Math.abs(o.i - r.i) + Math.abs(o.j - r.j) === 1; }) ? 1.5 : 0);
  while (out.length < Math.min(n, pool.length)) out.push(pool.filter((r) => !out.includes(r.id)).sort((p, q) => score(q) - score(p) || (p.id < q.id ? -1 : 1))[0].id);
  return out.sort();
}

// a neighbourhood's lived-in fabric, its blocks of homes (an evocation `at` a ring picks the neighbourhood with the most)
const FABRIC = new Set(['houses', 'apartments', 'lowrise', 'garden', 'midrise', 'slab', 'estate', 'village']);
/** What an evocation centres on, the blocks it draws at a building's detail and the neighbourhoods round them it draws
 *  as massing (the rest of the metro is its skyline). */
function evokedOf(d, T) {
  const no = (msg) => { throw new Error(`geocity: ${msg}`); };
  const near = (p) => Math.hypot(p[0] - d.seat[0], p[1] - d.seat[1]), mid = (r) => [(r[0] + r[2]) / 2, (r[1] + r[3]) / 2];
  const built = d.regions.filter((r) => !r.park), byId = new Map(d.regions.map((r) => [r.id, r]));
  // (the rings round it played at a block's scale: one, the eight round it; `round: 2` the twenty-four)
  const K = T.round ?? 1, span = Array.from({ length: 2 * K + 1 }, (_, n) => n - K);
  const round = (rs) => { const keys = new Set(rs.flatMap((r) => span.flatMap((a) => span.map((b) => `${r.i + a}:${r.j + b}`)))); return d.regions.filter((r) => keys.has(`${r.i}:${r.j}`)).map((r) => r.id); };
  const out = { evoke: T.evoke, play: T.play, ...(T.round > 1 ? { round: T.round } : {}) };
  if (T.evoke === 'skyline') return { ...out, blocks: [], regions: [] };
  if (T.evoke === 'neighbourhood') {
    // (`at` a neighbourhood's id, or a RING's word: the neighbourhood that builds as it nearest the seat, none industrial;
    // the core's by default)
    // (the frame's or the outskirts': the one with the most of its ring's lived-in FABRIC, its blocks of homes, nearest
    // the seat among equals; never a strip of shops along an arterial)
    const ring = !T.at ? 'core' : ['core', 'frame', 'outskirts'].includes(T.at) ? T.at : null;
    const fabric = (r) => (ring === 'core' ? 0 : r.blocks.filter((b) => FABRIC.has(b.kind)).length);
    const at = ring ? (built.filter((r) => (r.builds ?? r.ring) === ring && !r.industrial).sort((p, q) => fabric(q) - fabric(p) || near(p.mid) - near(q.mid))[0]?.id ?? no(`at '${ring}': this metro has no neighbourhood that builds as its ${ring}`)) : T.at;
    const r = byId.get(at) ?? no(`at '${at}' is not a neighbourhood (${d.regions.map((x) => x.id).join(', ')})`);
    return { ...out, at, blocks: r.blocks.map((b) => b.id), regions: round([r]) };
  }
  if (T.evoke === 'segment') {
    const lots = built.flatMap((r) => r.blocks.filter((b) => b.kind !== 'park').map((b) => ({ r, b })));
    const pick = T.at ? lots.find((x) => x.b.id === T.at) ?? no(`at '${T.at}' is not a block (a neighbourhood's id, its column and row: 'D3.2.1')`) : lots.filter((x) => x.b.kind === 'tower').sort((p, q) => near(mid(p.b.rect)) - near(mid(q.b.rect)))[0] ?? lots[0];
    return { ...out, at: pick.b.id, blocks: [pick.b.id], regions: round([pick.r]) };
  }
  // a corridor: the arterial from the shore inland by default, its frontage blocks at detail end to end
  const toward = d.metro.fall.toward, axis = toward === 's' || toward === 'n' ? 'ns' : 'ew';
  const along = T.along ?? d.lines.find((l) => l.rank === 'spine' && l.axis === axis).id;
  if (!d.lines.some((l) => l.id === along)) no(`along '${along}' is not an arterial (${d.lines.map((l) => l.id).join(', ')})`);
  const on = built.filter((r) => Object.values(r.sides).some((s) => s.street === along));
  const blocks = on.flatMap((r) => r.blocks.filter((b) => b.kind !== 'park' && Object.values(b.sides).some((s) => s.street === along)).map((b) => b.id));
  return { ...out, along, blocks, regions: on.map((r) => r.id) };
}