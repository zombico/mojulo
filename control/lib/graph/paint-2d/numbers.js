// Painting by numbers, worked out from the form. A printed kit is two things: a drawing, and a
// number in every shape of it that says which pot of paint goes there. Here both are read off the
// plate, never off a finished picture. The drawing is where the plate breaks: one thing in front
// of another (an outline), a face turning sharply or one named part meeting the next (a feature).
// The numbers are the light's answer massed into a few paints: each thing's lit side and shadow
// side, cut into steps of value, mixed once and reused wherever the same colour falls again.
// What fills a numbered shape, and how, is a style's business (styles.js).
import { linToOklab, oklabToLin } from '../color-theorist/oklab.js';
import { SKY, GROUND } from './form.js';

const toLinear = v => (v /= 255) <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4;
const encode = x => 255 * (x <= .0031308 ? 12.92 * x : 1.055 * x ** (1 / 2.4) - .055);
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;

// The underdrawing, as how much of each picture sample a line covers. `crease` is the turn between
// neighbouring faces, in degrees, that counts as an edge; `jump` is how far a sample may stand
// off the face beside it, as a share of its distance, before the two are different surfaces.
export function drawLines(scene, { crease = 28, jump = .004 } = {}) {
  const { W, H, w, h, scale, horizon, focal, owner, dist, normal, part } = scene, cx = w / 2, lie = scene.lie ?? normal;
  if (!(crease > 0 && crease < 180) || !(jump > 0)) throw Error('numbers: lines take a crease in degrees and a jump above 0');
  const outline = new Float32Array(w * h), feature = new Float32Array(w * h), turn = Math.cos(crease * Math.PI / 180);
  const solid = new Set(scene.standers.filter(s => s.solid).map(s => s.id));
  // The distance at which the ray through sample (i, j) meets the plane of sample k's face.
  const meets = (k, i, j) => {
    const ki = k % W, kj = (k - ki) / W, Z = dist[k], nx = lie[3 * k], ny = lie[3 * k + 1], nz = lie[3 * k + 2];
    const X = ((ki + .5) / scale - cx) / focal * Z, Y = (horizon - (kj + .5) / scale) / focal * Z;
    const under = nx * ((i + .5) / scale - cx) / focal + ny * (horizon - (j + .5) / scale) / focal + nz;
    return Math.abs(under) < 1e-6 ? Infinity : (nx * X + ny * Y + nz * Z) / under;
  };
  const mark = (plane, i, j) => { plane[Math.floor(j / scale) * w + Math.floor(i / scale)] += 1 / scale; };
  for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) {
    const k = j * W + i;
    for (const [q, qi, qj] of [[k + 1, i + 1, j], [k + W, i, j + 1]]) {
      if (qi >= W || qj >= H) continue;
      const a = owner[k], b = owner[q];
      if (a !== b) { mark(a + b === SKY + GROUND ? feature : outline, i, j); continue; }
      if (a === SKY) continue;
      if (solid.has(a)) {
        const near = Math.min(dist[k], dist[q]);
        if (Math.abs(meets(k, qi, qj) - dist[q]) > jump * near && Math.abs(meets(q, i, j) - dist[k]) > jump * near) { mark(outline, i, j); continue; }
      }
      const facing = normal[3 * k] * normal[3 * q] + normal[3 * k + 1] * normal[3 * q + 1] + normal[3 * k + 2] * normal[3 * q + 2];
      if (facing < turn || (part && part[k] !== part[q])) mark(feature, i, j);
    }
  }
  for (let k = 0; k < w * h; k++) { outline[k] = Math.min(1, outline[k]); feature[k] = Math.min(1, feature[k]); }
  return { w, h, outline, feature };
}

// A line of a given weight from its coverage: spread over the neighbours, then pressed.
export function inked(cover, w, h, weight = 1) {
  const out = new Float32Array(w * h);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    let s = 0;
    for (let b = -1; b <= 1; b++) for (let a = -1; a <= 1; a++) {
      const i = x + a, j = y + b;
      if (i >= 0 && j >= 0 && i < w && j < h) s += cover[j * w + i] * (a && b ? .35 : a || b ? .6 : 1);
    }
    out[y * w + x] = Math.min(1, s * weight * .5);
  }
  return out;
}

// How deep each sample lies inside its own shape of `plane`, in samples (two chamfer passes).
export function insideDepth(plane, w, h) {
  const n = w * h, inner = new Float32Array(n).fill(1e9);
  for (let k = 0; k < n; k++) {
    const x = k % w, y = (k - x) / w;
    if (x === 0 || y === 0 || x === w - 1 || y === h - 1 || plane[k - 1] !== plane[k] || plane[k + 1] !== plane[k] || plane[k - w] !== plane[k] || plane[k + w] !== plane[k]) inner[k] = 0;
  }
  for (let y = 1; y < h; y++) for (let x = 1; x < w - 1; x++) { const k = y * w + x; inner[k] = Math.min(inner[k], inner[k - 1] + 1, inner[k - w] + 1, inner[k - w - 1] + 1.414, inner[k - w + 1] + 1.414); }
  for (let y = h - 2; y >= 0; y--) for (let x = w - 2; x >= 1; x--) { const k = y * w + x; inner[k] = Math.min(inner[k], inner[k + 1] + 1, inner[k + w] + 1, inner[k + w + 1] + 1.414, inner[k + w - 1] + 1.414); }
  return inner;
}

// The numbers. `paints` is how many pots the kit may hold; `step` is the change of lightness
// (OKLab) that makes a new value; `apart` is how close two mixes may be before one pot serves for
// both; `least` is the smallest shape, in samples, worth a number of its own; `tool` is the width
// of what fills it, below which no shape of value is kept.
export function numberPicture(scene, picture, { paints = 24, step = .055, apart = .03, least = 36, tool = 0, lines } = {}) {
  const { w, h, rgb, seen } = picture, n = w * h;
  if (!Number.isInteger(paints) || paints < 2 || paints > 255 || !(step > 0) || !(apart >= 0) || !(least >= 1) || !(tool >= 0 && tool <= 12)) throw Error('numbers: a kit takes 2 to 255 paints, a step, a distance apart, a least shape and a tool of 0 to 12');
  const lab = new Float32Array(3 * n), of = new Int32Array(n), mixes = [], byKey = new Map();
  for (let k = 0; k < n; k++) {
    const c = linToOklab([toLinear(rgb[3 * k]), toLinear(rgb[3 * k + 1]), toLinear(rgb[3 * k + 2])]);
    lab[3 * k] = c[0]; lab[3 * k + 1] = c[1]; lab[3 * k + 2] = c[2];
    // A mix belongs to one thing, on one side of the light, at one step of value and of hue.
    const key = `${seen.owner[k]} ${seen.lit[k]} ${Math.floor(c[0] / step)} ${Math.round(c[1] / (.8 * step))} ${Math.round(c[2] / (.8 * step))}`;
    let m = byKey.get(key);
    if (m === undefined) { m = mixes.length; byKey.set(key, m); mixes.push({ sum: [0, 0, 0], n: 0, into: m }); }
    const mix = mixes[m];
    mix.sum[0] += c[0]; mix.sum[1] += c[1]; mix.sum[2] += c[2]; mix.n++; of[k] = m;
  }
  // Pots are few: the two nearest mixes are stirred into one until the kit is small enough and
  // no two pots could be mistaken for each other. The larger passage keeps more of its colour.
  const live = mixes.map((m, i) => i), mean = m => [m.sum[0] / m.n, m.sum[1] / m.n, m.sum[2] / m.n];
  for (;;) {
    let best = Infinity, bi = -1, bj = -1;
    for (let i = 0; i < live.length; i++) {
      const a = mean(mixes[live[i]]);
      for (let j = i + 1; j < live.length; j++) {
        const b = mean(mixes[live[j]]), d = Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
        if (d < best) { best = d; bi = i; bj = j; }
      }
    }
    if (bi < 0 || (live.length <= paints && best >= apart)) break;
    const a = mixes[live[bi]], b = mixes[live[bj]];
    for (let c = 0; c < 3; c++) a.sum[c] += b.sum[c];
    a.n += b.n; b.into = live[bi];
    live.splice(bj, 1);
  }
  const home = m => { while (mixes[m].into !== m) m = mixes[m].into; return m; };
  // Pot 1 is the lightest: the order a kit is numbered in, and the order a wash is laid in.
  const order = live.slice().sort((p, q) => mean(mixes[q])[0] - mean(mixes[p])[0] || p - q), pot = new Map(order.map((m, i) => [m, i]));
  const number = new Uint16Array(n);
  for (let k = 0; k < n; k++) number[k] = pot.get(home(of[k]));
  // A tool of some width cannot make a shape of value finer than itself: within one thing, each
  // sample takes the pot most of its neighbourhood takes. Silhouettes are the drawing's and stay.
  if (tool > 0) {
    const r = Math.ceil(tool), was = number.slice(), votes = new Uint32Array(order.length);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const k = y * w + x, own = seen.owner[k];
      votes.fill(0);
      for (let b = -r; b <= r; b++) for (let a = -r; a <= r; a++) {
        const i = x + a, j = y + b;
        if (i < 0 || j < 0 || i >= w || j >= h || a * a + b * b > tool * tool || seen.owner[j * w + i] !== own) continue;
        votes[was[j * w + i]]++;
      }
      let to = was[k];
      for (let p = 0; p < votes.length; p++) if (votes[p] > votes[to]) to = p;
      number[k] = to;
    }
  }
  const made = shapesOf(number, w, h, least, seen.owner);
  const kit = order.map((m, i) => {
    const c = mean(mixes[m]);
    return { lab: c, rgb: oklabToLin(c).map(v => Math.round(clamp(encode(clamp(v, 0, 1)), 0, 255))), share: made.share[i] ?? 0 };
  });
  return { w, h, number, region: made.region, regions: made.regions, paints: kit, inner: made.inner, lines: lines ?? drawLines(scene) };
}

// The shapes of a plane of numbers: which shape each sample is in, and for each shape its pot, its
// area and where a numeral sits. A shape under `least` samples is first given to the neighbour it
// shares the longest border with.
function shapesOf(number, w, h, least, owner) {
  const n = w * h;
  let region, regions;
  const label = () => {
    region = new Int32Array(n).fill(-1); regions = [];
    const stack = [];
    for (let k0 = 0; k0 < n; k0++) {
      if (region[k0] >= 0) continue;
      const id = regions.length, p = number[k0], cells = [];
      region[k0] = id; stack.push(k0);
      while (stack.length) {
        const k = stack.pop(), x = k % w;
        cells.push(k);
        if (x > 0 && region[k - 1] < 0 && number[k - 1] === p) { region[k - 1] = id; stack.push(k - 1); }
        if (x < w - 1 && region[k + 1] < 0 && number[k + 1] === p) { region[k + 1] = id; stack.push(k + 1); }
        if (k >= w && region[k - w] < 0 && number[k - w] === p) { region[k - w] = id; stack.push(k - w); }
        if (k < n - w && region[k + w] < 0 && number[k + w] === p) { region[k + w] = id; stack.push(k + w); }
      }
      regions.push({ paint: p, cells });
    }
  };
  for (let round = 0; round < 3; round++) {
    label();
    const small = regions.filter(r => r.cells.length < least).sort((a, b) => a.cells.length - b.cells.length);
    if (!small.length) break;
    for (const r of small) {
      const border = new Map();
      for (const k of r.cells) {
        const x = k % w;
        for (const q of [x > 0 ? k - 1 : -1, x < w - 1 ? k + 1 : -1, k - w, k + w]) if (q >= 0 && q < n && number[q] !== r.paint) border.set(number[q], (border.get(number[q]) ?? 0) + 1);
      }
      let to = r.paint, most = 0;
      for (const [p, count] of border) if (count > most || (count === most && p < to)) { most = count; to = p; }
      for (const k of r.cells) number[k] = to;
    }
  }
  label();
  // Where a numeral sits: the deepest sample of its shape.
  const inner = insideDepth(number, w, h), share = [];
  const shapes = regions.map(r => {
    let at = r.cells[0];
    for (const k of r.cells) if (inner[k] > inner[at]) at = k;
    share[r.paint] = (share[r.paint] ?? 0) + r.cells.length / n;
    return { paint: r.paint, area: r.cells.length, at: [at % w, Math.floor(at / w)], room: inner[at], owner: owner[at] };
  });
  return { region, regions: shapes, inner, share };
}

// The drawing wanders, as a line does that is drawn and not ruled: every plane of the numbered
// picture (the pots, the lines, what each sample belongs to and whether the sun reaches it) is read
// a little off its place, by one slow drift, so fills and lines move together. `from` says where
// each sample was read from, for whoever needs the plate under it.
export function wanderNumbers(numbers, seen, { wander = 2, seed = 1, least = 1 } = {}) {
  const { w, h, lines } = numbers, n = w * h;
  if (!(wander >= 0) || !Number.isInteger(seed)) throw Error('numbers: a wander is a distance in samples and a seed');
  const hash = (i, j, s) => { let v = Math.imul(i, 374761393) ^ Math.imul(j, 668265263) ^ Math.imul(s, 2246822519); v = Math.imul(v ^ v >>> 13, 1274126177); return ((v ^ v >>> 16) >>> 0) / 4294967296; };
  const drift = (x, y, s) => {
    const i = Math.floor(x), j = Math.floor(y), u = x - i, v = y - j, a = u * u * (3 - 2 * u), b = v * v * (3 - 2 * v);
    return (hash(i, j, s) * (1 - a) + hash(i + 1, j, s) * a) * (1 - b) + (hash(i, j + 1, s) * (1 - a) + hash(i + 1, j + 1, s) * a) * b - .5;
  };
  const from = new Int32Array(n), number = new Uint16Array(n), owner = new Uint16Array(n), lit = new Uint8Array(n), outline = new Float32Array(n), feature = new Float32Array(n);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const dx = wander * (1.6 * drift(x / 95, y / 95, seed + 11) + .6 * drift(x / 31, y / 31, seed + 12)), dy = wander * (1.6 * drift(x / 95, y / 95, seed + 13) + .6 * drift(x / 31, y / 31, seed + 14));
    const q = Math.min(h - 1, Math.max(0, Math.round(y + dy))) * w + Math.min(w - 1, Math.max(0, Math.round(x + dx))), k = y * w + x;
    from[k] = q; number[k] = numbers.number[q]; owner[k] = seen.owner[q]; lit[k] = seen.lit[q]; outline[k] = lines.outline[q]; feature[k] = lines.feature[q];
  }
  const made = shapesOf(number, w, h, least, owner);
  return {
    numbers: { ...numbers, number, region: made.region, regions: made.regions, inner: made.inner, lines: { w, h, outline, feature }, from },
    seen: { owner, lit },
  };
}

// The picture the numbers alone make: every shape filled flat with its pot.
export function flatPicture(numbers) {
  const { w, h, number, paints } = numbers, rgb = new Uint8ClampedArray(3 * w * h);
  for (let k = 0; k < w * h; k++) rgb.set(paints[number[k]].rgb, 3 * k);
  return rgb;
}

const DIGITS = ['111101101101111', '010110010010111', '111001111100111', '111001111001111', '101101111001001', '111100111001111', '111100111101111', '111001010010010', '111101111101111', '111101111001111'];
function numeral(rgb, w, h, text, x0, y0, size, ink) {
  for (let q = 0; q < text.length; q++) for (let r = 0; r < 5; r++) for (let c = 0; c < 3; c++) {
    if (DIGITS[+text[q]][r * 3 + c] !== '1') continue;
    for (let b = 0; b < size; b++) for (let a = 0; a < size; a++) {
      const x = x0 + (q * 4 + c) * size + a, y = y0 + r * size + b;
      if (x >= 0 && y >= 0 && x < w && y < h) rgb.set(ink, 3 * (y * w + x));
    }
  }
}

// The printed sheet: the drawing, a number in every shape with room for one, and the pots below.
export function numberSheet(numbers, { paper = [253, 251, 244], key = true } = {}) {
  const { w, h, number, regions, paints, lines } = numbers, per = Math.max(1, Math.floor((w - 16) / 62)), rows = key ? Math.ceil(paints.length / per) : 0, H = h + (key ? rows * 26 + 14 : 0);
  const rgb = new Uint8ClampedArray(3 * w * H);
  for (let k = 0; k < w * H; k++) rgb.set(paper, 3 * k);
  const lay = (k, ink, a) => { for (let c = 0; c < 3; c++) rgb[3 * k + c] += (ink[c] - rgb[3 * k + c]) * a; };
  const out = inked(lines.outline, w, h, 1.5), feat = inked(lines.feature, w, h, .9);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const k = y * w + x;
    if ((x < w - 1 && number[k + 1] !== number[k]) || (y < h - 1 && number[k + w] !== number[k])) lay(k, [130, 147, 156], .75);
    if (feat[k]) lay(k, [52, 75, 89], feat[k]);
    if (out[k]) lay(k, [37, 55, 68], out[k]);
  }
  for (const r of regions) {
    const text = String(r.paint + 1), size = r.room >= 4 * text.length + 5 ? 2 : 1;
    if (r.room < 2 * text.length + 2.5) continue;
    numeral(rgb, w, H, text, Math.round(r.at[0] - (4 * text.length - 1) * size / 2), Math.round(r.at[1] - 2.5 * size), size, [86, 112, 150]);
  }
  for (let p = 0; p < paints.length && key; p++) {
    const x0 = 10 + (p % per) * 62, y0 = h + 10 + Math.floor(p / per) * 26, text = String(p + 1);
    numeral(rgb, w, H, text, x0 + (2 - text.length) * 8, y0 + 4, 2, [60, 70, 82]);
    for (let y = y0; y < y0 + 20; y++) for (let x = x0 + 20; x < x0 + 54; x++) rgb.set(y === y0 || y === y0 + 19 || x === x0 + 20 || x === x0 + 53 ? [60, 70, 82] : paints[p].rgb, 3 * (y * w + x));
  }
  return { w, h: H, rgb };
}
