/**
 * THE GEOCITY'S STREET KIT — the metro city's own doodads at true size, in metres, as TEMPLATES a scene stamps where
 * they stand (instanced repeats, drawn near the camera only). Each piece is the legacy metro's boxes (fractal-city.js
 * kerbLamp, intersectionDoodads: a lamp standard and its arm and head, a signal pole and its housing and lenses, a
 * street-name sign, a tram pole) made round by its round kit (city/round-kit.js roundStreetKit → roundKitFaces: a
 * tapered standard on its collar, a lathed head, lenses, galvanized posts), baked under the scene's light once a
 * facing (the light is baked, so a piece is never yawed: each way it faces is its own template). The paint and the
 * rails are flat pieces laid along a street.
 *
 *   kitTemplates(L) → { lamp, signal, pole, stop, bench, papers, hydro: { e, w, n, s }, sign, bin, hydrant, ring,
 *                       bollard, dash, line, yellow, rail, wire, bar }   faces in metres about the piece's foot
 *     a facing is the way its arm reaches (a lamp's over the road, a signal's mast over the lanes it faces, a pole's
 *     bracket over the tracks); `dash` a lane line's 3 m dash, `line` a solid white line's 10 m, `yellow` a centre
 *     line's 10 m pair, `rail` a 10 m pair of rails at the track's gauge, `wire` a unit span (stretched by a per-axis
 *     scale), `bar` a crosswalk's bar, all along +x, flat (their light the same any way they lie);
 *     the furniture: `bench` (facing), `bin`, `hydrant`, `papers` (along the kerb its facing runs), `ring`, `bollard`,
 *     `hydro` a residential street's wooden pole, its crossarm and the lamp hung off it (facing), `can` a transformer's
 *     can hung on one (facing its lamp's way, hung off the other side); a site's and a lot's:
 *     `scaffold` a bay against a wall (facing out of it), `fence` a temporary panel, `hoarding` a plywood one, `barrier`,
 *     `cone`, `car` (facing: its length along x for e/w, y for n/s; its body pale for an instance's tint), `stall`;
 *     a cemetery's: `headstone`, `cross`, `ledger` (facing: the way its face looks, toward the walk it is read from);
 *     a downtown kerb's `meter`; a lived-in street's: `aboard` (a sandwich board, facing the way a face looks), `planter`,
 *     `cafe` and `cafeg` (a table, two chairs, an umbrella, cream or green), `bags`, `crates`, `cabinet`, `mailbox`,
 *     `cart` (a vendor's), and flat on the road `manhole` and `stain`; an alley's `dumpster` (facing out into it) and
 *     `walllamp` (facing the way its bracket reaches)
 *
 * Pure; no dice.
 */
import { polishStreetKit, roundStreetKit, roundKitFaces, isRoundKitShape } from '../city/round-kit.js';
import { litFactor, scaleHex } from '../polygonizer/vexar.js';
import { streetcarTrack } from '../city/roads.js';
import { CITY_METERS_PER_UNIT } from '../city/fractal-city.js';

// the legacy metro's kit, at its scale (fractal-city.js: a city unit is 3.66 m; a kerb lamp's standard 2.35 units tall)
const U = 3.66;
const FACE = { e: [1, 0], w: [-1, 0], n: [0, 1], s: [0, -1] };

const quad = (c, n, fill, L) => ({ corners: c, normal: n, fill: scaleHex(fill, litFactor(n, L)) });
/** A box's five faces (its roof and walls), lit. */
function boxFaces(b, L) {
  const { x, y, w, d } = b, z0 = b.z0 || 0, z1 = b.z1, x1 = x + w, y1 = y + d, t = b.tint;
  return [
    quad([[x, y, z1], [x1, y, z1], [x1, y1, z1], [x, y1, z1]], [0, 0, 1], t, L),
    quad([[x, y, z0], [x1, y, z0], [x1, y, z1], [x, y, z1]], [0, -1, 0], t, L), quad([[x1, y, z0], [x1, y1, z0], [x1, y1, z1], [x1, y, z1]], [1, 0, 0], t, L),
    quad([[x1, y1, z0], [x, y1, z0], [x, y1, z1], [x1, y1, z1]], [0, 1, 0], t, L), quad([[x, y1, z0], [x, y, z0], [x, y, z1], [x, y1, z1]], [-1, 0, 0], t, L),
  ];
}
/** A piece's boxes made round by the metro's kit and realized. */
const realize = (boxes, L, polish = false) => {
  const rounded = roundStreetKit(boxes, { profile: 'metro' });
  const kit = polish ? polishStreetKit(rounded, { at: [0, 0], radius: 10, polish: true }, 'metro') : rounded;
  return kit.flatMap(b => isRoundKitShape(b.shape) ? roundKitFaces(b, L) : boxFaces(b, L));
};
/** A box about a foot, its reach `a` metres along (dx, dy) from it, `w` across, z0…z1. */
const reach = (kind, dx, dy, a0, a1, w, z0, z1, tint) => (dx ? { kind, x: Math.min(dx * a0, dx * a1), w: Math.abs(a1 - a0), y: -w / 2, d: w, z0, z1, tint } : { kind, y: Math.min(dy * a0, dy * a1), d: Math.abs(a1 - a0), x: -w / 2, w, z0, z1, tint });

/** The kerb lamp (fractal-city.js kerbLamp at the metro's scale): a standard, its arm, its head over the road. */
function lamp([dx, dy], L, polish = false) {
  return realize([
    { kind: 'street-lamp', x: -0.045 * U, y: -0.045 * U, w: 0.09 * U, d: 0.09 * U, z0: 0, z1: 2.35 * U, tint: '#555b62' },
    reach('street-lamp', dx, dy, 0, 0.46 * U, 0.07 * U, 2.18 * U, 2.26 * U, '#555b62'),
    reach('street-lamp', dx, dy, 0.37 * U, 0.55 * U, 0.16 * U, 2.06 * U, 2.22 * U, '#f0d982'),
  ], L, polish);
}
/** A signal (intersectionDoodads at the metro's scale): its pole, a mast arm over the lanes, a housing and three lenses. */
function signal([dx, dy], L, polish = false) {
  const top = 6.2, arm = 5.5;
  return realize([
    { kind: 'street-signal', x: -0.16, y: -0.16, w: 0.32, d: 0.32, z0: 0, z1: top, tint: '#3a3d42' },
    // (the mast arm a rod: the kit's bracket arm, as a tram pole's; a signal's other raised parts are its lenses)
    reach('tram-bracket', dx, dy, 0, arm, 0.16, top - 0.5, top - 0.32, '#3a3d42'),
    reach('street-signal', dx, dy, arm - 0.5, arm, 0.45, top - 1.55, top - 0.3, '#26282b'),
    ...['#e0463a', '#e3b13a', '#46c06a'].map((c, i) => ({ ...reach('street-signal', dx, dy, arm - 0.44, arm - 0.06, 0.3, top - 0.7 - i * 0.38, top - 0.42 - i * 0.38, c) })),
  ], L, polish);
}
/** A street-name sign at a corner: its galvanized post and its blade. */
const sign = (L) => realize([
  { kind: 'street-sign', x: -0.09, y: -0.09, w: 0.18, d: 0.18, z0: 0, z1: 3.4, tint: '#6b7176' },
  { kind: 'street-sign', x: -0.75, y: -0.05, w: 1.5, d: 0.1, z0: 2.9, z1: 3.3, tint: '#2f7a4a' },
], L);
/** A streetcar's pole at the kerb and its bracket reaching over the tracks (the overhead's). */
function pole([dx, dy], reachM, L) {
  return realize([
    { kind: 'tram-pole', x: -0.14, y: -0.14, w: 0.28, d: 0.28, z0: 0, z1: 7.2, tint: '#4a5058' },
    reach('tram-bracket', dx, dy, 0, reachM, 0.08, 6.4, 6.5, '#3a3d42'),
  ], L);
}
/** A streetcar stop at the kerb: its post and flag, and a small shelter beside it. */
function stop([dx, dy], L) {
  const back = [-dx, -dy];
  return realize([
    { kind: 'platform-post', x: -0.06, y: -0.06, w: 0.12, d: 0.12, z0: 0, z1: 2.8, tint: '#c8432f' },
    { kind: 'street-sign', x: -0.25, y: -0.04, w: 0.5, d: 0.08, z0: 2.2, z1: 2.75, tint: '#c8432f' },
    // the shelter: a roof on two posts, its glass back to the walk
    reach('shelter', back[0] || 1, back[1], 1.2, 4.6, 1.6, 2.4, 2.55, '#3a4048'),
    reach('shelter', back[0] || 1, back[1], 1.2, 4.6, 0.05, 0, 2.4, '#9fb4c0'),
  ], L);
}
/** A bench (fractal-city.js parkBench at a person's size): two seat planks, two back planks on its frame, its back to
 *  the way it faces' opposite (it looks toward (dx, dy)). */
function bench([dx, dy], L) {
  const wood = '#8a6c43', frame = '#3d444b', len = 1.8, a = (lo, hi) => (dx ? { y: -len / 2, d: len, x: Math.min(-dx * lo, -dx * hi), w: Math.abs(hi - lo) } : { x: -len / 2, w: len, y: Math.min(-dy * lo, -dy * hi), d: Math.abs(hi - lo) });
  return realize([
    { kind: 'park-bench', ...a(-0.22, -0.04), z0: 0.42, z1: 0.47, tint: wood }, { kind: 'park-bench', ...a(0.0, 0.18), z0: 0.42, z1: 0.47, tint: wood },
    { kind: 'park-bench', ...a(0.22, 0.28), z0: 0.55, z1: 0.68, tint: wood }, { kind: 'park-bench', ...a(0.22, 0.28), z0: 0.74, z1: 0.88, tint: wood },
    ...[-0.75, 0.68].map((e) => ({ kind: 'park-bench', ...(dx ? { y: e, d: 0.07, x: -0.3, w: 0.6 } : { x: e, w: 0.07, y: -0.3, d: 0.6 }), z0: 0, z1: 0.42, tint: frame })),
  ], L);
}
/** A litter bin (fractal-city.js's park bin, round by the kit: a drum, its lid) at the kerb. */
const bin = (L) => realize([
  { kind: 'park-bin', x: -0.28, y: -0.28, w: 0.56, d: 0.56, z0: 0, z1: 0.82, tint: '#2f4a3a' },
  { kind: 'park-bin', x: -0.33, y: -0.33, w: 0.66, d: 0.66, z0: 0.82, z1: 0.98, tint: '#2b2e31' },
], L);
/** A fire hydrant: its barrel, its bonnet and its two nozzles. */
const hydrant = (L) => realize([
  { kind: 'park-bin', x: -0.13, y: -0.13, w: 0.26, d: 0.26, z0: 0, z1: 0.62, tint: '#c8372b' },
  { kind: 'park-bin', x: -0.16, y: -0.16, w: 0.32, d: 0.32, z0: 0.62, z1: 0.74, tint: '#d8d4c8' },
  { kind: 'hydrant', x: -0.24, y: -0.05, w: 0.48, d: 0.1, z0: 0.42, z1: 0.52, tint: '#c8372b' },
], L);
/** A row of newspaper boxes at a corner: three boxes on their legs, each its own colour. */
const papers = ([dx], L) => realize(['#2a4f8a', '#c8a23a', '#8a2a2a'].flatMap((c, i) => {
  const box = (a, b, w, z0, z1, tint) => (dx ? { kind: 'papers', y: a, d: w, x: b, w, z0, z1, tint } : { kind: 'papers', x: a, w, y: b, d: w, z0, z1, tint });
  return [box(-0.75 + i * 0.5, -0.22, 0.42, 0.35, 1.05, c), box(-0.62 + i * 0.5, -0.08, 0.14, 0, 0.35, '#3d444b')];
}), L);
/** A post-and-ring bike stand (a main street's): its post and its ring, as a galvanized post and a rod. */
const ring = (L) => realize([
  { kind: 'street-sign', x: -0.04, y: -0.04, w: 0.08, d: 0.08, z0: 0, z1: 0.95, tint: '#6b7176' },
  { kind: 'tram-bracket', x: -0.3, y: -0.02, w: 0.6, d: 0.04, z0: 0.72, z1: 0.76, tint: '#6b7176' },
], L);
/** A COMPLEX'S FENCE: a low iron fence's run (2.5 m along x, 1.1 m high): its posts, its top and bottom rails, its
 *  pickets between them, painted black. */
const RAIL_LEN = 2.5, RAIL_H = 1.1;
const railing = (L) => realize([
  ...[-RAIL_LEN / 2, RAIL_LEN / 2 - 0.06].map((x) => ({ kind: 'tram-bracket', x, y: -0.03, w: 0.06, d: 0.06, z0: 0, z1: RAIL_H + 0.08, tint: '#26282a' })),
  ...[0.12, RAIL_H - 0.04].map((z) => ({ kind: 'tram-bracket', x: -RAIL_LEN / 2, y: -0.015, w: RAIL_LEN, d: 0.03, z0: z, z1: z + 0.04, tint: '#26282a' })),
  ...Array.from({ length: 11 }, (_, k) => ({ kind: 'tram-bracket', x: -RAIL_LEN / 2 + 0.14 + k * 0.21, y: -0.01, w: 0.02, d: 0.02, z0: 0.12, z1: RAIL_H, tint: '#26282a' })),
], L);
/** Its GATE (1.6 m along x): two stout posts with ball caps, a leaf of rails and pickets between them, painted black. */
const gate = (L) => realize([
  ...[-0.86, 0.78].map((x) => ({ kind: 'tram-bracket', x, y: -0.05, w: 0.1, d: 0.1, z0: 0, z1: RAIL_H + 0.25, tint: '#1f2123' })),
  ...[0.14, RAIL_H - 0.08].map((z) => ({ kind: 'tram-bracket', x: -0.76, y: -0.015, w: 1.54, d: 0.03, z0: z, z1: z + 0.05, tint: '#1f2123' })),
  ...Array.from({ length: 8 }, (_, k) => ({ kind: 'tram-bracket', x: -0.68 + k * 0.19, y: -0.01, w: 0.02, d: 0.02, z0: 0.14, z1: RAIL_H - 0.04, tint: '#1f2123' })),
], L);
/** A GRAVE'S MARKER, its face to the walk it is read from (`facing`): an upright headstone on its base, a cross on its
 *  plinth, a ledger lying the grave's length with a low head at its end; granite and marble greys. */
const markerBox = ([dx, dy], thin, wide, z0, z1, tint, off = 0) => (dx ? { x: -thin / 2 + off * dx, y: -wide / 2, w: thin, d: wide, z0, z1, tint } : { x: -wide / 2, y: -thin / 2 + off * dy, w: wide, d: thin, z0, z1, tint });
const headstone = (v, L) => realize([markerBox(v, 0.34, 0.8, 0, 0.12, '#8d8a84'), markerBox(v, 0.14, 0.62, 0.12, 0.95, '#a9a69f')].map((b) => ({ kind: 'grave', ...b })), L);
const crossMarker = (v, L) => realize([markerBox(v, 0.4, 0.5, 0, 0.3, '#8f8c86'), markerBox(v, 0.14, 0.14, 0.3, 1.45, '#c9c6bf'), markerBox(v, 0.14, 0.7, 1.0, 1.14, '#c9c6bf')].map((b) => ({ kind: 'grave', ...b })), L);
const ledger = ([dx, dy], L) => realize([
  { kind: 'grave', ...(dx ? { x: -1.1, y: -0.45, w: 2.0, d: 0.9 } : { x: -0.45, y: -1.1, w: 0.9, d: 2.0 }), z0: 0, z1: 0.3, tint: '#9a978f' },
  { kind: 'grave', ...markerBox([dx, dy], 0.16, 0.86, 0.3, 0.8, '#b4b1aa', -0.95) },
], L);
// ── A LIVED-IN STREET'S THINGS (downtown, near the camera): what a shop puts out, what its street wears ──
/** A SANDWICH BOARD before a shop: two boards leaning together, their faces along the walk (`facing` the way one looks),
 *  a chalk panel on each. */
function aboard([dx, dy], L) {
  const P = (a, t, z) => (dx ? [t, a, z] : [a, t, z]), n = (s) => (dx ? [s * 0.96, 0, 0.28] : [0, s * 0.96, 0.28]);
  const out = [];
  for (const s of [-1, 1]) {
    out.push(quad([P(-0.3, s * 0.27, 0), P(0.3, s * 0.27, 0), P(0.3, s * 0.02, 0.92), P(-0.3, s * 0.02, 0.92)], n(s), '#6b4a2f', L));
    out.push(quad([P(-0.24, s * 0.255, 0.16), P(0.24, s * 0.255, 0.16), P(0.24, s * 0.06, 0.82), P(-0.24, s * 0.06, 0.82)].map((c) => c.map((v, k) => v + n(s)[k] * 0.012)), n(s), '#2e3431', L));
  }
  return out;
}
/** A PLANTER by a shop's door: a pot and the shrub in it. */
const planter = (L) => realize([{ kind: 'park-bin', x: -0.32, y: -0.32, w: 0.64, d: 0.64, z0: 0, z1: 0.62, tint: '#a0634a' }, { kind: 'park-bin', x: -0.36, y: -0.36, w: 0.72, d: 0.72, z0: 0.62, z1: 1.18, tint: '#4f6e3a' }], L);
/** A CAFE'S TABLE out on the walk: its round top on a post, two chairs, an umbrella over it (`hue` its canopy's). */
const cafe = (hue) => (L) => realize([
  { kind: 'park-bin', x: -0.36, y: -0.36, w: 0.72, d: 0.72, z0: 0.72, z1: 0.75, tint: '#d9d6cf' }, { kind: 'tram-bracket', x: -0.03, y: -0.03, w: 0.06, d: 0.06, z0: 0, z1: 2.3, tint: '#3a3c3e' },
  ...[-0.62, 0.62].flatMap((x) => [{ kind: 'tram-bracket', x: x - 0.2, y: -0.2, w: 0.4, d: 0.4, z0: 0.44, z1: 0.48, tint: '#3a3c3e' }, { kind: 'tram-bracket', x: x + (x > 0 ? 0.16 : -0.2), y: -0.2, w: 0.04, d: 0.4, z0: 0.48, z1: 0.86, tint: '#3a3c3e' }, ...[[-0.17, -0.17], [0.13, 0.13]].map(([a, b]) => ({ kind: 'tram-bracket', x: x + a, y: b, w: 0.04, d: 0.04, z0: 0, z1: 0.44, tint: '#3a3c3e' }))]),
  { kind: 'park-bin', x: -1.15, y: -1.15, w: 2.3, d: 2.3, z0: 2.15, z1: 2.27, tint: hue },
], L);
/** A PILE OF RUBBISH BAGS at the kerb, out for the morning. */
const bags = (L) => realize([[-0.28, -0.1, 0.55, '#232527'], [0.25, 0.05, 0.48, '#2c2f31'], [0, 0.32, 0.42, '#1d1f20'], [0.05, -0.12, 0.85, '#2a2c2e']].map(([x, y, h, t], k) => ({ kind: 'park-bin', x: x - 0.27, y: y - 0.27, w: 0.54, d: 0.54, z0: k === 3 ? 0.45 : 0, z1: k === 3 ? h : h, tint: t })), L);
/** A STACK OF DELIVERY CRATES by a shop's door. */
const crates = (L) => realize([{ kind: 'crate', x: -0.3, y: -0.2, w: 0.6, d: 0.4, z0: 0, z1: 0.3, tint: '#8a6a45' }, { kind: 'crate', x: -0.28, y: -0.2, w: 0.6, d: 0.4, z0: 0.3, z1: 0.6, tint: '#5f7d4e' }, { kind: 'crate', x: 0.36, y: -0.2, w: 0.6, d: 0.4, z0: 0, z1: 0.3, tint: '#8a6a45' }], L);
/** A UTILITY CABINET at a corner: a signal's or a line's box on its plinth, a seam down its doors. */
const cabinet = (L) => realize([{ kind: 'cabinet', x: -0.5, y: -0.3, w: 1.0, d: 0.6, z0: 0, z1: 0.12, tint: '#8f8c84' }, { kind: 'cabinet', x: -0.46, y: -0.26, w: 0.92, d: 0.52, z0: 0.12, z1: 1.38, tint: '#7f8a7c' }, { kind: 'cabinet', x: -0.01, y: -0.27, w: 0.02, d: 0.54, z0: 0.2, z1: 1.3, tint: '#5d665b' }], L);
/** A MAILBOX at the kerb: its blue box on four legs. */
const mailbox = (L) => realize([...[[-0.3, -0.24], [0.26, -0.24], [-0.3, 0.2], [0.26, 0.2]].map(([x, y]) => ({ kind: 'mailbox', x, y, w: 0.04, d: 0.04, z0: 0, z1: 0.3, tint: '#20314f' })), { kind: 'mailbox', x: -0.32, y: -0.26, w: 0.64, d: 0.52, z0: 0.3, z1: 1.2, tint: '#2b4a86' }, { kind: 'park-bin', x: -0.32, y: -0.26, w: 0.64, d: 0.52, z0: 1.2, z1: 1.32, tint: '#2b4a86' }], L);
/** A MANHOLE's cover in the road, flat; a STAIN of oil where a car stands, flat. */
const manhole = (L) => realize([{ kind: 'park-bin', x: -0.36, y: -0.36, w: 0.72, d: 0.72, z0: 0, z1: 0.015, tint: '#3b3a37' }, { kind: 'park-bin', x: -0.24, y: -0.24, w: 0.48, d: 0.48, z0: 0.015, z1: 0.02, tint: '#46443f' }], L);
const stain = (L) => realize([{ kind: 'park-bin', x: -0.75, y: -0.45, w: 1.5, d: 0.9, z0: 0, z1: 0.008, tint: '#2a2a2b' }, { kind: 'park-bin', x: -0.2, y: -0.5, w: 0.9, d: 0.7, z0: 0, z1: 0.009, tint: '#252526' }], L);
/** A VENDOR'S CART on a corner: its steel box on wheels, its handle, its umbrella. */
const cart = (L) => realize([
  { kind: 'cart', x: -0.9, y: -0.45, w: 1.8, d: 0.9, z0: 0.35, z1: 1.0, tint: '#c3c6c8' }, { kind: 'cart', x: -0.92, y: -0.47, w: 1.84, d: 0.94, z0: 1.0, z1: 1.04, tint: '#8e9396' },
  ...[-0.6, 0.6].map((x) => ({ kind: 'park-bin', x: x - 0.22, y: -0.5, w: 0.44, d: 0.06, z0: 0, z1: 0.44, tint: '#232425' })),
  { kind: 'tram-bracket', x: 0.9, y: -0.03, w: 0.5, d: 0.06, z0: 0.95, z1: 0.99, tint: '#5c5f61' }, { kind: 'tram-bracket', x: -0.03, y: -0.03, w: 0.06, d: 0.06, z0: 1.04, z1: 2.3, tint: '#5c5f61' },
  { kind: 'park-bin', x: -1.1, y: -1.1, w: 2.2, d: 2.2, z0: 2.2, z1: 2.32, tint: '#e0b43a' },
], L);
/** A WALL LAMP over an alley: its bracket out from the wall (`facing` the way it reaches) and its shaded head. */
const walllamp = ([dx, dy], L) => realize([reach('wall-lamp', dx, dy, 0, 0.55, 0.05, 3.9, 3.95, '#2b2d2f'), reach('wall-lamp', dx, dy, 0.38, 0.72, 0.3, 3.7, 3.9, '#3a3c3e'), reach('wall-lamp', dx, dy, 0.42, 0.68, 0.24, 3.66, 3.7, '#f2d79a')], L);
/** A DUMPSTER in an alley against its wall: its steel bin, its lids, its wheels; its long side along the alley, its
 *  front `facing` out into it. */
function dumpster([dx, dy], L) {
  const A = (u0, u1, v0, v1, z0, z1, tint) => (dx ? { kind: 'dumpster', x: v0, y: u0, w: v1 - v0, d: u1 - u0, z0, z1, tint } : { kind: 'dumpster', x: u0, y: v0, w: u1 - u0, d: v1 - v0, z0, z1, tint });
  const f = dx || dy;
  return realize([
    A(-0.95, 0.95, -0.55, 0.55, 0.16, 1.2, '#2f5a3c'), A(-0.97, 0.97, -0.6, 0.6, 1.2, 1.27, '#22402c'),
    A(-0.9, 0.9, f > 0 ? 0.55 : -0.58, f > 0 ? 0.58 : -0.55, 0.7, 0.78, '#1e3326'),
    ...[[-0.8, -0.4], [0.7, -0.4], [-0.8, 0.3], [0.7, 0.3]].map(([u, v]) => A(u, u + 0.1, v, v + 0.1, 0, 0.16, '#1a1b1c')),
  ], L);
}
/** A PARKING METER at the kerb: its grey post and its head, a window on its street side. */
const meter = (L) => realize([
  { kind: 'parking-meter', x: -0.04, y: -0.04, w: 0.08, d: 0.08, z0: 0, z1: 1.05, tint: '#5b6168' },
  { kind: 'parking-meter', x: -0.11, y: -0.09, w: 0.22, d: 0.18, z0: 1.05, z1: 1.42, tint: '#3e4349' },
  { kind: 'parking-meter', x: -0.08, y: -0.1, w: 0.16, d: 0.02, z0: 1.18, z1: 1.32, tint: '#c9d2d6' },
], L);
/** A stainless bollard (the metro's drop-off bollard). */
const bollard = (L) => realize([{ kind: 'drop-off-bollard', x: -0.11, y: -0.11, w: 0.22, d: 0.22, z0: 0, z1: 0.95, tint: '#9aa0a6' }], L);
/** A wooden hydro pole (fractal-city.js's power pole at its size), its crossarm across the street it serves, and a lamp
 *  hung off it over the road (a residential street's cobra head), reaching (dx, dy). */
function hydro([dx, dy], L) {
  const top = 10.5;
  return realize([
    { kind: 'power-pole', x: -0.15, y: -0.15, w: 0.3, d: 0.3, z0: 0, z1: top, tint: '#5a4f44' },
    { kind: 'crossarm', ...(dx ? { x: -0.06, w: 0.12, y: -1.1, d: 2.2 } : { y: -0.06, d: 0.12, x: -1.1, w: 2.2 }), z0: top - 0.5, z1: top - 0.36, tint: '#4a4138' },
    reach('street-lamp', dx, dy, 0, 1.8, 0.08, 7.6, 7.7, '#555b62'),
    reach('street-lamp', dx, dy, 1.4, 2.0, 0.3, 7.45, 7.62, '#f0d982'),
  ], L);
}
/** A pole-mounted transformer (a can) on a hydro pole, hung off the side away from the lamp it carries (reaching
 *  (dx, dy)): its bracket, its drum, its lid, two bushings on top and the drop wire up to the crossarm. */
function can([dx, dy], L) {
  const n = 10, r = 0.32, cx = -dx * 0.5, cy = -dy * 0.5, z0 = 7.7, z1 = 8.75, out = [], c = '#7f8b88';
  for (let i = 0; i < n; i++) { const a = (i / n) * Math.PI * 2, b = ((i + 1) / n) * Math.PI * 2, m = (a + b) / 2; out.push(quad([[cx + r * Math.cos(a), cy + r * Math.sin(a), z0], [cx + r * Math.cos(b), cy + r * Math.sin(b), z0], [cx + r * Math.cos(b), cy + r * Math.sin(b), z1], [cx + r * Math.cos(a), cy + r * Math.sin(a), z1]], [Math.cos(m), Math.sin(m), 0], c, L)); }
  out.push(quad(Array.from({ length: n }, (_, i) => [cx + r * 1.05 * Math.cos((i / n) * Math.PI * 2), cy + r * 1.05 * Math.sin((i / n) * Math.PI * 2), z1 + 0.06]), [0, 0, 1], '#8e9996', L));
  // (its bracket to the pole, two bushings, a drop up to the crossarm)
  out.push(...boxFaces({ x: Math.min(0, cx) - 0.05, y: Math.min(0, cy) - 0.05, w: Math.abs(cx) + 0.1, d: Math.abs(cy) + 0.1, z0: 8.1, z1: 8.2, tint: '#4a4f55' }, L));
  for (const o of [-0.12, 0.12]) { const bx = cx + (dy ? o : 0), by = cy + (dx ? o : 0); out.push(...boxFaces({ x: bx - 0.04, y: by - 0.04, w: 0.08, d: 0.08, z0: z1 + 0.06, z1: z1 + 0.35, tint: '#7a4b2e' }, L)); }
  out.push(...boxFaces({ x: cx - 0.01, y: cy - 0.01, w: 0.02, d: 0.02, z0: z1 + 0.35, z1: 10.05, tint: '#202224' }, L));
  return out;
}
/** A scaffold bay against a wall: two standards, its ledgers at the lift, a plank deck and a toe board, the bay 2 m
 *  along the wall (x) and 2 m a lift high, standing `out` off the wall (its wall to −y, the bay toward +y facing (dx, dy)). */
function scaffold([dx, dy], L) {
  const steel = '#a8acb0', plank = '#b08a52', out = 1.1;
  const B = (x0, y0, x1, y1, z0, z1, kind, tint) => (dx ? { kind, x: Math.min(dx * y0, dx * y1), w: Math.abs(y1 - y0), y: x0, d: x1 - x0, z0, z1, tint } : { kind, x: x0, w: x1 - x0, y: Math.min(dy * y0, dy * y1), d: Math.abs(y1 - y0), z0, z1, tint });
  return realize([
    B(-1.03, 0.25, -0.97, 0.31, 0, 2, 'scaffold', steel), B(0.97, 0.25, 1.03, 0.31, 0, 2, 'scaffold', steel),
    B(-1.03, out, -0.97, out + 0.06, 0, 2, 'scaffold', steel), B(0.97, out, 1.03, out + 0.06, 0, 2, 'scaffold', steel),
    B(-1, out, 1, out + 0.05, 1.95, 2, 'scaffold', steel), B(-1, out, 1, out + 0.05, 0.95, 1.0, 'scaffold', steel),
    B(-1, 0.25, 1, out + 0.05, 1.9, 1.95, 'scaffold', plank), B(-1, out, 1, out + 0.03, 1.95, 2.12, 'scaffold', '#d8a03a'),
  ], L);
}
/** A temporary fence panel (3.5 m, its mesh a pale sheet on its frame) on its two feet, along x. */
const fence = (L) => realize([
  { kind: 'temp-fence', x: -1.75, y: -0.02, w: 3.5, d: 0.04, z0: 0.12, z1: 2.0, tint: '#c4c8cc' },
  ...[-1.75, 1.7].map((x) => ({ kind: 'temp-fence', x, y: -0.03, w: 0.05, d: 0.06, z0: 0, z1: 2.05, tint: '#8a8e92' })),
  ...[-1.75, 1.7].map((x) => ({ kind: 'temp-fence', x: x - 0.2, y: -0.15, w: 0.45, d: 0.3, z0: 0, z1: 0.12, tint: '#5a5d61' })),
], L);
/** A site's plywood hoarding panel (2.4 m), painted, along x. */
const hoarding = (L) => realize([{ kind: 'hoarding', x: -1.2, y: -0.03, w: 2.4, d: 0.06, z0: 0, z1: 2.44, tint: '#d6c49a' }, { kind: 'hoarding', x: -1.2, y: -0.05, w: 2.4, d: 0.1, z0: 2.4, z1: 2.5, tint: '#2f5a3a' }], L);
/** A plastic barrier, orange and white in bands, along x. */
const barrier = (L) => realize([0, 1, 2, 3].map((i) => ({ kind: 'barrier', x: -0.9, y: -0.2, w: 1.8, d: 0.4, z0: i * 0.22, z1: (i + 1) * 0.22, tint: i % 2 ? '#f2efe6' : '#e2662a' })), L);
/** A traffic cone (a tapered post, the kit's round, on its square foot) and its band. */
const cone = (L) => realize([
  { kind: 'cone-foot', x: -0.2, y: -0.2, w: 0.4, d: 0.4, z0: 0, z1: 0.04, tint: '#2b2e31' },
  { kind: 'power-pole', x: -0.14, y: -0.14, w: 0.28, d: 0.28, z0: 0.04, z1: 0.72, tint: '#e2662a', round: { taper: 0.2 } },
], L);
/** A parked car (its body pale, so an instance's tint is its paint; its cabin's glass dark), its length along x. */
const car = ([dx], L) => {
  const along = !!dx, Lb = 4.3, Wb = 1.8, B = (l, w, z0, z1, tint, kind = 'car') => (along ? { kind, x: -l / 2, w: l, y: -w / 2, d: w, z0, z1, tint } : { kind, y: -l / 2, d: l, x: -w / 2, w, z0, z1, tint });
  return realize([B(Lb, Wb, 0.3, 0.95, '#e8e8e8'), B(2.3, 1.6, 0.95, 1.45, '#2a3038'), B(Lb - 0.6, Wb + 0.04, 0, 0.32, '#1c1d1f')], L);
};
/** A 10 m length of streetcar track as the city metro lays it (city/roads.js streetcarTrack: a dark tie band between
 *  two steel rails standing proud of the street), at the metro's scale, its rails on the city's gauge: each ribbon a
 *  bar along +x, its top and its two long sides, its foot at the street. */
function railPiece(gauge, L) {
  const U = CITY_METERS_PER_UNIT, { ribbons } = streetcarTrack({ path: [[0, 0], [10 / U, 0]], gauge: gauge / U, paved: false, poleEvery: 1e9 });
  const base = Math.min(...ribbons.map((r) => r.z0));
  return ribbons.filter((r) => r.z0 < 1).flatMap((r) => {
    const y = r.path[0][1] * U, w = (r.width * U) / 2, z0 = (r.z0 - base) * U, z1 = (r.z1 - base) * U;
    return [
      quad([[0, y - w, z1], [10, y - w, z1], [10, y + w, z1], [0, y + w, z1]], [0, 0, 1], r.tint, L),
      quad([[0, y - w, z0], [10, y - w, z0], [10, y - w, z1], [0, y - w, z1]], [0, -1, 0], r.tint, L),
      quad([[0, y + w, z0], [10, y + w, z0], [10, y + w, z1], [0, y + w, z1]], [0, 1, 0], r.tint, L),
    ];
  });
}
/** A flat piece along +x, `len` long, `w` across at offset `off`, at z 0. */
const flat = (len, w, off, fill, L) => [quad([[0, off - w / 2, 0], [len, off - w / 2, 0], [len, off + w / 2, 0], [0, off + w / 2, 0]], [0, 0, 1], fill, L)];

// Baked orientations, exactly like the stock kit: no randomized post or light position.
export function polishedKitTemplates(L) {
  const four = (make) => Object.fromEntries(Object.entries(FACE).map(([k, v]) => [k, make(v, L, true)]));
  return { lamp: four(lamp), signal: four(signal) };
}

export function kitTemplates(L, { gauge = 1.495, poleReach = 4 } = {}) {
  const four = (f) => Object.fromEntries(Object.entries(FACE).map(([k, v]) => [k, f(v)]));
  return {
    lamp: four((v) => lamp(v, L)),
    signal: four((v) => signal(v, L)),
    sign: sign(L),
    pole: four((v) => pole(v, poleReach, L)),
    stop: four((v) => stop(v, L)),
    dash: flat(3, 0.12, 0, '#e8e4d8', L),
    line: flat(10, 0.12, 0, '#e8e4d8', L),
    yellow: [...flat(10, 0.1, -0.12, '#e3b13a', L), ...flat(10, 0.1, 0.12, '#e3b13a', L)],
    rail: railPiece(gauge, L),
    wire: [quad([[0, -0.015, 0], [1, -0.015, 0], [1, 0.015, 0], [0, 0.015, 0]], [0, 0, 1], '#202224', L)],
    bar: flat(3, 0.6, 0, '#e3ded0', L),
    // a street tree's pit in the walk: its grate's dark square, centred
    pit: [quad([[-0.7, -0.7, 0], [0.7, -0.7, 0], [0.7, 0.7, 0], [-0.7, 0.7, 0]], [0, 0, 1], '#3b3a38', L)],
    // a sidewalk tree's box in the walk: its soil, and its edging round it a little proud of the walk
    soil: [quad([[-0.6, -0.6, 0.01], [0.6, -0.6, 0.01], [0.6, 0.6, 0.01], [-0.6, 0.6, 0.01]], [0, 0, 1], '#5a4430', L),
      ...[[-0.7, -0.7, 0.7, -0.6], [-0.7, 0.6, 0.7, 0.7], [-0.7, -0.6, -0.6, 0.6], [0.6, -0.6, 0.7, 0.6]].map(([a, b, c, d]) => quad([[a, b, 0.06], [c, b, 0.06], [c, d, 0.06], [a, d, 0.06]], [0, 0, 1], '#9a958a', L))],
    bench: four((v) => bench(v, L)),
    can: four((v) => can(v, L)),
    bin: bin(L), hydrant: hydrant(L), papers: four((v) => papers(v, L)), ring: ring(L), bollard: bollard(L), railing: railing(L), gate: gate(L),
    walllamp: four((v) => walllamp(v, L)), dumpster: four((v) => dumpster(v, L)), aboard: four((v) => aboard(v, L)), planter: planter(L), cafe: cafe('#efe8d8')(L), cafeg: cafe('#2f5a46')(L), bags: bags(L), crates: crates(L), cabinet: cabinet(L), mailbox: mailbox(L), manhole: manhole(L), stain: stain(L), cart: cart(L),
    meter: meter(L), headstone: four((v) => headstone(v, L)), cross: four((v) => crossMarker(v, L)), ledger: four((v) => ledger(v, L)),
    hydro: four((v) => hydro(v, L)),
    // a site's and a lot's: scaffolding against a wall (facing out from it), fencing, hoarding, barriers, cones, a
    // parked car (along x for 'e'/'w', y for 'n'/'s'), a stall's line
    scaffold: four((v) => scaffold(v, L)), fence: fence(L), hoarding: hoarding(L), barrier: barrier(L), cone: cone(L),
    car: four((v) => car(v, L)), stall: flat(5, 0.12, 0, '#e8e4d8', L),
  };
}
