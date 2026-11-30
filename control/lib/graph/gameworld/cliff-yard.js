/**
 * THE CLIFF YARD — a fenced compound on a clifftop at night (an infiltration level's `ground: { yard }`): the walled-core
 * dungeon's first outer space over the sea pen, Coral up the cliff stair into its kiosk at the south-west corner and the
 * research wing closing its north side, its door the way on. The barracks stand east, the motor shed west, a generator
 * shed by the cliff, a watchtower in the north-west corner a lookout stands on; floodlight masts make pools on the apron
 * and leave lanes of dark between the buildings; the cliff's edge railed along the south, the sea far below it.
 *
 * Built as the sea pen is, in the facilities' MILITARY construction (stealth-dress.js, the bay kit's tiles): an asphalt
 * apron with a concrete verge, the buildings plated over a kick band under a corrugated crown and roof, their doors framed
 * in the signal paint and lamps over them, their windows lit; a chain-link fence on posts; the tower's steel legs under a
 * cabin; the masts' heads lit. The masts' and the doors' light is baked into every corner over the moon's (the level's:
 * infiltration-level.js), so the apron's pools are where a body is seen.
 *
 *   cliffYard({ night? }) → { faces, colliders, inside(x, y), marks, raised, footless, lamps, ambient, bounds }
 *   CLIFF_YARD    the numbers: the yard's extent, the cliff's drop, the fence's height, each building's box, the tower,
 *                 the masts, the lamps' light
 *   marks         named places its scenes frame and its level lays by: stair-head, apron, barracks, motor-shed,
 *                 tower, wing-door, cliff-edge
 *   raised        { tower }: the height a lookout stands at
 *
 * Level space (+y inland, north; the cliff's edge along y 0; metres). Pure (the kit's tiles registered as the stage
 * registers them).
 */
import { box, panel, r5 } from '../era/geom.js';
import { surf, post } from './stealth-dress.js';

const fz = (o) => Object.freeze(o);
export const CLIFF_YARD = fz({
  x0: -36, x1: 36, y0: 0, y1: 62, drop: 38, fence: 3.2, rail: 1.1, cell: 3,
  // each building's footprint [x0, y0, x1, y1] and height, its door's side and place along it
  buildings: fz({
    wing: fz({ box: [-16, 52, 16, 62], h: 9, door: fz({ side: '-y', at: 0, w: 2.4 }), label: 'research wing' }),
    barracks: fz({ box: [18, 28, 33, 42], h: 4.2, door: fz({ side: '-x', at: 35, w: 1.6 }), label: 'barracks' }),
    shed: fz({ box: [-33, 20, -17, 33], h: 5.5, door: fz({ side: '+x', at: 26.5, w: 4 }), label: 'motor shed' }),
    generator: fz({ box: [22, 6, 30, 12], h: 3, door: fz({ side: '-x', at: 9, w: 1.2 }), label: 'generator shed' }),
  }),
  kiosk: fz({ box: [-31, 2, -26, 7], h: 3 }),
  // the shelf under the cliff's edge, its top `z` under the apron and `w` out from the edge; the rail's GAPS [x0, x1] a
  // body drops through to it or climbs back up at
  shelf: fz({ z: -2, w: 1.6, edge: 1.5, gaps: fz([fz([-24, -22]), fz([26, 28])]) }),
  tower: fz({ at: fz([-30, 48]), w: 3, h: 4.5, cabin: 2.2 }),
  masts: fz([fz({ at: [-6, 24], h: 9 }), fz({ at: [10, 44], h: 9 }), fz({ at: [14, 16], h: 9 })]),
  light: fz({ flood: fz({ color: '#e6ecf8', intensity: 2.2, radius: 24 }), door: fz({ color: '#ffb066', intensity: 1.4, radius: 9 }), ambient: fz([0.17, 0.19, 0.25]) }),
  glow: fz({ lamp: '#ffe9c4', flood: '#f4f7ff', window: '#c9a45a' }),
  sea: '#08131c',
  // THE BACKDROP: what stands round the yard, seen and never walked. The island's granite rising inland to the plateau the
  // fortress stands on; its headlands east and west, pines in their hollows; the fortress's great block, its tower, its
  // radar dome and its comms mast with the red lights a mast wears at night
  far: fz({
    x: 170, ridge: fz([fz([62, 0]), fz([95, 9]), fz([140, 27]), fz([240, 31])]), headland: fz([fz([36, 1.5]), fz([90, 7]), fz([170, 12])]),
    block: fz({ box: fz([-55, 150, 40, 192]), z: 27, h: 26 }), tower: fz({ box: fz([50, 158, 64, 172]), z: 27, h: 52 }),
    dome: fz({ at: fz([-88, 172]), z: 29, r: 8 }), mast: fz({ at: fz([18, 205]), z: 30, h: 74, lights: fz([0.45, 0.72, 1]) }),
    pines: 150, seed: 11, pine: '#0c1714', red: '#ff3a2a', windows: '#d8b06a',
    flood: fz({ color: '#dde6f6', intensity: 2.4, radius: 40 }),
  }),
});
const r2 = (v) => Math.round(v * 100) / 100 + 0;
const X = [1, 0, 0], Y = [0, 1, 0], Z = [0, 0, 1];
const glowQuad = (corners, fill, group) => ({ corners: corners.map((p) => p.map(r5)), fill, group, doubleSided: true });

/** The cliff yard (see the header). */
export function cliffYard({ night = true } = {}) {
  const K = CLIFF_YARD, L = K.light, faces = [], colliders = [], lamps = [], cell = K.cell;
  void night;
  // THE APRON: asphalt inside a concrete verge, the cliff's edge railed; the cliff's face down to the sea, the sea
  const asphalt = surf('asphalt', 'yard:apron'), verge = surf('concrete', 'yard:verge', { tint: [0.85, 0.85, 0.88] });
  panel(faces, [K.x0 + 3, K.y0 + 3, 0], X, K.x1 - K.x0 - 6, Y, K.y1 - K.y0 - 3, [0, 0, 1], asphalt, cell);
  for (const [x0, y0, x1, y1] of [[K.x0, K.y0, K.x1, K.y0 + 3], [K.x0, K.y0 + 3, K.x0 + 3, K.y1], [K.x1 - 3, K.y0 + 3, K.x1, K.y1]]) panel(faces, [x0, y0, 0], X, x1 - x0, Y, y1 - y0, [0, 0, 1], verge, cell);
  const rock = surf('rock', 'yard:cliff', { tint: [0.7, 0.72, 0.76] });
  panel(faces, [-K.far.x, K.y0, -K.drop], X, 2 * K.far.x, Z, K.drop, [0, -1, 0], rock, 8);
  faces.push({ corners: [[-1500, -1500, -K.drop], [1500, -1500, -K.drop], [1500, K.y0 - 0.5, -K.drop], [-1500, K.y0 - 0.5, -K.drop]], fill: K.sea, group: 'yard:sea', doubleSided: true });
  const paint = surf('paint', 'yard:rail');
  // (the rail in runs between its GAPS, where a body drops to the shelf below the edge or climbs back up from it; each
  // run's collider out over the drop, deeper than a vault crosses: the free run never carries a body over the edge)
  const SH = K.shelf, runsX = [];
  let rx = K.x0;
  for (const [g0, g1] of SH.gaps) { runsX.push([rx, g0]); rx = g1; }
  runsX.push([rx, K.x1]);
  for (const [a, b] of runsX) {
    for (let x = a; x <= b + 1e-6; x += 2) box(faces, [x - 0.04, K.y0 + 0.1, 0], [x + 0.04, K.y0 + 0.18, K.rail], paint, 2, ['-z']);
    for (const z of [0.55, K.rail - 0.05]) box(faces, [a, K.y0 + 0.08, z], [b, K.y0 + 0.2, z + 0.05], paint, 4);
    // (out over the shelf, its floor at the apron's: a body on the shelf walks under it; a run never vaults it)
    colliders.push({ min: [a, r2(K.y0 - SH.w - 0.2), 0], max: [b, K.y0 + 0.2, K.rail], hold: false, of: 'yard:rail' });
  }
  // THE SHELF under the edge: a ledge of rock a body walks unseen beneath the apron, the length of the yard; its outer
  // lip a collider deeper than a vault crosses, so the sea is never a way down; a body climbs back up at a gap (the edge
  // within its reach, free-run.js climb 2.2)
  const shelf = surf('rock', 'yard:shelf', { tint: [0.72, 0.74, 0.78], variant: 1 });
  panel(faces, [K.x0, K.y0 - SH.w, SH.z], X, K.x1 - K.x0, Y, SH.w, [0, 0, 1], shelf, 2);
  panel(faces, [K.x0, K.y0 - SH.w, SH.z - 0.8], X, K.x1 - K.x0, Z, 0.8, [0, -1, 0], shelf, 2);
  box(faces, [K.x0, K.y0 - SH.w - 0.35, SH.z], [K.x1, K.y0 - SH.w, SH.z + 0.45], { ...shelf, group: 'yard:shelf-lip' }, 2);
  colliders.push({ min: [K.x0, K.y0 - SH.w - 2.5, SH.z], max: [K.x1, K.y0 - SH.w, SH.z + 1.1], hold: false, of: 'yard:shelf-lip' });
  // (THE CLIFF ITSELF, solid under the edge: a body on the shelf walks into rock, never under the yard, and climbs its
  // edge where the rail leaves a gap. A strip, not the yard's whole footprint: the free run reads what stands on and
  // against a thing as one with it (free-run.js ahead), so a block under the yard would make every building in line
  // part of the edge, and the edge too tall to climb)
  colliders.push({ min: [K.x0, K.y0, -K.drop], max: [K.x1, r2(K.y0 + SH.edge), 0], of: 'yard:cliff' });
  for (const x of [K.x0, K.x1]) colliders.push({ min: [x - (x < 0 ? 1 : 0), K.y0 - SH.w - 0.5, SH.z], max: [x + (x > 0 ? 1 : 0), K.y0, 0], hold: false, of: 'yard:shelf-end' });
  // THE FENCE: chain-link on posts round the west, the north (either side of the wing) and the east
  const mesh = surf('infill', 'yard:fence', { tint: [0.7, 0.72, 0.74] }), fpost = surf('column', 'yard:fence');
  const W = K.buildings.wing.box;
  const runs = [[K.x0, K.y0, K.x0, K.y1], [K.x0, K.y1, W[0], K.y1], [W[2], K.y1, K.x1, K.y1], [K.x1, K.y1, K.x1, K.y0]];
  for (const [x0, y0, x1, y1] of runs) {
    const len = Math.hypot(x1 - x0, y1 - y0), A = [(x1 - x0) / len, (y1 - y0) / len, 0], n = [A[1], -A[0], 0];
    panel(faces, [x0, y0, 0.05], A, len, Z, K.fence, n, mesh, 4);
    for (let s = 0; s <= len + 1e-6; s += 3) { const x = x0 + A[0] * s, y = y0 + A[1] * s; box(faces, [x - 0.05, y - 0.05, 0], [x + 0.05, y + 0.05, K.fence + 0.2], fpost, 2, ['-z']); }
    colliders.push({ min: [r2(Math.min(x0, x1) - 0.6), r2(Math.min(y0, y1) - 0.6), 0], max: [r2(Math.max(x0, x1) + 0.6), r2(Math.max(y0, y1) + 0.6), K.fence], hold: false, of: 'yard:fence' });
  }
  // THE BUILDINGS: plated over a kick band, a corrugated crown and roof; a door framed in the signal paint, a lamp over
  // it; a run of lit windows on the long sides
  const base = surf('base', 'yard:building'), wall = surf('wall', 'yard:building'), crown = surf('crown', 'yard:building'), roof = surf('ceiling', 'yard:roof', { tint: [0.8, 0.8, 0.82] });
  const doors = {};
  for (const [id, Bd] of Object.entries({ ...K.buildings, kiosk: { ...K.kiosk, door: { side: '+y', at: -28.5, w: 1.2 } } })) {
    const [x0, y0, x1, y1] = Bd.box, h = Bd.h, g = `yard:${id}`;
    for (const [z0, z1, sf] of [[0, 0.9, base], [0.9, h - 0.6, wall], [h - 0.6, h, crown]]) box(faces, [x0, y0, z0], [x1, y1, z1], { ...sf, group: g }, cell, ['-z', '+z']);
    // (its roof flush with its walls, the collider's top the slab's: a body climbing its face comes up over the edge, no
    // eave over its head to stop it; it stands on the slab it climbed to)
    box(faces, [x0, y0, h], [x1, y1, h + 0.2], { ...roof, group: g }, cell, ['-z']);
    colliders.push({ min: [x0, y0, 0], max: [x1, y1, r2(h + 0.2)], of: g });
    // (its door: on its side, at its place along it; the frame proud of the wall, the leaf dark, a lamp over it)
    const D = Bd.door, out = D.side === '-y' ? [0, -1] : D.side === '+y' ? [0, 1] : D.side === '-x' ? [-1, 0] : [1, 0];
    const wx = D.side === '-x' ? x0 : D.side === '+x' ? x1 : D.at, wy = D.side === '-y' ? y0 : D.side === '+y' ? y1 : D.at, along = out[0] === 0 ? [1, 0] : [0, 1], dh = Math.min(h - 0.8, D.w > 3 ? 4 : 2.4);
    const at = (u, o, z) => [wx + along[0] * u + out[0] * o, wy + along[1] * u + out[1] * o, z];
    const bx = (u0, u1, o0, o1, z0, z1, sf) => { const a = at(u0, o0, z0), b = at(u1, o1, z1); box(faces, [Math.min(a[0], b[0]), Math.min(a[1], b[1]), z0], [Math.max(a[0], b[0]), Math.max(a[1], b[1]), z1], sf, 2); };
    const P = { ...paint, group: g };
    bx(-D.w / 2 - 0.3, -D.w / 2, 0, 0.25, 0, dh + 0.3, P); bx(D.w / 2, D.w / 2 + 0.3, 0, 0.25, 0, dh + 0.3, P); bx(-D.w / 2 - 0.3, D.w / 2 + 0.3, 0, 0.25, dh, dh + 0.3, P);
    bx(-D.w / 2, D.w / 2, 0, 0.06, 0, dh, surf('wall', g, { variant: 1, tint: [0.55, 0.57, 0.6] }));
    const lp = at(0, 0.3, dh + 0.7);
    bx(-0.3, 0.3, 0, 0.35, dh + 0.6, dh + 0.85, surf('trim', g));
    faces.push(glowQuad([at(-0.26, 0.32, dh + 0.6), at(0.26, 0.32, dh + 0.6), at(0.26, 0.05, dh + 0.6), at(-0.26, 0.05, dh + 0.6)], K.glow.lamp, g));
    lamps.push({ at: [r2(lp[0]), r2(lp[1]), r2(dh + 0.4)], color: L.door.color, intensity: L.door.intensity, radius: L.door.radius });
    doors[id] = [r2(at(0, 1.4, 0)[0]), r2(at(0, 1.4, 0)[1])];
    // (lit windows on the long sides, a few, never over a door: the night's lived-in light)
    if (id === 'kiosk') continue;
    const long = x1 - x0 >= y1 - y0, n = Math.floor((long ? x1 - x0 : y1 - y0) / 4);
    for (let i = 1; i < n; i += 2) for (const sd of [-1, 1]) {
      const u = (long ? x0 : y0) + i * 4, zb = Math.min(1.4, h - 2.2), zt = Math.min(zb + 1, h - 1);
      if (long) { const y = sd < 0 ? y0 - 0.02 : y1 + 0.02; faces.push(glowQuad([[u - 0.6, y, zb], [u + 0.6, y, zb], [u + 0.6, y, zt], [u - 0.6, y, zt]], K.glow.window, g)); }
      else { const x = sd < 0 ? x0 - 0.02 : x1 + 0.02; faces.push(glowQuad([[x, u - 0.6, zb], [x, u + 0.6, zb], [x, u + 0.6, zt], [x, u - 0.6, zt]], K.glow.window, g)); }
    }
  }
  // THE WATCHTOWER: steel legs under a cabin, railed; a lookout on its deck
  const T = K.tower, [tx, ty] = T.at, col = surf('column', 'yard:tower'), grate = surf('grate', 'yard:tower');
  for (const sx of [-1, 1]) for (const sy of [-1, 1]) box(faces, [tx + sx * (T.w / 2 - 0.12) - 0.12, ty + sy * (T.w / 2 - 0.12) - 0.12, 0], [tx + sx * (T.w / 2 - 0.12) + 0.12, ty + sy * (T.w / 2 - 0.12) + 0.12, T.h + T.cabin], col, 2, ['-z']);
  box(faces, [tx - T.w / 2, ty - T.w / 2, T.h - 0.15], [tx + T.w / 2, ty + T.w / 2, T.h], grate, 2);
  for (const [x0, y0, x1, y1] of [[tx - T.w / 2, ty - T.w / 2, tx + T.w / 2, ty - T.w / 2 + 0.06], [tx - T.w / 2, ty + T.w / 2 - 0.06, tx + T.w / 2, ty + T.w / 2], [tx - T.w / 2, ty - T.w / 2, tx - T.w / 2 + 0.06, ty + T.w / 2], [tx + T.w / 2 - 0.06, ty - T.w / 2, tx + T.w / 2, ty + T.w / 2]]) box(faces, [x0, y0, T.h], [x1, y1, T.h + 1], { ...wall, group: 'yard:tower' }, 2);
  box(faces, [tx - T.w / 2 - 0.3, ty - T.w / 2 - 0.3, T.h + T.cabin], [tx + T.w / 2 + 0.3, ty + T.w / 2 + 0.3, T.h + T.cabin + 0.2], { ...roof, group: 'yard:tower' }, 2);
  colliders.push({ min: [tx - T.w / 2, ty - T.w / 2, 0], max: [tx + T.w / 2, ty + T.w / 2, T.h], of: 'yard:tower' });
  // THE MASTS: a pole, a head of lamps, its light a pool on the apron
  for (const [i, M] of K.masts.entries()) {
    const [mx, my] = M.at;
    post(faces, mx, my, 0.14, 0, M.h, surf('column', 'yard:mast'));
    box(faces, [mx - 0.6, my - 0.25, M.h], [mx + 0.6, my + 0.25, M.h + 0.5], surf('trim', 'yard:floodhead'), 2);
    faces.push(glowQuad([[mx - 0.55, my - 0.2, M.h - 0.01], [mx + 0.55, my - 0.2, M.h - 0.01], [mx + 0.55, my + 0.2, M.h - 0.01], [mx - 0.55, my + 0.2, M.h - 0.01]], K.glow.flood, 'yard:floodhead'));
    lamps.push({ at: [mx, my, M.h - 0.5], color: L.flood.color, intensity: L.flood.intensity, radius: L.flood.radius });
    colliders.push({ min: [mx - 0.2, my - 0.2, 0], max: [mx + 0.2, my + 0.2, M.h], of: `yard:mast-${i}` });
  }
  backdrop(faces, lamps, K);
  // WHERE A BODY WALKS: inside the fence and the rail, off every building's footprint
  const solid = colliders.filter((c) => !/fence|rail|cliff|shelf/.test(c.of));
  const onShelf = (x, y) => x > K.x0 + 0.6 && x < K.x1 - 0.6 && y < K.y0 - 0.3 && y > K.y0 - K.shelf.w + 0.3;
  const inside = (x, y) => onShelf(x, y) || (x > K.x0 + 0.6 && x < K.x1 - 0.6 && y > K.y0 + 0.4 && y < K.y1 - 0.6 && !solid.some((c) => x > c.min[0] - 0.3 && x < c.max[0] + 0.3 && y > c.min[1] - 0.3 && y < c.max[1] + 0.3));
  const B = K.buildings;
  return {
    faces, colliders, inside, lamps, ambient: L.ambient.slice(), footless: ['yard:floodhead', 'yard:sea', 'yard:far:'],
    marks: { 'stair-head': [-28.5, 8.6, 1.4], apron: [0, 28, 1.5], barracks: [doors.barracks[0], doors.barracks[1], 1.6], 'motor-shed': [doors.shed[0], doors.shed[1], 1.6], tower: [tx, ty, r2(T.h + 1.6)], 'wing-door': [doors.wing[0], doors.wing[1], 1.4], 'cliff-edge': [0, 1.5, 1.2], 'cliff-shelf': [-23, r2(K.y0 - K.shelf.w / 2), r2(K.shelf.z + 1.4)], 'shelf-climb': [27, r2(K.y0 - K.shelf.w / 2), r2(K.shelf.z + 1.4)], 'east-lane': [34.2, 35, 1.4] },
    doors, raised: { tower: T.h }, bounds: { x0: K.x0, x1: K.x1, y0: K.y0, y1: K.y1, wing: B.wing.box },
  };
}

// a pine: a dark cone of a few sides on a short trunk, seen from afar (flat, unbaked: a silhouette against the sky)
function pine(faces, x, y, z, h, r, fill) {
  const n = 6, top = [x, y, z + h];
  for (let i = 0; i < n; i++) {
    const a0 = (2 * Math.PI * i) / n, a1 = (2 * Math.PI * (i + 1)) / n, b = z + h * 0.18;
    faces.push({ corners: [[x + r * Math.cos(a0), y + r * Math.sin(a0), b], [x + r * Math.cos(a1), y + r * Math.sin(a1), b], top, top].map((p) => p.map(r5)), fill, group: 'yard:far:pines' });
  }
}
// a seeded die (mulberry32): the pines' places, the same every read
const dice = (seed) => { let t = seed >>> 0; return () => { t += 0x6d2b79f5; let r = Math.imul(t ^ (t >>> 15), 1 | t); r ^= r + Math.imul(r ^ (r >>> 7), 61 | r); return ((r ^ (r >>> 14)) >>> 0) / 4294967296; }; };
const lerpH = (pts, v) => { if (v <= pts[0][0]) return pts[0][1]; for (let i = 1; i < pts.length; i++) if (v <= pts[i][0]) { const [a, ha] = pts[i - 1], [b, hb] = pts[i]; return ha + ((hb - ha) * (v - a)) / (b - a); } return pts[pts.length - 1][1]; };

/** THE BACKDROP round the yard (see CLIFF_YARD.far): the ridge, the headlands, the fortress, the pines. */
function backdrop(faces, lamps, K) {
  const F = K.far, rock = surf('rock', 'yard:far:land', { tint: [0.6, 0.62, 0.66] }), rockDim = surf('rock', 'yard:far:land', { tint: [0.45, 0.47, 0.5], variant: 1 });
  // (the ridge: strips rising inland behind the wing, across the island)
  for (let i = 1; i < F.ridge.length; i++) {
    const [ya, za] = F.ridge[i - 1], [yb, zb] = F.ridge[i], len = Math.hypot(yb - ya, zb - za), B = [0, (yb - ya) / len, (zb - za) / len], n = [0, -B[2], B[1]];
    panel(faces, [-F.x, ya, za], X, 2 * F.x, B, len, n, i === F.ridge.length - 1 ? rockDim : rock, 10);
  }
  // (the headlands east and west of the fence: rising away from the yard, their cliffs down to the sea)
  for (const sd of [-1, 1]) {
    for (let i = 1; i < F.headland.length; i++) {
      const [xa, za] = F.headland[i - 1], [xb, zb] = F.headland[i], len = Math.hypot(xb - xa, zb - za), A = [sd * (xb - xa) / len, 0, (zb - za) / len], n = [-A[2] * sd, 0, Math.abs(A[0])];
      panel(faces, [sd * xa, K.y0, za], A, len, Y, F.ridge[1][0] - K.y0, n, rock, 10);
      panel(faces, [sd * xa, K.y0, -K.drop], A, len, Z, 0.001, [0, -1, 0], rock, 10);
    }
    panel(faces, [sd * K.x1, K.y0, -K.drop], [sd, 0, 0], F.x - K.x1, Z, K.drop, [0, -1, 0], rock, 10);
    // (the headland's top edge to the sea: its face from its height down)
    for (let i = 1; i < F.headland.length; i++) {
      const [xa, za] = F.headland[i - 1], [xb, zb] = F.headland[i];
      faces.push({ corners: [[sd * xa, K.y0, -K.drop], [sd * xb, K.y0, -K.drop], [sd * xb, K.y0, zb], [sd * xa, K.y0, za]].map((p) => p.map(r5)), normal: [0, -1, 0], outNormal: [0, -1, 0], texture: rock.key, textureLit: true, uv: [[sd * xa / 4, -K.drop / 4], [sd * xb / 4, -K.drop / 4], [sd * xb / 4, zb / 4], [sd * xa / 4, za / 4]].map((q) => q.map(r5)), tint: rock.tint, group: 'yard:far:land' });
    }
  }
  // THE FORTRESS on the plateau: its great block, plated and crowned, rows of lit windows on its face; floods on its wall
  const wall = surf('wall', 'yard:far:fort', { tint: [0.7, 0.72, 0.76] }), crown = surf('crown', 'yard:far:fort'), roof = surf('ceiling', 'yard:far:fort', { tint: [0.6, 0.6, 0.62] });
  for (const Bk of [F.block, F.tower]) {
    const [x0, y0, x1, y1] = Bk.box;
    box(faces, [x0, y0, Bk.z - 2], [x1, y1, Bk.z + Bk.h - 1], wall, 8, ['-z', '+z']);
    box(faces, [x0, y0, Bk.z + Bk.h - 1], [x1, y1, Bk.z + Bk.h], crown, 8, ['-z']);
    box(faces, [x0 - 0.4, y0 - 0.4, Bk.z + Bk.h], [x1 + 0.4, y1 + 0.4, Bk.z + Bk.h + 0.4], roof, 8, ['-z']);
    // (its windows: a few rows on the face to the yard, lit here and there, the dice's)
    const d = dice(F.seed + x0), rows = Math.floor((Bk.h - 4) / 3.5);
    for (let r = 0; r < rows; r++) for (let x = x0 + 2; x < x1 - 2; x += 3) {
      if (d() > 0.38) continue;
      const z = Bk.z + 2 + r * 3.5;
      faces.push(glowQuad([[x, y0 - 0.05, z], [x + 1.4, y0 - 0.05, z], [x + 1.4, y0 - 0.05, z + 1.2], [x, y0 - 0.05, z + 1.2]], F.windows, 'yard:far:windows'));
    }
  }
  for (const x of [F.block.box[0] + 12, (F.block.box[0] + F.block.box[2]) / 2, F.block.box[2] - 12]) {
    const at = [x, F.block.box[1] - 1, F.block.z + 14];
    faces.push(glowQuad([[x - 0.6, at[1] - 0.02, at[2]], [x + 0.6, at[1] - 0.02, at[2]], [x + 0.6, at[1] - 0.02, at[2] + 0.5], [x - 0.6, at[1] - 0.02, at[2] + 0.5]], K.glow.flood, 'yard:far:windows'));
    lamps.push({ at, color: F.flood.color, intensity: F.flood.intensity, radius: F.flood.radius });
  }
  // (its radar dome: a drum of rings narrowing to its crown, on a plinth)
  const D = F.dome, dome = surf('services', 'yard:far:fort', { tint: [0.9, 0.9, 0.92] });
  box(faces, [D.at[0] - D.r - 1, D.at[1] - D.r - 1, D.z - 4], [D.at[0] + D.r + 1, D.at[1] + D.r + 1, D.z], wall, 8, ['-z']);
  for (let i = 0; i < 6; i++) { const a0 = (i / 6) * (Math.PI / 2), a1 = ((i + 1) / 6) * (Math.PI / 2); post(faces, D.at[0], D.at[1], D.r * Math.cos((a0 + a1) / 2), D.z + D.r * Math.sin(a0), D.z + D.r * Math.sin(a1), dome, 16); }
  // (its comms mast: a lattice drawn as a thin pole and its stays, the red lights up it, steady)
  const M = F.mast, steel = surf('column', 'yard:far:mast');
  post(faces, M.at[0], M.at[1], 0.6, M.z, M.z + M.h, steel, 4);
  for (const k of M.lights) {
    const z = M.z + M.h * k;
    for (const [dx, dy] of [[0, -1], [0, 1], [-1, 0], [1, 0]]) faces.push(glowQuad([[M.at[0] + dx * 0.65 - (dy ? 0.35 : 0), M.at[1] + dy * 0.65 - (dx ? 0.35 : 0), z], [M.at[0] + dx * 0.65 + (dy ? 0.35 : 0), M.at[1] + dy * 0.65 + (dx ? 0.35 : 0), z], [M.at[0] + dx * 0.65 + (dy ? 0.35 : 0), M.at[1] + dy * 0.65 + (dx ? 0.35 : 0), z + 0.7], [M.at[0] + dx * 0.65 - (dy ? 0.35 : 0), M.at[1] + dy * 0.65 - (dx ? 0.35 : 0), z + 0.7]], F.red, 'yard:far:mast'));
  }
  // THE PINES: in the headlands' hollows and up the ridge's flanks, never on the yard, the fortress or its road
  const d = dice(F.seed);
  for (let i = 0, n = 0; n < F.pines && i < F.pines * 6; i++) {
    const x = (d() * 2 - 1) * F.x, y = K.y0 + 4 + d() * 200;
    if (Math.abs(x) < K.x1 + 25 && y < K.y1 + 25) continue;                        // the yard and its fence, a clear ring round them
    if (Math.abs(x) < 70 && y > 140) continue;                                     // the fortress's plateau
    const z = Math.abs(x) > K.x1 && y < F.ridge[1][0] ? lerpH(F.headland, Math.abs(x)) : lerpH(F.ridge, y);
    pine(faces, x, y, z, 5 + d() * 5, 1.3 + d() * 0.9, F.pine); n++;
  }
}
