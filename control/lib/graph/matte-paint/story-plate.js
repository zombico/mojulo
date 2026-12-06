/**
 * A STORY PLATE, PAINTED — a slide's picture (game/flow.js `slides: [{ say, plate }]`) composed as a background
 * painter composes a matte: a sky at its hour, its clouds (sky.js paintCloudBand), ranks of mountains behind
 * (hero-mound.js, terrain), the sea, a far thing (far-things.js: a citadel, a keep…), a wood, the near ground and its
 * road; and over them what tells the beat, as silhouettes against the light: a figure, dragons, a crystal, a glow.
 * The plate is words; the picture is derived on every read, so it is a recipe as every row is.
 *
 *   readPlate(v, at) → { errors, plate }    a slide's `plate`, its words checked (story-plate-words.js, PLATE_WORDS)
 *     hour     'day' | 'dawn' | 'dusk' | 'night' | 'storm': the sky, its sun or its moon, the light on everything
 *     far      { kind (LANDMARK_KINDS), at (-1 left … 1 right), size (its height a share of the plate's), seed }
 *     ranks    0..3 ranks of mountains behind, the back capped in snow
 *     sea      the sea from the horizon to the shore
 *     wood     a tree line at the land's edge
 *     ground   'meadow' | 'sand' | 'rock' | 'none': the near ground, a rise from the plate's foot
 *     road     a road from the near ground toward the far thing
 *     figure   { kind (FIGURES), at, size, who?, wear?, view? }: a silhouette on the near ground, rimmed by the light;
 *              naming a character of the game (`who`), that character cut out of its own figure in its place
 *     dragons  0..9 dragons in the sky, wheeling round the far thing
 *     crystal  a prison of crystal in the foreground, a figure shut in it (the prince); `{ who }` a character of the game
 *     glow     'amber' | 'crystal': a light at the far thing's summit
 *     seed     its dice
 *   paintPlate(plate, { W, H, cast }) → { W, H, rgba }   the plate, painted (sRGB, opaque); `cast` { figure?, crystal? }
 *                                                     the named characters' cut-outs (story-plate-cast.js makes them),
 *                                                     each laid in its silhouette's place; none, the silhouettes;
 *                                                     `stage` { img, inside, dim?, cast?, at? } its stage's picture
 *                                                     (story-stage.js): inside the whole picture, outside the near
 *                                                     ground, the people in it (`cast`) standing at `at`
 *   plateKey(plate, W, H) / plateTexture(key)          a data URL by its key, painted once a process
 *
 * Pure: seeded dice only (era/dirt.js); the same words, the same bytes.
 */
import { vnoise, hash3 } from '../era/dirt.js';
import { encodePngRgba } from '../landscape/surface-textures.js';
import { paintCloudBand } from './sky.js';
import { paintHeroMound } from './hero-mound.js';
import { paintTreeLine } from './tree-line.js';
import { paintFarThing } from './far-things.js';
import { readPlate, PLATE_HOURS, PLATE_GROUNDS, FIGURES, PLATE_GLOWS, PLATE_WORDS } from './story-plate-words.js';

export { readPlate, PLATE_HOURS, PLATE_GROUNDS, FIGURES, PLATE_GLOWS, PLATE_WORDS };

const mix = (a, b, t) => a + (b - a) * t;
const mix3 = (a, b, t) => [mix(a[0], b[0], t), mix(a[1], b[1], t), mix(a[2], b[2], t)];
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const hexRgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
const lin = (u) => { const v = u / 255; return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; };
const srgb = (v) => Math.round(255 * (v <= 0.0031308 ? Math.max(0, v) * 12.92 : 1.055 * Math.min(1, v) ** (1 / 2.4) - 0.055));
const L = (h) => hexRgb(h).map(lin);
const hexOf = (c) => `#${c.map((v) => srgb(v).toString(16).padStart(2, '0')).join('')}`;

/** Each hour's light: its sky (zenith, horizon), its key, where its sun stands on the plate (x a share across, its
 *  height over the horizon a share of the sky; null none), the clouds it wears, how dark its land is, and the land's ramps
 *  (the world's own colours would come in through the plate's world: these are Ceres'). */
const HOURS = Object.freeze({
  day: { zen: '#3d74bd', hor: '#d4e4ee', key: '#fff3e2', sun: [0.78, 0.7], clouds: 'fair', night: 0, land: 1 },
  dawn: { zen: '#2d3c6c', hor: '#f3b892', key: '#ffcf9e', sun: [0.3, 0.06], clouds: 'fair', night: 0.15, land: 0.8 },
  dusk: { zen: '#232858', hor: '#ea8a5e', key: '#ffad6c', sun: [0.7, 0.05], clouds: 'fair', night: 0.25, land: 0.65 },
  night: { zen: '#04071a', hor: '#1e2b4c', key: '#a8bce4', sun: [0.22, 0.55], clouds: 'clear', night: 0.92, land: 0.32, moon: true },
  storm: { zen: '#202229', hor: '#5d5862', key: '#c9b9a2', sun: null, clouds: 'storm', night: 0.4, land: 0.5 },
});
const RAMPS = Object.freeze({
  stone: ['#3b3a40', '#6f6a66', '#a49a8c', '#d8cdb8', '#f3ead8'], roof: ['#3a1a18', '#6e2a22', '#a8442f', '#d36a48'],
  grass: ['#1f3020', '#34532c', '#5d7d3c', '#97a85a'], rock: ['#2c2a2e', '#4f4a4a', '#7b736a', '#a89d8c'],
  sand: ['#6b5a44', '#a88f6a', '#d8c49a', '#f2e6c6'], foliage: ['#102214', '#1f3a22', '#35562e', '#5b7a3c'],
});

// ─── the canvas: linear light, a layer laid over it by its alpha ─────────────────────────────────────────────────
function canvas(W, H) { return { W, H, c: new Float32Array(W * H * 3) }; }
const put = (C, x, y, rgb, a) => { if (x < 0 || y < 0 || x >= C.W || y >= C.H || a <= 0) return; const i = (y * C.W + x) * 3; C.c[i] = mix(C.c[i], rgb[0], a); C.c[i + 1] = mix(C.c[i + 1], rgb[1], a); C.c[i + 2] = mix(C.c[i + 2], rgb[2], a); };
const add = (C, x, y, rgb, a) => { if (x < 0 || y < 0 || x >= C.W || y >= C.H || a <= 0) return; const i = (y * C.W + x) * 3; C.c[i] += rgb[0] * a; C.c[i + 1] += rgb[1] * a; C.c[i + 2] += rgb[2] * a; };
/** An sRGB RGBA image laid over the canvas in the box (x, y, w, h), sampled bilinear, its colour hazed toward `air` by
 *  `haze` and multiplied by `light`. */
function lay(C, img, x0, y0, w, h, { haze = 0, air = [0, 0, 0], light = 1 } = {}) {
  const X0 = Math.max(0, Math.floor(x0)), X1 = Math.min(C.W, Math.ceil(x0 + w)), Y0 = Math.max(0, Math.floor(y0)), Y1 = Math.min(C.H, Math.ceil(y0 + h));
  const tex = (u, v, ch) => img.rgba[(v * img.W + u) * 4 + ch];
  for (let y = Y0; y < Y1; y++) for (let x = X0; x < X1; x++) {
    const fu = ((x + 0.5 - x0) / w) * img.W - 0.5, fv = ((y + 0.5 - y0) / h) * img.H - 0.5;
    const u0 = clamp(Math.floor(fu), 0, img.W - 1), v0 = clamp(Math.floor(fv), 0, img.H - 1), u1 = Math.min(img.W - 1, u0 + 1), v1 = Math.min(img.H - 1, v0 + 1), a = clamp(fu - u0, 0, 1), b = clamp(fv - v0, 0, 1);
    const s = (ch) => mix(mix(tex(u0, v0, ch), tex(u1, v0, ch), a), mix(tex(u0, v1, ch), tex(u1, v1, ch), a), b);
    const al = s(3) / 255;
    if (al <= 0.002) continue;
    // (premultiplied colour unpremultiplied, so an edge is not darkened)
    const w4 = [0, 1, 2].map((ch) => { const pm = mix(mix(tex(u0, v0, ch) * tex(u0, v0, 3), tex(u1, v0, ch) * tex(u1, v0, 3), a), mix(tex(u0, v1, ch) * tex(u0, v1, 3), tex(u1, v1, ch) * tex(u1, v1, 3), a), b); return lin(pm / Math.max(1, s(3))) * light; });
    put(C, x, y, mix3(w4, air, haze), al);
  }
}
/** A shape's coverage at a pixel, from its signed distance in pixels (negative inside): a pixel's soft edge. */
const cov = (d) => clamp(0.5 - d, 0, 1);
function fill(C, box, sdf, colourAt, alpha = 1) {
  const [x0, y0, x1, y1] = box;
  for (let y = Math.max(0, Math.floor(y0)); y < Math.min(C.H, Math.ceil(y1)); y++) for (let x = Math.max(0, Math.floor(x0)); x < Math.min(C.W, Math.ceil(x1)); x++) {
    const d = sdf(x + 0.5, y + 0.5), a = cov(d) * alpha;
    if (a > 0) put(C, x, y, colourAt(x + 0.5, y + 0.5, d), a);
  }
}
/** A 3×3 box blur of an RGBA image in place, its alpha and colour together. */
function blur(img) {
  const { W, H, rgba } = img, src = Uint8Array.from(rgba);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) for (let ch = 0; ch < 4; ch++) {
    let t = 0, n = 0;
    for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) { const u = x + dx, v = y + dy; if (u >= 0 && v >= 0 && u < W && v < H) { t += src[(v * W + u) * 4 + ch]; n++; } }
    rgba[(y * W + x) * 4 + ch] = Math.round(t / n);
  }
}
// 2D distances (pixels)
const segD = (px, py, ax, ay, bx, by) => { const dx = bx - ax, dy = by - ay, t = clamp(((px - ax) * dx + (py - ay) * dy) / (dx * dx + dy * dy || 1), 0, 1); return Math.hypot(px - ax - dx * t, py - ay - dy * t); };
function polyD(px, py, P) {
  let d = Infinity, s = 1;
  for (let i = 0, j = P.length - 1; i < P.length; j = i++) {
    const [ax, ay] = P[j], [bx, by] = P[i];
    d = Math.min(d, segD(px, py, ax, ay, bx, by));
    if ((by > py) !== (ay > py) && px < ((ax - bx) * (py - by)) / (ay - by) + bx) s = -s;
  }
  return s * d;
}

// ─── the silhouettes: each a list of parts in a unit frame (its foot at 0, its head at 1 up; x across) ──────────
// [ 'poly', [[x, y]…] ] | [ 'disc', x, y, r ] | [ 'line', x0, y0, x1, y1, r ]
const FIGURE_PARTS = Object.freeze({
  // (a hooded traveller seen from behind, a long cloak torn at its hem and blown aside, boots under it, a sword's hilt
  // over the shoulder)
  exile: [['poly', [[0.02, 1.0], [0.075, 0.965], [0.095, 0.9], [0.085, 0.845], [0.15, 0.8], [0.175, 0.74], [0.2, 0.42], [0.25, 0.13], [0.29, 0.07], [0.235, 0.095], [0.21, 0.055], [0.16, 0.085], [0.12, 0.06], [0.1, 0.065], [0.095, 0], [0.035, 0], [0.04, 0.07], [0, 0.075], [-0.035, 0.065], [-0.035, 0], [-0.095, 0], [-0.095, 0.07], [-0.13, 0.085], [-0.17, 0.06], [-0.2, 0.1], [-0.19, 0.42], [-0.165, 0.74], [-0.14, 0.795], [-0.08, 0.84], [-0.095, 0.9], [-0.07, 0.96]]], ['line', 0.06, 0.72, 0.16, 1.0, 0.016], ['line', 0.1, 0.875, 0.165, 0.85, 0.012]],
  // (a guard at her post in armour, her hair tied back, a cape flowing behind her, her sword held point down)
  guard: [['disc', 0, 0.915, 0.055], ['line', -0.035, 0.94, -0.105, 0.83, 0.02], ['poly', [[-0.03, 0.865], [0.03, 0.865], [0.1, 0.835], [0.125, 0.78], [0.115, 0.62], [0.095, 0.565], [0.075, 0.5], [0.095, 0.45], [0.085, 0.25], [0.075, 0.02], [0.02, 0.02], [0.02, 0.3], [0, 0.42], [-0.02, 0.3], [-0.03, 0.02], [-0.085, 0.02], [-0.085, 0.25], [-0.095, 0.45], [-0.075, 0.5], [-0.11, 0.6], [-0.125, 0.78], [-0.1, 0.835]]], ['poly', [[-0.1, 0.83], [-0.05, 0.85], [-0.2, 0.52], [-0.31, 0.2], [-0.38, 0.07], [-0.27, 0.11], [-0.2, 0.05], [-0.15, 0.12], [-0.09, 0.42]]], ['line', 0.105, 0.56, 0.13, 0.1, 0.013], ['line', 0.06, 0.585, 0.155, 0.57, 0.012], ['disc', 0.103, 0.61, 0.018]],
  // (a wizard, stooped: a tall hat bent at its tip, a beard, a robe with wide sleeves to the ground, a staff)
  wizard: [['poly', [[-0.13, 0.86], [0.15, 0.85], [0.06, 0.9], [0.02, 1.02], [-0.06, 1.1], [-0.03, 1.0], [-0.05, 0.9]]], ['disc', 0.02, 0.8, 0.055], ['poly', [[-0.02, 0.78], [0.08, 0.78], [0.05, 0.62], [0.01, 0.6]]], ['poly', [[-0.08, 0.78], [0.08, 0.77], [0.12, 0.66], [0.24, 0.55], [0.2, 0.5], [0.13, 0.55], [0.16, 0.3], [0.22, 0.02], [-0.2, 0.02], [-0.15, 0.35], [-0.14, 0.62]]], ['line', 0.22, 0, 0.21, 1.0, 0.013]],
  // (the prince, crowned, his arms at his sides)
  prince: [['poly', [[-0.06, 0.94], [-0.06, 0.99], [-0.03, 0.96], [0, 1.0], [0.03, 0.96], [0.06, 0.99], [0.06, 0.94]]], ['disc', 0, 0.89, 0.058], ['poly', [[-0.11, 0.81], [0.11, 0.81], [0.12, 0.5], [0.09, 0.02], [0.02, 0.02], [0, 0.4], [-0.02, 0.02], [-0.09, 0.02], [-0.12, 0.5]]]],
});
function partsD(parts, px, py, ox, oy, s, flip = 1) {
  const x = ((px - ox) / s) * flip, y = (oy - py) / s;
  let d = Infinity;
  for (const p of parts) {
    if (p[0] === 'disc') d = Math.min(d, Math.hypot(x - p[1], y - p[2]) - p[3]);
    else if (p[0] === 'line') d = Math.min(d, segD(x, y, p[1], p[2], p[3], p[4]) - p[5]);
    else d = Math.min(d, polyD(x, y, p[1]));
  }
  return d * s;
}
// (a dragon seen in flight, side on: its body and neck, its tail, two wings up and its far wing behind)
function dragonParts(phase) {
  const up = 0.3 + 0.7 * phase, w = (x, y) => [x, 0.06 + (y - 0.06) * up];
  return [
    // (the body: a long tail to a barb, a deep chest, the neck arched up to a horned head)
    ['poly', [[-1.0, -0.02], [-0.92, 0.03], [-0.6, 0.02], [-0.25, 0.06], [0.05, 0.1], [0.25, 0.16], [0.4, 0.27], [0.5, 0.3], [0.56, 0.36], [0.6, 0.31], [0.7, 0.28], [0.62, 0.24], [0.52, 0.22], [0.42, 0.16], [0.28, 0.04], [0.08, -0.06], [-0.2, -0.06], [-0.55, -0.04], [-0.92, -0.06]]],
    // (its legs tucked under it)
    ['line', 0.12, -0.04, 0.2, -0.16, 0.02], ['line', -0.18, -0.04, -0.1, -0.15, 0.02],
    // (the near wing: from the shoulder to the wrist, the fingers fanning to its tip, the membrane scalloped between)
    ['poly', [w(0.12, 0.08), w(0.02, 0.55), w(-0.2, 0.85), w(-0.5, 0.95), w(-0.42, 0.7), w(-0.55, 0.62), w(-0.38, 0.45), w(-0.45, 0.3), w(-0.25, 0.2), w(-0.22, 0.06)]],
    // (the far wing behind it, shorter)
    ['poly', [w(0.2, 0.12), w(0.22, 0.5), w(0.1, 0.62), w(0.05, 0.4), w(-0.02, 0.32), w(0.05, 0.12)]],
  ];
}

/** The plate, painted. */
// A CUT-OUT (straight-alpha sRGB RGBA, { width, height, data }) laid with its feet at (fx, fy), `h` tall: sampled two
// by two a pixel (it is drawn smaller than it was captured), lit (`tint` × `shade`), rimmed on the `rimSide` where its
// alpha falls away toward the light, or seen `through` glass (its colour drawn toward the glass's, held under it)
const LIN = Array.from({ length: 256 }, (_, u) => lin(u));
// A STAGE's picture (straight-alpha sRGB RGBA at the plate's size, story-stage.js) laid over the canvas, lit
function layStage(C, img, { tint, shade }) {
  if (img.width !== C.W || img.height !== C.H) throw new Error(`a stage is painted at the plate's size (${C.W}×${C.H}), not ${img.width}×${img.height}`);
  const D = img.data;
  for (let i = 0, n = C.W * C.H; i < n; i++) {
    const a = D[i * 4 + 3] / 255;
    if (a <= 0) continue;
    put(C, i % C.W, Math.floor(i / C.W), [LIN[D[i * 4]] * tint[0] * shade, LIN[D[i * 4 + 1]] * tint[1] * shade, LIN[D[i * 4 + 2]] * tint[2] * shade], a);
  }
}
function layCut(C, img, fx, fy, h, { tint, shade = 1, rim = null, rimSide = 1, through = null }) {
  const { width: iw, height: ih, data } = img, sc = h / ih, w = iw * sc, x0 = fx - w / 2, y0 = fy - h;
  const at = (u, v) => { const i = Math.min(iw - 1, Math.max(0, Math.floor(u))), j = Math.min(ih - 1, Math.max(0, Math.floor(v))); return (j * iw + i) * 4; };
  const alpha = (u, v) => (u < 0 || v < 0 || u >= iw || v >= ih ? 0 : data[at(u, v) + 3] / 255);
  const reach = 2.2 / sc;
  for (let y = Math.max(0, Math.floor(y0)); y < Math.min(C.H, Math.ceil(fy)); y++) for (let x = Math.max(0, Math.floor(x0)); x < Math.min(C.W, Math.ceil(x0 + w)); x++) {
    let r = 0, g = 0, b = 0, a = 0, edge = 0;
    for (const sy of [0.25, 0.75]) for (const sx of [0.25, 0.75]) {
      const u = (x + sx - x0) / sc, v = (y + sy - y0) / sc;
      if (u < 0 || v < 0 || u >= iw || v >= ih) continue;
      const i = at(u, v), k = data[i + 3] / 255;
      r += LIN[data[i]] * k; g += LIN[data[i + 1]] * k; b += LIN[data[i + 2]] * k; a += k;
      if (rim && k > 0.5) edge += 1 - alpha(u + rimSide * reach, v - reach * 0.4);
    }
    if (a <= 0.004) continue;
    let c = [(r / a) * tint[0] * shade, (g / a) * tint[1] * shade, (b / a) * tint[2] * shade];
    if (rim && edge > 0) c = mix3(c, rim, Math.min(0.8, edge / 4));
    if (through) c = mix3(c, through.colour, through.k);
    put(C, x, y, c, (a / 4) * (through ? through.alpha : 1));
  }
}

export function paintPlate(plate, { W = 960, H = 540, cast = {}, stage = null } = {}) {
  const P = plate, T = HOURS[P.hour], S = (P.seed | 0) * 131 + 17, C = canvas(W, H);
  const zen = L(T.zen), hor = L(T.hor), key = L(T.key), hy = Math.round(H * 0.6);
  const sunAt = T.sun ? [T.sun[0] * W, hy - T.sun[1] * hy] : null;
  // a STAGE built in 3D (story-stage.js): inside, a room of the castle that is the whole picture, under the hour's light a
  // little; outside, its near ground (and the people in it) laid over the painted world in the ground's place
  const inside = !!stage?.inside, lit = { tint: mix3([1, 1, 1], key, 0.35), shade: mix(1, T.land, inside ? 0.35 : 0.5) * (stage?.dim ?? 1) };
  if (inside) layStage(C, stage.img, lit);
  let summit = null;
  const lightOf = T.land;
  if (!inside) {
  // the SKY: the zenith down to the horizon's glow, the sun's light round it, stars at night
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const t = Math.min(1, y / hy) ** 1.4;
    let c = mix3(zen, hor, t);
    if (sunAt) { const r = Math.hypot(x - sunAt[0], (y - sunAt[1]) * 1.4) / W; c = mix3(c, key, (T.moon ? 0.25 : 0.6) * Math.exp(-r * (T.moon ? 18 : 5))); }
    if (T.night > 0.5 && y < hy && hash3(x, y, S) > 0.9985) c = mix3(c, [1, 1, 1], 0.5 + 0.5 * hash3(y, x, S + 1));
    const i = (y * W + x) * 3; C.c[i] = c[0]; C.c[i + 1] = c[1]; C.c[i + 2] = c[2];
  }
  // its CLOUDS: the weather's band round the dome, the plate's seventy degrees of it laid over the sky
  {
    const fov = 70, BW = Math.round((W * 360) / fov), BH = hy, top = 38;
    const az = sunAt ? ((sunAt[0] / W) * fov * Math.PI) / 180 : 0.6, el = T.sun ? T.sun[1] * 0.5 : 0.4;
    const band = paintCloudBand({ clouds: { kind: T.clouds, cover: 0.5, seed: P.seed }, sun: [Math.cos(az) * Math.cos(el), Math.sin(az) * Math.cos(el), Math.sin(el)], key: T.key, zenith: T.zen, horizon: T.hor, night: T.night }, { W: BW, H: BH, top });
    const slice = { W: Math.round((BW * fov) / 360), H: BH, rgba: new Uint8Array(Math.round((BW * fov) / 360) * BH * 4) };
    for (let y = 0; y < BH; y++) for (let x = 0; x < slice.W; x++) for (let ch = 0; ch < 4; ch++) slice.rgba[(y * slice.W + x) * 4 + ch] = band.rgba[(y * BW + x) * 4 + ch];
    blur(slice); blur(slice);
    // (the band's top is `top` degrees up; the plate's sky is about half the field tall, so the band stands over it)
    lay(C, slice, 0, hy - hy * 1.05, W, hy * 1.05);
  }
  // (the sun's disc over its clouds, as the eye sees through thin cloud to it; its halo)
  if (sunAt) {
    const r = (T.moon ? 0.022 : 0.026) * W;
    for (let y = Math.max(0, Math.floor(sunAt[1] - r * 6)); y < Math.min(H, sunAt[1] + r * 6); y++) for (let x = Math.max(0, Math.floor(sunAt[0] - r * 6)); x < Math.min(W, sunAt[0] + r * 6); x++) add(C, x, y, key, (T.moon ? 0.15 : 0.45) * Math.exp(-Math.hypot(x - sunAt[0], y - sunAt[1]) / (r * 1.4)));
    fill(C, [sunAt[0] - r - 2, sunAt[1] - r - 2, sunAt[0] + r + 2, sunAt[1] + r + 2], (x, y) => Math.hypot(x - sunAt[0], y - sunAt[1]) - r, () => mix3(key, [1, 1, 1], T.moon ? 0.5 : 0.8));
  }
  const far = mix3(hor, zen, 0.25), air = (k) => ({ air: far, haze: k });
  const sun3 = T.sun ? [0.4 - (T.sun[0] - 0.5), 0.6 * (T.sun[0] - 0.5) * 2, Math.max(0.15, T.sun[1])] : [0, 0.3, 0.6];
  const ramps = Object.fromEntries(Object.entries(RAMPS).map(([k, r]) => [k, r]));
  // the RANKS: mountains behind, the back rank tall and snowed and nearly the sky's, each nearer one lower, less hazed
  const rankH = [0.36, 0.26, 0.18];
  for (let r = 0; r < P.ranks; r++) for (let j = 0; j < 3; j++) {
    // (each rank three mountains, overlapping, their flanks running out into each other)
    const span = 200, h = 70, sd = P.seed * 7 + r * 3 + j;
    const m = paintHeroMound({ shape: r === 0 ? 'peak' : 'crag', seed: sd, R: 1000, a0: 0, a1: span / 1000, zLo: 0, zTop: h, H: h * (0.75 + 0.2 * hash3(r, j, S)), ppm: Math.max(2, Math.round((W * 1.2) / span)), grass: RAMPS.grass, rock: RAMPS.rock, far: [T.hor, T.hor, T.zen], sun: sun3, snow: r === 0 ? 0.3 : 0, mist: 0.6, mistColour: T.hor, falls: 0, form: false });
    const mh = H * rankH[r] * (0.8 + 0.4 * hash3(j, r, S + 2)), mw = mh * (m.W / m.H), ox = W * (-0.15 + 0.45 * j + 0.2 * (hash3(r, j, S + 4) - 0.5)) - mw * 0.3;
    lay(C, { W: m.W, H: m.H, rgba: m.rgba }, ox, hy - mh * 0.92, mw, mh, { ...air(0.62 - r * 0.16), light: mix(1, lightOf, 0.6) });
  }
  // the PLAIN: the land from the horizon to the near ground (where there is no sea), in the hour's air far off and its
  // own green near, flecked with fields and copses
  if (!P.sea && P.ground !== 'none') for (let y = hy - 2; y < H; y++) for (let x = 0; x < W; x++) {
    const t = clamp((y - hy) / (H * 0.25), 0, 1), g = P.ground === 'sand' ? L('#a88f6a') : P.ground === 'rock' ? L('#4f4a4a') : L('#3f5f30');
    const fleck = 0.75 + 0.5 * vnoise(x / (6 + 40 * t), y / (1 + 6 * t), S + 41);
    put(C, x, y, mix3(g.map((v) => v * fleck * mix(1, lightOf, 0.9)), far, 0.75 * (1 - t) ** 1.5), y < hy ? 0.5 : 1);
  }
  // the SEA: from the horizon to the shore, the sky's colour in it, the sun's glints
  const shoreY = hy + (P.sea ? H * 0.12 : 0);
  if (P.sea) for (let y = hy; y < Math.min(H, shoreY + H * 0.2); y++) for (let x = 0; x < W; x++) {
    const t = (y - hy) / (H - hy);
    let c = mix3(mix3(hor, zen, 0.35), L('#1d4f6a').map((v) => v * mix(1, lightOf, 0.7)), smooth(0, 0.8, t));
    if (sunAt) { const g = Math.exp(-Math.abs(x - sunAt[0]) / (W * 0.04 * (1 + 4 * t))) * smooth(0.55, 0.8, vnoise(x / 9, y / 1.5, S + 5)); c = mix3(c, key, g * 0.8); }
    put(C, x, y, c, 1);
  }
  // the FAR THING: standing on the horizon (a footed one on its own mountain), its colours the land's, lit by the hour
  if (P.far) {
    const fh = H * P.far.size, wm = 80, hm = 80, ppm = Math.max(1, Math.round(fh / hm));
    const f = paintFarThing({ what: 'landmark', kind: P.far.kind, seed: P.far.seed, W: wm, H: hm, ppm, stone: RAMPS.stone, roof: RAMPS.roof, grass: RAMPS.grass, far: [T.hor, T.hor, T.zen], sun: [T.sun ? (T.sun[0] - 0.5) * 2 : 0.4, 0.7, 0.3] });
    const fw = fh * (f.W / f.H), fx = W / 2 + P.far.at * W * 0.4 - fw / 2, fy = (P.sea ? hy + H * 0.035 : hy + H * 0.06) - fh;
    // (its foot lost in the air at the land's edge, never a card's square edge: the bottom of it faded out)
    for (let y = 0; y < f.H; y++) { const k = smooth(f.H * 0.97, f.H * 0.82, y); for (let x = 0; x < f.W; x++) f.rgba[(y * f.W + x) * 4 + 3] = Math.round(f.rgba[(y * f.W + x) * 4 + 3] * k * (0.6 + 0.4 * smooth(0.2, 0.8, vnoise(x / 9, y / 4, S + 3) + 0.5 * (y < f.H * 0.82 ? 1 : 0)))); }
    lay(C, f, fx, fy, fw, fh, { ...air(0.22), light: mix(1, lightOf, 0.85) });
    // (its summit: the highest drawn pixel, where a glow is hung and dragons wheel)
    for (let y = 0; y < f.H && !summit; y++) for (let x = 0; x < f.W; x++) if (f.rgba[(y * f.W + x) * 4 + 3] > 128) { summit = [fx + ((x + 0.5) / f.W) * fw, fy + ((y + 0.5) / f.H) * fh]; break; }
  }
  // the WOOD: a tree line at the land's edge
  if (P.wood) {
    const span = 70, h = 9, t = paintTreeLine({ seed: P.seed, trees: 7, R: 1000, a0: 0, a1: span / 1000, zLo: 0, zTop: h, ppm: Math.max(3, Math.round(W / span / 2)), foliage: RAMPS.foliage, far: [T.hor, T.hor, T.zen], sun: sun3, mist: 0.3, mistColour: T.hor, form: false });
    const th = H * 0.09, tw = th * (t.W / t.H);
    for (let x = -((hash3(1, 9, S) * tw) | 0); x < W; x += tw) lay(C, t, x, (P.sea ? shoreY : hy) + H * 0.02 - th, tw, th, { ...air(0.12), light: mix(1, lightOf, 0.9) });
  }
  }
  // the near GROUND: a rise from the plate's foot, lit across toward the sun, its grass flecked; its ROAD toward the far thing
  const groundTop = (x) => H * 0.8 - H * 0.06 * Math.sin((x / W) * Math.PI * 1.2 + 0.6) - H * 0.02 * vnoise(x / 40, 0.5, S + 7);
  if (stage && !inside) layStage(C, stage.img, lit);
  else if (!stage && P.ground !== 'none') {
    const R = P.ground === 'sand' ? RAMPS.sand : P.ground === 'rock' ? RAMPS.rock : RAMPS.grass, at = (t) => { const r = R.map(L), l = r.length - 1, x = clamp(t * l, 0, l), i = Math.min(l - 1, Math.floor(x)); return mix3(r[i], r[i + 1], x - i); };
    const tx = P.far ? W / 2 + P.far.at * W * 0.4 : W * 0.6;
    for (let x = 0; x < W; x++) {
      const g0 = groundTop(x);
      for (let y = Math.floor(g0); y < H; y++) {
        const dy = (y - g0) / (H - g0), a = clamp(g0 + 1 - y, 0, 1) || 1;
        // (its grass in strokes: blades leaning, a lighter tip, flecked darker in their roots; nearer, coarser)
        const blade = vnoise(x / (1.2 + 4 * dy) + y * 0.35 / (1 + 4 * dy), y / (5 + 14 * dy), S + 15);
        let c = at(0.22 + 0.32 * (sunAt ? 1 - Math.abs(x - sunAt[0]) / W : 0.5) - 0.18 * dy + 0.1 * (vnoise(x / 30, y / 12, S + 11) - 0.5) + 0.22 * (blade - 0.5));
        if (P.road) { const mid = mix(W * 0.5, tx, 1 - dy), half = mix(W * 0.16, W * 0.008, 1 - dy); const e = Math.abs(x - mid) - half; if (e < 1) c = mix3(c, L('#b9a27c'), clamp(0.5 - e, 0, 1) * 0.85 * (0.75 + 0.25 * vnoise(x / 4, y / 2, S + 13))); }
        put(C, x, y, c.map((v) => v * mix(1, lightOf, 0.9) * (1 - 0.35 * dy)), y < g0 + 1 ? clamp(y + 1 - g0, 0, 1) : a);
      }
    }
  }
  // the GLOW at the far thing's summit: amber (the Amber) or the crystal's cold light; inside, in the hand of the one
  // the stage stands (the Amber held), or round the crystal
  const SA = stage?.at ?? null, glowAt = inside ? (SA ? (P.crystal ? [SA.x, SA.y - SA.h * 0.5] : [SA.x + SA.side * SA.h * 0.16, SA.y - SA.h * 0.52]) : null) : summit;
  if (P.glow && glowAt) {
    const g = L(P.glow === 'amber' ? '#ffb341' : '#9fe8ff'), R = inside ? H * 0.22 : W * 0.09;
    for (let y = Math.max(0, Math.floor(glowAt[1] - R)); y < Math.min(H, glowAt[1] + R); y++) for (let x = Math.max(0, Math.floor(glowAt[0] - R)); x < Math.min(W, glowAt[0] + R); x++) add(C, x, y, g, (inside && P.crystal ? 0.45 : 0.9) * Math.exp(-Math.hypot(x - glowAt[0], y - glowAt[1]) / (R * 0.22)));
  }
  // the DRAGONS: wheeling round the far thing's summit (else the sky's middle), the nearer bigger, darker against the sky
  if (P.dragons && !inside) {
    const c0 = summit ?? [W * 0.5, hy * 0.45];
    for (let i = 0; i < P.dragons; i++) {
      const a = hash3(i, 21, S) * Math.PI * 2, r = W * (0.1 + 0.2 * hash3(i, 22, S)), s = W * (0.045 + 0.06 * hash3(i, 23, S)), x = c0[0] + Math.cos(a) * r, y = c0[1] - H * 0.06 + Math.sin(a) * r * 0.45, flip = hash3(i, 24, S) < 0.5 ? 1 : -1, parts = dragonParts(hash3(i, 25, S));
      const ink = mix3(mix3(zen, hor, 0.3), [0.004, 0.004, 0.006], 0.55 + 0.4 * (s / (W * 0.08)));
      fill(C, [x - s, y - s, x + s, y + s], (px, py) => partsD(parts, px, py, x, y, s, flip), () => ink);
    }
  }
  // the CRYSTAL: a tall hexagonal prism in the foreground, faceted, a cold light in it and the prince shut inside
  // (on a stage, round the one it stands there, who is in the picture already: the facets glass over them)
  const shut = !!(stage?.cast && SA && P.crystal);
  if (P.crystal) {
    const cx = shut ? SA.x : W * 0.5, base = shut ? SA.y + SA.h * 0.05 : H * 0.95, ch = shut ? SA.h * 1.18 : H * 0.62, cw = ch * 0.3, face = [[-1, 0.12], [-0.45, 0], [0.45, 0], [1, 0.12]];
    const ice = L('#8fd8f0'), deep = L('#1b4a6a');
    // (its glow behind it)
    for (let y = Math.max(0, base - ch * 1.3); y < H; y++) for (let x = Math.max(0, Math.floor(cx - cw * 2)); x < Math.min(W, cx + cw * 2); x++) add(C, x, y, ice, 0.35 * Math.exp(-Math.hypot((x - cx) / cw, (y - (base - ch * 0.5)) / (ch * 0.6)) * 1.6));
    // (the prince inside, dim behind the facets)
    const fs = ch * 0.62, fy = base - ch * 0.12, cut = cast.crystal ?? null;
    if (!cut && !shut) fill(C, [cx - fs * 0.3, fy - fs * 1.05, cx + fs * 0.3, fy + 2], (px, py) => partsD(FIGURE_PARTS.prince, px, py, cx, fy, fs), () => deep.map((v) => v * 0.6));
    const edges = [];
    // (its facets, each a quad from base to the pointed top, the light side bright, glassy over the figure)
    for (let i = 0; i < 3; i++) {
      const [x0, d0] = face[i], [x1, d1] = face[i + 1], top = base - ch, tip = base - ch * 1.22;
      const quad = [[cx + x0 * cw, base - d0 * cw * 0.6], [cx + x1 * cw, base - d1 * cw * 0.6], [cx + x1 * cw, top - d1 * cw * 0.6], [cx, tip], [cx + x0 * cw, top - d0 * cw * 0.6]];
      const tone = [0.45, 0.25, 0.7][i];
      fill(C, [cx - cw - 2, tip - 2, cx + cw + 2, base + 2], (px, py) => polyD(px, py, quad), (px, py, d) => mix3(deep, ice, tone + 0.3 * smooth(-3, 0, d) + 0.15 * (vnoise(px / 20, py / 60, S + 31 + i) - 0.5)).map((v) => v), shut ? 0.38 + 0.12 * i : 1);
      // (its edges caught by the light: a bright line down each facet's sides)
      const edge = () => { for (let e = 0; e < quad.length; e++) { const [ax, ay] = quad[e], [bx, by] = quad[(e + 1) % quad.length]; fill(C, [Math.min(ax, bx) - 3, Math.min(ay, by) - 3, Math.max(ax, bx) + 3, Math.max(ay, by) + 3], (px, py) => segD(px, py, ax, ay, bx, by) - 0.6, () => mix3(ice, [1, 1, 1], 0.6)); } };
      edge(); edges.push(edge);
      // (alpha: the facets glassy, the figure read through them)
      if (!cut && !shut) for (let y = Math.max(0, Math.floor(tip)); y < Math.min(H, base); y++) for (let x = Math.max(0, Math.floor(cx - cw)); x < Math.min(W, cx + cw); x++) if (polyD(x + 0.5, y + 0.5, quad) < -1) { const d2 = partsD(FIGURE_PARTS.prince, x + 0.5, y + 0.5, cx, fy, fs); if (d2 < 0) put(C, x, y, deep.map((v) => v * 0.45), 0.55); }
    }
    // (a character of the game shut in it, cut out of its own figure: read through the glass, cold, the edges over it)
    if (cut) { layCut(C, cut, cx, fy, fs, { tint: [1, 1, 1], shade: 0.85, through: { colour: ice, k: 0.4, alpha: 0.82 } }); for (const edge of edges) edge(); }
  }
  // (the crystal's shards round its foot)
  if (P.crystal) for (let i = 0; i < 7; i++) {
    const k = shut ? SA.h / (H * 0.62 / 1.18) : 1, cx = (shut ? SA.x : W * 0.5) + (hash3(i, 41, S) - 0.5) * H * 0.55 * k, base = (shut ? SA.y + SA.h * 0.06 : H * 0.95) + H * 0.02 * hash3(i, 42, S) * k, h = H * (0.05 + 0.12 * hash3(i, 43, S)) * k, w = h * 0.28, lean = (hash3(i, 44, S) - 0.5) * h * 0.6;
    const tri = [[cx - w, base], [cx + w, base], [cx + w * 0.4 + lean, base - h * 0.8], [cx + lean, base - h]];
    fill(C, [cx - w - h, base - h - 2, cx + w + h, base + 2], (px, py) => polyD(px, py, tri), (px) => mix3(L('#1b4a6a'), L('#8fd8f0'), px < cx + lean * 0.5 ? 0.35 : 0.75));
  }
  // the FIGURE: a character of the game cut out of its own figure, drawn as the game draws it, lit a little by the hour
  // (its colours kept: the hour's key over it, the land's light under it) and rimmed on its sun side, its shadow at its
  // feet
  if (P.figure && stage?.cast) { /* (the stage stood them in its picture) */ } else if (P.figure && cast.figure) {
    const fs = H * P.figure.size, fx = W / 2 + P.figure.at * W * 0.45, fy = groundTop(fx) + fs * 0.02, rimSide = sunAt ? Math.sign(sunAt[0] - fx) || 1 : 1;
    for (let y = Math.floor(fy - fs * 0.04); y < fy + fs * 0.04; y++) for (let x = Math.floor(fx - fs * 0.3); x < fx + fs * 0.3; x++) put(C, x, y, mix3(zen, [0, 0, 0], 0.8), 0.45 * Math.exp(-(((x - fx) / (fs * 0.16)) ** 2) - (((y - fy) / (fs * 0.018)) ** 2)));
    layCut(C, cast.figure, fx, fy, fs, { tint: mix3([1, 1, 1], key, 0.35), shade: mix(1, T.land, 0.5), rim: mix3(key, [1, 1, 1], 0.3), rimSide });
  } else if (P.figure) {
  // (else a silhouette on the near ground, its edge rimmed by the light on its sun side)
    const fs = H * P.figure.size, fx = W / 2 + P.figure.at * W * 0.45, fy = groundTop(fx) + fs * 0.02, parts = FIGURE_PARTS[P.figure.kind], rimSide = sunAt ? Math.sign(sunAt[0] - fx) || 1 : 1;
    const ink = mix3(zen, [0.003, 0.003, 0.005], 0.85), rim = mix3(key, [1, 1, 1], 0.2);
    fill(C, [fx - fs * 0.5, fy - fs * 1.12, fx + fs * 0.5, fy + 2], (px, py) => partsD(parts, px, py, fx, fy, fs), (px, py, d) => {
      const e = partsD(parts, px - rimSide * 2.2, py + 1, fx, fy, fs);
      return mix3(ink, rim, e > 0 ? 0.75 * smooth(0, 2, e) : 0);
    });
    if (P.figure.kind === 'wizard') { const ox = fx + 0.22 * fs, oy = fy - 0.98 * fs; for (let y = Math.floor(oy - fs * 0.1); y < oy + fs * 0.1; y++) for (let x = Math.floor(ox - fs * 0.1); x < ox + fs * 0.1; x++) add(C, x, y, L('#ffb341'), 1.2 * Math.exp(-Math.hypot(x - ox, y - oy) / (fs * 0.02))); }
  }
  // the GRADE: the corners darkened, the picture held under white
  const rgba = new Uint8Array(W * H * 4);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const v = 1 - 0.38 * smooth(0.45, 1.05, Math.hypot((x / W - 0.5) * 1.3, y / H - 0.5)), i = (y * W + x) * 3, o = (y * W + x) * 4;
    for (let ch = 0; ch < 3; ch++) { const u = C.c[i + ch] * v; rgba[o + ch] = srgb(u / (1 + 0.15 * u)); }
    rgba[o + 3] = 255;
  }
  return { W, H, rgba };
}

/** A plate's key: its words and its size, every one in it. */
export const plateKey = (plate, W, H) => `storyplate:${W}x${H}:${JSON.stringify(plate)}`;
const URLS = new Map();
/** The plate as a PNG data URL, painted once a process for its key. */
export function plateTexture(plate, { W = 960, H = 540 } = {}) {
  const k = plateKey(plate, W, H);
  if (!URLS.has(k)) { const p = paintPlate(plate, { W, H }); URLS.set(k, `data:image/png;base64,${encodePngRgba(Buffer.from(p.rgba), W, H).toString('base64')}`); }
  return URLS.get(k);
}
/** The plate as PNG bytes (an export writes them to a file). */
export function platePng(plate, { W = 960, H = 540, cast, stage } = {}) { const p = paintPlate(plate, { W, H, cast, stage }); return encodePngRgba(Buffer.from(p.rgba), W, H); }
export { hexOf };
