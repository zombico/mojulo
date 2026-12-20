// A score learned from photographs. One photograph beside a plate (photo.js) is an answer for
// that plate alone. Here photographs are lessons: what is taken from them is how matter looks at
// each scale, and the plate that is given the detail need never have been photographed.
//
// What is learned is one question, asked a scale at a time: given what is here at the coarser
// scale, what is here at the finer one? A photograph is halved and halved again; each level
// over the one above it, brought back up, is a band: the particulars of that scale, as a ratio.
// Patches of each band are kept with the patch of the band above that they sat on.
//
// What is asked of it runs the other way, coarse to fine, from a plate with no particulars at
// all. At each place the kept patches are weighed by how well they agree with what is already
// there (the band above, and the neighbours laid so far), and the seeded dice draw one of the
// best. Weighing every example by its fit and drawing among them is what a denoiser trained on
// a finite set of pictures comes to when it only sees a small window; nothing here is a network.
//
// The plate says two things about each place, and both choose which lessons apply:
//   a word for its matter ('rock', 'ground'): a lesson is a photograph of one word;
//   its size in the world: a place a kilometre off and a place at the feet are different
//     scales of the same matter, so each band is filed by the metres one of its samples spans.
import { mulberry32 } from '../city/plan/dice.js';
import { SKY, WATER } from './form.js';

const SIDE = 8, STEP = 4, LEAD = 4, UNIT = 48, MOST = 127;
const LUMA = [.2126, .7152, .0722];
const quant = v => Math.max(-MOST, Math.min(MOST, Math.round(v * UNIT)));

export function newScore() { return { buckets: new Map(), sources: [] }; }
const bucketOf = (score, word, sigma) => score.buckets.get(`${word}\n${sigma}`) ?? score.buckets.set(`${word}\n${sigma}`, { word, sigma, n: 0, keys: [], bands: [], hues: [], tops: [], ready: null }).get(`${word}\n${sigma}`);
function ready(b) {
  if (!b.ready) b.ready = { keys: Int8Array.from(b.keys), bands: Int8Array.from(b.bands), hues: Int8Array.from(b.hues), tops: Uint8Array.from(b.tops) };
  return b.ready;
}

// A picture halved: light is averaged, and a sample stands only if all four under it did.
function halve({ w, h, lin, ok }) {
  const hw = w >> 1, hh = h >> 1, out = new Float32Array(3 * hw * hh), stands = new Uint8Array(hw * hh);
  for (let y = 0; y < hh; y++) for (let x = 0; x < hw; x++) {
    const a = (2 * y) * w + 2 * x, k = y * hw + x;
    for (let c = 0; c < 3; c++) out[3 * k + c] = (lin[3 * a + c] + lin[3 * (a + 1) + c] + lin[3 * (a + w) + c] + lin[3 * (a + w + 1) + c]) / 4;
    stands[k] = ok[a] & ok[a + 1] & ok[a + w] & ok[a + w + 1];
  }
  return { w: hw, h: hh, lin: out, ok: stands };
}
// A level as three logs: its light, and how red and how blue it is against its green.
function logs({ w, h, lin }) {
  const out = new Float32Array(3 * w * h);
  for (let k = 0; k < w * h; k++) {
    const r = lin[3 * k] + .003, g = lin[3 * k + 1] + .003, b = lin[3 * k + 2] + .003;
    out[3 * k] = Math.log(LUMA[0] * r + LUMA[1] * g + LUMA[2] * b); out[3 * k + 1] = Math.log(r / g); out[3 * k + 2] = Math.log(b / g);
  }
  return out;
}
// A field of `n` numbers a sample brought up to twice the size, each new sample between the old.
function raise(from, fw, fh, w, h, n = 1) {
  const out = new Float32Array(n * w * h);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const u = Math.min(fw - 1, Math.max(0, (x + .5) / 2 - .5)), v = Math.min(fh - 1, Math.max(0, (y + .5) / 2 - .5)), i = Math.min(fw - 2, Math.floor(u)), j = Math.min(fh - 2, Math.floor(v)), fx = u - i, fy = v - j, a = j * fw + i;
    for (let c = 0; c < n; c++) out[n * (y * w + x) + c] = (from[n * a + c] * (1 - fx) + from[n * (a + 1) + c] * fx) * (1 - fy) + (from[n * (a + fw) + c] * (1 - fx) + from[n * (a + fw + 1) + c] * fx) * fy;
  }
  return out;
}

// A lesson: one photograph of one word. `scale` is the metres one of its samples spans (a number,
// or one a sample where the photograph looks along the ground); `mask` marks the samples that
// are that word, if not all are. `take` patches of each band are kept, drawn by the seeded dice.
export function learn(score, photo, { word, scale, mask, take = 240, seed = 1, source = '' } = {}) {
  const { w, h, lin } = photo;
  if (!word || !(typeof scale === 'number' ? scale > 0 : scale?.length === w * h) || (mask && mask.length !== w * h)) throw Error('score: a lesson is a photograph, the word for what it shows and the metres a sample spans');
  const rnd = mulberry32(seed), levels = [{ w, h, lin, ok: mask ? Uint8Array.from(mask, v => v ? 1 : 0) : new Uint8Array(w * h).fill(1) }];
  while (Math.min(levels.at(-1).w, levels.at(-1).h) >= 2 * SIDE + 8) levels.push(halve(levels.at(-1)));
  for (const level of levels) level.log = logs(level);
  // Each level over the one above it, brought up: the band of that scale.
  const bands = levels.slice(0, -1).map((level, l) => {
    const above = levels[l + 1], up = raise(above.log, above.w, above.h, level.w, level.h, 3), band = new Float32Array(3 * level.w * level.h);
    for (let k = 0; k < band.length; k++) band[k] = level.log[k] - up[k];
    return band;
  });
  let kept = 0;
  for (let l = 0; l < bands.length; l++) {
    const { w: lw, h: lh, ok } = levels[l], above = levels[l + 1], parent = bands[l + 1], places = [];
    for (let y = 0; y + SIDE <= lh; y += 2) for (let x = 0; x + SIDE <= lw; x += 2) {
      let whole = 1;
      for (let j = 0; j < SIDE && whole; j++) for (let i = 0; i < SIDE; i++) if (!ok[(y + j) * lw + x + i]) { whole = 0; break; }
      // The band is made with the level above, a sample beyond the patch each way: that must be the word too.
      for (let j = -1; j <= SIDE / 2 && whole; j++) for (let i = -1; i <= SIDE / 2; i++) { const a = x / 2 + i, b = y / 2 + j; if (a < 0 || b < 0 || a >= above.w || b >= above.h || !above.ok[b * above.w + a]) { whole = 0; break; } }
      if (whole) places.push(y * lw + x);
    }
    for (let n = Math.min(take, places.length), i = 0; i < n; i++) {
      const pick = i + Math.floor(rnd() * (places.length - i)), at = places[pick];
      places[pick] = places[i];
      const x = at % lw, y = (at - x) / lw, f = 2 ** l, cx = Math.min(w - 1, Math.floor((x + SIDE / 2) * f)), cy = Math.min(h - 1, Math.floor((y + SIDE / 2) * f));
      const metres = (typeof scale === 'number' ? scale : scale[cy * w + cx]) * f;
      if (!(metres > 0)) continue;
      const b = bucketOf(score, word, Math.round(Math.log2(metres)));
      for (let j = 0; j < SIDE; j++) for (let i = 0; i < SIDE; i++) b.bands.push(quant(bands[l][3 * ((y + j) * lw + x + i)]));
      for (let j = 0; j < 2; j++) for (let i = 0; i < 2; i++) for (const c of [1, 2]) {
        let sum = 0;
        for (let q = 0; q < 4; q++) for (let p = 0; p < 4; p++) sum += bands[l][3 * ((y + 4 * j + q) * lw + x + 4 * i + p) + c];
        b.hues.push(quant(sum / 16));
      }
      // The patch of the band above that this one sat on. The topmost band has none.
      for (let j = 0; j < SIDE / 2; j++) for (let i = 0; i < SIDE / 2; i++) b.keys.push(parent ? quant(parent[3 * ((y / 2 + j) * above.w + x / 2 + i)]) : 0);
      b.tops.push(parent ? 0 : 1);
      b.n++; b.ready = null; kept++;
    }
  }
  score.sources.push({ source, word, kept });
  return kept;
}

// A score as bytes and back: a line of JSON saying what is filed where, then the patches.
export function packScore(score) {
  const list = [...score.buckets.values()].filter(b => b.n).sort((a, b) => a.word < b.word ? -1 : a.word > b.word ? 1 : a.sigma - b.sigma);
  const head = new TextEncoder().encode(JSON.stringify({ score: 1, side: SIDE, unit: UNIT, sources: score.sources, buckets: list.map(b => ({ word: b.word, sigma: b.sigma, n: b.n })) }));
  const per = SIDE * SIDE + 8 + (SIDE / 2) ** 2 + 1, out = new Uint8Array(4 + head.length + per * list.reduce((s, b) => s + b.n, 0));
  new DataView(out.buffer).setUint32(0, head.length);
  out.set(head, 4);
  let at = 4 + head.length;
  for (const b of list) for (const part of Object.values(ready(b))) { out.set(new Uint8Array(part.buffer, part.byteOffset, part.length), at); at += part.length; }
  return out;
}
export function readScore(bytes) {
  const size = new DataView(bytes.buffer, bytes.byteOffset).getUint32(0), head = JSON.parse(new TextDecoder().decode(bytes.subarray(4, 4 + size)));
  if (head.score !== 1 || head.side !== SIDE || head.unit !== UNIT) throw Error('score: not a score this reader knows');
  const score = { buckets: new Map(), sources: head.sources };
  let at = bytes.byteOffset + 4 + size;
  for (const { word, sigma, n } of head.buckets) {
    const part = (Kind, each) => { const a = new Kind(bytes.buffer.slice(at, at + n * each)); at += n * each; return a; };
    const r = { keys: part(Int8Array, (SIDE / 2) ** 2), bands: part(Int8Array, SIDE * SIDE), hues: part(Int8Array, 8), tops: part(Uint8Array, 1) };
    score.buckets.set(`${word}\n${sigma}`, { word, sigma, n, keys: Array.from(r.keys), bands: Array.from(r.bands), hues: Array.from(r.hues), tops: Array.from(r.tops), ready: r });
  }
  return score;
}

// The lessons for a word at a scale. Where none were given at that scale the nearest scale that
// has them stands in, up to `stretch` octaves away: matter is taken to look much the same a
// little larger or smaller, and no further. A scale with fewer than `few` patches has not been
// taught: drawn from, the same handful would show as a pattern.
function lessons(score, word, octave, stretch, few) {
  const sigma = Math.round(octave);
  for (let far = 0; far <= stretch; far++) for (const side of far ? [-1, 1] : [0]) { const b = score.buckets.get(`${word}\n${sigma + side * far}`); if (b?.n >= few) return b; }
  return null;
}

// Particulars for a plate nobody photographed. `kinds(owner)` gives the word for each thing (and
// for the ground); a thing with no word, or no lessons near its scale, is given none. Returns the
// particulars as `particulars` does (a ratio a channel, 1 where there is nothing to say), so the
// painter's sand and `readHollows` take them as they take a photograph's.
//   near: how many of the best-fitting patches the dice choose among; heat: how freely.
export function imagine(score, scene, picture, { kinds, seed = 1, near = 6, heat = .5, stretch = 2, few = 60, strength = 1, fade = 3, span = [.4, 2.4], heed = 1 } = {}) {
  const { w, h, seen: { owner } } = picture, { W, scale, dist, focal } = scene, N = w * h, rnd = mulberry32(seed);
  if (typeof kinds !== 'function' || owner.length !== N || scene.w !== w) throw Error('score: imagining takes the plate, its lit picture and a word for each thing');
  const metresAt = (x, y) => dist[Math.min(scene.H - 1, Math.floor((y + .5) * scale)) * W + Math.min(W - 1, Math.floor((x + .5) * scale))] / focal;
  const top = Math.max(0, Math.floor(Math.log2(Math.min(w, h) / 16))), laid = new Map(), words = new Map();
  const wordOf = own => words.has(own) ? words.get(own) : words.set(own, own === SKY || own === WATER ? null : kinds(own) || null).get(own);
  let above = null, total = null;
  const best = new Float64Array(near), which = new Int32Array(near), here = new Float32Array(SIDE * SIDE), has = new Uint8Array(SIDE * SIDE), key = new Float32Array((SIDE / 2) ** 2);
  for (let l = top; l >= 0; l--) {
    const f = 2 ** l, lw = Math.ceil(w / f), lh = Math.ceil(h / f), own = new Int32Array(lw * lh), sum = new Float32Array(3 * lw * lh), weight = new Float32Array(lw * lh), square = new Float32Array(lw * lh);
    for (let y = 0; y < lh; y++) for (let x = 0; x < lw; x++) own[y * lw + x] = owner[Math.min(h - 1, Math.floor((y + .5) * f)) * w + Math.min(w - 1, Math.floor((x + .5) * f))];
    for (let py = -LEAD; py < lh; py += STEP) for (let px = -LEAD; px < lw; px += STEP) {
      const cx = Math.min(lw - 1, px + SIDE / 2), cy = Math.min(lh - 1, py + SIDE / 2), mine = own[cy * lw + cx], word = wordOf(mine);
      if (!word) continue;
      const b = lessons(score, word, Math.log2(metresAt((cx + .5) * f - .5, (cy + .5) * f - .5) * f), stretch, few);
      if (!b) continue;
      const { keys, bands, hues, tops } = ready(b);
      // What is already here: the neighbours laid so far, and the band above.
      let known = 0;
      for (let j = 0; j < SIDE; j++) for (let i = 0; i < SIDE; i++) {
        const x = px + i, y = py + j, q = j * SIDE + i, k = y * lw + x;
        has[q] = x >= 0 && y >= 0 && x < lw && y < lh && own[k] === mine && weight[k] > 0 ? 1 : 0;
        if (has[q]) { here[q] = sum[3 * k] / weight[k]; known++; }
      }
      let keyed = 0, loud = 0;
      if (above) for (let j = 0; j < SIDE / 2; j++) for (let i = 0; i < SIDE / 2; i++) {
        const x = px / 2 + i, y = py / 2 + j, q = j * SIDE / 2 + i, inside = x >= 0 && y >= 0 && x < above.lw && y < above.lh && above.weight[y * above.lw + x] > 0;
        key[q] = inside ? above.band[3 * (y * above.lw + x)] : 0;
        if (inside) keyed++;
        loud += key[q] * key[q];
      }
      const heeds = keyed >= (SIDE / 2) ** 2 / 2;
      best.fill(Infinity);
      for (let e = 0; e < b.n; e++) {
        let d = 0;
        const limit = best[near - 1];
        if (heeds) {
          // A patch that sat on nothing is weighed as if it had sat on a flat band.
          if (tops[e]) d = heed * loud;
          else for (let q = 0, o = e * (SIDE / 2) ** 2; q < (SIDE / 2) ** 2; q++) { const v = keys[o + q] - key[q]; d += heed * v * v; }
        }
        if (known) for (let q = 0, o = e * SIDE * SIDE; q < SIDE * SIDE && d < limit; q++) if (has[q]) { const v = bands[o + q] - here[q]; d += v * v; }
        if (d >= limit) continue;
        let slot = near - 1;
        while (slot > 0 && best[slot - 1] > d) { best[slot] = best[slot - 1]; which[slot] = which[slot - 1]; slot--; }
        best[slot] = d; which[slot] = e;
      }
      // The dice draw among the best, each weighed by how much worse it fits than the best of all.
      // Where nothing is known yet every patch fits alike and the draw is free.
      let pick = which[0];
      if (!heeds && !known) pick = Math.floor(rnd() * b.n);
      else {
        const soft = heat * (best[0] + UNIT * UNIT * .02 * (known + (heeds ? 16 : 0)));
        let all = 0;
        for (let s = 0; s < near && best[s] < Infinity; s++) all += Math.exp(-(best[s] - best[0]) / soft);
        let roll = rnd() * all;
        for (let s = 0; s < near && best[s] < Infinity; s++) { roll -= Math.exp(-(best[s] - best[0]) / soft); if (roll <= 0) { pick = which[s]; break; } }
      }
      for (let j = 0; j < SIDE; j++) for (let i = 0; i < SIDE; i++) {
        const x = px + i, y = py + j, k = y * lw + x;
        if (x < 0 || y < 0 || x >= lw || y >= lh || own[k] !== mine) continue;
        const tent = Math.min(i + 1, SIDE - i) * Math.min(j + 1, SIDE - j), cell = 2 * ((j >> 2) * 2 + (i >> 2));
        const v = bands[pick * SIDE * SIDE + j * SIDE + i];
        sum[3 * k] += tent * v; square[k] += tent * v * v; sum[3 * k + 1] += tent * hues[pick * 8 + cell]; sum[3 * k + 2] += tent * hues[pick * 8 + cell + 1];
        weight[k] += tent;
      }
      laid.set(word, (laid.get(word) ?? 0) + 1);
    }
    const band = new Float32Array(3 * lw * lh);
    for (let k = 0; k < lw * lh; k++) if (weight[k] > 0) for (let c = 0; c < 3; c++) band[3 * k + c] = sum[3 * k + c] / weight[k];
    // Patches that overlap are averaged where they meet, and an average is flatter than what was
    // averaged. Each word's band is given back the contrast its own patches had.
    const was = new Map();
    for (let k = 0; k < lw * lh; k++) if (weight[k] > 0) { const m = was.get(own[k]) ?? was.set(own[k], [0, 0]).get(own[k]); m[0] += square[k] / weight[k]; m[1] += band[3 * k] * band[3 * k]; }
    for (let k = 0; k < lw * lh; k++) if (weight[k] > 0) { const m = was.get(own[k]); band[3 * k] *= Math.min(2, Math.sqrt(m[0] / (m[1] + 1e-6))); }
    // The bands add up on the way down: each level is the one above, brought up, and its own band.
    const up = total ? raise(total.field, total.lw, total.lh, lw, lh, 3) : new Float32Array(3 * lw * lh);
    for (let k = 0; k < band.length; k++) up[k] += band[k];
    above = { lw, lh, band, weight };
    total = { lw, lh, field: up };
  }
  const out = new Float32Array(3 * N).fill(1), field = total.field;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const k = y * w + x, mine = owner[k];
    if (!wordOf(mine)) continue;
    // At a thing's edge there are no particulars: outlines are the plate's.
    let same = 0, all = 0;
    for (let j = -fade; j <= fade; j++) for (let i = -fade; i <= fade; i++) { const a = x + i, b = y + j; if (a < 0 || b < 0 || a >= w || b >= h) continue; all++; if (owner[b * w + a] === mine) same++; }
    const inside = (same / all) ** 3 * strength / UNIT, light = field[3 * k], red = field[3 * k + 1], blue = field[3 * k + 2], green = light - LUMA[0] * red - LUMA[2] * blue;
    out[3 * k] = Math.min(span[1], Math.max(span[0], Math.exp((green + red) * inside)));
    out[3 * k + 1] = Math.min(span[1], Math.max(span[0], Math.exp(green * inside)));
    out[3 * k + 2] = Math.min(span[1], Math.max(span[0], Math.exp((green + blue) * inside)));
  }
  return { particulars: out, laid };
}
