/**
 * THE GROUND FORCE — a sci-fi army's ground units, as an arcade flight stage meets them from the air: a gun emplacement
 * dug into the ground, a hover tank, a small personnel walker. Their own register: not a modern army's (the vehicle
 * registry's tanks are tracked armour of now) and not a toy's (workbots/); a military future's, read at a glance from a
 * fighter going past at speed.
 *
 *   THE LANGUAGE   a few big shapes, chamfered (workbots/'s primitives): armour in composite greys (`hull`, `hull2`), its
 *                  running gear and its guns graphite (`dark`), one foe-red stripe (`accent`), and what is lit: a red
 *                  sensor slit where it looks from (`sensor`), its drive's glow (`drive`) where it burns or hovers. Twin
 *                  barrels, long; nothing smaller than a hand at its size
 *   A CARD         a unit as data (GROUND_UNITS): its parts, each a primitive by role, in metres, +y its front, +z up, +x
 *                  its right (the vehicle frame the page's rig figures share), standing on z = 0, in life's metres
 *                  (drawn GROUNDFORCE_SCALE times larger); its `size` (its hit radius, m, at life), `hp`, its gun (`rof`
 *                  shots a second, `range` m) and its `points` on a stage; its `livery` ({ hull?, hull2?, accent?,
 *                  dark? }) where it wears its own colours over the palette's
 *
 *   GROUND_UNITS, GROUND_UNIT_IDS   the cards (a new unit is a card; `flies`: it is stood in the air, not on the ground)
 *   (a card that is a PART, `part`: a piece of one boss, the patrol ship's hull, lift pods and turrets, PATROL_PODS and
 *    PATROL_GUNS: never fielded alone, so on no stage's shelf)
 *   GROUND_PROP_IDS                 the cards that are PROPS (`prop`): a thing a level's scene stands and moves (a pusher
 *                                     rocket lowered onto a rock), never a foe a stage fields
 *   unitFaces(kind)                 → faces { corners, fill } lit (baked under one key, the lit parts their own colour),
 *                                     drawn GROUNDFORCE_SCALE times life
 *   unitRadius(kind)                → its hit radius as drawn (m)
 *   unitFigure(kind, { form?, setting?, cel?, span?, palette? }) → the rig figure a level stands it as (vehicle-rig.js packVehicleFigure, one
 *                                     bone); `form`: in the form render, its metal lit by the world, rounded parts round;
 *                                     `cel` (+ `span`, `palette`): in a side map's cel, at `span` m across, its sensor the signal
 *   unitFormFaces(kind)             → its faces for the form render: material slots, colours, smoothed corner normals
 *   UNIT_MATERIALS                  the form render's slots: satin painted metal, gunmetal, the lit eye and drive
 *   GROUNDFORCE_PALETTE             the roles' colours
 *
 * Pure and deterministic: the same card, the same unit.
 */
import { unitLivery } from '../assault-frame/identity.js';
import { WORKBOT_PRIMITIVES as BASE } from '../workbots/index.js';
import { packVehicleFigure } from '../vehicle-designer/vehicle-rig.js';
import { formLight, skyMood } from '../car-designer/form-light.js';

// The primitives a card is built of: the workbots' few big shapes, and in the FORM render the same calls ROUNDED, each
// box a rounded box (its plan's corners and its top and bottom edges turned on arcs), each round part twice the sides.
// A card calls `P.box(...)` and gets whichever its render builds with (partsOf below); the baked render is unchanged.
let P = BASE;
const ARC = 3;
// (a rectangle's outline with its corners on arcs of radius r, counter-clockwise seen from +z, at height z)
const roundRect = (c, hx, hy, r, z) => [[1, -1, -Math.PI / 2], [1, 1, 0], [-1, 1, Math.PI / 2], [-1, -1, Math.PI]].flatMap(([sx, sy, a0]) =>
  Array.from({ length: ARC + 1 }, (_, i) => { const a = a0 + (Math.PI / 2) * (i / ARC); return [c[0] + sx * (hx - r) + r * Math.cos(a), c[1] + sy * (hy - r) + r * Math.sin(a), z]; }));
function roundBox(c, s, role, { ch = 0 } = {}) {
  const [hx, hy, hz] = s.map((v) => v / 2), m = Math.min(hx, hy, hz);
  // (a slit, a stripe, a blade or a lit mouth stays a box: too thin to round)
  if (m < 0.05) return BASE.box(c, s, role, { ch });
  const e = Math.min(m * 0.5, Math.max(ch * 0.5, m * 0.32)), r = Math.min(Math.min(hx, hy) * 0.96, Math.max(ch, e * 1.25, m * 0.4));
  const rings = [];
  for (const [side, z0] of [[-1, c[2] - hz + e], [1, c[2] + hz - e]]) {
    const steps = Array.from({ length: ARC + 1 }, (_, i) => (side < 0 ? ARC - i : i));
    for (const i of steps) { const t = (Math.PI / 2) * (i / ARC), d = e * (1 - Math.cos(t)); rings.push(roundRect(c, hx - d, hy - d, r - d, z0 + side * e * Math.sin(t))); }
  }
  const out = [];
  for (let k = 0; k + 1 < rings.length; k++) {
    const A = rings[k], B = rings[k + 1], n = A.length;
    for (let i = 0; i < n; i++) { const j = (i + 1) % n; out.push({ corners: [A[i], A[j], B[j], B[i]], role }); }
  }
  out.push({ corners: [...rings[0]].reverse(), role }, { corners: rings[rings.length - 1], role });
  return out;
}
const more = (n) => Math.max(12, n * 2);
const ROUND = Object.freeze({
  ...BASE, box: roundBox,
  prism: (c, rx, ry, z0, z1, role, n = 8) => BASE.prism(c, rx, ry, z0, z1, role, more(n)),
  dome: (c, rx, ry, z0, h, role, n = 8, rings = 3) => BASE.dome(c, rx, ry, z0, h, role, more(n), rings * 2),
  ball: (c, r, role, n = 8, rings = 4) => BASE.ball(c, r, role, more(n), rings * 2),
  wheel: (c, r, w, role, n = 10) => BASE.wheel(c, r, w, role, more(n)),
  pipe: (p0, p1, r, role, n = 8) => BASE.pipe(p0, p1, r, role, more(n)),
});
// (a card's parts built with the baked or the rounded primitives)
function partsOf(U, round) { P = round ? ROUND : BASE; try { return U.parts(); } finally { P = BASE; } }

/** How much larger than life a unit is drawn (and hit): an arcade fighter goes past at speed, 45 m up, and must read
 *  each one at a glance (its card is in life's metres). */
export const GROUNDFORCE_SCALE = 2.5;
export const GROUNDFORCE_PALETTE = Object.freeze({
  hull: '#7d8590', hull2: '#5d646e', dark: '#2c3036', accent: '#b8323a', sensor: '#ff3a2e', drive: '#ffb24a', blur: '#4a525c',
});
// (a card's colours: the palette's, its own `livery` over them where it has one: { hull?, hull2?, accent?, dark? })
const colours = (U) => (U.livery ? { ...GROUNDFORCE_PALETTE, ...U.livery } : GROUNDFORCE_PALETTE);
// (what is lit is drawn its own colour, unshaded)
const LIT = new Set(['sensor', 'drive']);
const KEY = Object.freeze({ dir: [-0.42, -0.36, 0.83], ambient: 0.46, gain: 0.62 });

const twin = (y0, y1, z, apart, r) => [-1, 1].flatMap((s) => P.pipe([s * apart / 2, y0, z], [s * apart / 2, y1, z], r, 'dark', 8));

// (a part's faces turned about an axis through `at`, parallel to x: a rack raised, a barrel laid)
const tiltX = (faces, at, a) => faces.map((f) => ({ ...f, corners: f.corners.map((c) => { const y = c[1] - at[1], z = c[2] - at[2]; return [c[0], at[1] + y * Math.cos(a) - z * Math.sin(a), at[2] + y * Math.sin(a) + z * Math.cos(a)]; }) }));

// the Thunderhead's parts: a quad drone at a gunship's scale, laid in DRAWN metres (some 54 m duct to duct) and carried
// to a card's by GROUNDFORCE_SCALE. A heavy armoured hull (a deep core, side sponsons, a dorsal block, a brow over a wide
// lit visor, a gun bay under it), an X of armoured arms out to four rotors, each turning flat inside an ARMOURED DUCT: a
// thick wall rounded at its lip, segmented plates round its outside, a grille of bars over its mouth under a hub cap, a
// lit ring deep in it, a faint disc where the blades blur. Its guns are slung forward (a rail cannon, a chin gun), so
// they cannot bear straight down. Each rotor is its own bone (`bone: 'rotor0'…`), its hub on the vertical, the
// figure's `spin` clip turning it, the pairs opposite.
const THUNDER_ARM = Object.freeze([[1, 1], [-1, 1], [-1, -1], [1, -1]].map(([sx, sy]) => Object.freeze([sx * 16, sy * 15])));
const THUNDER_ROTOR = Object.freeze({ r: 8.4, z: 4.3, blades: 4, duct: Object.freeze({ in: 8.9, out: 10.3, lo: 2.6, hi: 6.0 }) });
// (faces turned about the vertical through `at`)
// (a part's faces moved by an offset: a piece built at the origin and laid where it goes)
const shift = (faces, d) => faces.map((f) => ({ ...f, corners: f.corners.map((c) => [c[0] + d[0], c[1] + d[1], c[2] + d[2]]) }));
// BLOOMQUARRY'S MASS DRIVER: its rail's run (life metres along +y), its climb, its coil collars' spacing
const DRIVER = Object.freeze({ run: 120, climb: (24 * Math.PI) / 180, base: 9, coil: 7.5 });
const turnZ = (faces, at, a) => faces.map((f) => ({ ...f, corners: f.corners.map((c) => { const dx = c[0] - at[0], dy = c[1] - at[1]; return [at[0] + dx * Math.cos(a) - dy * Math.sin(a), at[1] + dx * Math.sin(a) + dy * Math.cos(a), c[2]]; }) }));
// (a box whose top and sides narrow toward +y: a nose, a visor's brow)
const taperY = (faces, y0, y1, kx, kz, z0) => faces.map((f) => ({ ...f, corners: f.corners.map((c) => { const t = Math.max(0, Math.min(1, (c[1] - y0) / (y1 - y0))); return [c[0] * (1 - kx * t), c[1], z0 + (c[2] - z0) * (1 - kz * t)]; }) }));
/** A LATHE: a closed section [[r, z]…] (counter-clockwise in the r-z plane) swept round the vertical through `c`, from
 *  bearing a0 to a1 in n steps; a whole turn closes on itself, a part of one is capped at its ends (a plate). */
function lathe(c, section, role, { n = 32, a0 = 0, a1 = 2 * Math.PI } = {}) {
  const whole = Math.abs(a1 - a0 - 2 * Math.PI) < 1e-9, m = whole ? n : n + 1;
  const ring = (k) => { const a = a0 + ((a1 - a0) * k) / n; return section.map(([r, z]) => [c[0] + r * Math.cos(a), c[1] + r * Math.sin(a), z]); };
  const rings = Array.from({ length: m }, (_, k) => ring(k)), out = [], L = section.length;
  for (let k = 0; k < n; k++) {
    const A = rings[k], B = rings[(k + 1) % m];
    for (let i = 0; i < L; i++) { const j = (i + 1) % L; out.push({ corners: [A[i], B[i], B[j], A[j]], role }); }
  }
  if (!whole) out.push({ corners: [...rings[0]], role }, { corners: [...rings[m - 1]].reverse(), role });
  return out;
}
// (a rounded section: a rectangle r0..r1 by z0..z1, its corners on arcs of radius e, `arc` steps each)
const roundSection = (r0, r1, z0, z1, e, arc = 3) => [[r1, z0, -Math.PI / 2], [r1, z1, 0], [r0, z1, Math.PI / 2], [r0, z0, Math.PI]].flatMap(([r, z, b], k) =>
  Array.from({ length: arc + 1 }, (_, i) => { const a = b + (Math.PI / 2) * (i / arc), sr = k === 0 || k === 1 ? -1 : 1, sz = k === 0 || k === 3 ? 1 : -1; return [r + sr * e + e * Math.cos(a), z + sz * e + e * Math.sin(a)]; }));
function thunderheadParts() {
  const D = 1 / GROUNDFORCE_SCALE, R = THUNDER_ROTOR, U = R.duct;
  // (an arm: an armoured beam laid along its own x, then turned onto its bearing, from the hull's shoulder to its duct)
  const beam = ([x, y]) => { const a = Math.atan2(y, x), d = Math.hypot(x, y), r0 = 7.5, r1 = d - U.in + 0.4, L = r1 - r0, c = (r0 + r1) / 2;
    const at = [Math.cos(a) * c, Math.sin(a) * c, 0], lay = (fs) => turnZ(fs.map((f) => ({ ...f, corners: f.corners.map((p) => [p[0] + at[0], p[1] + at[1], p[2]]) })), at, a);
    return [
      ...lay(P.box([0, 0, 2.4], [L, 4.0, 2.6], 'hull2', { ch: 1.0 })),
      ...lay(P.box([-L * 0.08, 0, 3.95], [L * 0.75, 3.2, 0.7], 'hull', { ch: 0.32 })),
      ...lay(P.box([0, 0, 4.33], [L * 0.6, 0.26, 0.08], 'drive')),
      ...lay(P.box([-L * 0.15, 0, 0.95], [L * 0.5, 2.2, 0.6], 'dark', { ch: 0.25 })),
    ]; };
  const rotor = ([x, y], i) => {
    const hub = [x, y, 0], gap = 0.16;
    return [
      // (the duct: a thick wall rounded at its lip and its foot)
      ...lathe(hub, roundSection(U.in, U.out, U.lo, U.hi, 0.5), 'hull2', { n: 30 }),
      // (its armour: eight curved plates round the outside, a gap between each, two of them striped)
      ...Array.from({ length: 8 }, (_, k) => { const a0 = (k * Math.PI) / 4 + gap, a1 = ((k + 1) * Math.PI) / 4 - gap;
        return lathe(hub, roundSection(U.out - 0.1, U.out + 0.85, U.lo + 0.45, U.hi - 0.35, 0.3, 2), k % 4 === 1 ? 'accent' : 'hull', { n: 5, a0, a1 }); }).flat(),
      // (a lit ring deep in its throat, under the blades)
      ...lathe(hub, [[U.in - 0.35, U.lo + 0.25], [U.in + 0.02, U.lo + 0.25], [U.in + 0.02, U.lo + 0.55], [U.in - 0.35, U.lo + 0.55]], 'drive', { n: 30 }),
      // (its grille over the mouth: three armoured bars through the hub, a cap over it)
      ...[0, 1, 2].flatMap((k) => turnZ(P.box([x, y, U.hi - 0.2], [2 * U.in + 0.4, 0.75, 0.5], 'dark', { ch: 0.2 }), hub, (k * Math.PI) / 3 + 0.25)),
      ...P.dome([x, y, U.hi + 0.05], 1.9, 1.9, U.hi + 0.05, 0.9, 'hull', 14, 3),
      ...lathe(hub, [[1.95, U.hi - 0.05], [2.15, U.hi - 0.05], [2.15, U.hi + 0.25], [1.95, U.hi + 0.25]], 'accent', { n: 24 }),
      // (the motor drum under the hub, on three struts to the wall)
      ...P.prism(hub, 1.8, 1.8, 0.3, R.z - 0.4, 'hull', 16),
      ...P.prism(hub, 1.5, 1.5, 0.05, 0.3, 'drive', 16),
      ...[0, 1, 2].flatMap((k) => { const a = (k * 2 * Math.PI) / 3 + 0.6, c = [x + Math.cos(a) * (U.in / 2 + 0.9), y + Math.sin(a) * (U.in / 2 + 0.9), U.lo + 0.9];
        return turnZ(BASE.box(c, [U.in - 1.6, 0.5, 0.45], 'dark'), c, a); }),
      // (the blur of its blades: a faint disc in their plane)
      ...BASE.prism(hub, R.r, R.r, R.z - 0.03, R.z + 0.03, 'blur', 30),
      // (the rotor: four broad blades round its hub, their tips lit; the rotor's own bone)
      ...[
        ...P.prism(hub, 0.75, 0.75, R.z - 0.4, R.z + 0.45, 'dark', 10),
        ...Array.from({ length: R.blades }, (_, b) => turnZ([
          // (thin plates: a blade stays a blade, not rounded)
          ...BASE.box([x + R.r / 2 + 0.35, y, R.z + 0.05], [R.r - 0.7, 1.35, 0.22], 'hull2', { ch: 0.08 }),
          ...BASE.box([x + R.r - 0.3, y, R.z + 0.05], [0.45, 1.4, 0.26], 'accent'),
        ], hub, (2 * Math.PI * b) / R.blades + i * 0.4)).flat(),
      ].map((f) => ({ ...f, bone: `rotor${i}` })),
      // (its landing leg)
      ...P.pipe([x * 0.88, y * 0.88, 2.8], [x * 0.86, y * 0.86, -3.0], 0.36, 'dark', 8),
      ...P.box([x * 0.86, y * 0.86, -3.1], [1.6, 1.6, 0.34], 'dark', { ch: 0.35 }),
    ];
  };
  return [
    // (the hull: a deep armoured core, its nose drawn to a heavy brow over a wide lit visor, a dorsal block on its back)
    ...taperY(P.box([0, 0, 1.5], [13, 23, 7.0], 'hull', { ch: 3.4 }), 3, 11.5, 0.3, 0.35, 1.2),
    ...taperY(P.box([0, -1.6, 5.6], [8.4, 15, 2.6], 'hull2', { ch: 1.3 }), 1.5, 5.9, 0.35, 0.5, 4.8),
    ...P.box([0, -4.5, 7.1], [4.6, 6, 0.9], 'hull', { ch: 0.4 }),
    ...taperY(P.box([0, 9.4, 3.85], [9.4, 3.6, 1.7], 'hull2', { ch: 0.8 }), 8, 11.2, 0.25, 0.3, 3.2),
    ...P.box([0, 11.32, 2.05], [6.6, 0.1, 0.8], 'sensor'),
    ...[-1, 1].flatMap((sx) => P.box([sx * 2.6, 11.0, 0.55], [1.1, 0.1, 0.42], 'sensor')),
    // (the side sponsons, armoured, a stripe and a vent each)
    ...[-1, 1].flatMap((sx) => [
      ...P.box([sx * 7.3, -0.5, 1.3], [3.2, 15, 4.8], 'hull2', { ch: 1.3 }),
      ...P.box([sx * 8.95, 1.5, 2.3], [0.1, 9, 0.4], 'accent'),
      ...P.box([sx * 8.95, -5.2, 1.0], [0.1, 3.4, 1.2], 'dark'),
      ...[0, 1, 2].map((k) => P.box([sx * 9.0, -6.4 + k * 1.2, 1.0], [0.08, 0.3, 1.0], 'drive')).flat(),
    ]),
    // (the stern: a heavy block, its drive lit across it)
    ...P.box([0, -11.8, 1.8], [9.5, 2.6, 4.6], 'dark', { ch: 0.9 }),
    ...[-2.4, 2.4].flatMap((dx) => P.box([dx, -13.15, 1.8], [3.4, 0.12, 1.6], 'drive')),
    // (a sensor mast on its back)
    ...P.pipe([1.8, -8, 7.4], [1.8, -8, 10.4], 0.12, 'dark', 6),
    ...P.box([1.8, -8, 10.5], [0.5, 0.5, 0.3], 'sensor'),
    ...THUNDER_ARM.flatMap(beam),
    ...THUNDER_ARM.flatMap(rotor),
    // (the gun bay under the hull and its guns slung forward: the rail cannon's two rails and the charge between them,
    // the twin chin gun in its ball, the missile cells under the sponsons)
    ...P.box([0, 1, -2.4], [6.4, 10, 2.0], 'hull2', { ch: 0.8 }),
    ...[-0.95, 0.95].flatMap((dx) => P.box([dx, 8.5, -2.7], [0.75, 17, 1.15], 'dark', { ch: 0.25 })),
    ...P.box([0, 8.5, -2.7], [0.7, 16, 0.26], 'drive'),
    ...P.ball([0, 10.4, -2.3], 1.7, 'dark', 12, 5),
    ...[-0.4, 0.4].flatMap((dx) => P.pipe([dx, 11.2, -2.4], [dx, 15.2, -2.45], 0.2, 'dark', 8)),
    ...P.box([0, 12.05, -2.25], [0.8, 0.08, 0.36], 'sensor'),
    ...[-1, 1].flatMap((sx) => [
      ...P.box([sx * 6.6, 4.2, -1.9], [2.4, 5.6, 2.2], 'hull2', { ch: 0.7 }),
      ...[-0.55, 0.55].flatMap((dx) => [-0.5, 0.5].flatMap((dz) => P.box([sx * 6.6 + dx, 7.02, -1.9 + dz], [0.7, 0.06, 0.7], 'drive'))),
    ]),
  ].map((f) => ({ ...f, corners: f.corners.map((c) => [c[0] * D, c[1] * D, c[2] * D]) }));
}
/** The Thunderhead's rotor hubs, as the figure carries them (its bones' heads), and the way each turns (pairs opposite). */
const thunderHubs = () => THUNDER_ARM.map(([x, y]) => [x, y, THUNDER_ROTOR.z]);
const THUNDER_TURN = Object.freeze([1, -1, 1, -1]);

// the Harrow gunship's parts, at its own metres (GROUND_UNITS.harrow draws them at three quarters)
function harrowParts() {
  const fan = (x, y) => [
    ...P.prism([x, y, 0], 1.05, 1.05, 0.95, 1.6, 'hull2', 14),
    ...P.prism([x, y, 0], 1.08, 1.08, 1.2, 1.32, 'accent', 14),
    ...P.prism([x, y, 0], 0.86, 0.86, 1.6, 1.63, 'drive', 14),
    ...P.prism([x, y, 0], 0.86, 0.86, 0.9, 0.96, 'drive', 14),
    ...P.prism([x, y, 0], 0.22, 0.22, 0.98, 1.68, 'dark', 8),
    ...[0, 1, 2, 3].flatMap((i) => P.box([x, y, 1.66], [0.13, 1.6, 0.04], 'dark').map((f) => ({ ...f, corners: f.corners.map((c) => { const b = (i * Math.PI) / 4 + 0.3, dx = c[0] - x, dy = c[1] - y; return [x + dx * Math.cos(b) - dy * Math.sin(b), y + dx * Math.sin(b) + dy * Math.cos(b), c[2]]; }) }))),
  ];
  return [
    // (the hull: a long armoured body, its spine raised, its nose tapering to the slit eye)
    ...P.box([0, 0, 1.45], [1.9, 5.4, 1.2], 'hull', { ch: 0.45 }),
    ...P.box([0, -0.4, 2.2], [1.3, 3.6, 0.5], 'hull2', { ch: 0.25 }),
    ...P.box([0, 3.1, 1.32], [1.4, 1.2, 0.9], 'hull', { ch: 0.42 }),
    ...P.box([0, 3.72, 1.42], [0.95, 0.08, 0.22], 'sensor'),
    ...P.box([0.96, 0.2, 1.5], [0.06, 3.6, 0.2], 'accent'), ...P.box([-0.96, 0.2, 1.5], [0.06, 3.6, 0.2], 'accent'),
    // (the chin gatling: a turret ball under the nose, its barrels forward)
    ...P.ball([0, 2.7, 0.65], 0.42, 'dark', 10, 4),
    ...[-0.12, 0.12].flatMap((dx) => [-0.08, 0.1].flatMap((dz) => P.pipe([dx, 2.9, 0.62 + dz], [dx, 4.1, 0.62 + dz], 0.05, 'dark', 6))),
    // (the arms out to the fans, and the fans, two forward and two aft)
    ...[[1, 1.6], [-1, 1.6], [1, -1.9], [-1, -1.9]].flatMap(([sx, y]) => [...P.pipe([sx * 0.8, y, 1.55], [sx * 2.3, y, 1.4], 0.16, 'dark', 8), ...fan(sx * 2.75, y)]),
    // (the stub wings and their missile pods, eight tubes lit at the mouth)
    ...[-1, 1].flatMap((sx) => [
      ...P.box([sx * 1.35, 0, 1.15], [0.9, 1.1, 0.16], 'hull2', { ch: 0.05 }),
      ...P.box([sx * 1.55, 0.1, 0.8], [0.55, 1.5, 0.55], 'hull', { ch: 0.12 }),
      ...[-0.13, 0.13].flatMap((dx) => [-0.12, 0.12].flatMap((dz) => P.box([sx * 1.55 + dx, 0.87, 0.8 + dz], [0.17, 0.04, 0.17], 'drive'))),
    ]),
    // (the tail boom, its fin and its glow)
    ...P.box([0, -3.6, 1.6], [0.55, 2.2, 0.5], 'hull2', { ch: 0.15 }),
    ...P.box([0, -4.4, 2.35], [0.12, 0.9, 1.2], 'hull', { ch: 0.05 }),
    ...P.box([0, -4.72, 1.6], [0.36, 0.05, 0.3], 'drive'),
    // (its skids)
    ...[-1, 1].flatMap((sx) => [...P.pipe([sx * 0.7, 1.2, 0.85], [sx * 0.85, 1.2, 0.12], 0.07, 'dark', 6), ...P.pipe([sx * 0.7, -1.2, 0.85], [sx * 0.85, -1.2, 0.12], 0.07, 'dark', 6), ...P.pipe([sx * 0.85, 1.8, 0.12], [sx * 0.85, -1.8, 0.12], 0.08, 'dark', 6)]),
  ];
}

/** The units, by kind. */
// the spider bot's legs, life metres: each [hip x, hip y, knee x, knee y, foot x, foot y], left then right, front to back
// (the legs splayed forward in front, back behind), its hips along the thorax's sides
const CRAWLER_LEGS = Object.freeze([[0.62, 0.6, 1.45, 1.35, 2.15, 1.95], [0.7, 0.15, 1.7, 0.2, 2.5, 0.25], [0.62, -0.3, 1.45, -1.0, 2.1, -1.65]]
  .flatMap(([hx, hy, kx, ky, fx, fy]) => [Object.freeze([-hx, hy, -kx, ky, -fx, fy]), Object.freeze([hx, hy, kx, ky, fx, fy])]));
// HOW A CRAWLER'S LEGS GO, a stride of the figure's `roll` clip: each swung about its hip by `swing` rad and lifted
// `lift` rad as it comes forward, in two tripods half a stride apart (a leg's row and side)
export const CRAWL = Object.freeze({ keys: 12, swing: 0.34, lift: 0.3 });

// the patrol ship's lift pods under its quarters, life metres [x, y] (their pylons on the hull; the pods hang at z ~0)
// THE MOBILE REFINERY'S PARTS in fortress mode (card metres in its frame [right, front, up], a gun's facing in degrees):
// a gun on each bastion of its shell, its power cells on its deck round the smelter tower (refinery, fortress-shell)
export const FORTRESS_GUNS = Object.freeze([[-11, 17, 14.7, 0], [11, 17, 14.7, 0], [-11, -17, 14.7, 180], [11, -17, 14.7, 180]].map((p) => Object.freeze(p)));
export const FORTRESS_CELLS = Object.freeze([[-6.8, -6, 9.6], [6.8, -6, 9.6], [0, -12.6, 9.6]].map((p) => Object.freeze(p)));
export const PATROL_PODS = Object.freeze([[-9.5, 9], [9.5, 9], [-9.5, -12], [9.5, -12]].map((p) => Object.freeze(p)));
// and its gun turrets, life metres [x, y, z, facing (deg, 0 its own front)]: two on its back, one each flank, two at its chin
export const PATROL_GUNS = Object.freeze([[0, 9, 9.2, 0], [0, -4, 9.2, 180], [-7.9, 4, 4.4, 90], [7.9, -6, 4.4, -90], [-3.5, 15, 0.1, 0], [3.5, -10, 0.1, 180]].map((p) => Object.freeze(p)));

export const GROUND_UNITS = Object.freeze({
  // dug in, a ring of armour round a domed turret, its twin guns long: it turns to the craft and fires up at it
  turret: Object.freeze({
    label: 'gun emplacement', reads: 'an armoured dome on a dug-in ring, twin long barrels, a red sensor slit',
    size: 4, hp: 6, rof: 1.4, range: 1400, points: 150,
    parts: () => [
      ...P.prism([0, 0, 0], 3.4, 3.4, 0, 1.1, 'dark', 8),
      ...P.prism([0, 0, 0], 2.8, 2.8, 1.1, 1.5, 'hull2', 8),
      ...P.prism([0, 0, 0], 2.85, 2.85, 1.18, 1.3, 'accent', 8),
      ...P.dome([0, 0, 1.5], 2.3, 2.3, 1.5, 1.9, 'hull', 10, 3),
      ...P.box([0, 1.0, 2.5], [2.0, 2.2, 1.1], 'hull2', { ch: 0.45 }),
      ...P.box([0, 2.12, 2.85], [1.1, 0.06, 0.22], 'sensor'),
      ...twin(2.0, 6.6, 2.45, 1.0, 0.2),
    ],
  }),
  // a wedge on four glowing hover pads, its side skirts low, a flat turret aft of the middle with twin barrels forward
  tank: Object.freeze({
    label: 'hover tank', reads: 'a sloped wedge hull on four glowing hover pads, skirts low, a flat turret with twin barrels',
    size: 5, hp: 8, rof: 1.1, range: 1500, points: 200,
    parts: () => [
      ...P.box([0, 0, 1.0], [4.6, 8.2, 1.0], 'hull2', { ch: 0.7 }),
      ...P.box([0, -0.4, 1.78], [4.0, 6.4, 0.62], 'hull', { ch: 0.9 }),
      ...P.box([0, 3.9, 1.15], [3.0, 1.4, 0.7], 'hull', { ch: 1.0 }),
      ...[-1, 1].flatMap((s) => P.box([s * 2.45, 0, 0.85], [0.34, 7.4, 0.95], 'dark', { ch: 0.12 })),
      ...[-1, 1].flatMap((s) => P.box([s * 2.65, 0.6, 1.0], [0.06, 3.2, 0.18], 'accent')),
      ...[[-1.5, 2.6], [1.5, 2.6], [-1.5, -2.8], [1.5, -2.8]].flatMap(([x, y]) => P.prism([x, y, 0], 0.75, 0.75, 0.22, 0.48, 'drive', 8)),
      ...P.box([0, -0.7, 2.52], [2.7, 3.3, 0.86], 'hull2', { ch: 0.75 }),
      ...P.box([0, 0.98, 2.62], [0.9, 0.08, 0.22], 'sensor'),
      ...twin(0.6, 5.4, 2.55, 0.7, 0.15),
      ...[-1, 1].flatMap((s) => P.box([s * 1.25, -4.16, 1.3], [1.0, 0.08, 0.5], 'drive')),
    ],
  }),
  // a flier, one of a swarm: no fans or rotors, and a front that reads at a glance. A lens of armour drawn forward into a
  // NOSE (its red eye across the nose's face, the chin gun under it), borne up on a horseshoe of plasma round its waist
  // and tail, open at the front where the nose goes through it; behind, two swept fins and a drive spine. Its own livery
  // (`livery`): bone white under a hazard-orange dome and nose cap, a dark stripe round its rim, so it stands out against
  // black space and grey ground; it orbits and strafes, a small thing hard to hold in a lock
  gnat: Object.freeze({
    label: 'gnat drone', reads: 'a white lens drawn forward into a red-eyed nose, on a horseshoe of plasma open at the front, fins aft: one of a swarm',
    size: 2.3, hp: 2, rof: 2.4, range: 900, points: 60, flies: true,
    livery: Object.freeze({ hull: '#e9e4d6', hull2: '#e2632d', accent: '#23343a' }),
    // (some 12 m nose to tail as drawn: a thing a frame swats, not one it duels, and sees coming and which way it faces)
    parts: () => {
      const k = 1.6, S = (v) => v.map((x) => x * k), R = 1.45 * k, n = 18, seg = ((2 * Math.PI * R) / n) * 1.04;
      const spin = (faces, a) => faces.map((f) => ({ ...f, corners: f.corners.map((c) => [c[0] * Math.cos(a) - c[1] * Math.sin(a), c[0] * Math.sin(a) + c[1] * Math.cos(a), c[2]]) }));
      // (the ring's segments round from the right of the nose to its left, the back way: none across the front)
      const ring = Array.from({ length: n }, (_, i) => i).filter((i) => { const a = (2 * Math.PI * i) / n; return Math.cos(a) < 0.72; });
      return [
        ...P.prism(S([0, -0.1, 0]), 0.72 * k, 0.72 * k, 0.26 * k, 0.46 * k, 'dark', 12),
        ...P.prism(S([0, -0.1, 0]), 1.0 * k, 0.92 * k, 0.46 * k, 0.8 * k, 'hull', 16),
        ...P.prism(S([0, -0.1, 0]), 1.03 * k, 0.95 * k, 0.6 * k, 0.67 * k, 'accent', 16),
        ...P.dome(S([0, -0.25, 0.8]), 0.72 * k, 0.66 * k, 0.8 * k, 0.34 * k, 'hull2', 12, 3),
        // (the nose: the lens drawn forward, tapering, its cap orange, the eye across its face)
        ...P.box(S([0, 1.15, 0.6]), S([0.9, 1.2, 0.36]), 'hull', { ch: 0.16 * k }),
        ...P.box(S([0, 1.6, 0.64]), S([0.7, 0.62, 0.44]), 'hull2', { ch: 0.14 * k }),
        ...P.box(S([0, 1.92, 0.64]), S([0.52, 0.07, 0.14]), 'sensor'),
        // (the drive: a horseshoe of plasma round its waist and tail, open at the front, on four spokes)
        ...ring.map((i) => spin(P.box([0, R, 0.63 * k], [seg, 0.13 * k, 0.13 * k], 'drive'), (2 * Math.PI * i) / n - Math.PI / 2 + Math.PI / 2)).flat(),
        ...[3, 5].flatMap((i) => spin(P.box(S([0, 1.22, 0.63]), S([0.09, 0.5, 0.09]), 'dark'), (Math.PI / 4) * i)),
        ...[-1, 1].flatMap((sd) => spin(P.box(S([0, 1.22, 0.63]), S([0.09, 0.5, 0.09]), 'dark'), sd * Math.PI / 2)),
        // (aft: two swept fins and a drive spine, the end it does not lead with)
        ...[-1, 1].flatMap((sd) => P.box(S([sd * 0.42, -0.95, 1.02]), S([0.06, 0.75, 0.42]), 'accent').map((f) => ({ ...f, corners: f.corners.map((c) => [c[0], c[1] - (c[2] - 1.02 * k) * 0.9, c[2]]) }))),
        ...P.box(S([0, -1.25, 0.66]), S([0.3, 0.7, 0.22]), 'dark', { ch: 0.05 * k }),
        ...P.box(S([0, -1.62, 0.66]), S([0.22, 0.05, 0.14]), 'drive'),
        ...P.box(S([0, 0.75, 0.3]), S([0.32, 0.42, 0.2]), 'dark', { ch: 0.05 * k }),
        ...P.pipe(S([0, 0.9, 0.3]), S([0, 2.15, 0.3]), 0.07 * k, 'dark', 6),
      ];
    },
  }),
  // a strike drone: a swept delta, a single engine burning at its tail, twin guns under its nose, a red eye in a chin
  // fairing; it dives on a frame, rakes past firing and pulls away to come round again
  wasp: Object.freeze({
    label: 'wasp drone', reads: 'a swept delta strike drone, one engine burning aft, twin guns under a red-eyed nose',
    size: 1.3, hp: 3, rof: 3.2, range: 1000, points: 90, flies: true,
    parts: () => {
      const k = 0.62, S = (v) => v.map((x) => x * k);
      // (the delta: a flat swept wing lofted from its root chord to its tips)
      // (its chord narrowing to a third at the tip, the tip swept back: a delta, not a plank)
      const wing = (sd) => P.box(S([sd * 1.25, -0.35, 0.5]), S([2.1, 1.9, 0.14]), 'hull2', { ch: 0.05 }).map((f) => ({ ...f, corners: f.corners.map((c) => { const x = c[0] / k, y = c[1] / k, t = Math.max(0, Math.min(1, (Math.abs(x) - 0.2) / 2.1)); return [c[0], (-0.35 + (y + 0.35) * (1 - 0.66 * t) - t * 1.1) * k, c[2]]; }) }));
      return [
        ...P.box(S([0, 0.2, 0.55]), S([0.9, 3.2, 0.62]), 'hull', { ch: 0.28 }),
        ...P.box(S([0, 1.6, 0.45]), S([0.6, 0.9, 0.42]), 'hull', { ch: 0.2 }),
        ...P.box(S([0, 2.06, 0.38]), S([0.38, 0.06, 0.14]), 'sensor'),
        ...P.box(S([0, -0.2, 0.92]), S([0.5, 1.5, 0.22]), 'hull2', { ch: 0.12 }),
        ...wing(1), ...wing(-1),
        ...[-1, 1].flatMap((sd) => P.box(S([sd * 2.15, -1.05, 0.5]), S([0.06, 0.7, 0.14]), 'accent')),
        ...[-1, 1].flatMap((sd) => P.box(S([sd * 0.55, -1.1, 0.95]), S([0.08, 0.7, 0.55]), 'hull2', { ch: 0.03 })),
        ...P.pipe(S([0, -1.3, 0.55]), S([0, -1.75, 0.55]), 0.3 * k, 'dark', 10),
        ...P.prism(S([0, -1.78, 0]), 0.22 * k, 0.22 * k, 0.4 * k, 0.7 * k, 'drive', 10).map((f) => ({ ...f, corners: f.corners.map((c) => [c[0], c[1] + (c[2] - 0.55 * k) * 0, c[2]]) })),
        ...P.box(S([0, -1.8, 0.55]), S([0.4, 0.05, 0.4]), 'drive'),
        ...[-0.25, 0.25].flatMap((x) => P.pipe(S([x, 1.0, 0.18]), S([x, 2.4, 0.18]), 0.06 * k, 'dark', 6)),
      ];
    },
  }),
  // a perch drone: three ducted fans in a triangle round an armoured hub, a missile rack on its back, a sensor ball slung
  // under it with a red eye; it holds high and far, and lobs homing missiles down
  kite: Object.freeze({
    label: 'kite drone', reads: 'three ducted fans in a triangle round an armoured hub, a missile rack on its back, a red-eyed sensor ball under it',
    size: 1.9, hp: 4, rof: 0.5, range: 1800, points: 140, flies: true,
    parts: () => {
      const k = 0.7, S = (v) => v.map((x) => x * k);
      const fan = (a) => { const x = Math.cos(a) * 1.75, y = Math.sin(a) * 1.75; return [
        ...P.pipe(S([Math.cos(a) * 0.6, Math.sin(a) * 0.6, 0.7]), S([x * 0.78, y * 0.78, 0.7]), 0.12 * k, 'dark', 6),
        ...P.prism(S([x, y, 0]), 0.78 * k, 0.78 * k, 0.45 * k, 0.9 * k, 'hull2', 12),
        ...P.prism(S([x, y, 0]), 0.6 * k, 0.6 * k, 0.9 * k, 0.93 * k, 'drive', 12),
        ...P.prism(S([x, y, 0]), 0.6 * k, 0.6 * k, 0.4 * k, 0.46 * k, 'drive', 12),
        ...P.prism(S([x, y, 0]), 0.17 * k, 0.17 * k, 0.5 * k, 0.96 * k, 'dark', 6),
        // (its blades across the burning face, three, as a Gnat's)
        ...[0, 1, 2].flatMap((i) => P.box([x * k, y * k, 0.95 * k], [0.1 * k, 1.15 * k, 0.03 * k], 'dark').map((f) => ({ ...f, corners: f.corners.map((c) => { const b = (i * Math.PI) / 3 + 0.4, dx = c[0] - x * k, dy = c[1] - y * k; return [x * k + dx * Math.cos(b) - dy * Math.sin(b), y * k + dx * Math.sin(b) + dy * Math.cos(b), c[2]]; }) }))),
      ]; };
      return [
        ...P.prism(S([0, 0, 0]), 0.85 * k, 0.85 * k, 0.45 * k, 1.05 * k, 'hull', 6),
        ...P.dome(S([0, 0, 1.05]), 0.75 * k, 0.75 * k, 1.05 * k, 0.3 * k, 'hull2', 6, 2),
        ...[Math.PI / 2, Math.PI / 2 + (2 * Math.PI) / 3, Math.PI / 2 + (4 * Math.PI) / 3].flatMap(fan),
        // (the rack on its back: four tubes, their mouths forward and lit)
        ...P.box(S([0, -0.1, 1.45]), S([0.9, 1.3, 0.5]), 'hull', { ch: 0.1 * k }),
        ...[-0.22, 0.22].flatMap((x) => [0.06, 0.32].flatMap((z) => P.box(S([x, 0.56, 1.33 + z]), S([0.3, 0.05, 0.2]), 'drive'))),
        ...P.box(S([0.46, -0.1, 1.45]), S([0.05, 1.0, 0.12]), 'accent'),
        // (the sensor ball slung under its hub, its eye forward)
        ...P.ball(S([0, 0.25, 0.25]), 0.36 * k, 'dark', 10, 4),
        ...P.box(S([0, 0.58, 0.25]), S([0.24, 0.06, 0.14]), 'sensor'),
        ...P.pipe(S([0.3, -0.5, 1.6]), S([0.3, -0.5, 2.5]), 0.03 * k, 'dark', 6),
      ];
    },
  }),
  // the gunship: twice a frame's length, a long armoured hull on four big ducted fans out on arms, a chin gatling under a
  // slit-eyed nose, a missile pod on each stub wing, a tail boom with a fin; it circles, then hangs and barrages
  harrow: Object.freeze({
    label: 'harrow gunship', reads: 'a long armoured hull on four big ducted fans, a chin gatling, a missile pod on each stub wing, a finned tail',
    size: 2.6, hp: 30, rof: 8, range: 1800, points: 1500, flies: true,
    // (laid out at its own metres, then drawn at three quarters of them: some 16 m nose to tail as drawn, twice a frame)
    parts: () => harrowParts().map((f) => ({ ...f, corners: f.corners.map((c) => c.map((v) => v * 0.76)) })),
  }),
  // the heavy gunship: a high-winged hull on four great propellers, its guns out of its left side; it flies a banked
  // turn round the frame at height, its broadside on it, and cannot bring its guns to bear on a frame right under it
  thunderhead: Object.freeze({
    label: 'thunderhead gunship', reads: 'a quad drone at a gunship\'s scale: a heavy armoured hull on an X of armoured arms, four great rotors turning flat in armoured ducts under grilles, a rail cannon and a chin gun slung forward',
    size: 8.8, hp: 60, rof: 9, range: 800, points: 4000, flies: true,
    parts: thunderheadParts, hubs: thunderHubs, turns: THUNDER_TURN,
  }),
  // an artillery truck: six wheels under a long bed, a cab forward, outriggers braced on the ground, and on the bed a
  // launcher rack raised toward the sky, eight tubes with their missiles' noses showing; it hangs back and lobs homing salvos
  hammer: Object.freeze({
    label: 'hammer carrier', reads: 'a six-wheeled truck, outriggers braced, a raised rack of eight missile tubes over the bed',
    size: 4.2, hp: 7, rof: 0.8, range: 1600, points: 220,
    parts: () => {
      const rackAt = [0, -1.6, 2.2], rack = [
        ...P.box([0, -1.6, 2.9], [2.9, 3.6, 1.5], 'hull', { ch: 0.25 }),
        ...P.box([1.47, -1.6, 2.9], [0.05, 3.0, 0.22], 'accent'),
        ...[-1, 1].flatMap((sx) => [-0.55, 0.55].flatMap((dz) => [-0.62, -0.2, 0.2, 0.62].slice(0, 2).flatMap((xi, i) => {
          const x = sx * (0.42 + i * 0.68), z = 2.9 + dz;
          return [...P.prism([x, 0.2, z], 0.26, 0.26, 0, 0, 'dark', 8).slice(0, 0), ...P.box([x, 0.25, z], [0.5, 0.08, 0.5], 'dark'), ...P.box([x, 0.27, z], [0.22, 0.06, 0.22], 'drive')];
        }))),
      ];
      return [
        ...P.box([0, 0, 1.15], [3.2, 8.4, 0.7], 'dark', { ch: 0.2 }),
        ...P.box([0, 3.05, 2.0], [3.0, 2.3, 1.9], 'hull2', { ch: 0.55 }),
        ...P.box([0, 4.22, 2.35], [2.1, 0.08, 0.32], 'sensor'),
        ...P.box([0, 2.9, 3.05], [2.3, 1.5, 0.22], 'hull', { ch: 0.3 }),
        ...[-1, 1].flatMap((s2) => [2.7, 0.2, -2.6].flatMap((y) => P.wheel([s2 * 1.55, y, 0.62], 0.62, 0.55, 'dark', 12))),
        ...[-1, 1].flatMap((s2) => [1.0, -3.4].flatMap((y) => [...P.pipe([s2 * 1.6, y, 1.2], [s2 * 2.6, y, 0.15], 0.11, 'hull2', 6), ...P.box([s2 * 2.7, y, 0.07], [0.6, 0.6, 0.14], 'dark')])),
        ...P.box([0, -1.6, 1.75], [1.4, 1.6, 0.5], 'hull2', { ch: 0.15 }),
        ...tiltX(rack, rackAt, 0.62),
      ];
    },
  }),
  // a shield-bearer: a stocky walker behind a tall slab of armour, its vision slit lit, a cannon reaching round the slab's
  // edge; it advances behind it, and its front is shut until the slab is broken, it is flanked or kicked aside
  bastion: Object.freeze({
    label: 'bastion walker', reads: 'a stocky walker behind a tall slab shield with a lit slit, a cannon round its edge',
    size: 3.4, hp: 9, rof: 1.2, range: 1100, points: 260,
    parts: () => [
      // (the legs: thick, short, plated feet)
      ...[-1, 1].flatMap((s2) => [
        ...P.box([s2 * 1.05, -0.2, 0.2], [1.1, 1.8, 0.4], 'dark', { ch: 0.3 }),
        ...P.pipe([s2 * 1.05, -0.3, 0.35], [s2 * 1.0, -0.6, 1.7], 0.32, 'hull2', 8),
        ...P.ball([s2 * 1.0, -0.6, 1.75], 0.4, 'dark', 8, 3),
        ...P.pipe([s2 * 1.0, -0.6, 1.75], [s2 * 0.8, -0.3, 2.7], 0.36, 'hull2', 8),
      ]),
      // (the body: a squat hull behind the slab)
      ...P.box([0, -0.5, 3.2], [2.5, 1.9, 1.5], 'hull', { ch: 0.45 }),
      ...P.box([0, -0.9, 4.1], [1.6, 1.2, 0.4], 'hull2', { ch: 0.3 }),
      // (the slab: tall and broad ahead of it, its edges red, a lit slit to see over)
      ...P.box([0, 1.15, 2.75], [3.4, 0.45, 4.6], 'hull2', { ch: 0.35 }),
      ...P.box([0, 1.4, 2.75], [3.0, 0.08, 4.1], 'hull', { ch: 0.2 }),
      ...[-1, 1].flatMap((s2) => P.box([s2 * 1.66, 1.2, 2.75], [0.08, 0.5, 4.4], 'accent')),
      ...P.box([0, 1.46, 4.3], [1.6, 0.06, 0.18], 'sensor'),
      ...[-0.7, 0.7].flatMap((x) => P.box([x, 1.46, 2.3], [0.5, 0.04, 2.0], 'dark', { ch: 0.05 })),
      // (the cannon: from the body's right, past the slab's edge)
      ...P.box([1.75, 0.1, 3.4], [0.6, 1.4, 0.6], 'dark', { ch: 0.15 }),
      ...P.pipe([1.95, 0.6, 3.45], [1.95, 3.3, 3.45], 0.17, 'dark', 8),
      ...P.pipe([1.95, 3.0, 3.45], [1.95, 3.35, 3.45], 0.24, 'hull2', 8),
    ],
  }),
  // two backward-kneed legs under an enclosed cab, a red visor, twin chin guns, an antenna: it stands its ground
  walker: Object.freeze({
    label: 'personnel walker', reads: 'an enclosed cab on two backward-kneed legs, a red visor, twin chin guns',
    size: 3, hp: 5, rof: 1.6, range: 1200, points: 150,
    parts: () => [
      ...[-1, 1].flatMap((s) => [
        ...P.box([s * 0.95, 0.35, 0.16], [0.95, 1.7, 0.32], 'dark', { ch: 0.25 }),
        ...P.pipe([s * 0.95, 0.15, 0.3], [s * 0.95, -0.45, 1.85], 0.19, 'dark', 8),
        ...P.ball([s * 0.95, -0.45, 1.85], 0.3, 'hull2', 8, 3),
        ...P.pipe([s * 0.95, -0.45, 1.85], [s * 0.72, 0.15, 3.05], 0.24, 'hull2', 8),
      ]),
      ...P.box([0, 0, 3.12], [2.0, 0.95, 0.5], 'dark', { ch: 0.2 }),
      ...P.box([0, 0.25, 3.95], [1.9, 2.3, 1.3], 'hull', { ch: 0.5 }),
      ...P.box([0, -0.2, 4.68], [1.4, 1.6, 0.2], 'hull2', { ch: 0.4 }),
      ...P.box([0, 1.42, 4.0], [1.25, 0.08, 0.34], 'sensor'),
      ...P.box([0.97, 0.3, 3.95], [0.06, 1.6, 0.16], 'accent'),
      ...twin(1.0, 2.45, 3.42, 1.1, 0.09),
      ...P.pipe([0.62, -0.6, 4.75], [0.62, -0.6, 5.7], 0.04, 'dark', 6),
    ],
  }),
  // A SPIDER BOT: a crawler that walks the ground to what it is sent at and cuts into it at its mouth. A low armoured body
  // in three (a wedge of a head, a thorax the legs hang from, a swollen abdomen behind it, orange so it reads on grey
  // rock), six legs on high knees in two tripods, a cluster of red eyes across its brow and a pair of mandibles with a
  // lit plasma cutter between them, the end it leads with. Each leg is its own bone (`legs`: their hips, drawn metres),
  // the figure's `roll` clip swinging them in their tripods and lifting each as it comes forward.
  crawler: Object.freeze({
    label: 'spider bot', reads: 'a low armoured crawler on six high-kneed legs, a red-eyed wedge of a head with mandibles and a lit cutter, an orange abdomen behind',
    size: 2.2, hp: 3, rof: 6, range: 60, points: 80,
    livery: Object.freeze({ hull: '#5b626b', hull2: '#e2632d', accent: '#e9e4d6' }),
    parts: () => [
      // (the thorax the legs hang from, the head before it, the abdomen behind)
      ...P.box([0, 0.15, 1.05], [1.5, 1.3, 0.62], 'hull', { ch: 0.22 }),
      ...P.box([0, 0.15, 1.42], [1.1, 0.9, 0.16], 'dark', { ch: 0.06 }),
      ...P.box([0, 1.08, 0.98], [1.05, 0.66, 0.5], 'hull', { ch: 0.2 }),
      ...P.box([0, 1.2, 1.24], [0.8, 0.42, 0.12], 'dark', { ch: 0.05 }),
      ...[-0.3, -0.1, 0.1, 0.3].map((x) => P.box([x, 1.42, 1.08 + (Math.abs(x) < 0.2 ? 0.07 : 0)], [0.12, 0.05, 0.1], 'sensor')).flat(),
      ...P.dome([0, -0.95, 0.72], 0.85, 1.05, 0.72, 0.62, 'hull2', 12, 3),
      ...P.prism([0, -0.95, 0], 0.86, 1.06, 0.62, 0.74, 'dark', 12),
      ...P.box([0, -0.95, 1.36], [0.12, 1.2, 0.06], 'accent'),
      // (its mandibles and the cutter lit between them)
      ...[-1, 1].flatMap((sd) => P.pipe([sd * 0.3, 1.32, 0.86], [sd * 0.14, 1.92, 0.66], 0.08, 'dark', 6)),
      ...P.box([0, 1.88, 0.68], [0.12, 0.14, 0.1], 'drive'),
      // (six legs: each from its hip up to a high knee and down to a foot, its own bone)
      ...CRAWLER_LEGS.flatMap(([hx, hy, kx, ky, fx, fy], i) => [
        ...P.ball([hx, hy, 1.05], 0.2, 'dark', 8, 3),
        ...P.pipe([hx, hy, 1.05], [kx, ky, 1.85], 0.12, 'hull', 6),
        ...P.ball([kx, ky, 1.85], 0.15, 'dark', 8, 3),
        ...P.pipe([kx, ky, 1.85], [fx, fy, 0.08], 0.08, 'dark', 6),
        ...P.box([fx, fy, 0.06], [0.18, 0.18, 0.12], 'accent'),
      ].map((f) => ({ ...f, bone: `leg${i}` }))),
    ],
    legs: () => CRAWLER_LEGS.map(([hx, hy]) => [hx * GROUNDFORCE_SCALE, hy * GROUNDFORCE_SCALE, 1.05 * GROUNDFORCE_SCALE]),
  }),
  // THE PATROL SHIP (`part`s of one boss: never fielded alone): a Rock Hydra patrol ship that comes down over a field
  // on lift engines, the size of a building (some 110 m long as drawn). Its HULL: a long armoured body with a stepped
  // prow, a raised spine, a bridge block aft lit red across its windows, plated flanks banded in the company's orange, a
  // stern of main drive bells (cold while it hangs on its lift); four LIFT PODS slung under its quarters (`patrol-pod`),
  // each a cowled nacelle with its drive glowing under it, and gun TURRETS on its back, its flanks and its chin
  // (`patrol-gun`). The pods and the turrets are their own bodies riding on the hull (gameworld/frame-goal.js `ship`).
  patrol: Object.freeze({
    label: 'patrol ship', reads: 'a long armoured ship on lift engines, a stepped prow, a raised spine and a red-windowed bridge aft, orange bands down its plated flanks',
    size: 18, hp: 60, rof: 0, range: 0, points: 0, flies: true, part: true,
    livery: Object.freeze({ hull: '#6b727b', hull2: '#4c535c', accent: '#e2632d' }),
    parts: () => [
      // (the body: a long armoured box over a narrower keel, its plated flanks and the orange band down each)
      ...P.box([0, -2, 4.6], [15, 34, 6.2], 'hull', { ch: 1.6 }),
      ...P.box([0, -2, 1.3], [10.5, 30, 2.4], 'hull2', { ch: 1 }),
      ...[-1, 1].flatMap((sd) => [
        ...P.box([sd * 7.55, -2, 5.6], [0.18, 30, 0.9], 'accent'),
        ...[-14, -6, 2, 10].map((y) => P.box([sd * 7.45, y, 3.6], [0.3, 6.6, 2.2], 'hull2', { ch: 0.4 })).flat(),
      ]),
      // (the stepped prow: three tiers narrowing forward, its chin and a sensor slit)
      ...P.box([0, 17.5, 4.2], [12.5, 5, 5.2], 'hull', { ch: 1.4 }),
      ...P.box([0, 21.4, 3.7], [9, 3.4, 3.8], 'hull', { ch: 1.1 }),
      ...P.box([0, 24.1, 3.3], [5.6, 2.6, 2.6], 'hull2', { ch: 0.8 }),
      ...P.box([0, 25.42, 3.5], [3.4, 0.1, 0.4], 'sensor'),
      // (the raised spine and the bridge block aft, its windows lit red)
      ...P.box([0, 2, 8.4], [5, 24, 1.6], 'hull2', { ch: 0.6 }),
      ...P.box([0, -12, 9.8], [8, 7, 3.4], 'hull', { ch: 1 }),
      ...P.box([0, -8.46, 10.2], [6.4, 0.1, 0.8], 'sensor'),
      ...[-1, 1].map((sd) => P.box([sd * 4.02, -12, 10.2], [0.1, 5, 0.6], 'sensor')).flat(),
      ...P.pipe([1.8, -13.5, 11.5], [1.8, -13.5, 15], 0.18, 'dark', 6),
      ...P.pipe([-2.2, -12.5, 11.5], [-2.2, -12.5, 13.6], 0.24, 'dark', 6),
      // (the stern: three main drive bells, cold, their throats dark)
      ...[-4.5, 0, 4.5].flatMap((x) => [
        ...P.box([x, -19.6, 4.6], [3.6, 1.2, 3.6], 'dark', { ch: 0.4 }),
        ...P.prism([x, -20.8, 4.6], 1.6, 1.6, -0.6, 0.6, 'dark', 10).map((f) => ({ ...f, corners: f.corners.map((c) => [c[0], -20.8 + (c[2] - 0) - 0, 4.6 + (c[1] + 20.8)]) })),
      ]),
      // (the pods' pylons, the pods themselves their own bodies)
      ...PATROL_PODS.flatMap(([x, y]) => P.box([x * 0.72, y, 2.2], [Math.abs(x) * 0.5, 2.2, 1.2], 'dark', { ch: 0.3 })),
    ],
  }),
  // a lift pod off the patrol ship: a cowled nacelle, its drive glowing under it, a red light on its cowl
  'patrol-pod': Object.freeze({
    label: 'lift pod', reads: 'a cowled lift engine nacelle, its drive glowing under it',
    size: 2.6, hp: 8, rof: 0, range: 0, points: 0, flies: true, part: true,
    livery: Object.freeze({ hull: '#6b727b', hull2: '#4c535c', accent: '#e2632d' }),
    parts: () => [
      ...P.prism([0, 0, 0], 2.3, 2.3, -1.6, 1.6, 'hull', 14),
      ...P.prism([0, 0, 0], 2.42, 2.42, 0.3, 0.8, 'accent', 14),
      ...P.prism([0, 0, 0], 2.0, 2.0, 1.6, 2.1, 'hull2', 14),
      ...P.prism([0, 0, 0], 1.9, 1.9, -2.0, -1.6, 'dark', 14),
      ...P.prism([0, 0, 0], 1.6, 1.6, -2.08, -2.0, 'drive', 14),
      ...P.box([0, 2.3, 1.2], [0.5, 0.12, 0.3], 'sensor'),
    ],
  }),
  // a gun turret off the patrol ship: a squat armoured housing on a ring, twin long barrels forward, a red eye
  'patrol-gun': Object.freeze({
    label: 'ship turret', reads: 'a squat armoured turret on a ring, twin long barrels, a red eye',
    size: 1.8, hp: 6, rof: 1.2, range: 900, points: 0, part: true,
    livery: Object.freeze({ hull: '#6b727b', hull2: '#4c535c', accent: '#e2632d' }),
    parts: () => [
      ...P.prism([0, 0, 0], 1.5, 1.5, 0, 0.4, 'dark', 12),
      ...P.box([0, 0, 0.95], [2.2, 2.4, 1.1], 'hull', { ch: 0.4 }),
      ...P.box([0, -0.4, 1.56], [1.6, 1.3, 0.2], 'accent', { ch: 0.1 }),
      ...P.box([0, 1.22, 1.05], [0.9, 0.08, 0.2], 'sensor'),
      ...twin(1.1, 3.9, 0.95, 0.7, 0.14),
    ],
  }),
  // THE IRON ROSE (a PROP: stood and moved by a level's scene): the company's mining tender, the ship that tows rock and
  // lowers the Roman Candles onto it. Some 160 m as drawn: a long off-white hull banded in steel blue, a raised bridge
  // forward with its windows lit warm, two cable gantries amidships with their drums and the cables hanging, cargo
  // cradles slung under its belly, radiator fins down its flanks, three drive bells aft burning blue-white.
  'iron-rose': Object.freeze({
    label: 'iron rose', reads: 'a long off-white mining tender banded in steel blue, a raised bridge forward with warm-lit windows, two cable gantries amidships, cradles under its belly, three drive bells aft',
    size: 22, hp: 1, rof: 0, range: 0, points: 0, prop: true, flies: true,
    livery: Object.freeze({ hull: '#c9ccd0', hull2: '#3d5a73', accent: '#d9a441' }),
    parts: () => [
      ...P.box([0, 0, 5], [12, 50, 9], 'hull', { ch: 2 }),
      ...P.box([0, 26.5, 4.4], [9, 4, 6.8], 'hull', { ch: 1.6 }),
      ...[-1, 1].map((sd) => P.box([sd * 6.05, 0, 6.2], [0.2, 46, 1.2], 'hull2')).flat(),
      ...P.box([0, 0, 9.65], [7, 44, 0.3], 'hull2'),
      // (the bridge forward, its windows lit warm across its face and down its sides)
      ...P.box([0, 18, 11.2], [9, 9, 4], 'hull', { ch: 1 }),
      ...P.box([0, 22.55, 11.6], [7.4, 0.1, 1.2], 'drive'),
      ...[-1, 1].map((sd) => P.box([sd * 4.55, 18, 11.6], [0.1, 6.5, 1], 'drive')).flat(),
      ...P.pipe([2.5, 15, 13.2], [2.5, 15, 17.5], 0.2, 'dark', 6),
      // (two cable gantries amidships: legs, a crossbeam, a drum, the cables hanging over the side)
      ...[4, -10].flatMap((y) => [
        ...[-1, 1].flatMap((sd) => P.pipe([sd * 5.5, y, 9.6], [sd * 5.5, y, 17], 0.45, 'dark', 8)),
        ...P.box([0, y, 17.4], [13, 1.4, 1], 'hull2', { ch: 0.3 }),
        ...P.prism([0, y, 0], 1.6, 1.6, 15.2, 16.6, 'accent', 12),
        ...[-1, 1].flatMap((sd) => P.pipe([sd * 6.2, y, 17], [sd * 6.6, y, 2], 0.08, 'dark', 4)),
      ]),
      // (cradles under its belly, radiator fins down its flanks)
      ...[14, -2, -18].flatMap((y) => P.box([0, y, 0.2], [8, 7, 1.4], 'hull2', { ch: 0.4 })),
      ...[-1, 1].flatMap((sd) => [-6, -14].map((y) => P.box([sd * 9, y, 6], [6, 5, 0.25], 'dark')).flat()),
      // (aft: three drive bells, burning)
      ...[-3.8, 0, 3.8].flatMap((x) => [
        ...P.box([x, -25.6, 5], [3.2, 1.6, 3.2], 'dark', { ch: 0.3 }),
        ...P.prism([x, -27, 5], 1.5, 1.5, -1, 1, 'dark', 12).map((f) => ({ ...f, corners: f.corners.map((c) => [c[0], -27 + c[2], 5 + (c[1] + 27)]) })),
        ...P.prism([x, -28.05, 5], 1.2, 1.2, -0.05, 0.05, 'drive', 12).map((f) => ({ ...f, corners: f.corners.map((c) => [c[0], -28.05 + c[2], 5 + (c[1] + 28.05)]) })),
      ]),
    ],
  }),
  // A BRIDGE SET (a PROP, drawn at a person's scale: a captain stood in it is seen through it, the talk box's live face):
  // a deck, a back wall of three dark viewports in their frames, consoles down each side lit amber and red, a chair
  'bridge-set': Object.freeze({
    label: 'bridge set', reads: 'a ship\'s bridge: a deck, a back wall of three dark viewports in their frames, lit consoles each side, a captain\'s chair',
    size: 2, hp: 1, rof: 0, range: 0, points: 0, prop: true,
    livery: Object.freeze({ hull: '#4a525c', hull2: '#2c3138', accent: '#d9a441' }),
    parts: () => [
      ...P.box([0, 0, -0.04], [4.4, 3.4, 0.08], 'hull2'),
      ...P.box([0, -1.3, 0.75], [4.4, 0.12, 1.5], 'hull', { ch: 0.04 }),
      ...[-1.3, 0, 1.3].flatMap((x) => [...P.box([x, -1.22, 0.85], [1.1, 0.04, 0.8], 'dark'), ...P.box([x, -1.2, 1.27], [1.16, 0.06, 0.05], 'hull2'), ...P.box([x, -1.2, 0.43], [1.16, 0.06, 0.05], 'hull2')]),
      ...[-1, 1].flatMap((sd) => [
        ...P.box([sd * 1.85, -0.3, 0.4], [0.5, 1.6, 0.8], 'hull', { ch: 0.04 }),
        ...P.box([sd * 1.85, -0.3, 0.82], [0.46, 1.5, 0.04], 'hull2'),
        ...[-0.8, -0.4, 0, 0.3].map((y, i) => P.box([sd * 1.85, y, 0.85], [0.3, 0.1, 0.02], i % 2 ? 'sensor' : 'drive')).flat(),
      ]),
      ...P.box([0, 0.9, 0.25], [0.6, 0.6, 0.12], 'hull2'),
      ...P.box([0, 1.15, 0.55], [0.6, 0.1, 0.6], 'hull2'),
    ],
  }),
  // A PROP, not a foe (`prop`: stood by a level's scene, never fielded by a stage): a ROMAN CANDLE, a pusher rocket that
  // a mining ship lowers onto a rock on cables and drills in, its bell to the sky. Its drill spike under its foot (z < 0)
  // goes into the ground as it is set down; a braced collar, a long tank body banded twice, the throat and the bell.
  candle: Object.freeze({
    label: 'roman candle', reads: 'a tall pusher rocket on a braced drilled foot, banded tank body, a wide bell to the sky',
    size: 2.2, hp: 1, rof: 0, range: 0, points: 0, prop: true,
    // (its bell's mouth, life metres: where its drive's plume leaves it, scene/channels/plume.js)
    bell: Object.freeze({ at: Object.freeze([0, 0, 15.55]), r: 1.7 }),
    parts: () => [
      ...P.prism([0, 0, 0], 0.3, 0.3, -3, -1.5, 'dark', 8),
      ...P.prism([0, 0, 0], 0.55, 0.55, -1.5, 0, 'dark', 8),
      ...P.prism([0, 0, 0], 2.2, 2.2, 0, 0.6, 'dark', 10),
      ...[0, 1, 2].flatMap((i) => { const a = (i * 2 * Math.PI) / 3; return P.pipe([Math.cos(a) * 1.95, Math.sin(a) * 1.95, 0.4], [Math.cos(a) * 1.3, Math.sin(a) * 1.3, 3.2], 0.16, 'hull2', 6); }),
      ...P.prism([0, 0, 0], 1.4, 1.4, 0.6, 12, 'hull', 12),
      ...P.prism([0, 0, 0], 1.6, 1.6, 3, 5, 'hull2', 12),
      ...P.prism([0, 0, 0], 1.6, 1.6, 8, 10, 'hull2', 12),
      ...P.prism([0, 0, 0], 1.43, 1.43, 6, 6.4, 'accent', 12),
      ...P.prism([0, 0, 0], 1.43, 1.43, 11, 11.3, 'accent', 12),
      ...P.box([0, 1.62, 9], [0.5, 0.06, 0.2], 'sensor'),
      ...P.box([0, -1.62, 9], [0.5, 0.06, 0.2], 'sensor'),
      ...P.prism([0, 0, 0], 1.0, 1.0, 12, 12.6, 'dark', 12),
      ...P.prism([0, 0, 0], 1.3, 1.3, 12.6, 14, 'dark', 12),
      ...P.prism([0, 0, 0], 1.8, 1.8, 14, 15.6, 'dark', 12),
      ...P.prism([0, 0, 0], 1.7, 1.7, 15.5, 15.55, 'drive', 12),
    ],
  }),
  // BLOOMQUARRY (the company's station outside Mars's orbit, Warlords of Mars's mission three): props stood by a level's scenes.
  // ITS MASS DRIVER: a stationary launcher that throws broken rock down to Mars. A rail some 120 m long (300 as drawn)
  // climbing off a long low capacitor hall at its breech, a tube down its length through coil collars, every third
  // banded with a lit ring, carried on A-frame pylons; a sled at the breech, a muzzle ring at the top lit hot.
  'mass-driver': Object.freeze({
    label: 'mass driver', reads: 'a long inclined launch rail of coil collars on A-frame pylons, off a low capacitor hall, a lit muzzle ring at its top',
    size: 30, hp: 1, rof: 0, range: 0, points: 0, prop: true,
    livery: Object.freeze({ hull: '#b9bec4', hull2: '#565d66', accent: '#d9a441' }),
    // (its rail's mouth, life metres: where a thrown rock leaves it)
    muzzle: Object.freeze([0, DRIVER.run * Math.cos(DRIVER.climb), DRIVER.base + DRIVER.run * Math.sin(DRIVER.climb)]),
    parts: () => {
      const D = DRIVER, c = Math.cos(D.climb), sn = Math.sin(D.climb), at = (u) => [0, u * c, D.base + u * sn];
      // (a collar: a short wide drum about the rail's axis, built upright at the origin and tipped onto the climb)
      const collar = (u, r, h, role) => shift(tiltX(P.prism([0, 0, 0], r, r, -h / 2, h / 2, role, 12), [0, 0, 0], D.climb - Math.PI / 2), at(u));
      const out = [
        // (the capacitor hall at the breech: long and low, its roof ribbed, a row of lit ports down each side)
        ...P.box([0, -14, 5], [34, 38, 10], 'hull2', { ch: 1 }),
        ...[-28, -21, -14, -7, 0].flatMap((y) => P.box([0, y, 10.3], [32, 2, 0.8], 'hull', { ch: 0.3 })),
        ...[-1, 1].flatMap((sd) => [-28, -21, -14, -7, 0].flatMap((y) => P.box([sd * 17.05, y, 6.5], [0.1, 3.2, 1.2], 'drive'))),
        // (the rail: a tube the whole run, a spine under it)
        ...P.pipe(at(-4), at(D.run), 2.4, 'hull2', 10),
        ...P.pipe([0, -4 * c, D.base - 4 - 4 * sn], [0, D.run * c, D.base - 4 + D.run * sn], 1.4, 'dark', 8),
        // (the sled at the breech, and the muzzle ring lit hot at the top)
        ...shift(tiltX(P.box([0, 0, 0], [5, 7, 4], 'accent', { ch: 0.5 }), [0, 0, 0], D.climb), at(2)),
        ...collar(D.run, 8, 3, 'hull'), ...collar(D.run + 1.6, 6.6, 0.4, 'drive'),
      ];
      // (the coil collars down its length, every third banded lit)
      for (let u = D.coil, k = 0; u < D.run - 2; u += D.coil, k++) { out.push(...collar(u, 6, 2.2, 'hull')); if (k % 3 === 0) out.push(...collar(u, 6.1, 0.45, 'drive')); }
      // (its pylons: an A-frame every so often, from the ground to the spine)
      for (let u = 22; u < D.run; u += 22) { const p = at(u); out.push(...[-1, 1].flatMap((sd) => P.pipe([sd * 12, p[1], 0], [0, p[1], p[2] - 4], 1.3, 'hull2', 8)), ...P.box([0, p[1], 0.6], [27, 4, 1.2], 'dark')); }
      return out;
    },
  }),
  // ITS DOCKING CRADLE: the berth a tender settles into: a long deck, a wall down each side with clamp arms out over it
  // and docking lights along its top, a gangway tower at its head with lit windows, a boom crane over it
  'dock-cradle': Object.freeze({
    label: 'docking cradle', reads: 'a long berth deck between two clamp walls with docking lights along their tops, a lit gangway tower at its head, a boom crane over it',
    size: 26, hp: 1, rof: 0, range: 0, points: 0, prop: true,
    livery: Object.freeze({ hull: '#9aa1a9', hull2: '#4a525c', accent: '#d9a441' }),
    parts: () => [
      ...P.box([0, 0, 0.75], [26, 66, 1.5], 'hull2', { ch: 0.4 }),
      ...P.box([0, 0, 1.55], [16, 60, 0.1], 'dark'),
      ...[-1, 1].flatMap((sd) => [
        ...P.box([sd * 13.5, 0, 6], [2.4, 64, 12], 'hull', { ch: 0.5 }),
        ...[-24, -8, 8, 24].flatMap((y) => [...P.box([sd * 10.5, y, 10.5], [4.5, 3, 1.4], 'accent', { ch: 0.3 }), ...P.box([sd * 8.4, y, 9.6], [0.6, 2.6, 3], 'hull2')]),
        ...[-30, -20, -10, 0, 10, 20, 30].flatMap((y) => P.box([sd * 13.5, y, 12.15], [1, 1, 0.3], (y / 10) % 2 ? 'sensor' : 'drive')),
      ]),
      // (the gangway tower at its head, its windows lit, a walkway out over the deck)
      ...P.box([0, 38, 11], [14, 8, 22], 'hull', { ch: 0.6 }),
      ...[5, 9.5, 14, 18.5].flatMap((z) => P.box([0, 33.95, z], [11, 0.1, 1.6], 'drive')),
      ...P.box([0, 30, 14.5], [3, 8, 1.2], 'hull2'),
      // (a boom crane over the berth from the tower)
      ...P.pipe([9, 38, 22], [9, 38, 30], 0.8, 'hull2', 8),
      ...P.pipe([9, 38, 30], [9, 0, 26], 0.6, 'accent', 8),
      ...P.pipe([9, 0, 26], [9, 0, 16], 0.08, 'dark', 4),
    ],
  }),
  // A BREAKER GANTRY: the yard's rock-cutter, a portal gantry over a rock: two legs on rails, a beam across, a carriage
  // on it with cutting heads reaching down, their tips lit white-hot
  'breaker-gantry': Object.freeze({
    label: 'breaker gantry', reads: 'a portal gantry on two legs with a carriage across its beam, cutting heads reaching down, their tips lit white-hot',
    size: 16, hp: 1, rof: 0, range: 0, points: 0, prop: true,
    livery: Object.freeze({ hull: '#c7a23e', hull2: '#4f555d', accent: '#2c3036' }),
    parts: () => [
      ...[-1, 1].flatMap((sd) => [
        ...P.box([sd * 16, 0, 0.6], [4, 14, 1.2], 'hull2'),
        ...P.pipe([sd * 16, -4, 1.2], [sd * 15, 0, 22], 1.1, 'hull', 8), ...P.pipe([sd * 16, 4, 1.2], [sd * 15, 0, 22], 1.1, 'hull', 8),
      ]),
      ...P.box([0, 0, 23], [34, 3.4, 3], 'hull', { ch: 0.4 }),
      ...P.box([3, 0, 20.4], [7, 5, 2.6], 'hull2', { ch: 0.3 }),
      ...[-1.6, 1.6].flatMap((x) => [...P.pipe([3 + x, 0, 19], [3 + x, 0, 9], 0.5, 'accent', 8), ...P.box([3 + x, 0, 8.6], [0.8, 0.8, 0.8], 'drive')]),
      ...P.box([0, 0, 25], [1.2, 1.2, 0.6], 'sensor'),
    ],
  }),
  // A HAULER: the yard's tug, a cab with lit windows on a frame of beams, claws under it gripping a chunk of rock, its
  // drives aft
  hauler: Object.freeze({
    label: 'hauler', reads: 'a small yard tug: a cab with lit windows on a frame of beams, claws gripping a chunk of rock, two drives aft',
    size: 8, hp: 1, rof: 0, range: 0, points: 0, prop: true, flies: true,
    livery: Object.freeze({ hull: '#d8d2c4', hull2: '#565d66', accent: '#d9a441', dark: '#4b4038' }),
    parts: () => [
      ...P.box([0, 5, 5], [5, 4, 3.2], 'hull', { ch: 0.5 }),
      ...P.box([0, 7.05, 5.4], [4, 0.1, 1.2], 'drive'),
      ...[-1, 1].flatMap((sd) => [...P.box([sd * 2.2, -1, 5], [0.8, 12, 0.8], 'hull2'), ...P.pipe([sd * 2.4, 1, 4.6], [sd * 3.2, 1, 1], 0.35, 'accent', 6), ...P.pipe([sd * 2.4, -3, 4.6], [sd * 3.2, -3, 1], 0.35, 'accent', 6)]),
      ...P.box([0, -1, 1.6], [5.2, 6, 3.6], 'dark', { ch: 1.2 }), ...P.box([0.6, -0.4, 3.2], [3.4, 3.6, 1.6], 'dark', { ch: 0.9 }),
      ...[-1.4, 1.4].flatMap((x) => [...shift(tiltX(P.prism([0, 0, 0], 0.9, 0.9, 0, 1.6, 'hull2', 8), [0, 0, 0], Math.PI / 2), [x, -7.2, 5]), ...P.box([x, -8.85, 5], [1.3, 0.1, 1.3], 'drive')]),
    ],
  }),
  // ITS HUB: the station's control tower and habitat over its rock: stacked blocks, ribbons of lit windows, a ring of
  // radiators, masts and a beacon
  'station-hub': Object.freeze({
    label: 'station hub', reads: 'a station\'s control tower over stacked habitat blocks, ribbons of lit windows, radiator fins, masts and a red beacon',
    size: 24, hp: 1, rof: 0, range: 0, points: 0, prop: true,
    livery: Object.freeze({ hull: '#c9ccd0', hull2: '#3d5a73', accent: '#d9a441' }),
    parts: () => [
      ...P.box([0, 0, 5], [40, 24, 10], 'hull2', { ch: 1 }),
      ...P.box([-6, 0, 15], [24, 18, 10], 'hull', { ch: 1 }),
      ...P.box([-8, 0, 30], [10, 10, 20], 'hull', { ch: 0.8 }),
      ...P.box([-8, 0, 42], [14, 14, 4], 'hull2', { ch: 0.6 }),
      ...[-1, 1].flatMap((sd) => [6.5, 9.5].flatMap((z) => P.box([0, sd * 12.05, z], [36, 0.1, 1], 'drive'))),
      ...[-1, 1].flatMap((sd) => [13, 17].flatMap((z) => P.box([-6, sd * 9.05, z], [20, 0.1, 1], 'drive'))),
      ...[-1, 1].flatMap((sd) => P.box([-8, sd * 7.05, 42], [12, 0.1, 1.4], 'drive')),
      ...[0, 1, 2, 3].flatMap((i) => P.box([10 + i * 3.5, 0, 14], [0.3, 22, 7], 'dark')),
      ...P.pipe([-8, 0, 44], [-8, 0, 56], 0.4, 'hull2', 6), ...P.box([-8, 0, 56.3], [0.8, 0.8, 0.6], 'sensor'),
      ...P.pipe([-2, 4, 44], [-2, 4, 50], 0.25, 'hull2', 6),
    ],
  }),
  // A CHUNK OF ORE: rock broken off an asteroid, the size a hauler carries and the mass driver throws
  'ore-chunk': Object.freeze({
    label: 'ore chunk', reads: 'a rough chunk of broken asteroid rock',
    size: 3, hp: 1, rof: 0, range: 0, points: 0, prop: true, flies: true,
    livery: Object.freeze({ hull: '#7a6a5c', hull2: '#5b4e44', dark: '#3a332d' }),
    // (lumps at odd tilts and turns, so no face lines up with another: broken, not cut)
    parts: () => [
      ...turnZ(tiltX(P.box([0, 0, 0], [4.6, 5.2, 3.8], 'hull2', { ch: 0.7 }), [0, 0, 0], 0.35), [0, 0, 0], 0.3).map((f) => ({ ...f, corners: f.corners.map((c) => [c[0], c[1], c[2] + 2.6]) })),
      ...shift(turnZ(tiltX(P.box([0, 0, 0], [3.4, 3, 2.6], 'hull', { ch: 0.5 }), [0, 0, 0], -0.5), [0, 0, 0], 1.1), [1.2, -0.8, 4.2]),
      ...shift(turnZ(tiltX(P.box([0, 0, 0], [3, 2.6, 2.4], 'dark', { ch: 0.5 }), [0, 0, 0], 0.7), [0, 0, 0], -0.6), [-1.6, 1.4, 1.6]),
      ...shift(turnZ(tiltX(P.box([0, 0, 0], [2.2, 2, 1.8], 'hull2', { ch: 0.4 }), [0, 0, 0], -0.9), [0, 0, 0], 2.2), [1.8, 1.6, 1.4]),
    ],
  }),
  // THE MOBILE REFINERY (Rock Hydra's, Warlords of Mars's chapter four: gameworld/frame-goal.js `fortress`): a refinery on two
  // long track units working a rock: a deck over them, a smelter tower amidships banded lit, its stack, ore hoppers, a
  // digging boom out of its front with a cutter head, a control cab over the boom with its windows lit. In FORTRESS
  // MODE its shell rises round it and its guns and power cells come up (fortress-shell, fortress-gun, fortress-cell)
  refinery: Object.freeze({
    label: 'mobile refinery', reads: 'a refinery on two long track units: a deck, a smelter tower banded lit, ore hoppers, a digging boom with a cutter head, a lit control cab',
    size: 22, hp: 1, rof: 0, range: 0, points: 0, part: true,
    livery: Object.freeze({ hull: '#8a8f96', hull2: '#4c535c', accent: '#e2632d', dark: '#2a2d31' }),
    parts: () => [
      ...[-1, 1].flatMap((sd) => [...P.box([sd * 9, 0, 2.6], [4.6, 36, 5.2], 'dark', { ch: 1.2 }), ...[-12, 0, 12].flatMap((y) => P.box([sd * 11.35, y, 2.6], [0.1, 6, 2.4], 'hull2'))]),
      ...P.box([0, 0, 7.2], [15, 34, 4.2], 'hull', { ch: 0.8 }),
      ...P.box([0, 0, 9.4], [13, 30, 0.3], 'hull2'),
      // (the smelter tower amidships, banded lit, its stack)
      ...P.prism([0, -6, 0], 4, 4, 9.4, 26, 'hull2', 12), ...[14, 19, 24].flatMap((z) => P.prism([0, -6, 0], 4.1, 4.1, z, z + 0.6, 'drive', 12)),
      ...P.prism([0, -6, 0], 1.6, 1.6, 26, 33, 'dark', 10), ...P.prism([0, -6, 0], 2, 2, 32.4, 33, 'accent', 10),
      // (the ore hoppers, the boom out of its front with its cutter, the cab over it)
      ...[-1, 1].flatMap((sd) => P.box([sd * 4.2, 6, 12], [4, 6, 5], 'hull', { ch: 0.6 })),
      ...P.pipe([0, 15, 10], [0, 30, 3], 1.2, 'hull2', 8), ...P.ball([0, 31, 2.6], 2.6, 'dark', 8, 4),
      ...P.box([0, 12.5, 13], [8, 5, 3.6], 'hull', { ch: 0.6 }), ...P.box([0, 15.05, 13.4], [7, 0.1, 1.4], 'drive'),
      ...[-1, 1].flatMap((sd) => P.box([sd * 7, 16, 10], [0.6, 0.6, 0.6], 'sensor')),
    ],
  }),
  // ITS FORTRESS SHELL: the armour a refinery raises in fortress mode: a sloped skirt down each side over its tracks, a
  // glacis across its front and its back, a bastion at each corner for a gun, hazard bands
  'fortress-shell': Object.freeze({
    label: 'fortress shell', reads: 'heavy armour raised round a refinery: side skirts, front and rear glacis, a bastion at each corner, hazard bands',
    size: 22, hp: 1, rof: 0, range: 0, points: 0, part: true,
    livery: Object.freeze({ hull: '#6b727b', hull2: '#3e444b', accent: '#e2632d', dark: '#24272b' }),
    parts: () => [
      ...[-1, 1].flatMap((sd) => [...P.box([sd * 12, 0, 6], [2.4, 38, 12], 'hull', { ch: 0.7 }), ...P.box([sd * 13.25, 0, 9.5], [0.1, 34, 0.9], 'accent')]),
      ...[-1, 1].flatMap((ey) => [...P.box([0, ey * 19.5, 5.5], [24, 2.2, 11], 'hull', { ch: 0.7 }), ...P.box([0, ey * 20.65, 8.5], [20, 0.1, 0.9], 'accent')]),
      ...[-1, 1].flatMap((sd) => [-1, 1].flatMap((ey) => [...P.box([sd * 11, ey * 17, 13], [6, 6, 3], 'hull2', { ch: 0.6 }), ...P.box([sd * 11, ey * 17, 14.6], [4, 4, 0.2], 'dark')])),
    ],
  }),
  // ITS GUNS: a heavy turret on a bastion: a ring, a squat armoured house, twin long barrels, a red eye
  'fortress-gun': Object.freeze({
    label: 'fortress gun', reads: 'a heavy armoured turret on a ring, twin long barrels, a red eye',
    size: 2.4, hp: 6, rof: 1, range: 900, points: 0, part: true,
    livery: Object.freeze({ hull: '#5f666e', hull2: '#3e444b', accent: '#e2632d' }),
    parts: () => [
      ...P.prism([0, 0, 0], 2, 2, 0, 0.5, 'dark', 12),
      ...P.box([0, -0.2, 1.3], [3, 3.4, 1.6], 'hull', { ch: 0.5 }),
      ...P.box([0, -0.7, 2.18], [2.2, 1.8, 0.2], 'accent', { ch: 0.1 }),
      ...P.box([0, 1.52, 1.4], [1.2, 0.08, 0.3], 'sensor'),
      ...twin(1.4, 5.6, 1.3, 1, 0.2),
    ],
  }),
  // ITS POWER CELLS: what holds fortress mode up: a squat drum in a cage, banded lit, a vent on top glowing
  'fortress-cell': Object.freeze({
    label: 'power cell', reads: 'a squat power drum in a braced cage, banded lit, its vent glowing',
    size: 2.2, hp: 6, rof: 0, range: 0, points: 0, part: true,
    livery: Object.freeze({ hull: '#6b727b', hull2: '#3e444b', accent: '#e2632d' }),
    parts: () => [
      ...P.prism([0, 0, 0], 2, 2, 0, 0.4, 'dark', 12),
      ...P.prism([0, 0, 0], 1.5, 1.5, 0.4, 4.6, 'hull2', 12),
      ...[1.4, 2.6, 3.8].flatMap((z) => P.prism([0, 0, 0], 1.55, 1.55, z, z + 0.25, 'drive', 12)),
      ...[0, 1, 2, 3].flatMap((i) => { const a = (i * Math.PI) / 2 + Math.PI / 4; return P.pipe([Math.cos(a) * 1.9, Math.sin(a) * 1.9, 0.4], [Math.cos(a) * 1.9, Math.sin(a) * 1.9, 4.8], 0.12, 'hull', 6); }),
      ...P.prism([0, 0, 0], 0.9, 0.9, 4.6, 5.1, 'drive', 10),
    ],
  }),
});
// (the foes a stage fields; a prop is stood only by a level's own scene: GROUND_PROP_IDS)
export const GROUND_UNIT_IDS = Object.freeze(Object.keys(GROUND_UNITS).filter((k) => !GROUND_UNITS[k].prop && !GROUND_UNITS[k].part));
export const GROUND_PROP_IDS = Object.freeze(Object.keys(GROUND_UNITS).filter((k) => GROUND_UNITS[k].prop));

const hexRgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
const rgbHex = (c) => '#' + c.map((v) => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0')).join('');
// (a planar polygon's area: a broad flat panel outweighs the narrow arcs at its edge when a corner's normal is smoothed)
const areaOf = (C) => { let x = 0, y = 0, z = 0; for (let i = 1; i + 1 < C.length; i++) { const a = C[0], b = C[i], d = C[i + 1], u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], v = [d[0] - a[0], d[1] - a[1], d[2] - a[2]]; x += u[1] * v[2] - u[2] * v[1]; y += u[2] * v[0] - u[0] * v[2]; z += u[0] * v[1] - u[1] * v[0]; } return Math.hypot(x, y, z) / 2; };
const normalOf = (C) => {
  // (Newell's normal: robust for any planar polygon the primitives make)
  let x = 0, y = 0, z = 0;
  for (let i = 0; i < C.length; i++) { const a = C[i], b = C[(i + 1) % C.length]; x += (a[1] - b[1]) * (a[2] + b[2]); y += (a[2] - b[2]) * (a[0] + b[0]); z += (a[0] - b[0]) * (a[1] + b[1]); }
  const l = Math.hypot(x, y, z) || 1; return [x / l, y / l, z / l];
};

/** A unit's faces, lit: each its role's colour under the key (the lit parts their own). */
export function unitFaces(kind, livery = undefined) {
  const U = GROUND_UNITS[kind];
  if (!U) throw new Error(`groundforce: '${kind}' is not a unit (${[...GROUND_UNIT_IDS, ...GROUND_PROP_IDS].join(', ')})`);
  const L = KEY.dir, ll = Math.hypot(...L), C = livery === undefined ? colours(U) : { ...colours(U), ...unitLivery(livery) };
  const k = GROUNDFORCE_SCALE;
  return partsOf(U, false).filter((f) => f.role !== 'blur').map((f) => {
    const corners = f.corners.map((c) => [c[0] * k, c[1] * k, c[2] * k]), base = hexRgb(C[f.role]);
    const bone = f.bone ? { bone: f.bone } : {};
    if (LIT.has(f.role)) return { corners, fill: C[f.role], role: f.role, ...bone };
    const n = normalOf(corners), lam = KEY.ambient + KEY.gain * Math.max(0, (n[0] * L[0] + n[1] * L[1] + n[2] * L[2]) / ll);
    return { corners, fill: rgbHex(base.map((v) => v * lam)), role: f.role, ...bone };
  });
}

/** A unit's hit radius as drawn. */
export const unitRadius = (kind) => Math.round(GROUND_UNITS[kind].size * GROUNDFORCE_SCALE * 100) / 100;

/** The materials a unit is drawn with in the FORM render (`unitFigure(kind, { form })`): its armour a satin painted metal
 *  under a thin clear coat, its second plate a shade rougher, its structure and running gear gunmetal, its stripe the
 *  paint's, its eye and its drive lit by their own colour. The renderer lights them by the world: the light runs off them. */
export const UNIT_MATERIALS = Object.freeze({
  hull: Object.freeze({ metalness: 0.55, roughness: 0.34, clearcoat: 0.45, clearcoatRoughness: 0.22 }),
  hull2: Object.freeze({ metalness: 0.6, roughness: 0.42, clearcoat: 0.25, clearcoatRoughness: 0.3 }),
  dark: Object.freeze({ metalness: 0.78, roughness: 0.3 }),
  accent: Object.freeze({ metalness: 0.3, roughness: 0.4, clearcoat: 0.4, clearcoatRoughness: 0.2 }),
  sensor: Object.freeze({ metalness: 0, roughness: 0.4, emissive: GROUNDFORCE_PALETTE.sensor, emissiveIntensity: 2.2 }),
  drive: Object.freeze({ metalness: 0, roughness: 0.45, emissive: GROUNDFORCE_PALETTE.drive, emissiveIntensity: 1.8 }),
  // (a rotor's blur: a faint disc where its blades sweep, seen through)
  blur: Object.freeze({ metalness: 0.2, roughness: 0.55, transparent: true, opacity: 0.2, depthWrite: false }),
});
// (the crease under which corners are drawn smooth: a fan's round duct, a dome, a ball and a bevel read round, a box's
// edge stays an edge)
const SMOOTH_COS = Math.cos((40 * Math.PI) / 180);
/** A unit's faces for the form render: each its role's material slot and its colour (no light in it), its corners'
 *  normals smoothed across the faces that meet there within the crease. */
export function unitFormFaces(kind, livery = undefined) {
  const U = GROUND_UNITS[kind];
  if (!U) throw new Error(`groundforce: '${kind}' is not a unit (${GROUND_UNIT_IDS.join(', ')})`);
  const k = GROUNDFORCE_SCALE, C = livery === undefined ? colours(U) : { ...colours(U), ...unitLivery(livery) };
  const faces = partsOf(U, true).map((f) => { const corners = f.corners.map((c) => [c[0] * k, c[1] * k, c[2] * k]); return { corners, role: f.role, n: normalOf(corners), w: areaOf(corners), bone: f.bone ?? null }; });
  const key = (p) => p.map((v) => Math.round(v * 200)).join(',');
  const at = new Map();
  faces.forEach((f, i) => f.corners.forEach((p) => { const kk = key(p); if (!at.has(kk)) at.set(kk, []); at.get(kk).push(i); }));
  const r4 = (v) => Math.round(v * 1e4) / 1e4 + 0;
  return faces.map((f) => ({
    ...(f.bone ? { bone: f.bone } : {}), corners: f.corners.map((p) => p.map(r4)), material: f.role, albedo: C[f.role], outNormal: f.n.map(r4),
    cornerNormals: f.corners.map((p) => {
      const sum = [0, 0, 0];
      for (const j of at.get(key(p))) { const m = faces[j].n; if (faces[j].bone === f.bone && m[0] * f.n[0] + m[1] * f.n[1] + m[2] * f.n[2] >= SMOOTH_COS) for (let c = 0; c < 3; c++) sum[c] += m[c] * faces[j].w; }
      const l = Math.hypot(...sum) || 1;
      return sum.map((v) => r4(v / l));
    }),
  }));
}

/** The rig figure a level stands the unit as: one bone, its faces packed (vehicle-rig.js); `form`: in the form render,
 *  its metal lit by the world (UNIT_MATERIALS), its rounded parts shaded round (`setting.sky` the world's sky, its light). */
/** THE CEL a side map draws every body in (worlds/world-scene.js celBody's two bakes, workbots/index.js WORKBOT_CEL's
 * numbers): a face's LIT tone its role's colour, flat, its SHADE a step down toward a cool dark; what is lit (the sensor,
 * the drive) its own colour in both, the sensor marked the SIGNAL (`sigM`: lit by the body's tell). */
export const UNIT_CEL = Object.freeze({ shade: 0.6, cool: '#26304a', coolBy: 0.18 });
const celShade = (hex) => { const C = UNIT_CEL, c = hexRgb(hex), k = hexRgb(C.cool); return rgbHex(c.map((v, i) => v * C.shade * (1 - C.coolBy) + k[i] * C.coolBy)); };

export function unitFigure(kind, { form = false, setting = null, cel = false, span = null, palette = null, livery } = {}) {
  if (cel) return unitCelFigure(kind, { span, palette: livery === undefined ? palette : { ...unitLivery(livery), ...palette } });
  const U = GROUND_UNITS[kind], faces = unitFaces(kind, livery);
  // (a card with rotors, `hubs`: a bone each, at its hub, spun flat about the vertical by the figure's `roll` clip, each its
  // `turns` way; the rest the root)
  const hubs = U && U.hubs ? U.hubs() : [], spun = hubs.map((_, i) => `rotor${i}`);
  // (a crawler's legs, `legs`: a bone each at its hip, walked by the figure's `roll` clip, crawlClip)
  const legs = U && U.legs ? U.legs() : [];
  const bones = [{ id: 'root', head: [0, 0, 0] }, ...hubs.map((h, i) => ({ id: spun[i], head: h.map((v) => Math.round(v * 1e4) / 1e4 + 0) })), ...legs.map((h, i) => ({ id: `leg${i}`, head: h.map((v) => Math.round(v * 1e4) / 1e4 + 0) }))];
  const byBone = (fs) => new Map(bones.map((b) => [b.id, fs.filter((f) => (f.bone ?? 'root') === b.id)]));
  const opts = hubs.length ? { keys: 12, rolls: spun, axis: 'z', ...(U.turns ? { turns: [...U.turns] } : {}) } : { keys: 2, rolls: [] };
  const walk = (fig) => (legs.length ? { ...fig, clips: { ...fig.clips, roll: crawlClip(bones) } } : fig);
  if (form) {
    const F = unitFormFaces(kind, livery);
    const materials = livery === undefined ? UNIT_MATERIALS : {
      ...UNIT_MATERIALS, sensor: { ...UNIT_MATERIALS.sensor, emissive: unitLivery(livery).sensor },
    };
    const fig = walk(packVehicleFigure(bones, byBone(faces), { ...opts, form: byBone(F) }));
    return { ...fig, form: { ...formLight(skyMood(setting?.sky), materials, {}), normalBias: 0.1 }, groundforce: { kind, label: U.label, faces: F.length, form: true } };
  }
  const fig = walk(packVehicleFigure(bones, byBone(faces), opts));
  return { ...fig, groundforce: { kind, label: U.label, faces: faces.length } };
}

// a unit in the CEL (`cel`): its faces at `span` metres across (its own drawn size where none), its colours its livery's
// with `palette` over them ({ hull?, hull2?, accent?, dark?, sensor?, drive? }), baked lit and shaded, its sensor the signal
function unitCelFigure(kind, { span = null, palette = null } = {}) {
  const U = GROUND_UNITS[kind];
  if (!U) throw new Error(`groundforce: '${kind}' is not a unit (${[...GROUND_UNIT_IDS, ...GROUND_PROP_IDS].join(', ')})`);
  if (span !== null && !(Number.isFinite(span) && span > 0)) throw new Error('groundforce: a cel unit\'s span is its metres across, over 0');
  const C = { ...colours(U), ...(palette ?? {}) }, raw = partsOf(U, false).filter((f) => f.role !== 'blur');
  const xs = raw.flatMap((f) => f.corners.map((c) => c[0])), ys = raw.flatMap((f) => f.corners.map((c) => c[1]));
  const k = span === null ? GROUNDFORCE_SCALE : span / Math.max(Math.max(...xs) - Math.min(...xs), Math.max(...ys) - Math.min(...ys));
  const r4 = (v) => Math.round(v * 1e4) / 1e4 + 0, at = (h) => h.map((v) => r4((v * k) / GROUNDFORCE_SCALE));
  const hubs = U.hubs ? U.hubs() : [], spun = hubs.map((_, i) => `rotor${i}`), legs = U.legs ? U.legs() : [];
  const bones = [{ id: 'root', head: [0, 0, 0] }, ...hubs.map((h, i) => ({ id: spun[i], head: at(h) })), ...legs.map((h, i) => ({ id: `leg${i}`, head: at(h) }))];
  const faces = raw.map((f) => ({ corners: f.corners.map((c) => c.map((v) => r4(v * k))), role: f.role, ...(f.bone ? { bone: f.bone } : {}) }));
  const opts = hubs.length ? { keys: 12, rolls: spun, axis: 'z', ...(U.turns ? { turns: [...U.turns] } : {}) } : { keys: 2, rolls: [] };
  const pack = (fill) => packVehicleFigure(bones, new Map(bones.map((b) => [b.id, faces.filter((f) => (f.bone ?? 'root') === b.id).map((f) => ({ ...f, fill: fill(f) }))])), opts);
  const L = pack((f) => C[f.role]), D = pack((f) => (LIT.has(f.role) ? C[f.role] : celShade(C[f.role]))), M = pack((f) => (f.role === 'sensor' ? '#ff00fe' : C[f.role]));
  const mask = (a, b) => { const x = Buffer.from(a, 'base64'), y = Buffer.from(b, 'base64'), m = Buffer.alloc(x.length / 3); for (let v = 0; v < m.length; v++) m[v] = x[v * 3] !== y[v * 3] || x[v * 3 + 1] !== y[v * 3 + 1] || x[v * 3 + 2] !== y[v * 3 + 2] ? 255 : 0; return m.some((q) => q) ? m.toString('base64') : null; };
  const parts = L.parts.map((p, i) => { if (!p) return p; const sig = mask(p.col, M.parts[i].col); return { ...p, colS: D.parts[i].col, ...(sig ? { sigM: sig } : {}) }; });
  const fig = { ...L, parts, toon: true, groundforce: { kind, label: U.label, faces: faces.length, cel: true, span: r4(k * Math.max(Math.max(...xs) - Math.min(...xs), Math.max(...ys) - Math.min(...ys))) } };
  return legs.length ? { ...fig, clips: { ...fig.clips, roll: crawlClip(bones) } } : fig;
}

// a crawler's stride as the `roll` clip: per key, per bone [qx, qy, qz, qw, hx, hy, hz]; the root still, each leg swung
// about the vertical through its hip and lifted about its long axis as it comes forward, its tripod half a stride apart
// from the other (a leg's row plus its side, odd or even)
function crawlClip(bones) {
  const r4 = (v) => Math.round(v * 1e4) / 1e4 + 0, K = CRAWL.keys, out = [];
  for (let k = 0; k < K; k++) for (const b of bones) {
    const m = /^leg(\d+)$/.exec(b.id);
    if (!m) { out.push(0, 0, 0, 1, ...b.head); continue; }
    const i = Number(m[1]), side = b.head[0] < 0 ? -1 : 1, ph = 2 * Math.PI * (k / K + (((i >> 1) + (i & 1)) % 2) * 0.5);
    const a = CRAWL.swing * Math.sin(ph), th = -side * CRAWL.lift * Math.max(0, Math.cos(ph));
    const sz = Math.sin(a / 2), cz = Math.cos(a / 2), sy = Math.sin(th / 2), cy = Math.cos(th / 2);
    out.push(r4(-sz * sy), r4(cz * sy), r4(cy * sz), r4(cz * cy), ...b.head);
  }
  return { k: K, b: out };
}
