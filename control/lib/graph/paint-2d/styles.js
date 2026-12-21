// Styles: ways of filling a numbered drawing (numbers.js). The drawing and the numbers are the
// same for every style, because they come from the form and the light. A style is only a hand and
// a medium: how many pots it allows itself, and what it does inside a shape and at its edge.
//   kit    the sheet as sold: every shape filled flat from its pot, the printed line showing through
//   wash   watercolour: transparent glazes on white paper, wet within a passage, pooled at its edge
//   oil    the painter (painter.js) working from the numbers instead of from the motif
//   ink    pen: the drawing itself, and value as hatching that runs round the form
//   block  a woodblock print: a few flat blocks, a graded sky, a key block printed last
// A new style is a row of STYLES. Pure and deterministic: every accident is a hashed sample.
import { oklabToLin } from '../color-theorist/oklab.js';
import { numberPicture, wanderNumbers, flatPicture, drawLines, inked, insideDepth } from './numbers.js';
import { readHand } from './hand.js';
import { paintPicture } from './painter.js';
import { paperGrain } from './paper.js';
import { STOCKS, MEDIA } from './materials.js';
import { SKY, GROUND } from './form.js';

const toLinear = v => (v /= 255) <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4;
const encode = x => 255 * (x <= .0031308 ? 12.92 * x : 1.055 * x ** (1 / 2.4) - .055);
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const hex = c => [1, 3, 5].map(i => toLinear(parseInt(c.slice(i, i + 2), 16)));
const hash = (i, j, s) => { let h = Math.imul(i, 374761393) ^ Math.imul(j, 668265263) ^ Math.imul(s, 2246822519); h = Math.imul(h ^ h >>> 13, 1274126177); return ((h ^ h >>> 16) >>> 0) / 4294967296; };
// Smooth noise about 0, between -.5 and .5.
function drift(x, y, s) {
  const i = Math.floor(x), j = Math.floor(y), u = x - i, v = y - j, a = u * u * (3 - 2 * u), b = v * v * (3 - 2 * v);
  return (hash(i, j, s) * (1 - a) + hash(i + 1, j, s) * a) * (1 - b) + (hash(i, j + 1, s) * (1 - a) + hash(i + 1, j + 1, s) * a) * b - .5;
}
const cloud = (x, y, s) => drift(x, y, s) + .5 * drift(2 * x, 2 * y, s + 1) + .25 * drift(4 * x, 4 * y, s + 2);

// What every style stands on: a sheet with a tooth, and which way a mark runs in each shape (round
// the form where it turns, flat along the ground, down a wall that faces the eye, a sweep across the sky).
function ground(scene, picture, numbers, seed, stock) {
  const { w, h } = picture, n = w * h, { W, scale, normal, owner } = scene, { region, regions } = numbers;
  const sheet = paperGrain({ seed: seed >>> 0, wear: 0, stock }), relief = new Float32Array(n);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const fx = x % (2 * sheet.w), fy = y % (2 * sheet.h);
    relief[y * w + x] = sheet.relief[(fy < sheet.h ? fy : 2 * sheet.h - 1 - fy) * sheet.w + (fx < sheet.w ? fx : 2 * sheet.w - 1 - fx)];
  }
  const sums = new Float64Array(2 * regions.length);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const k = y * w + x, f = numbers.from ? numbers.from[k] : k, q = Math.floor(f / w) * scale * W + (f % w) * scale, px = normal[3 * q], py = -normal[3 * q + 1], m = Math.hypot(px, py);
    const [lx, ly] = owner[q] === SKY ? [.985, -.17] : m > .2 ? [-py / m, px / m] : [0, 1];
    sums[2 * region[k]] += lx * lx - ly * ly; sums[2 * region[k] + 1] += 2 * lx * ly;
  }
  const angle = new Float32Array(regions.length);
  for (let r = 0; r < regions.length; r++) angle[r] = .5 * Math.atan2(sums[2 * r + 1], sums[2 * r]);
  return { scene, picture, numbers, seed, w, h, n, relief, angle, paper: STOCKS[stock].base.map(toLinear) };
}
const finish = (lin, n) => { const rgb = new Uint8ClampedArray(3 * n); for (let k = 0; k < 3 * n; k++) rgb[k] = encode(clamp(lin[k], 0, 1)); return rgb; };

function kit(c) {
  const { w, h, n, numbers, seed, relief, angle } = c, { number, region, paints, inner, lines } = numbers;
  const lin = new Float32Array(3 * n), out = inked(lines.outline, w, h, 1.1), feat = inked(lines.feature, w, h, .7), print = [.07, .12, .2];
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const k = y * w + x;
    // A hand does not follow a printed line exactly.
    const q = clamp(Math.round(y + 1.5 * drift(x / 9, y / 9, seed + 1)), 0, h - 1) * w + clamp(Math.round(x + 1.5 * drift(x / 9, y / 9, seed)), 0, w - 1);
    const p = number[q], a = angle[region[q]], ca = Math.cos(a), sa = Math.sin(a), lab = paints[p].lab;
    // Each shape is filled with strokes one way; the paint stands a little thicker at its rim.
    const L = lab[0] + .017 * drift((x * ca + y * sa) / 22, (y * ca - x * sa) / 1.9, seed + 31 * p) + .01 * relief[k] - .022 * Math.exp(-inner[q] / 1.2);
    const col = oklabToLin([L, lab[1], lab[2]]);
    // The printed line under thin paint, and bare sheet where two fills did not quite meet.
    const line = .32 * Math.max(out[k], .7 * feat[k]), bare = inner[q] < .5 && hash(x >> 1, y >> 1, seed + 5) < .04 ? .35 : 0;
    for (let ch = 0; ch < 3; ch++) {
      const v = col[ch] + (print[ch] - col[ch]) * line;
      lin[3 * k + ch] = v + (c.paper[ch] - v) * bare;
    }
  }
  return finish(lin, n);
}

function wash(c) {
  const { w, h, n, picture, numbers, seed, relief, paper } = c, { number, paints, lines } = numbers, { owner, lit } = picture.seen;
  // A passage is one thing on one side of the light: laid wet, so its steps of value run together,
  // and dried with a hard edge where the pigment gathered.
  const passage = new Int32Array(n);
  for (let k = 0; k < n; k++) passage[k] = owner[k] * 2 + lit[k];
  const edge = insideDepth(passage, w, h), soak = new Float32Array(3 * n), tmp = new Float32Array(3 * n);
  // A glaze takes light away from the paper: how much, for each pot, as an absorbance.
  const pots = paints.map(p => oklabToLin(p.lab).map((v, ch) => -Math.log(clamp(v / paper[ch], .015, 1))));
  for (let k = 0; k < n; k++) for (let ch = 0; ch < 3; ch++) soak[3 * k + ch] = pots[number[k]][ch];
  const reach = k => owner[k] === SKY ? 16 : owner[k] === GROUND ? 5 : 3;
  for (const [from, to, stride, limit] of [[soak, tmp, 1, w], [tmp, soak, w, h]]) for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const k = y * w + x, r = reach(k), at = stride === 1 ? x : y, acc = [from[3 * k], from[3 * k + 1], from[3 * k + 2]];
    let count = 1;
    for (const dir of [-1, 1]) for (let o = 1; o <= r; o++) {
      const q = k + dir * o * stride;
      if (at + dir * o < 0 || at + dir * o >= limit || passage[q] !== passage[k]) break;
      acc[0] += from[3 * q]; acc[1] += from[3 * q + 1]; acc[2] += from[3 * q + 2]; count++;
    }
    to[3 * k] = acc[0] / count; to[3 * k + 1] = acc[1] / count; to[3 * k + 2] = acc[2] / count;
  }
  const lin = new Float32Array(3 * n), out = inked(lines.outline, w, h, 1), feat = inked(lines.feature, w, h, .7), pencil = hex(MEDIA.graphite.color);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const k = y * w + x, light = paints[number[k]].lab[0];
    // Pigment gathers at a passage's drying edge and in the hollows of the sheet; a wash is never even.
    let load = .9 + .55 * Math.exp(-edge[k] / 1.6) + .26 * cloud(x / 70, y / 70, seed) + .2 * (1 - light) * Math.max(0, -relief[k]) - .06 * Math.max(0, relief[k]);
    if (light > .93) load *= .35;                       // the lightest lights are the paper, left alone
    load *= 1 - .5 * out[k];                            // a hair of dry sheet keeps two washes apart
    const graphite = (.4 * out[k] + .28 * feat[k]) * (relief[k] > 0 ? 1 : .55);
    for (let ch = 0; ch < 3; ch++) {
      const v = paper[ch] * (1 + .035 * relief[k]) * Math.exp(-soak[3 * k + ch] * Math.max(0, load));
      lin[3 * k + ch] = v + (pencil[ch] - v) * graphite;
    }
  }
  return finish(lin, n);
}

function oil(c) {
  const { scene, picture, numbers, seed } = c;
  return paintPicture(scene, { ...picture, rgb: flatPicture(numbers) }, { seed }).rgb;
}

const HATCH = [[.2, 0, 5.6], [.42, .96, 5.2], [.64, -.61, 4.8], [.82, 1.57, 4.4]];   // from which tone, turned how far, how wide apart
function ink(c) {
  const { w, h, n, picture, numbers, seed, relief, angle, paper } = c, { number, region, paints, lines } = numbers, { owner } = picture.seen;
  // White paper is the lightest thing that stands in the light; the sky is left almost open.
  let top = 0;
  for (let k = 0; k < n; k++) if (owner[k] !== SKY && paints[number[k]].lab[0] > top) top = paints[number[k]].lab[0];
  const black = hex(MEDIA.carbon.color), span = Math.max(1e-6, top - paints[paints.length - 1].lab[0]);
  const lin = new Float32Array(3 * n), out = inked(lines.outline, w, h, 1.5), feat = inked(lines.feature, w, h, .8);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const k = y * w + x, r = region[k], tone = clamp((top - paints[number[k]].lab[0]) / span, 0, 1) * (owner[k] === SKY ? .3 : 1);
    let dark = tone > .94 ? .9 : 0;
    for (let l = 0; l < HATCH.length && tone > HATCH[l][0]; l++) {
      // Lines of one set run one way through a shape, wander a little, press and lift, and stop short now and then.
      const a = angle[r] + HATCH[l][1] + .3 * (hash(r, l, seed) - .5), ca = Math.cos(a), sa = Math.sin(a);
      const apart = HATCH[l][2] * (1.2 - .45 * clamp((tone - HATCH[l][0]) / (1 - HATCH[l][0]), 0, 1));
      const along = x * ca + y * sa, m = (y * ca - x * sa) / apart + hash(r, l + 9, seed), line = Math.round(m);
      const off = Math.abs(m - line - .3 * drift(along / 27, line * .37 + r * 1.7, seed + l)) * apart;
      const press = .7 + .6 * drift(along / 40, line * 1.3, seed + 9 + l);
      if (hash(line, Math.floor(along / 43 + 7 * hash(line, r, seed)), seed + l) < .07) continue;
      dark = 1 - (1 - dark) * (1 - .9 * clamp(1.15 - off / (.5 * press + .28), 0, 1));
    }
    const swell = .8 + .5 * drift(x / 26, y / 26, seed + 3);
    dark = Math.max(dark, Math.min(1, out[k] * swell), feat[k] * swell * .85);
    dark *= 1 - .3 * Math.max(0, relief[k]) * (1 - dark);   // a pen skips on the tooth
    for (let ch = 0; ch < 3; ch++) { const v = paper[ch] * (1 + .03 * relief[k]); lin[3 * k + ch] = v + (black[ch] - v) * dark; }
  }
  return finish(lin, n);
}

function block(c) {
  const { w, h, n, scene, picture, numbers, seed, relief, paper } = c, { number, paints, lines } = numbers, { owner } = picture.seen;
  const lin = new Float32Array(3 * n);
  for (let k = 0; k < n; k++) for (let ch = 0; ch < 3; ch++) lin[3 * k + ch] = paper[ch] * (1 + .03 * relief[k]);
  // What a block's ink leaves of the paper's light, where it prints at full strength.
  const inks = paints.map(p => oklabToLin(p.lab).map((v, ch) => clamp(v / paper[ch], 0, 1)));
  // The grain of the plank and the pressure of the baren.
  const take = (x, y, k, p) => .9 + .08 * drift(x / 130 + p, y / 2.4, seed + p) - .12 * Math.max(0, -relief[k]);
  for (let p = 0; p < paints.length; p++) {
    // Each block is cut and printed apart, so no two register exactly.
    const dx = Math.round(2.4 * (hash(p, 1, seed) - .5)), dy = Math.round(2.4 * (hash(p, 2, seed) - .5));
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const qx = x - dx, qy = y - dy;
      if (qx < 0 || qy < 0 || qx >= w || qy >= h) continue;
      const q = qy * w + qx, k = y * w + x;
      if (owner[q] === SKY || number[q] !== p) continue;
      const t = clamp(take(x, y, k, p), 0, 1);
      for (let ch = 0; ch < 3; ch++) lin[3 * k + ch] *= 1 - t * (1 - inks[p][ch]);
    }
  }
  // The sky is one block more, inked with the colour the sky has at the top of the sheet and wiped
  // before it is printed, so the ink runs from full there to almost none at the horizon.
  const high = [0, 0, 0];
  let rows = 0;
  for (let k = 0; k < w * Math.ceil(h * .08); k++) if (owner[k] === SKY) { rows++; for (let ch = 0; ch < 3; ch++) high[ch] += toLinear(picture.rgb[3 * k + ch]); }
  const skyInk = high.map((v, ch) => clamp(v / Math.max(1, rows) / paper[ch], 0, 1));
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const k = y * w + x;
    if (owner[k] !== SKY) continue;
    const t = clamp(take(x, y, k, paints.length) * (.1 + .9 * clamp(1 - y / scene.horizon, 0, 1) ** 1.5), 0, 1);
    for (let ch = 0; ch < 3; ch++) lin[3 * k + ch] *= 1 - t * (1 - skyInk[ch]);
  }
  const out = inked(lines.outline, w, h, 1.5), feat = inked(lines.feature, w, h, .8), key = hex('#20242e');
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const k = y * w + x, cut = Math.min(1, Math.max(out[k], .85 * feat[k]) * (.85 + .5 * drift(x / 30, y / 30, seed + 4))) * (.94 - .2 * Math.max(0, -relief[k]));
    for (let ch = 0; ch < 3; ch++) lin[3 * k + ch] += (key[ch] - lin[3 * k + ch]) * cut;
  }
  return finish(lin, n);
}

// `hand` is the hand a style usually draws with (hand.js). A hand restates the solids, so it is
// given where the plate is built; the plate remembers it, and the picture's share of it (the tool's
// width, the line's wander) is applied here.
export const STYLES = Object.freeze({
  kit: Object.freeze({ says: 'the sheet as sold, filled pot by pot', hand: 'plain', paints: 24, step: .055, least: 36, stock: 'laid', lay: kit }),
  wash: Object.freeze({ says: 'watercolour on cold-pressed paper', hand: 'broad', paints: 18, step: .07, least: 60, stock: 'coldpress', lay: wash }),
  oil: Object.freeze({ says: 'oil, worked up from the numbers', hand: 'plain', paints: 24, step: .055, least: 36, stock: 'coldpress', lay: oil }),
  ink: Object.freeze({ says: 'pen, with hatching for value', hand: 'leaning', paints: 8, step: .09, least: 90, stock: 'laid', lay: ink }),
  block: Object.freeze({ says: 'a woodblock print', hand: 'hewn', paints: 10, step: .09, least: 90, stock: 'mulberry', lay: block }),
});

// Paint a lit plate by numbers, in a style. `lines` passes a drawing already made (drawLines), so
// several styles of one plate share it; `numbers` passes a kit already numbered; `hand` says whose
// hand it is when the plate does not (a plate of drawn shapes only).
export function paintByNumbers(scene, picture, { style = 'kit', seed = 1, lines, numbers, hand } = {}) {
  const row = typeof style === 'string' ? STYLES[style] : style;
  if (!row || typeof row.lay !== 'function' || !Number.isInteger(seed) || seed < 0) throw Error('styles: a style is ' + Object.keys(STYLES).join(', ') + ' or a row of its own, and a seed is a whole number');
  const how = readHand(hand ?? scene.hand);
  let kit = numbers ?? numberPicture(scene, picture, { paints: row.paints, step: row.step, least: row.least, tool: how.tool, ...(row.apart === undefined ? {} : { apart: row.apart }), lines: lines ?? drawLines(scene) });
  let seen = picture.seen;
  if (how.wander > 0) ({ numbers: kit, seen } = wanderNumbers(kit, seen, { wander: how.wander, seed, least: row.least ?? 1 }));
  const rgb = row.lay(ground(scene, { ...picture, seen }, kit, seed, row.stock ?? 'laid'));
  return { w: picture.w, h: picture.h, rgb, numbers: kit };
}
