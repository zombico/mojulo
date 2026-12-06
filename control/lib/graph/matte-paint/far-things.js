/**
 * FAR THINGS, PAINTED — what a backdrop (matte-paint/backdrop.js) stands besides its mountains and its wood, each a
 * sixth-gen matte painting hung on a card arc as they are: its world's colours, its sun, painted in code to a PNG its
 * key alone describes.
 *
 *   LANDMARK   the walk's destination on the horizon, in the world's stone and its roofs' red (`kind`):
 *              keep   a curtain wall, a great tower and a lesser one, conical roofs, smoke rising from the keep
 *              tower  one tall tower on a knoll, a lit window near its top
 *              ruin   broken columns and an arch fallen half away, on a knoll
 *              stronghold  a desert hold on a butte of its rock: a broad drum under a low dome, squat round towers under
 *                     shallow domes, round dark ports, a slab gate, a mast, the butte's cliffs banded in strata; all of
 *                     its stone. Drawn in two-point
 *                     perspective as the drawn plate draws (book/drawn-plate.js stationRig: a level eye turned a
 *                     three-quarter off its front), its solids the studio's field terms, each ray lit by the sun,
 *                     shadowed and occluded
 *              each block lit on the side the sun falls on and shaded on the other, its windows dark slits; a grassed
 *              knoll under it (a stronghold's of its rock); hazed toward the far ramp as far things are
 *   LAKE       a strip of still water at the mountains' foot: the sky held in it, lighter toward its far shore, a dark
 *              line of the far shore's reflection, the sun's glints in broken lines
 *   PLANET     a world hung in an airless sky (`kind`): an earth (oceans, land, cloud), a ringed giant, a moon; lit on
 *              the side the sun is, its night side dark, a thin rim of atmosphere on an earth
 *
 *   farThingKey(kind, spec) / readFarThingKey(key) / paintFarThing(spec)
 *   spec (landmark): { what: 'landmark', kind, seed, W (metres), H (metres), ppm, stone: [hex…], roof: [hex…],
 *                      grass: [hex…], far: [hex…], sun: [x along the card, y up, z toward the play] }
 *   spec (lake):     { what: 'lake', seed, W, H, ppm, sky: [hex…], far: [hex…] }
 *   spec (planet):   { what: 'planet', kind, seed, px (its disc's diameter in pixels), sun: [x, y] (its direction on
 *                      the disc) }
 *
 * Pure: seeded dice only (era/dirt.js); the same spec, the same bytes.
 */
import { vnoise, hash3 } from '../era/dirt.js';
import { encodePngRgba, registerTextureResolver } from '../landscape/surface-textures.js';
import { urlOf } from './era-grade.js';
import { stationRig } from '../book/drawn-plate.js';
import { composeFieldTerms } from '../polygonizer/field-terms.js';

const mix = (a, b, t) => a + (b - a) * t;
const smooth = (a, b, v) => { const t = Math.max(0, Math.min(1, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
const hexRgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
const lin = (u) => { const v = u / 255; return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; };
const srgb = (v) => Math.round(255 * (v <= 0.0031308 ? Math.max(0, v) * 12.92 : 1.055 * Math.min(1, v) ** (1 / 2.4) - 0.055));
const r3 = (v) => Math.round(v * 1000) / 1000;
const ramp = (hs) => hs.map((h) => hexRgb(h).map(lin));
const at = (R, t) => { const last = R.length - 1, x = Math.max(0, Math.min(last, t * last)), i = Math.min(last - 1, Math.floor(x)), f = x - i; return R[i].map((v, j) => v + (R[i + 1][j] - v) * f); };
const png = (W, H, rgba) => `data:image/png;base64,${encodePngRgba(Buffer.from(rgba), W, H).toString('base64')}`;

export const LANDMARK_KINDS = Object.freeze(['keep', 'tower', 'ruin', 'stronghold', 'citadel']);
/** The landmarks that carry their own rock: drawn standing on a butte of their stone, so a composed horizon stands one
 *  on the land at its zone's full height, never perched on a painted mountain (matte-paint/backdrop.js planHorizon). */
export const LANDMARK_FOOTED = Object.freeze(['stronghold', 'citadel']);
export const PLANET_KINDS = Object.freeze(['earth', 'ringed', 'moon']);
/** The painters' words: a landmark's haze (the far ramp through it) and the share of its blocks' faces a side takes;
 *  a lake's glints; a planet's atmosphere rim. */
export const FAR_THINGS = Object.freeze({ haze: 0.3, side: 0.28, glints: 0.06, rim: 0.12 });

const list = (hs) => hs.map((h) => h.slice(1)).join('.'), unlist = (q) => q.split('.').map((h) => `#${h}`);
export function farThingKey(s) {
  if (s.what === 'landmark') return `farthing:landmark:${[s.kind, s.seed, r3(s.W), r3(s.H), r3(s.ppm), list(s.stone), list(s.roof), list(s.grass), list(s.far), s.sun.map(r3).join('_'), s.form ? 1 : 0].join(':')}`;
  if (s.what === 'lake') return `farthing:lake:${[s.seed, r3(s.W), r3(s.H), r3(s.ppm), list(s.sky), list(s.far), s.form ? 1 : 0].join(':')}`;
  return `farthing:planet:${[s.kind, s.seed, s.px, s.sun.map(r3).join('_')].join(':')}`;
}
export function readFarThingKey(key) {
  if (typeof key !== 'string' || !key.startsWith('farthing:')) return null;
  const [, what, ...p] = key.split(':');
  if (what === 'landmark' && p.length === 11 && LANDMARK_KINDS.includes(p[0])) return { what, kind: p[0], seed: +p[1], W: +p[2], H: +p[3], ppm: +p[4], stone: unlist(p[5]), roof: unlist(p[6]), grass: unlist(p[7]), far: unlist(p[8]), sun: p[9].split('_').map(Number), form: p[10] === '1' };
  if (what === 'lake' && p.length === 7) return { what, seed: +p[0], W: +p[1], H: +p[2], ppm: +p[3], sky: unlist(p[4]), far: unlist(p[5]), form: p[6] === '1' };
  if (what === 'planet' && p.length === 4 && PLANET_KINDS.includes(p[0])) return { what, kind: p[0], seed: +p[1], px: +p[2], sun: p[3].split('_').map(Number) };
  return null;
}

// ─── the landmark ─────────────────────────────────────────────────────────────────────────────────────────────────
// its blocks, in metres from its middle along the card (x) and up from its foot (y): { x0, x1, y0, y1, roof?: height of
// a cone over it, dome?: height of a half-ellipse cap over it (of its stone), round? (shaded as a drum, lit across),
// crenels?, broken? (its top a ragged line), windows?, ports? (round), gate? }, and its smoke's foot
function landmarkPlan(kind, W, H, S) {
  const k = H / 40, knoll = 5 * k, out = [];
  if (kind === 'keep') {
    const wallH = 9 * k, cx = (hash3(1, 0, S) - 0.5) * W * 0.1;
    out.push({ x0: cx - W * 0.3, x1: cx + W * 0.3, y0: knoll, y1: knoll + wallH, crenels: 1.6 * k });
    out.push({ x0: cx - W * 0.33, x1: cx - W * 0.23, y0: knoll, y1: knoll + wallH * 1.45, roof: 5 * k, windows: 1 });
    out.push({ x0: cx + W * 0.24, x1: cx + W * 0.33, y0: knoll, y1: knoll + wallH * 1.35, roof: 4.5 * k, windows: 1 });
    out.push({ x0: cx - W * 0.07, x1: cx + W * 0.07, y0: knoll, y1: knoll + wallH * 2.6, roof: 8 * k, windows: 3, smoke: true });
  } else if (kind === 'tower') {
    out.push({ x0: -W * 0.07, x1: W * 0.07, y0: knoll, y1: H * 0.78, roof: 7 * k, windows: 4, lamp: true });
    out.push({ x0: -W * 0.13, x1: W * 0.13, y0: knoll, y1: knoll + 4 * k, crenels: 1.2 * k });
  } else if (kind === 'stronghold') {
    // (squat and broad: a drum set into its rock, a tall tower to one side, a lesser to the other, a dome on the drum)
    const side = hash3(2, 0, S) < 0.5 ? -1 : 1, cx = (hash3(1, 0, S) - 0.5) * W * 0.08, drumH = 10 * k;
    out.push({ x0: cx - W * 0.32, x1: cx + W * 0.32, y0: knoll, y1: knoll + drumH, round: true, dome: 2.2 * k, ports: 3, gate: true });
    out.push({ x0: cx - W * 0.1, x1: cx + W * 0.1, y0: knoll + drumH, y1: knoll + drumH + 3 * k, round: true, dome: 5 * k });
    const t0 = cx + side * W * 0.3, t1 = cx + side * W * 0.15;
    out.push({ x0: Math.min(t0, t1) - W * 0.03, x1: Math.max(t0, t1) - W * 0.03, y0: knoll, y1: knoll + drumH * 1.75, round: true, dome: 3.4 * k, ports: 2 });
    const l0 = cx - side * W * 0.31, l1 = cx - side * W * 0.2;
    out.push({ x0: Math.min(l0, l1), x1: Math.max(l0, l1), y0: knoll, y1: knoll + drumH * 1.3, round: true, dome: 2.6 * k, ports: 1 });
    const mx = (t0 + t1) / 2 - W * 0.03;
    out.push({ x0: mx - 0.25 * k, x1: mx + 0.25 * k, y0: knoll + drumH * 1.75, y1: knoll + drumH * 1.75 + 3.4 * k + 7 * k });
  } else {
    for (let i = 0; i < 5; i++) { const x = (-0.3 + 0.15 * i) * W, h = (12 + 14 * hash3(i, 2, S)) * k; out.push({ x0: x - 1.2 * k, x1: x + 1.2 * k, y0: knoll, y1: knoll + h, broken: true }); }
    out.push({ x0: -0.32 * W, x1: 0.02 * W, y0: knoll + 20 * k, y1: knoll + 23 * k, broken: true });
  }
  return { blocks: out, knoll };
}

// ─── the stronghold, drawn in perspective ─────────────────────────────────────────────────────────────────────────
// its solids in metres (x along the card, y away from the eye, z up from its foot), each a field term
const drum = (x, y, r, z0, h, dome) => ({ op: 'add', shape: { kind: 'lathe', axisFrom: [x, y, z0], axisTo: [x, y, z0 + h + dome], profile: [{ t: 0, radius: r }, { t: h / (h + dome), radius: r }, ...[0.35, 0.6, 0.8, 0.93, 1].map((q) => ({ t: (h + dome * q) / (h + dome), radius: r * Math.sqrt(Math.max(0, 1 - q * q)) }))] } });
function strongholdForms(W, H, S) {
  // (the butte the lower share of it, a broad mesa: a shoulder stepped down one side, a lower shelf the other, a
  // buttress before it; the hold on its top, sized by the card's height so a broad butte never swells it)
  const top = H * 0.62, k = (H - top) / 22, knoll = top, drumH = 10 * k, side = hash3(2, 0, S) < 0.5 ? -1 : 1, w = Math.min(W, H * 0.83), cx = (hash3(1, 0, S) - 0.5) * w * 0.06;
  const mesa = (x, r, h, first = false) => ({ op: 'add', ...(first ? {} : { blend: 3 * k }), shape: { kind: 'lathe', axisFrom: [x, 0, -2 * k], axisTo: [x, 0, h], profile: [{ t: 0, radius: r * 1.3 }, { t: 0.12, radius: r * 1.1 }, { t: 0.5, radius: r }, { t: 0.97, radius: r * 0.95 }, { t: 1, radius: r * 0.86 }] } });
  const R = w * 0.17, rock = [
    mesa(0, w * 0.38, top, true),
    mesa(side * W * 0.24, Math.min(W * 0.2, w * 0.3), top * 0.86),
    mesa(-side * W * 0.27, Math.min(W * 0.2, w * 0.28), top * 0.55),
    { op: 'add', blend: 2 * k, shape: { kind: 'ellipsoid', center: [-side * w * 0.18, -w * 0.25, 0], radii: [w * 0.14, w * 0.12, top * 0.5] } },
  ];
  const hold = [
    drum(cx, 0, R, knoll - 2 * k, drumH + 2 * k, 2.4 * k),
    drum(cx, w * 0.02, w * 0.085, knoll + drumH, 2.6 * k, 4.6 * k),
    drum(cx + side * R * 0.95, -R * 0.35, w * 0.065, knoll - 2 * k, drumH * 1.75 + 2 * k, 3.6 * k),
    drum(cx - side * R * 1.0, R * 0.2, w * 0.05, knoll - 2 * k, drumH * 1.3 + 2 * k, 2.8 * k),
    { op: 'add', shape: { kind: 'capsule', a: [cx + side * R * 0.95, -R * 0.35, knoll + drumH * 1.75], b: [cx + side * R * 0.95, -R * 0.35, knoll + drumH * 1.75 + 3.6 * k + 7 * k], radius: 0.3 * k } },
    // (its gate cut into the drum's face toward the eye, its ports round into its walls)
    { op: 'subtract', shape: { kind: 'box', center: [cx - side * R * 0.25, -R * 0.95, knoll + drumH * 0.28], size: [w * 0.08, R * 0.34, drumH * 0.56] } },
    ...[-0.55, 0.05, 0.6].map((a) => ({ op: 'subtract', shape: { kind: 'sphere', center: [cx + Math.sin(a) * R, -Math.cos(a) * R, knoll + drumH * 0.66], radius: 1.25 * k } })),
    ...[0, 1].map((i) => ({ op: 'subtract', shape: { kind: 'sphere', center: [cx + side * R * 0.95 + (i - 0.5) * w * 0.05, -R * 0.35 - w * 0.055, knoll + drumH * 1.3], radius: 1.05 * k } })),
  ];
  return { rock: composeFieldTerms(rock), hold: composeFieldTerms(hold), knoll, k, top };
}

/** The STRONGHOLD's drawing, planned once (book/drawn-plate.js stationRig): a level eye, so its verticals stand
 *  upright and its walls run to two vanishing points on the one horizon line. It is far off, so it is drawn from this
 *  one station and is never redrawn for where the eye moves: from that far it would hardly change.
 *    turn      degrees its front is turned off the eye: a three-quarter, one face broad and lit, the other short
 *    eye       the eye's height, a share of the butte's: a traveller at its foot, the horizon line low, looked up at
 *    distance  how far off, in the card's widths: far enough that its vanishing points stand off the card, never a
 *              wide-angle splay
 *    lens      degrees across: long, the butte's cliffs nearly parallel
 *    look      what the eye is aimed at, a share of the butte's height (a shift of the card, not a tilt) */
export const STRONGHOLD_STATION = Object.freeze({ turn: 34, eye: 0.08, distance: 3, lens: 24, look: 0.9 });

/** The STRONGHOLD (the header): its solids seen from its planned station (above), fitted to its card. */
function paintStronghold(s) {
  const P = FAR_THINGS, W = Math.max(8, Math.round(s.W * s.ppm)), Hp = Math.max(8, Math.round(s.H * s.ppm)), S = (s.seed | 0) + 9101;
  const stone = ramp(s.stone), fa = at(ramp(s.far), 0.35);
  const F = strongholdForms(s.W, s.H, S);
  // (its rock broken into crags and bedded in strata: each bed set back a little up its height and the next jutting
  // out at its foot, a ledge; the field displaced by two octaves of noise over that)
  const bed = (z) => { const u = z / (F.k * 5.5) + 1.4 * vnoise(0.5, z / (F.k * 14), S + 53); return u - Math.floor(u); };
  const rockD = (q) => F.rock.d(q) + F.k * (1.1 * bed(q.z) ** 2 + 0.9 * (vnoise(q.x / (F.k * 5) + q.z / (F.k * 3), q.y / (F.k * 5), S + 47) - 0.5) + 0.35 * (vnoise(q.x / (F.k * 1.8), q.y / (F.k * 1.8) + q.z / (F.k * 1.5), S + 49) - 0.5));
  const dist = (q) => Math.min(rockD(q), F.hold.d(q));
  const T = STRONGHOLD_STATION, rig = stationRig({ width: W, height: Hp, station: { turn: T.turn, eye: F.top * T.eye, distance: s.W * T.distance, lens: T.lens, look: [0, 0, F.top * T.look] } });
  // (fitted: its bounds' corners as the rig sees them, scaled into the card, its foot on the card's foot)
  const b = { min: { x: -s.W * 0.5, y: -s.W * 0.4, z: -1 }, max: { x: s.W * 0.5, y: s.W * 0.4, z: s.H } };
  const cs = [0, 1, 2, 3, 4, 5, 6, 7].map((i) => rig.project({ x: i & 1 ? b.max.x : b.min.x, y: i & 2 ? b.max.y : b.min.y, z: i & 4 ? b.max.z : b.min.z }));
  const sx0 = Math.min(...cs.map((c) => c[0])), sx1 = Math.max(...cs.map((c) => c[0])), sy0 = Math.min(...cs.map((c) => c[1])), sy1 = Math.max(...cs.map((c) => c[1]));
  const sc = Math.max((sx1 - sx0) / W, (sy1 - sy0) / Hp), ox = (sx0 + sx1) / 2 - (sc * W) / 2, oy = sy1 - sc * Hp;
  // (a painter's key, set by the station not the world: from the sun's side and a little toward the eye,
  // raking across the faces the eye sees, held between 18° and 35° up, so the faces the eye sees part into a lit side and a shadow side)
  const sun = s.sun, el = Math.max(0.31, Math.min(0.61, Math.atan2(sun[1], Math.hypot(sun[0], sun[2])))), sd = sun[0] < 0 ? -1 : 1;
  const hx = -rig.fwd.x * 0.42 + rig.right.x * sd * 0.91, hy = -rig.fwd.y * 0.42 + rig.right.y * sd * 0.91, L = { x: hx * Math.cos(el), y: hy * Math.cos(el), z: Math.sin(el) };
  const o = rig.origin, eps = F.k * 0.05, rgba = new Uint8Array(W * Hp * 4);
  const nrm = (q) => { const g = [[eps, 0, 0], [0, eps, 0], [0, 0, eps]].map(([a, bb, c]) => dist({ x: q.x + a, y: q.y + bb, z: q.z + c }) - dist({ x: q.x - a, y: q.y - bb, z: q.z - c })), l = Math.hypot(...g) || 1; return { x: g[0] / l, y: g[1] / l, z: g[2] / l }; };
  const near = Math.max(0, Math.hypot(o.x, o.y, o.z - s.H * 0.3) - s.W), far = near + s.W * 2.4;
  for (let py = 0; py < Hp; py++) for (let px = 0; px < W; px++) {
    const d = rig.ray(ox + (px + 0.5) * sc, oy + (py + 0.5) * sc);
    let t = near, hit = false, q = null;
    for (let i = 0; i < 220 && t < far; i++) { q = { x: o.x + d.x * t, y: o.y + d.y * t, z: o.z + d.z * t }; const e = dist(q); if (e < 0.0015 * t) { hit = true; break; } t += e * 0.6; }
    if (!hit || q.z < -0.5) continue;
    const n = nrm(q), onRock = rockD(q) < F.hold.d(q);
    // (the sun's light, its shadow marched toward it, the hollows occluded, the ground's light under an overhang)
    let sh = 1;
    { const q0 = { x: q.x + n.x * F.k * 0.5, y: q.y + n.y * F.k * 0.5, z: q.z + n.z * F.k * 0.5 }; for (let j = 0, u = F.k * 0.5; j < 48 && u < s.W; j++) { const e = dist({ x: q0.x + L.x * u, y: q0.y + L.y * u, z: q0.z + L.z * u }); if (e < 0.001 * u) { sh = 0; break; } sh = Math.min(sh, (10 * e) / u); u += Math.max(e * 0.8, F.k * 0.3); } }
    const ao = Math.max(0, Math.min(1, dist({ x: q.x + n.x * F.k * 1.5, y: q.y + n.y * F.k * 1.5, z: q.z + n.z * F.k * 1.5 }) / (F.k * 1.5)));
    const lam = Math.max(0, n.x * L.x + n.y * L.y + n.z * L.z) * Math.max(0, sh);
    let tone = (0.06 + 1.1 * lam + 0.06 * Math.max(0, n.z) + 0.05 * Math.max(0, -n.z)) * (0.72 + 0.28 * ao);
    // (the rock's beds a shade apart, and its foot darker toward the ground it rises from: a painter grounds a mass)
    if (onRock) tone = tone * (0.9 + 0.1 * Math.sin(bed(q.z) * Math.PI * 2 + 1.3)) * (0.8 + 0.2 * Math.min(1, q.z / (F.top * 0.4))) + 0.06 * (vnoise(q.x / (F.k * 2.2), q.y / (F.k * 2.2) + q.z / F.k, S + 45) - 0.5);
    // (a third of the far things' haze: mixed in linear light it lifts a shadow to a middle tone, and the page lays its
    // own air over the card by its distance, matte-paint/backdrop.js planHorizon)
    const c = at(stone, Math.max(0.02, Math.min(0.97, tone))).map((v, j) => mix(v, fa[j], P.haze / 3)), i4 = (py * W + px) * 4;
    rgba[i4] = srgb(c[0]); rgba[i4 + 1] = srgb(c[1]); rgba[i4 + 2] = srgb(c[2]); rgba[i4 + 3] = 255;
  }
  return { W, H: Hp, rgba, url: png(W, Hp, rgba) };
}

// ─── the citadel, drawn in perspective ────────────────────────────────────────────────────────────────────────────
// a castle on a mountain, its solids distance functions in metres (x along the card, y away from the eye, z up from
// the mountain's foot): the mountain a cone cut flat at its summit, shoulders and spurs blended into it; on the summit
// an eight-sided curtain wall, round towers at its corners under conical roofs, a gatehouse toward the eye, and a keep
// with four turrets and a great tower whose spire is the highest thing in the world
const smin = (a, b, r) => { const h = Math.max(0, Math.min(1, 0.5 + (0.5 * (b - a)) / r)); return b + (a - b) * h - r * h * (1 - h); };
const cone = (q, cx, cy, r, z0, h) => { const s = r / Math.hypot(r, h), c = h / Math.hypot(r, h); return (Math.hypot(q.x - cx, q.y - cy) - r * (1 - (q.z - z0) / h)) * c - 0 * s; };
const cyl = (q, cx, cy, r, z0, z1) => { const a = Math.hypot(q.x - cx, q.y - cy) - r, b = Math.abs(q.z - (z0 + z1) / 2) - (z1 - z0) / 2; return Math.min(Math.max(a, b), 0) + Math.hypot(Math.max(a, 0), Math.max(b, 0)); };
const capped = (q, cx, cy, r, z0, h) => Math.max(cone(q, cx, cy, r, z0, h), z0 - q.z);
const boxD = (q, cx, cy, cz, hx, hy, hz) => { const a = Math.abs(q.x - cx) - hx, b = Math.abs(q.y - cy) - hy, c = Math.abs(q.z - cz) - hz; return Math.min(Math.max(a, b, c), 0) + Math.hypot(Math.max(a, 0), Math.max(b, 0), Math.max(c, 0)); };
const oct = (x, y, R) => Math.max(Math.abs(x), Math.abs(y), (Math.abs(x) + Math.abs(y)) / Math.SQRT2) - R;
function citadelForms(W, H, S) {
  // (the summit a share of the card's height, the castle on it sized by what is left above. The mountain a height over
  // the ground: a crown of cliff under the walls, then slopes falling concave to the plain, spurs running down them
  // between gullies (ridged noise round its axis), its crags broken by finer noise; a lesser peak to one side)
  const top = H * 0.48, k = (H - top) / 24, w = Math.min(W, H * 1.15), side = hash3(2, 0, S) < 0.5 ? -1 : 1;
  const plat = w * 0.17, R0 = w * 0.5;
  const ridged = (u, v, sd) => 1 - Math.abs(2 * vnoise(u, v, sd) - 1);
  const height = (x, y) => {
    const r = Math.hypot(x, y), a = Math.atan2(y, x);
    // (the crown: the summit level under the walls, a cliff dropping a fifth of the height just past them)
    const crown = r < plat ? top + 0.6 * k * (1 - (r / plat) ** 2) : top - top * 0.2 * smooth(plat, plat * 1.25, r);
    const u = Math.max(0, Math.min(1, (r - plat * 1.25) / (R0 - plat * 1.25)));
    const slope = top * 0.8 * (1 - u) ** 2.1;
    let h = r < plat * 1.25 ? crown : slope;
    // (spurs and gullies down the slopes, strongest mid-height; crags over them)
    const mid = Math.sin(Math.PI * Math.min(1, u * 1.15)) * (r > plat ? 1 : 0);
    h += top * 0.34 * mid * (ridged(a * 2.6 + 0.6 * vnoise(r / (k * 9), 0.5, S + 71), r / (k * 26), S + 73) - 0.6) + top * 0.12 * mid * (ridged(a * 7 + 0.4 * vnoise(r / (k * 5), 1.5, S + 79), r / (k * 10), S + 81) - 0.6);
    h += top * 0.07 * (r > plat * 1.1 ? 1 : 0.1) * (vnoise(x / (k * 3), y / (k * 3), S + 75) - 0.5);
    // (a lesser peak on one shoulder, and a low foot-hill on the other)
    const p1 = Math.hypot(x - side * w * 0.3, y - w * 0.12), p2 = Math.hypot(x + side * w * 0.33, y + w * 0.04);
    h = Math.max(h, top * 0.7 * Math.max(0, 1 - p1 / (w * 0.22)) ** 1.4 * (0.92 + 0.16 * ridged(x / (k * 5), y / (k * 5), S + 77)), top * 0.38 * Math.max(0, 1 - p2 / (w * 0.2)) ** 1.2);
    return h;
  };
  const rock = (q) => (q.z - height(q.x, q.y)) * 0.32;
  // (the walls' ring, eight-sided, its corners' towers; the gate's two towers toward the eye)
  const Rw = plat * 0.86, wallH = 4.6 * k, th = 0.6 * k, z0 = top - 6 * k;
  const corners = [0, 1, 2, 3, 4, 5, 6, 7].map((i) => { const a = (i + 0.5) * Math.PI / 4; return [Math.cos(a) * Rw / Math.cos(Math.PI / 8), Math.sin(a) * Rw / Math.cos(Math.PI / 8)]; });
  const gx = 0, gy = -Rw;
  const kx = side * plat * 0.08, ky = plat * 0.18, kh = 9 * k, kw = plat * 0.36;
  const spire = [kx - side * kw * 0.35, ky + kw * 0.2];
  // (each tower [x, y, radius, foot, top, cap height, cap]: its cap one of CITADEL_CAPS, dealt by the seed so no two
  // neighbours wear the same; the gate's pair battlemented, the great tower's a spire, the highest thing in the world)
  const deal = (i, from) => from[Math.floor(hash3(i, 5, S) * from.length) % from.length];
  const towers = [
    ...corners.filter((c, i) => i % 2 === 0 || i === 5).map(([x, y], i) => [x, y, 1.15 * k, z0, top + wallH * (1.25 + 0.35 * hash3(i, 6, S)), 3 * k, deal(i, ['cone', 'crenel', 'dome', 'square', 'crenel', 'onion'])]),
    [gx - 1.9 * k, gy, 1.0 * k, z0, top + wallH * 1.55, 1 * k, 'crenel'], [gx + 1.9 * k, gy, 1.0 * k, z0, top + wallH * 1.55, 1 * k, 'crenel'],
    ...[[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([a, b], i) => [kx + a * kw, ky + b * kw * 0.8, 0.75 * k, top, top + kh * (1.1 + 0.25 * hash3(i, 7, S)), 2.6 * k, deal(i + 11, ['onion', 'cone', 'dome', 'square'])]),
    [spire[0], spire[1], 1.5 * k, top, top + kh * 2.1, 8 * k, 'cone'],
  ];
  // (a tower's body: a drum, or a square shaft under a pyramid; a battlemented one carries a wider parapet of merlons)
  const body = (q, [x, y, r, a, b, , cap]) => {
    if (cap === 'square') return boxD(q, x, y, (a + b) / 2, r * 0.9, r * 0.9, (b - a) / 2);
    let d = cyl(q, x, y, r, a, b);
    if (cap === 'crenel') {
      const par = cyl(q, x, y, r * 1.22, b - 0.4 * k, b + 0.9 * k), notch = q.z > b + 0.2 * k && Math.sin(Math.atan2(q.y - y, q.x - x) * 4) > 0.15 ? q.z - (b + 0.2 * k) : -Infinity;
      d = Math.min(d, Math.max(par, notch, -cyl(q, x, y, r * 0.95, b + 0.1 * k, b + 2 * k)));
    }
    return d;
  };
  // (its cap: a cone, a dome, an onion swelling and drawn to a point, a pyramid; a battlemented tower has none)
  const capOf = (q, [x, y, r, , b, h, cap]) => {
    if (cap === 'crenel') return Infinity;
    if (cap === 'square') { const u = (q.z - b) / h, c = h / Math.hypot(r * 1.15, h); return Math.max((Math.max(Math.abs(q.x - x), Math.abs(q.y - y)) - r * 1.15 * (1 - u)) * c, b - q.z); }
    if (cap === 'dome') { const R = r * 1.12, e = (h * 0.55) / R; return Math.max((Math.hypot(q.x - x, q.y - y, (q.z - b) / e) - R) * Math.min(1, e), b - q.z); }
    if (cap === 'onion') { const u = Math.max(0, Math.min(1, (q.z - b) / (h * 1.15))), rad = r * (1.0 + 0.45 * Math.sin(Math.PI * Math.min(1, u * 1.6))) * (1 - u) ** 0.8; return Math.max((Math.hypot(q.x - x, q.y - y) - rad) * 0.6, b - q.z, q.z - b - h * 1.15); }
    return capped(q, x, y, r * 1.28, b, h);
  };
  const stone = (q) => {
    const ring = Math.max(Math.abs(oct(q.x, q.y, Rw)) - th, Math.abs(q.z - (z0 + top + wallH) / 2) - (top + wallH - z0) / 2);
    // (crenels: merlons along the wall's top, every other a notch)
    const merl = q.z > top + wallH - 0.7 * k && Math.sin(Math.atan2(q.y, q.x) * Rw / (0.55 * k)) > 0 ? q.z - (top + wallH - 0.7 * k) : -Infinity;
    let d = Math.max(ring, merl);
    // (the gate cut through the wall between its towers)
    d = Math.max(d, -boxD(q, gx, gy, top + 1.1 * k, 0.8 * k, th * 3, 1.6 * k));
    d = Math.min(d, boxD(q, kx, ky, (top + top + kh) / 2, kw, kw * 0.8, kh / 2));
    for (const T of towers) d = Math.min(d, body(q, T));
    return d;
  };
  const roof = (q) => { let d = Infinity; for (const T of towers) d = Math.min(d, capOf(q, T)); return d; };
  const hold = (q) => Math.min(stone(q), roof(q));
  return { rock, height, stone, roof, hold, top, k, plat, Rw, towers, spire, kx, ky, kw, kh };
}

/** The CITADEL's drawing, planned once as the stronghold's is (STRONGHOLD_STATION's words): a level eye low on the
 *  plain, its walls run to two vanishing points, the mountain looked up at and its spire the top of the card. */
export const CITADEL_STATION = Object.freeze({ turn: 28, eye: 0.06, distance: 3.2, lens: 26, look: 0.8 });

/** The CITADEL (the header): its mountain and its castle seen from its planned station, fitted to its card. */
function paintCitadel(s) {
  const P = FAR_THINGS, W = Math.max(8, Math.round(s.W * s.ppm)), Hp = Math.max(8, Math.round(s.H * s.ppm)), S = (s.seed | 0) + 9301;
  const stoneR = ramp(s.stone), roofR = ramp(s.roof), grassR = ramp(s.grass), fa = at(ramp(s.far), 0.35);
  const F = citadelForms(s.W, s.H, S), k = F.k;
  // (the mountain's beds and crags, as the stronghold's butte: strata stepped up its height, two octaves of noise)
  const bed = (z) => { const u = z / (k * 6) + 1.4 * vnoise(0.5, z / (k * 16), S + 53); return u - Math.floor(u); };
  const rockD = (q) => F.rock(q) + k * 0.3 * (vnoise(q.x / (k * 1.6), q.y / (k * 1.6) + q.z / (k * 1.4), S + 49) - 0.5);
  const dist = (q) => Math.min(rockD(q), F.hold(q));
  const T = CITADEL_STATION, rig = stationRig({ width: W, height: Hp, station: { turn: T.turn, eye: F.top * T.eye, distance: s.W * T.distance, lens: T.lens, look: [0, 0, s.H * T.look * 0.62] } });
  const b = { min: { x: -s.W * 0.5, y: -s.W * 0.45, z: -1 }, max: { x: s.W * 0.5, y: s.W * 0.45, z: s.H } };
  const cs = [0, 1, 2, 3, 4, 5, 6, 7].map((i) => rig.project({ x: i & 1 ? b.max.x : b.min.x, y: i & 2 ? b.max.y : b.min.y, z: i & 4 ? b.max.z : b.min.z }));
  const sx0 = Math.min(...cs.map((c) => c[0])), sx1 = Math.max(...cs.map((c) => c[0])), sy0 = Math.min(...cs.map((c) => c[1])), sy1 = Math.max(...cs.map((c) => c[1]));
  const sc = Math.max((sx1 - sx0) / W, (sy1 - sy0) / Hp), ox = (sx0 + sx1) / 2 - (sc * W) / 2, oy = sy1 - sc * Hp;
  const sun = s.sun, el = Math.max(0.31, Math.min(0.61, Math.atan2(sun[1], Math.hypot(sun[0], sun[2])))), sd = sun[0] < 0 ? -1 : 1;
  const hx = -rig.fwd.x * 0.3 + rig.right.x * sd * 0.95, hy = -rig.fwd.y * 0.3 + rig.right.y * sd * 0.95, L = { x: hx * Math.cos(el), y: hy * Math.cos(el), z: Math.sin(el) };
  const o = rig.origin, eps = k * 0.04, rgba = new Uint8Array(W * Hp * 4);
  const nrm = (q) => { const g = [[eps, 0, 0], [0, eps, 0], [0, 0, eps]].map(([a, bb, c]) => dist({ x: q.x + a, y: q.y + bb, z: q.z + c }) - dist({ x: q.x - a, y: q.y - bb, z: q.z - c })), l = Math.hypot(...g) || 1; return { x: g[0] / l, y: g[1] / l, z: g[2] / l }; };
  const near = Math.max(0, Math.hypot(o.x, o.y, o.z - s.H * 0.3) - s.W), far = near + s.W * 2.4;
  for (let py = 0; py < Hp; py++) for (let px = 0; px < W; px++) {
    const d = rig.ray(ox + (px + 0.5) * sc, oy + (py + 0.5) * sc);
    let t = near, hit = false, q = null;
    for (let i = 0; i < 420 && t < far; i++) { q = { x: o.x + d.x * t, y: o.y + d.y * t, z: o.z + d.z * t }; const e = dist(q); if (e < 0.0012 * t) { hit = true; break; } t += e * 0.6; }
    if (!hit || q.z < -0.5) continue;
    const n = nrm(q), r = rockD(q), st = F.stone(q), rf = F.roof(q), what = r < Math.min(st, rf) ? 'rock' : rf < st ? 'roof' : 'stone';
    let sh = 1;
    { const q0 = { x: q.x + n.x * k * 0.4, y: q.y + n.y * k * 0.4, z: q.z + n.z * k * 0.4 }; for (let j = 0, u = k * 0.4; j < 56 && u < s.W; j++) { const e = dist({ x: q0.x + L.x * u, y: q0.y + L.y * u, z: q0.z + L.z * u }); if (e < 0.001 * u) { sh = 0; break; } sh = Math.min(sh, (10 * e) / u); u += Math.max(e * 0.8, k * 0.25); } }
    const ao = Math.max(0, Math.min(1, dist({ x: q.x + n.x * k * 1.5, y: q.y + n.y * k * 1.5, z: q.z + n.z * k * 1.5 }) / (k * 1.5)));
    const lam = Math.max(0, n.x * L.x + n.y * L.y + n.z * L.z) * Math.max(0, sh);
    let tone = (0.06 + 1.1 * lam + 0.06 * Math.max(0, n.z) + 0.05 * Math.max(0, -n.z)) * (0.72 + 0.28 * ao), R = stoneR;
    if (what === 'rock') {
      tone = tone * (0.93 + 0.07 * Math.sin(bed(q.z) * Math.PI * 2 + 1.3)) * (0.78 + 0.22 * Math.min(1, q.z / (F.top * 0.4))) + 0.06 * (vnoise(q.x / (k * 2.2), q.y / (k * 2.2) + q.z / k, S + 45) - 0.5);
      // (its slopes that face up, low and middling, grassed: the green climbing the gullies, thinning toward the crags)
      const g = smooth(0.5, 0.8, n.z + 0.35 * (vnoise(q.x / (k * 2.5), q.y / (k * 2.5), S + 61) - 0.5)) * (1 - smooth(F.top * 0.35, F.top * 0.8, q.z));
      // (and its foot wooded: dark crowns clumped in the hollows, thinning up the slope)
      const wood = (1 - smooth(F.top * 0.12, F.top * 0.42, q.z)) * smooth(0.45, 0.75, vnoise(q.x / (k * 1.2), q.y / (k * 1.2), S + 63) + 0.3 * n.z);
      if (wood > 0.55) R = grassR, tone = tone * 0.42 * (0.7 + 0.6 * vnoise(q.x / (k * 0.45), q.y / (k * 0.45) + q.z / (k * 0.45), S + 65));
      else if (g > 0.5) R = grassR, tone = tone * 0.75 + 0.02;
      else tone = tone * 0.46 + 0.02;
    } else if (what === 'roof') R = roofR, tone = tone * 0.9 + 0.05;
    else {
      // (the castle's stone a dressed stone, lighter than the rock it stands on; its windows dark slits on its keep and
      // its towers, a lamp in the great tower's top)
      tone = tone * 1.05 + 0.04;
      const onTower = F.towers.some(([x, y, rr, , zb]) => Math.hypot(q.x - x, q.y - y) < rr * 1.3 && q.z < zb - 0.5 * k);
      const slit = (u, v, su, sv) => Math.abs(((u / su) % 1 + 1) % 1 - 0.5) < 0.12 && Math.abs(((v / sv) % 1 + 1) % 1 - 0.5) < 0.22;
      if (onTower && q.z > F.top + k * 1.5 && slit(Math.atan2(q.y - F.ky, q.x - F.kx) * 4, q.z, 1, 2.6 * k)) tone = 0.04;
      else if (!onTower && q.z > F.top + k * 2 && q.z < F.top + F.kh - k && Math.abs(q.x - F.kx) < F.kw + 0.1 && slit(q.x + q.y, q.z, 1.7 * k, 2.4 * k)) tone = 0.04;
    }
    const c = at(R, Math.max(0.02, Math.min(0.97, tone))).map((v, j) => mix(v, fa[j], P.haze / 3)), i4 = (py * W + px) * 4;
    rgba[i4] = srgb(c[0]); rgba[i4 + 1] = srgb(c[1]); rgba[i4 + 2] = srgb(c[2]); rgba[i4 + 3] = 255;
  }
  return { W, H: Hp, rgba, url: png(W, Hp, rgba) };
}

function paintLandmark(s) {
  if (s.kind === 'stronghold') return paintStronghold(s);
  if (s.kind === 'citadel') return paintCitadel(s);
  const P = FAR_THINGS, W = Math.max(8, Math.round(s.W * s.ppm)), Hp = Math.max(8, Math.round(s.H * s.ppm)), S = (s.seed | 0) + 9101;
  const stone = ramp(s.stone), roof = ramp(s.roof), grass = ramp(s.grass), fa = at(ramp(s.far), 0.35);
  const { blocks, knoll } = landmarkPlan(s.kind, s.W, s.H, S), sunX = s.sun[0], lightSide = sunX >= 0 ? 1 : -1, lit = 0.5 + 0.5 * Math.min(1, Math.abs(sunX) * 2);
  const rgba = new Uint8Array(W * Hp * 4);
  const put = (i, c) => { const h = c.map((v, j) => mix(v, fa[j], P.haze)); rgba[i] = srgb(h[0]); rgba[i + 1] = srgb(h[1]); rgba[i + 2] = srgb(h[2]); rgba[i + 3] = 255; };
  for (let px = 0; px < W; px++) {
    const x = ((px + 0.5) / W - 0.5) * s.W;
    for (let py = 0; py < Hp; py++) {
      const y = (1 - (py + 0.5) / Hp) * s.H, i = (py * W + px) * 4;
      let c = null;
      // the knoll: a grassed rise under it, lit on its sun side
      const kn = knoll * (1 - (x / (s.W * 0.48)) ** 2) * (0.9 + 0.1 * vnoise(x / 6, 0.5, S));
      if (y < kn) c = s.kind === 'stronghold' ? at(stone, 0.16 + 0.32 * smooth(-s.W * 0.46, s.W * 0.46, x * lightSide) * lit + 0.12 * vnoise(x / 1.5, y / 1.5, S + 45)) : at(grass, 0.35 + 0.25 * Math.sign(x) * lightSide * lit + 0.1 * (y / knoll));
      for (const B of blocks) {
        const w = B.x1 - B.x0, cx = (B.x0 + B.x1) / 2;
        let top = B.y1;
        if (B.crenels && Math.floor((x - B.x0) / B.crenels) % 2 === 1) top -= B.crenels * 0.8;
        if (B.broken) top -= (B.y1 - B.y0) * 0.25 * vnoise((x - B.x0) * 2.2, B.y1, S + 3) + (B.y1 - B.y0) * 0.1 * hash3(Math.floor((x - B.x0) * 3), 4, S);
        const inBody = x >= B.x0 && x <= B.x1 && y >= B.y0 && y <= top, rh = B.roof ? B.roof * (1 - Math.abs(x - cx) / (w * 0.6)) : 0;
        const inRoof = B.roof && Math.abs(x - cx) <= w * 0.6 && y > B.y1 && y <= B.y1 + rh;
        const q = (x - cx) / (w / 2), inDome = B.dome && Math.abs(q) <= 1 && y > B.y1 && y <= B.y1 + B.dome * Math.sqrt(1 - q * q);
        if (!inBody && !inRoof && !inDome) continue;
        // (its side: the share of its breadth on the side the sun is not, shaded; the sunward face lit. A drum lit across,
        // brightest a third of the way to the sun, falling off round to its shaded side)
        const u = (x - B.x0) / w, shaded = lightSide > 0 ? u < P.side : u > 1 - P.side;
        if (inRoof) { c = at(roof, shaded ? 0.25 : 0.55 + 0.2 * lit); continue; }
        const lightOf = (qq) => { const n = Math.max(-1, Math.min(1, qq)), facing = Math.sqrt(Math.max(0, 1 - n * n)) * 0.55 + n * lightSide * 0.45; return 0.1 + 0.85 * Math.max(0, facing) * (0.7 + 0.3 * lit); };
        if (inDome) { const yy = (y - B.y1) / B.dome; c = at(stone, Math.min(0.95, lightOf(q) + 0.12 * yy)); continue; }
        c = at(stone, (B.round ? lightOf(q) : shaded ? 0.3 : 0.55 + 0.25 * lit) + 0.06 * (vnoise(x * 0.6, y * 0.6, S + 5) - 0.5));
        // (a drum's lip: a shadowed band under its dome)
        if (B.round && B.dome && y > B.y1 - (B.y1 - B.y0) * 0.09 && y < B.y1 - (B.y1 - B.y0) * 0.03) c = c.map((v) => v * 0.55);
        // (a stronghold's ports: round and dark, in a band; its gate: a dark slab at its foot)
        if (B.ports) for (let p0 = 0; p0 < B.ports; p0++) {
          const px0 = B.x0 + w * (p0 + 0.5) / B.ports, py0 = B.y0 + (B.y1 - B.y0) * 0.62, r = Math.max(0.45, Math.min(w / (B.ports * 5), (B.y1 - B.y0) * 0.08));
          if ((x - px0) ** 2 + (y - py0) ** 2 < r * r) c = at(stone, 0.04);
        }
        if (B.gate && Math.abs(x - cx) < w * 0.07 && y < B.y0 + (B.y1 - B.y0) * 0.42) c = at(stone, 0.06 + 0.04 * (y - B.y0) / (B.y1 - B.y0));
        // (its windows: dark slits on its face, a lamp's lit near a tower's top)
        if (B.windows) for (let w0 = 0; w0 < B.windows; w0++) {
          const wy = B.y0 + (B.y1 - B.y0) * (0.35 + 0.55 * (w0 + 0.5) / B.windows), wx = cx + (shaded ? 0 : 0);
          if (Math.abs(x - wx) < Math.max(0.35, w * 0.07) && Math.abs(y - wy) < Math.max(0.7, (B.y1 - B.y0) * 0.035)) c = B.lamp && w0 === B.windows - 1 ? [1, 0.78, 0.35] : at(stone, 0.05);
        }
      }
      // (a stronghold set into its rock: a ragged skirt of it before its foot, lit across as the knoll is)
      if (s.kind === 'stronghold') {
        const reach = s.W * 0.46, fall = 1 - smooth(reach * 0.4, reach, Math.abs(x)), rk = kn + (s.H / 40) * (0.8 + 2.4 * vnoise(x / 3.5, 0.5, S + 41) + 1.6 * vnoise(x / 1.2, 1.5, S + 43)) * fall;
        if (y < rk && fall > 0.02) c = at(stone, 0.16 + 0.32 * smooth(-reach, reach, x * lightSide) * lit + 0.12 * vnoise(x / 1.5, y / 1.5, S + 45));
      }
      // (smoke from the keep: soft wisps rising and drifting downwind, thinning)
      const K = blocks.find((B) => B.smoke);
      if (K) {
        const top = K.y1 + K.roof, dy = y - top;
        if (dy > 0) {
          const drift = (K.x0 + K.x1) / 2 + dy * 0.35 + 2 * Math.sin(dy * 0.18), d = Math.abs(x - drift), wid = 0.8 + dy * 0.12, dens = (1 - smooth(wid * 0.5, wid, d)) * (1 - smooth(0, s.H * 0.5, dy)) * smooth(0.3, 0.7, vnoise(x / 3, (y - dy * 0.2) / 3, S + 9) + 0.25);
          if (dens > 0.05) { const sm = at(stone, 0.85), base = c ?? null; c = base ? base.map((v, j) => mix(v, sm[j], dens * 0.8)) : sm; if (!base) { put(i, c); rgba[i + 3] = Math.round(255 * Math.min(1, dens * 1.4)); continue; } }
        }
      }
      if (c) put(i, c);
    }
  }
  return { W, H: Hp, rgba, url: png(W, Hp, rgba) };
}

// ─── the lake ─────────────────────────────────────────────────────────────────────────────────────────────────────
function paintLake(s) {
  const P = FAR_THINGS, W = Math.max(8, Math.round(s.W * s.ppm)), H = Math.max(4, Math.round(s.H * s.ppm)), S = (s.seed | 0) + 9201;
  const sky = ramp(s.sky), far = ramp(s.far), rgba = new Uint8Array(W * H * 4);
  for (let px = 0; px < W; px++) {
    const m = (px / W) * s.W;
    // (its far shore: a ragged line, the lake's edge against the land behind it; its near edge the land in front)
    const shore = 0.08 + 0.12 * vnoise(m / 25, 0.5, S), near = 0.88 - 0.1 * vnoise(m / 31, 1.5, S + 1);
    for (let py = 0; py < H; py++) {
      const t = (py + 0.5) / H, i = (py * W + px) * 4;
      if (t < shore || t > near) continue;
      const u = (t - shore) / (near - shore);
      // (the sky held in it: the horizon's light toward the far shore, deeper toward the near; the far shore's dark
      // reflection under it; the sun's glints in broken lines)
      let c = at(sky, 0.85 - 0.5 * u).map((v, j) => mix(v, at(far, 0.2)[j], 0.25));
      if (u < 0.18) c = c.map((v, j) => mix(v, at(far, 0.05)[j], 0.5 * (1 - u / 0.18)));
      const g = vnoise(m / 3, t * H * 0.9, S + 3);
      if (g > 1 - P.glints && u > 0.15) c = c.map((v) => Math.min(1, v * 1.35 + 0.08));
      rgba[i] = srgb(c[0]); rgba[i + 1] = srgb(c[1]); rgba[i + 2] = srgb(c[2]); rgba[i + 3] = 255;
    }
  }
  return { W, H, rgba, url: png(W, H, rgba) };
}

// ─── the planet ───────────────────────────────────────────────────────────────────────────────────────────────────
function paintPlanet(s) {
  const P = FAR_THINGS, ring = s.kind === 'ringed', W = ring ? Math.round(s.px * 2.2) : s.px, H = s.px, S = (s.seed | 0) + 9301, R = s.px / 2, cx = W / 2, cy = H / 2;
  const sl = Math.hypot(s.sun[0], s.sun[1]) || 1, sun = [s.sun[0] / sl, s.sun[1] / sl, 0.35], snl = Math.hypot(...sun), L = sun.map((v) => v / snl);
  const rgba = new Uint8Array(W * H * 4);
  const C = { earth: { sea: [0.02, 0.09, 0.32], land: [0.12, 0.28, 0.06], dry: [0.4, 0.3, 0.13], cloud: [0.95, 0.95, 0.97] }, ringed: { a: [0.62, 0.48, 0.28], b: [0.82, 0.7, 0.48] }, moon: { a: [0.35, 0.34, 0.33], b: [0.62, 0.61, 0.6] } }[s.kind];
  for (let py = 0; py < H; py++) for (let px = 0; px < W; px++) {
    const x = (px + 0.5 - cx) / R, y = (cy - (py + 0.5)) / R, i = (py * W + px) * 4, rr = x * x + y * y;
    let c = null, a = 0;
    // (a ringed giant's ring: an ellipse tilted across it, behind it above and in front of it below)
    const rx = x * 0.96 + y * 0.28, ry = (-x * 0.28 + y * 0.96) / 0.22, rd = Math.hypot(rx, ry), inRing = ring && rd > 1.3 && rd < 2.05 && !(rr < 1 && ry > 0);
    if (rr < 1) {
      const z = Math.sqrt(1 - rr), lam = Math.max(0, x * L[0] + y * L[1] + z * L[2]), light = smooth(-0.05, 0.25, lam) * (0.25 + 0.75 * lam);
      if (s.kind === 'earth') {
        const n = vnoise(x * 2.2 + 3, y * 2.2, S), cl = smooth(0.55, 0.75, vnoise(x * 4 + y * 1.5, y * 6, S + 1));
        c = (n > 0.55 ? (n > 0.68 ? C.dry : C.land) : C.sea).map((v, j) => mix(v, C.cloud[j], cl));
      } else if (s.kind === 'ringed') c = C.a.map((v, j) => mix(v, C.b[j], 0.5 + 0.5 * Math.sin(y * 18 + 2 * vnoise(x * 3, y * 9, S))));
      else { const cr = vnoise(x * 5, y * 5, S + 2); c = C.a.map((v, j) => mix(v, C.b[j], smooth(0.3, 0.7, cr))); }
      c = c.map((v) => v * light);
      if (s.kind === 'earth') { const rim = smooth(0.85, 1, Math.sqrt(rr)) * smooth(-0.2, 0.3, lam + 0.1); c = c.map((v, j) => mix(v, [0.35, 0.55, 1][j], rim * 0.7 + P.rim * smooth(0.9, 1, Math.sqrt(rr)))); }
      a = 1 - smooth(0.985, 1, Math.sqrt(rr));
    }
    if (inRing) { const band = 0.55 + 0.45 * Math.sin(rd * 22); const rc = C.b.map((v) => v * band * 0.9); if (!c || (rr < 1 && ry < 0)) { c = rc; a = Math.max(a, 0.85 * smooth(1.3, 1.4, rd) * (1 - smooth(1.95, 2.05, rd))); } }
    if (!c) continue;
    rgba[i] = srgb(c[0]); rgba[i + 1] = srgb(c[1]); rgba[i + 2] = srgb(c[2]); rgba[i + 3] = Math.round(255 * a);
  }
  return { W, H, rgba, url: png(W, H, rgba) };
}

/** The thing a spec names, painted. */
export function paintFarThing(s) { return s.what === 'landmark' ? paintLandmark(s) : s.what === 'lake' ? paintLake(s) : paintPlanet(s); }

const URLS = new Map();
export function farThingTexture(key) {
  if (URLS.has(key)) return URLS.get(key);
  const s = readFarThingKey(key), url = s ? urlOf(paintFarThing(s), s.form, encodePngRgba) : null;
  URLS.set(key, url);
  return url;
}
registerTextureResolver('farthing:', farThingTexture);
