/**
 * THE SEA PEN — a covered dock cut into a cliff's foot (an infiltration level's `ground: { pen }`): a basin a ship lies
 * moored in (ship-deck.js, held still, its water the boat water's at no speed and a calm swell), quays round it at its
 * deck's height (the floor, z 0) on its two sides and across its head, a rail along every quay's edge the free run never
 * carries a body over, rock walls and a roof, the sea gate open astern; over the head quay the dock's control room, a
 * booth on a block a guard keeps watch from; on the wide quay a gantry a lookout stands on; in the back wall the cliff
 * stair's door. Sized from its ship.
 *
 * Built in the facilities' MILITARY construction (era/style/bay-axes.js, the bay kit's tiles: era/style/bay-kits.js),
 * every surface a textured face: the quays poured concrete, a hazard stripe along the water's edge, mooring bollards on
 * them and rubber fenders on their faces; the walls lined to the crown (a plate kick band, board-formed concrete, a
 * corrugated crown) and raw granite above it to a rock roof; steel I-beams across the span, sodium lamps hung from them
 * and on the walls; the control room plated, its booth's glass lit; the gantry steel legs under a grated deck; the stair's
 * door a blast frame in the signal paint. The lamps' light is baked into every corner (era/stage.js bakeStageLight,
 * the level's: infiltration-level.js) over the night's ambient: their pools on the quays, the dark between them.
 *
 *   seaPen({ ship?, night? }) → { faces, colliders, ship, shipSea, inside(x, y), marks, raised, footless, lamps, bounds }
 *     ship      a vehicle word for the boat moored in it ('supply ship')
 *   SEA_PEN     the numbers: the quays' widths, the walls' and the roof's heights, the control room's and the gantry's
 *               blocks, the rail's reach, the lining, the beams' and the lamps' rhythm, the lamps' light
 *   marks       named places its scenes frame and its level lays by: sea-gate, west-quay, head-quay, control-room,
 *               gantry, stair-door
 *   raised      { controlRoom, gantry }: the height a guard stands at on each
 *   footless    the groups never footing (the roof, the gate's lintel, the beams and the lamps hung from them): the page's
 *               `footless`, so the ground under a body or a scene's camera is the quay, never the rock over it
 *   lamps       the lights to bake: { at, color, intensity, radius }
 *
 * Level space (+y the ship's bow and the pen's head, metres); the ship's middle at the origin. Pure (the kit's tiles
 * registered as the stage registers them).
 */
import { shipDeck } from './ship-deck.js';
import { box, panel, r5 } from '../era/geom.js';
import { surf, post } from './stealth-dress.js';

export const SEA_PEN = Object.freeze({
  west: 12, east: 6, head: 18, gap: 2.2, gate: 8, wall: 3, roof: 16, rail: 1.1, out: 2.5, sea: 0.35,
  control: Object.freeze({ w: 8, d: 6, h: 3.4, booth: 2.6 }), gantry: Object.freeze({ w: 3, d: 3, h: 4.2 }),
  // the lining: a kick band, the field, the crown, then the rock
  lining: Object.freeze({ base: 1, field: 5, crown: 5.5 }),
  // a beam across the span every `beams` metres, a lamp hung from every other one; a bollard every `bollards` metres
  beams: 8, bollards: 8, fenders: 6, cell: 2,
  light: Object.freeze({ color: '#ffb066', wall: Object.freeze({ intensity: 1.8, radius: 15 }), hung: Object.freeze({ intensity: 2, radius: 21 }), ambient: Object.freeze([0.15, 0.16, 0.2]) }),
  // what is lit by its own light, never baked: the lamps' lenses, the booth's glass
  glow: Object.freeze({ lamp: '#ffc98a', glass: '#d9b25a' }),
});
const r2 = (v) => Math.round(v * 100) / 100 + 0;

// a face lit by its own light (a lamp's lens, the glass): never baked, its fill its glow
const glowQuad = (corners, fill, group) => ({ corners: corners.map((p) => p.map(r5)), fill, group, doubleSided: true });
const X = [1, 0, 0], Y = [0, 1, 0], Z = [0, 0, 1];

/** The sea pen about its ship (see the header). */
export function seaPen({ ship = 'supply ship', night = true, sky = null } = {}) {
  const S = shipDeck(ship, { speed: 0, night, ...(sky ? { sky } : {}) }), K = SEA_PEN;
  const bx = r2(S.beam / 2 + K.gap), by0 = r2(S.y0 - K.gate), by1 = r2(S.yEnd + K.gap + 2);
  const W = r2(-bx - K.west), E = r2(bx + K.east), H = r2(by1 + K.head), seaZ = S.seaZ;
  const faces = [], colliders = [], lamps = [], cell = K.cell, L = K.lining, LT = K.light;
  const Wt = K.wall, T = 0.15;
  // THE QUAYS: poured concrete at the floor, the west, the east and the head; their faces down to the water, fendered
  const quay = surf('concrete', 'pen:quay', { tint: [0.92, 0.92, 0.94] }), face = surf('concrete', 'pen:quayface', { tint: [0.62, 0.64, 0.66], variant: 1 });
  for (const [x0, x1, y0, y1] of [[W, -bx, by0, by1], [bx, E, by0, by1], [W, E, by1, H]]) panel(faces, [x0, y0, 0], X, x1 - x0, Y, y1 - y0, [0, 0, 1], quay, cell);
  panel(faces, [-bx, by0, seaZ - 1], Y, by1 - by0, Z, -seaZ + 1, [1, 0, 0], face, cell);
  panel(faces, [bx, by0, seaZ - 1], Y, by1 - by0, Z, -seaZ + 1, [-1, 0, 0], face, cell);
  panel(faces, [-bx, by1, seaZ - 1], X, 2 * bx, Z, -seaZ + 1, [0, -1, 0], face, cell);
  for (const [x0, x1] of [[W, -bx], [bx, E]]) panel(faces, [x0, by0, seaZ - 1], X, x1 - x0, Z, -seaZ + 1, [0, -1, 0], face, cell);
  // (the hazard stripe along the water's edge, flat on the quay)
  const haz = surf('hazard', 'pen:hazard');
  panel(faces, [-bx - 0.5, by0, 0.004], X, 0.5, Y, by1 - by0, [0, 0, 1], haz, 50);
  panel(faces, [bx, by0, 0.004], X, 0.5, Y, by1 - by0, [0, 0, 1], haz, 50);
  panel(faces, [-bx, by1, 0.004], X, 2 * bx, Y, 0.5, [0, 0, 1], haz, 50);
  // (the rubber fenders on the quays' faces, black, every few metres; the bollards on the quays, a stride in from the edge)
  const fender = surf('trim', 'pen:fender', { tint: [0.16, 0.16, 0.17] }), bollard = surf('trim', 'pen:bollard', { tint: [0.22, 0.23, 0.25] });
  for (let y = by0 + 3; y < by1 - 1; y += K.fenders) for (const sd of [-1, 1]) box(faces, [sd < 0 ? -bx : bx - 0.3, y, -1.4], [sd < 0 ? -bx + 0.3 : bx, y + 0.6, -0.1], fender, 2, [sd < 0 ? '-x' : '+x']);
  for (let y = by0 + 4; y < by1 - 1; y += K.bollards) for (const sd of [-1, 1]) post(faces, sd * (bx + 0.85), y, 0.2, 0, 0.55, bollard);
  // THE RAIL along every quay's edge (posts and two rails in the signal paint; its collider out over the water, deeper
  // than a vault crosses) and across each quay's end at the sea gate
  const paint = surf('paint', 'pen:rail');
  const railRun = (x0, y0, x1, y1) => {
    const len = Math.hypot(x1 - x0, y1 - y0), ux = (x1 - x0) / len, uy = (y1 - y0) / len, n = Math.max(1, Math.round(len / 2));
    for (let i = 0; i <= n; i++) { const x = x0 + (ux * len * i) / n, y = y0 + (uy * len * i) / n; box(faces, [x - 0.04, y - 0.04, 0], [x + 0.04, y + 0.04, K.rail], paint, 2, ['-z']); }
    for (const z of [0.55, K.rail - 0.05]) box(faces, [Math.min(x0, x1) - 0.03, Math.min(y0, y1) - 0.03, z], [Math.max(x0, x1) + 0.03, Math.max(y0, y1) + 0.03, z + 0.05], paint, 4);
  };
  railRun(-bx + 0.1, by0, -bx + 0.1, by1); railRun(bx - 0.1, by0, bx - 0.1, by1); railRun(-bx, by1 + 0.1, bx, by1 + 0.1);
  railRun(W, by0 + 0.1, -bx, by0 + 0.1); railRun(bx, by0 + 0.1, E, by0 + 0.1);
  for (const [cx0, cx1, cy0, cy1] of [[-bx, -bx + K.out, by0, by1], [bx - K.out, bx, by0, by1], [-bx, bx, by1 - K.out, by1]]) colliders.push({ min: [r2(cx0), r2(cy0), 0], max: [r2(cx1), r2(cy1), K.rail], hold: false, of: 'pen:rail' });
  for (const [x0, x1] of [[W, -bx], [bx, E]]) colliders.push({ min: [x0, r2(by0 - K.out), 0], max: [x1, by0, K.rail], hold: false, of: 'pen:rail' });
  void T;
  // THE WALLS: lined to the crown on the quays (a plate kick band, board-formed concrete, a corrugated crown), granite over
  // it to the roof; down to the sea in the gate's mouth. Each wall a plane facing into the pen
  const base = surf('base', 'pen:lining'), field = surf('wall2', 'pen:lining'), crown = surf('crown', 'pen:lining'), rock = surf('rock', 'pen:rock', { tint: [0.78, 0.8, 0.84] }), rock2 = surf('rock', 'pen:rock', { tint: [0.5, 0.52, 0.56], variant: 1 });
  const wall = (o, A, len, n) => {
    for (const [z0, z1, sf] of [[0, L.base, base], [L.base, L.field, field], [L.field, L.crown, crown], [L.crown, K.roof, rock]]) panel(faces, [o[0], o[1], z0], A, len, Z, z1 - z0, n, sf, cell);
  };
  wall([W, by0, 0], Y, H - by0, [1, 0, 0]); wall([E, H, 0], [0, -1, 0], H - by0, [-1, 0, 0]); wall([E, H, 0], [-1, 0, 0], E - W, [0, -1, 0]);
  // (the gate's mouth: the cliff down to the sea on either side, and its rock past the quays' ends)
  for (const [x, n] of [[W, [1, 0, 0]], [E, [-1, 0, 0]]]) panel(faces, [x, by0 - 10, seaZ - 2], Y, 10, Z, K.roof - seaZ + 2, n, rock2, 4);
  // (the lining's top edge standing proud: the crown's lip)
  for (const [mn, mx] of [[[W, by0, L.crown], [W + 0.25, H, L.crown + 0.2]], [[E - 0.25, by0, L.crown], [E, H, L.crown + 0.2]], [[W, H - 0.25, L.crown], [E, H, L.crown + 0.2]]]) box(faces, mn, mx, crown, 4);
  // (cable trays down the long walls, under the crown)
  const tray = surf('services', 'pen:services');
  for (const [x0, x1] of [[W + 0.05, W + 0.4], [E - 0.4, E - 0.05]]) box(faces, [x0, by0 + 1, 3.6], [x1, H - 1, 3.68], tray, 4);
  // THE ROOF: the rock overhead, the gate's lintel in front of it; steel beams across the span, lamps hung from them
  panel(faces, [W - Wt, by0 - 10, K.roof], X, E - W + 2 * Wt, Y, H - by0 + 10 + Wt, [0, 0, -1], surf('rock', 'pen:roof', { tint: [0.6, 0.62, 0.66], variant: 1 }), 6);
  box(faces, [W, by0 - 10, K.roof - 6], [E, by0 - 7, K.roof], surf('rock', 'pen:lintel', { tint: [0.55, 0.57, 0.6] }), 4);
  const beam = surf('beam', 'pen:beam');
  let k = 0;
  for (let y = by0 + 4; y < H - 2; y += K.beams, k++) {
    box(faces, [W, y - 0.2, K.roof - 0.9], [E, y + 0.2, K.roof - 0.82], beam, 4);   // (its bottom flange)
    box(faces, [W, y - 0.04, K.roof - 0.82], [E, y + 0.04, K.roof], beam, 4, ['-z', '+z']);   // (its web)
    if (k % 2) continue;
    for (const x of [(W - bx) / 2, 0, (bx + E) / 2]) {
      const z = K.roof - 1.6;
      box(faces, [x - 0.02, y - 0.02, z + 0.2], [x + 0.02, y + 0.02, K.roof - 0.9], beam, 2, ['-z', '+z']);
      box(faces, [x - 0.35, y - 0.25, z + 0.06], [x + 0.35, y + 0.25, z + 0.2], surf('trim', 'pen:lamp'), 2, ['-z']);
      faces.push(glowQuad([[x - 0.3, y - 0.2, z + 0.06], [x + 0.3, y - 0.2, z + 0.06], [x + 0.3, y + 0.2, z + 0.06], [x - 0.3, y + 0.2, z + 0.06]], K.glow.lamp, 'pen:lamp'));
      lamps.push({ at: [r2(x), r2(y), r2(z)], color: LT.color, intensity: LT.hung.intensity, radius: LT.hung.radius });
    }
  }
  for (const [x0, x1, y0, y1] of [[W - 1, W, by0 - 1, H], [E, E + 1, by0 - 1, H], [W - 1, E + 1, H, H + 1]]) colliders.push({ min: [x0, y0, 0], max: [x1, y1, K.roof], hold: false, of: 'pen:rock' });
  // THE CONTROL ROOM over the head quay: a plated block, its booth on it, its glass to the basin lit; a guard on the block
  const Q = K.control, cy = r2(by1 + Q.d / 2 + 3), cx = 0, plate = surf('wall', 'pen:control'), booth = surf('cabinet', 'pen:booth');
  box(faces, [cx - Q.w / 2, cy - Q.d / 2, 0], [cx + Q.w / 2, cy + Q.d / 2, Q.h], plate, cell, ['-z']);
  box(faces, [cx - Q.w / 2, cy - Q.d / 2 + 0.4, Q.h], [cx + Q.w / 2, cy + Q.d / 2, Q.h + 1], booth, cell, ['-z']);
  box(faces, [cx - Q.w / 2, cy - Q.d / 2 + 0.4, Q.h + Q.booth - 0.2], [cx + Q.w / 2, cy + Q.d / 2, Q.h + Q.booth], booth, cell);
  for (const x of [cx - Q.w / 2, cx + Q.w / 2 - 0.15]) box(faces, [x, cy - Q.d / 2 + 0.4, Q.h + 1], [x + 0.15, cy + Q.d / 2, Q.h + Q.booth - 0.2], booth, cell);
  faces.push(glowQuad([[cx - Q.w / 2, cy - Q.d / 2 + 0.4, Q.h + 1], [cx + Q.w / 2, cy - Q.d / 2 + 0.4, Q.h + 1], [cx + Q.w / 2, cy - Q.d / 2 + 0.4, Q.h + Q.booth - 0.2], [cx - Q.w / 2, cy - Q.d / 2 + 0.4, Q.h + Q.booth - 0.2]], K.glow.glass, 'pen:glass'));
  lamps.push({ at: [cx, r2(cy - Q.d / 2), Q.h + 1.6], color: K.glow.glass, intensity: 0.8, radius: 9 });
  colliders.push({ min: [r2(cx - Q.w / 2), r2(cy - Q.d / 2), 0], max: [r2(cx + Q.w / 2), r2(cy + Q.d / 2), Q.h], of: 'pen:control' });
  // THE GANTRY on the west quay: steel legs under a grated deck, railed; a lookout's post
  const G = K.gantry, gx = r2(W + G.w / 2 + 1), gy = r2(S.y0 + 0.75 * (S.yEnd - S.y0)), col = surf('column', 'pen:gantry'), grate = surf('grate', 'pen:gantry');
  for (const sx of [-1, 1]) for (const sy of [-1, 1]) box(faces, [gx + sx * (G.w / 2 - 0.1) - 0.1, gy + sy * (G.d / 2 - 0.1) - 0.1, 0], [gx + sx * (G.w / 2 - 0.1) + 0.1, gy + sy * (G.d / 2 - 0.1) + 0.1, G.h - 0.15], col, 2, ['-z']);
  box(faces, [gx - G.w / 2, gy - G.d / 2, G.h - 0.15], [gx + G.w / 2, gy + G.d / 2, G.h], grate, 2);
  for (const [x0, y0, x1, y1] of [[gx - G.w / 2, gy - G.d / 2, gx + G.w / 2, gy - G.d / 2], [gx + G.w / 2, gy - G.d / 2, gx + G.w / 2, gy + G.d / 2], [gx - G.w / 2, gy + G.d / 2, gx + G.w / 2, gy + G.d / 2]]) {
    box(faces, [Math.min(x0, x1) - 0.03, Math.min(y0, y1) - 0.03, G.h + 1], [Math.max(x0, x1) + 0.03, Math.max(y0, y1) + 0.03, G.h + 1.05], paint, 4);
    box(faces, [x1 - 0.03, y1 - 0.03, G.h], [x1 + 0.03, y1 + 0.03, G.h + 1], paint, 2, ['-z']);
  }
  colliders.push({ min: [r2(gx - G.w / 2), r2(gy - G.d / 2), 0], max: [r2(gx + G.w / 2), r2(gy + G.d / 2), G.h], of: 'pen:gantry' });
  // THE CLIFF STAIR's door in the back wall, at the west corner: a blast frame in the signal paint, its leaf plate, its
  // threshold striped
  const dx = r2(W + 4), dy = r2(H - 0.05);
  box(faces, [dx - 1.35, dy - 0.3, 0], [dx - 1, dy, 2.75], paint, 2, ['+y']); box(faces, [dx + 1, dy - 0.3, 0], [dx + 1.35, dy, 2.75], paint, 2, ['+y']);
  box(faces, [dx - 1.35, dy - 0.3, 2.4], [dx + 1.35, dy, 2.75], paint, 2, ['+y']);
  box(faces, [dx - 1, dy - 0.08, 0], [dx + 1, dy, 2.4], surf('wall', 'pen:door', { variant: 1 }), 2, ['+y']);
  panel(faces, [dx - 1.35, dy - 1.2, 0.004], X, 2.7, Y, 0.9, [0, 0, 1], haz, 50);
  // THE WALL LAMPS: sodium boxes along the walls and over the door, each a light
  const wl = [[W + 0.15, by0 + 10, 1], [W + 0.15, by0 + 35, 1], [W + 0.15, by1 - 4, 1], [E - 0.15, by0 + 20, -1], [E - 0.15, by1 - 4, -1], [dx, dy - 0.15, 0]];
  for (const [x, y, sd] of wl) {
    const lx = sd ? x + sd * 0.15 : x, ly = sd ? y : y - 0.15;
    box(faces, [x - (sd ? 0.12 : 0.3), y - (sd ? 0.3 : 0.12), 4.6], [x + (sd ? 0.12 : 0.3), y + (sd ? 0.3 : 0.12), 4.85], surf('trim', 'pen:lamp'), 2, ['-z']);
    faces.push(glowQuad([[x - (sd ? 0.1 : 0.26), y - (sd ? 0.26 : 0.1), 4.6], [x + (sd ? 0.1 : 0.26), y - (sd ? 0.26 : 0.1), 4.6], [x + (sd ? 0.1 : 0.26), y + (sd ? 0.26 : 0.1), 4.6], [x - (sd ? 0.1 : 0.26), y + (sd ? 0.26 : 0.1), 4.6]], K.glow.lamp, 'pen:lamp'));
    lamps.push({ at: [r2(lx), r2(ly), 4.4], color: LT.color, intensity: LT.wall.intensity, radius: LT.wall.radius });
  }
  const inside = (x, y) => (x >= W + 0.4 && x <= -bx - 0.4 && y >= by0 + 0.4 && y <= by1) || (x >= bx + 0.4 && x <= E - 0.4 && y >= by0 + 0.4 && y <= by1) || (x >= W + 0.4 && x <= E - 0.4 && y > by1 && y <= H - 0.4);
  const shipSea = { at: [0, 0], heading: S.heading, speed: 0, z: S.seaZ, sea: { ...S.sea, swell: S.sea.swell.map((w) => ({ ...w, amp: Math.round(w.amp * K.sea * 1000) / 1000 })) } };
  return {
    faces, colliders, ship: S, shipSea, inside, bounds: { W, E, by0, by1, H, bx },
    marks: { 'sea-gate': [0, r2(by0 - 6), 4], 'west-quay': [r2((W - bx) / 2), 0, 1.5], 'head-quay': [r2((W + E) / 2), r2((by1 + H) / 2), 1.5], 'control-room': [cx, cy, r2(Q.h + 1.6)], gantry: [gx, gy, r2(G.h + 1.6)], 'stair-door': [dx, r2(dy - 1.2), 1.2] },
    raised: { controlRoom: Q.h, gantry: G.h },
    footless: ['pen:roof', 'pen:lintel', 'pen:beam', 'pen:lamp'], lamps, ambient: LT.ambient.slice(),
  };
}
