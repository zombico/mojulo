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
  tower: fz({ at: fz([-30, 48]), w: 3, h: 4.5, cabin: 2.2 }),
  masts: fz([fz({ at: [-6, 24], h: 9 }), fz({ at: [10, 44], h: 9 }), fz({ at: [14, 16], h: 9 })]),
  light: fz({ flood: fz({ color: '#e6ecf8', intensity: 2.2, radius: 24 }), door: fz({ color: '#ffb066', intensity: 1.4, radius: 9 }), ambient: fz([0.17, 0.19, 0.25]) }),
  glow: fz({ lamp: '#ffe9c4', flood: '#f4f7ff', window: '#c9a45a' }),
  sea: '#08131c',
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
  panel(faces, [K.x0 - 40, K.y0, -K.drop], X, K.x1 - K.x0 + 80, Z, K.drop, [0, -1, 0], rock, 6);
  for (const [x, n] of [[K.x0 - 40, [-1, 0, 0]], [K.x1 + 40, [1, 0, 0]]]) panel(faces, [x, K.y0, -K.drop], Y, 60, Z, K.drop, n, rock, 6);
  panel(faces, [K.x0 - 40, K.y0, 0], X, 40, Y, 60, [0, 0, 1], rock, 6); panel(faces, [K.x1, K.y0, 0], X, 40, Y, 60, [0, 0, 1], rock, 6);
  faces.push({ corners: [[-1500, -1500, -K.drop], [1500, -1500, -K.drop], [1500, K.y0 - 0.5, -K.drop], [-1500, K.y0 - 0.5, -K.drop]], fill: K.sea, group: 'yard:sea', doubleSided: true });
  const paint = surf('paint', 'yard:rail');
  for (let x = K.x0; x <= K.x1 + 1e-6; x += 2) box(faces, [x - 0.04, K.y0 + 0.1, 0], [x + 0.04, K.y0 + 0.18, K.rail], paint, 2, ['-z']);
  for (const z of [0.55, K.rail - 0.05]) box(faces, [K.x0, K.y0 + 0.08, z], [K.x1, K.y0 + 0.2, z + 0.05], paint, 4);
  // (its collider out over the drop, deeper than a vault crosses: the free run never carries a body over the edge)
  colliders.push({ min: [K.x0, K.y0 - 2.5, 0], max: [K.x1, K.y0 + 0.2, K.rail], hold: false, of: 'yard:rail' });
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
    box(faces, [x0 - 0.2, y0 - 0.2, h], [x1 + 0.2, y1 + 0.2, h + 0.25], { ...roof, group: g }, cell, ['-z']);
    colliders.push({ min: [x0, y0, 0], max: [x1, y1, h], of: g });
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
  // WHERE A BODY WALKS: inside the fence and the rail, off every building's footprint
  const solid = colliders.filter((c) => !/fence|rail/.test(c.of));
  const inside = (x, y) => x > K.x0 + 0.6 && x < K.x1 - 0.6 && y > K.y0 + 0.4 && y < K.y1 - 0.6 && !solid.some((c) => x > c.min[0] - 0.3 && x < c.max[0] + 0.3 && y > c.min[1] - 0.3 && y < c.max[1] + 0.3);
  const B = K.buildings;
  return {
    faces, colliders, inside, lamps, ambient: L.ambient.slice(), footless: ['yard:floodhead', 'yard:sea'],
    marks: { 'stair-head': [-28.5, 8.6, 1.4], apron: [0, 28, 1.5], barracks: [doors.barracks[0], doors.barracks[1], 1.6], 'motor-shed': [doors.shed[0], doors.shed[1], 1.6], tower: [tx, ty, r2(T.h + 1.6)], 'wing-door': [doors.wing[0], doors.wing[1], 1.4], 'cliff-edge': [0, 1.5, 1.2] },
    doors, raised: { tower: T.h }, bounds: { x0: K.x0, x1: K.x1, y0: K.y0, y1: K.y1, wing: B.wing.box },
  };
}
