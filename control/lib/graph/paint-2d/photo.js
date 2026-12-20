// A photograph beside a form plate. The order of work is the sand-photo page's
// (scripts/webgpu-geocube/sand-photo.html): construction first, photograph second. The plate is
// built, not learned: it says what stands where, how it is turned and what it is made of. The
// photograph is then asked for three things, and only these:
//   its skyline, so the plate's outlines lie where the photograph's do;
//   its light and matter: the sun's place is searched, and each thing's matter corrected, until
//     the lit plate's masses lie over the photograph's;
//   its particulars: what each place is against its own surroundings, which the sand's pool is
//     then scored against. The masses stay the plate's and the light's, so the plate can be lit
//     another way and keep what the photograph knew about the rock.
// Particulars are a picture under one sun. To be lit by another they are read for what made
// them (`readRelief`): colour is matter, a narrow dark gap is a hollow that no sun reaches, and
// the rest, where the photograph's sun fell, is relief, raised on the plate for the light to light.
// Nothing here decodes a file: a photograph arrives as bytes at the picture's own size.
import { linToOklab, oklabToLin } from '../color-theorist/oklab.js';
import { resolveLight, readLight } from './light.js';
import { SKY, WATER } from './form.js';

const toLinear = v => (v /= 255) <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4;

export function readPhoto(rgb, w, h) {
  if (rgb.length !== 3 * w * h) throw Error('photo: three bytes a sample, at the size given');
  const lin = new Float32Array(3 * w * h);
  for (let k = 0; k < lin.length; k++) lin[k] = toLinear(rgb[k]);
  return { w, h, rgb, lin };
}

// A photograph or a lit picture at a smaller whole fraction of its size, averaged in light.
export function shrink({ w, h, lin, rgb }, by) {
  const from = lin ?? Float32Array.from(rgb, toLinear), sw = Math.floor(w / by), sh = Math.floor(h / by), out = new Float32Array(3 * sw * sh);
  for (let y = 0; y < sh; y++) for (let x = 0; x < sw; x++) for (let c = 0; c < 3; c++) {
    let sum = 0;
    for (let j = 0; j < by; j++) for (let i = 0; i < by; i++) sum += from[3 * ((y * by + j) * w + x * by + i) + c];
    out[3 * (y * sw + x) + c] = sum / (by * by);
  }
  return { w: sw, h: sh, lin: out };
}

// Where the sky ends in each column: the first row, going down, that is no longer bluer than it
// is red for `run` rows together. A plate's standing things take their outlines from it.
export function skyline({ w, h, rgb }, { run = 4, bluer = 1.12, floor = 90 } = {}) {
  const line = new Int16Array(w);
  for (let x = 0; x < w; x++) {
    let y = 0, held = 0;
    for (; y < h; y++) { const k = 3 * (y * w + x); held = rgb[k + 2] > rgb[k] * bluer && rgb[k + 2] > floor ? 0 : held + 1; if (held >= run) break; }
    line[x] = Math.max(0, y - run + 1);
  }
  return line;
}

// A thing cut from its backdrop inside a box, by the one way it differs: `greener` (green against
// red above this) or `darker` (lightness below this). Lone samples are dropped. A plate's near
// things take their outlines from it, as its far ones do from the skyline.
export function cutOut({ w, h, rgb }, [x0, y0, x1, y1], { greener, darker } = {}) {
  if (greener === undefined && darker === undefined) throw Error('photo: a cut-out needs a way the thing differs, greener or darker');
  const raw = new Uint8Array(w * h), mask = new Uint8Array(w * h);
  for (let y = Math.max(0, y0); y < Math.min(h, y1); y++) for (let x = Math.max(0, x0); x < Math.min(w, x1); x++) {
    const k = 3 * (y * w + x), r = rgb[k], g = rgb[k + 1], b = rgb[k + 2];
    raw[y * w + x] = (greener === undefined || g > r * greener) && (darker === undefined || .2126 * r + .7152 * g + .0722 * b < darker) ? 1 : 0;
  }
  for (let y = 1; y < h - 1; y++) for (let x = 1; x < w - 1; x++) {
    let near = 0;
    for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) near += raw[(y + j) * w + x + i];
    mask[y * w + x] = near >= 5 ? 1 : 0;
  }
  return mask;
}

// How far a lit plate's masses stand from the photograph's, over everything but the sky.
function massesApart(picture, photo, owner) {
  const { w, h } = photo;
  let sum = 0, count = 0;
  for (let k = 0; k < w * h; k++) {
    if (owner[k] === SKY) continue;
    const a = linToOklab([toLinear(picture.rgb[3 * k]), toLinear(picture.rgb[3 * k + 1]), toLinear(picture.rgb[3 * k + 2])]), b = linToOklab([photo.lin[3 * k], photo.lin[3 * k + 1], photo.lin[3 * k + 2]]);
    sum += Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]); count++;
  }
  return count ? sum / count : 0;
}

// The light, searched. `build(w)` makes the plate at a small width; the photograph is shrunk to
// it. Every guess at where the sun stands is lit and scored: first all round the sky, then close
// about the best. The matter is corrected on the way, so a wrong guess at a rock's colour does
// not pull the sun.
export function fitLight(build, photo, { by = 4, azimuths = 12, elevations = [12, 25, 40, 55, 70], keys = [.13, .18, .25] } = {}) {
  const small = shrink(photo, by), scene = build(small.w), start = Float32Array.from(scene.albedo), tried = [];
  if (scene.w !== small.w || scene.h !== small.h) throw Error('photo: the plate built for the search is not the photograph\'s shape');
  const lit = (light, key) => resolveLight(scene, light, { key, bloom: 0 });
  const judge = (az, el, key) => {
    scene.albedo.set(start);
    const light = { az, el };
    fitMatter(scene, lit(light, key), small);
    const picture = lit(light, key), apart = massesApart(picture, small, picture.seen.owner);
    tried.push({ az, el, key, apart });
    return apart;
  };
  let best = { apart: Infinity };
  const keep = (az, el, key) => { const apart = judge(az, el, key); if (apart < best.apart) best = { az, el, key, apart }; };
  for (const el of elevations) for (let i = 0; i < azimuths; i++) keep(-180 + i * 360 / azimuths, el, keys[Math.floor(keys.length / 2)]);
  const round = { ...best }, step = 360 / azimuths / 2;
  for (const el of [round.el - 7, round.el, round.el + 7]) for (const az of [round.az - step, round.az, round.az + step]) for (const key of keys) if (el > 2 && el < 88) keep(az, el, key);
  scene.albedo.set(start);
  return { light: { az: best.az, el: best.el }, eye: { key: best.key }, apart: best.apart, tried };
}

// The matter, corrected: each thing's own matter is scaled until its lit mass is the mass the
// photograph has there. One number a channel for each thing and for the ground; no detail moves.
export function fitMatter(scene, picture, photo, { rounds = 1, least = .25, most = 4 } = {}) {
  const { W, H, scale, albedo, owner } = scene, { w, h } = photo, sums = new Map();
  for (let k = 0; k < w * h; k++) {
    const own = picture.seen.owner[k];
    if (own === SKY || own === WATER) continue;
    const s = sums.get(own) ?? sums.set(own, new Float64Array(6)).get(own);
    for (let c = 0; c < 3; c++) { s[c] += photo.lin[3 * k + c]; s[3 + c] += toLinear(picture.rgb[3 * k + c]); }
  }
  const turn = new Map();
  for (const [own, s] of sums) turn.set(own, [0, 1, 2].map(c => Math.min(most, Math.max(least, (s[c] + 1e-4) / (s[3 + c] + 1e-4))) ** (1 / rounds)));
  for (let k = 0; k < W * H; k++) { const t = turn.get(owner[k]); if (t) for (let c = 0; c < 3; c++) albedo[3 * k + c] = Math.min(1, albedo[3 * k + c] * t[c]); }
  return turn;
}

// The photograph's particulars: each place against the mean of its own thing about it, as a
// ratio a channel. A crack is darker than the rock round it; a blade is greener than the bush.
// At a thing's edge there are none: outlines are the plate's. The sky has none, and neither has
// a `leave` box (a parked car, a mark on the lens).
export function particulars(photo, owner, { radius = 10, fade = 3, least = .4, most = 2.4, strength = 1, leave = [], on = own => own !== SKY && own !== WATER } = {}) {
  const { w, h, lin } = photo, N = w * h, row = new Float32Array(3 * N), mean = new Float32Array(3 * N), out = new Float32Array(3 * N).fill(1);
  if (owner.length !== N) throw Error('photo: the plate is not the photograph\'s size');
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const k = y * w + x, own = owner[k], s = [0, 0, 0];
    let count = 0;
    for (let o = -radius; o <= radius; o++) { const i = x + o; if (i < 0 || i >= w || owner[y * w + i] !== own) continue; for (let c = 0; c < 3; c++) s[c] += lin[3 * (y * w + i) + c]; count++; }
    for (let c = 0; c < 3; c++) row[3 * k + c] = s[c] / count;
  }
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const k = y * w + x, own = owner[k], s = [0, 0, 0];
    let count = 0;
    for (let o = -radius; o <= radius; o++) { const j = y + o; if (j < 0 || j >= h || owner[j * w + x] !== own) continue; for (let c = 0; c < 3; c++) s[c] += row[3 * (j * w + x) + c]; count++; }
    for (let c = 0; c < 3; c++) mean[3 * k + c] = s[c] / count;
  }
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const k = y * w + x, own = owner[k];
    if (!on(own) || leave.some(([x0, y0, x1, y1]) => x >= x0 && x < x1 && y >= y0 && y < y1)) continue;
    let same = 0, all = 0;
    for (let j = -fade; j <= fade; j++) for (let i = -fade; i <= fade; i++) { const a = x + i, b = y + j; if (a < 0 || b < 0 || a >= w || b >= h) continue; all++; if (owner[b * w + a] === own) same++; }
    const inside = (same / all) ** 3 * strength;
    for (let c = 0; c < 3; c++) out[3 * k + c] = 1 + (Math.min(most, Math.max(least, (lin[3 * k + c] + .002) / (mean[3 * k + c] + .002))) - 1) * inside;
  }
  return out;
}

// A target (OKLab) made to bear a photograph's particulars: its own masses, their detail.
export function bear(target, ratio) {
  const out = new Float32Array(target.length);
  for (let k = 0; k < target.length; k += 3) {
    const lin = oklabToLin([target[k], target[k + 1], target[k + 2]]), lab = linToOklab([0, 1, 2].map(c => Math.max(0, lin[c]) * ratio[k + c]));
    out[k] = lab[0]; out[k + 1] = lab[1]; out[k + 2] = lab[2];
  }
  return out;
}

const luma = (a, k) => .2126 * a[k] + .7152 * a[k + 1] + .0722 * a[k + 2];
const seen = (rgb, k) => .2126 * toLinear(rgb[k]) + .7152 * toLinear(rgb[k + 1]) + .0722 * toLinear(rgb[k + 2]);
const FLOOR = .25;
// The two ways along a surface that a step right and a step down in the picture take, and how
// much of the light lies along each. A surface seen edge on (the ground) is given a floor.
function along(n, L) {
  const nz = n[2] > -FLOOR ? -FLOOR : n[2], ax = -n[0] / nz, ay = n[1] / nz, lx = Math.hypot(1, ax), ly = Math.hypot(1, ay);
  const tx = [1 / lx, 0, ax / lx], ty = [0, -1 / ly, ay / ly];
  return { tx, ty, g: [tx[0] * L[0] + tx[2] * L[2], ty[1] * L[1] + ty[2] * L[2]] };
}

// Relief raised on the plate: each normal is leaned by the height's slope (the height is in
// picture samples). Returns the normals as they were, to put back (`scene.normal.set(kept)`).
export function emboss(scene, height, { depth = 1, steep = .7 } = {}) {
  const { W, H, w, h, scale, normal, owner } = scene, kept = Float32Array.from(normal), up = new Float32Array(W * H);
  if (height.length !== w * h) throw Error('photo: a height is one number a sample of the picture');
  for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) {
    const u = Math.min(w - 1, Math.max(0, (i + .5) / scale - .5)), v = Math.min(h - 1, Math.max(0, (j + .5) / scale - .5)), x = Math.min(w - 2, Math.floor(u)), y = Math.min(h - 2, Math.floor(v)), fx = u - x, fy = v - y, k = y * w + x;
    up[j * W + i] = (height[k] * (1 - fx) + height[k + 1] * fx) * (1 - fy) + (height[k + w] * (1 - fx) + height[k + w + 1] * fx) * fy;
  }
  for (let j = 1; j < H - 1; j++) for (let i = 1; i < W - 1; i++) {
    const k = j * W + i, own = owner[k];
    if (own === SKY || own === WATER || owner[k - 1] !== own || owner[k + 1] !== own || owner[k - W] !== own || owner[k + W] !== own) continue;
    let hx = (up[k + 1] - up[k - 1]) / 2 * scale * depth, hy = (up[k + W] - up[k - W]) / 2 * scale * depth;
    if (!hx && !hy) continue;
    // No slope is leaned further than `steep`: loose ground holds no more, and a guess should not.
    const lean = Math.hypot(hx, hy), held = steep * Math.tanh(lean / steep) / lean;
    hx *= held; hy *= held;
    const n = [kept[3 * k], kept[3 * k + 1], kept[3 * k + 2]], { tx, ty } = along(n, [0, 0, 0]);
    const m = [n[0] - hx * tx[0], n[1] - hy * ty[1], n[2] - hx * tx[2] - hy * ty[2]], len = Math.hypot(...m);
    for (let c = 0; c < 3; c++) normal[3 * k + c] = m[c] / len;
  }
  return kept;
}

// A closing is two sweeps: the brightest within `gap`, then the darkest of those. A narrow dark gap is filled.
function sweep(from, to, pick, w, h, gap) {
  const mid = new Float32Array(w * h);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { let v = from[y * w + x]; for (let o = -gap; o <= gap; o++) { const i = x + o; if (i >= 0 && i < w) v = pick(v, from[y * w + i]); } mid[y * w + x] = v; }
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { let v = mid[y * w + x]; for (let o = -gap; o <= gap; o++) { const j = y + o; if (j >= 0 && j < h) v = pick(v, mid[j * w + x]); } to[y * w + x] = v; }
}
// Each place as the mean of itself and its neighbours of the same thing.
function soften(from, to, w, h, owner) {
  for (let y = 1; y < h - 1; y++) for (let x = 1; x < w - 1; x++) {
    const k = y * w + x;
    let s = 0, count = 0;
    for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) { const q = k + j * w + i; if (owner[q] === owner[k]) { s += from[q]; count++; } }
    to[k] = s / count;
  }
}

// What made the particulars. `picture` is the plate under the light the photograph was fitted
// to (`light`); `ratio` is `particulars`. Three things come apart:
//   matter: the colour of the ratio, and all of it where the photograph's sun did not fall;
//   cavity: a dark gap narrower than `gap` across, dark against both its sides: a joint, the
//     space between blades. It is dark under any sun;
//   height: the rest, where the sun fell. Brighter means turned to that sun, so the slope along
//     the sun's way over the surface is known and is summed into a height, forgetting as it goes.
//     Across the sun's way a sun tells nothing; there the darker is taken to lie deeper.
// How deep to raise it is fitted thing by thing: the depth at which the plate, raised and lit
// by that same sun, gives that thing's particulars back best. `things` says how well each does
// (`agrees`, 1 is wholly); under `holds` a thing is not read as relief. A surface the sun meets
// nearly square on (under `least` of it along the surface) tells no slope either.
export function readRelief(scene, picture, ratio, light, { eye = {}, gap = 2, reach = 14, hold = .86, most = 6, holds = .2, least = .3, across = 4, deep = 2.5, span = [.4, 2.4] } = {}) {
  const { w, h, scale, W, normal } = scene, N = w * h, { owner, lit } = picture.seen, { L } = readLight(scene, light);
  if (ratio.length !== 3 * N) throw Error('photo: particulars are three numbers a sample of the picture');
  const tone = new Float32Array(N), wide = new Float32Array(N), closed = new Float32Array(N), matter = new Float32Array(3 * N), cavity = new Float32Array(N).fill(1), rest = new Float32Array(N), raw = new Float32Array(N), height = new Float32Array(N);
  for (let k = 0; k < N; k++) tone[k] = luma(ratio, 3 * k);
  sweep(tone, wide, Math.max, w, h, gap); sweep(wide, closed, Math.min, w, h, gap);
  const dir = new Float32Array(2 * N);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const k = y * w + x, t = Math.max(1e-3, tone[k]);
    cavity[k] = Math.min(1, t / Math.max(t, closed[k]));
    rest[k] = t / cavity[k];
    const p = 3 * (Math.min(scene.H - 1, Math.floor((y + .5) * scale)) * W + Math.min(W - 1, Math.floor((x + .5) * scale)));
    const { g } = along([normal[p], normal[p + 1], normal[p + 2]], L), len = Math.hypot(g[0], g[1]), sunlit = lit[k] && len > least;
    if (sunlit) { dir[2 * k] = g[0] / len; dir[2 * k + 1] = g[1] / len; }
    // Where the sun did not fall there is no way to tell a slope: light and dark there are matter.
    for (let c = 0; c < 3; c++) matter[3 * k + c] = ratio[3 * k + c] / t * (sunlit ? 1 : rest[k]);
  }
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const k = y * w + x, gx = dir[2 * k], gy = dir[2 * k + 1];
    if (!gx && !gy) continue;
    // Behind this place along the sun's way and ahead of it: what lies behind was climbed, what lies ahead is still to fall.
    let sum = 0;
    for (const side of [1, -1]) for (let t = 1, weight = hold; t <= reach; t++, weight *= hold) {
      const i = Math.round(x - side * t * gx), j = Math.round(y - side * t * gy);
      if (i < 0 || j < 0 || i >= w || j >= h) break;
      const q = j * w + i;
      if (owner[q] !== owner[k] || !(dir[2 * q] || dir[2 * q + 1])) break;
      sum -= side * (rest[q] - 1) * weight / 2;
    }
    raw[k] = sum;
  }
  // The sum runs one way, so neighbouring lines know nothing of each other and the slope across
  // the sun's way is not told at all. Across it the lines are averaged, so that what is left
  // there is not their disagreement.
  const joined = new Float32Array(N);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const k = y * w + x, gx = dir[2 * k], gy = dir[2 * k + 1];
    if (!gx && !gy) continue;
    let s = raw[k], count = 1;
    for (const side of [1, -1]) for (let t = 1; t <= across; t++) {
      const i = Math.round(x - side * t * gy), j = Math.round(y + side * t * gx);
      if (i < 0 || j < 0 || i >= w || j >= h) break;
      const q = j * w + i;
      if (owner[q] !== owner[k] || !(dir[2 * q] || dir[2 * q + 1])) break;
      s += raw[q]; count++;
    }
    joined[k] = s / count;
  }
  soften(joined, height, w, h, owner);
  // Across the sun's way there is only a painter's reading to go on: what is broadly darker than
  // the rock about it lies deeper, a chimney between two ribs. It is an assumption, not a
  // measure (`deep` says how far to trust it), and it is all there is where no sun fell.
  const dark = new Float32Array(N), hollow = new Float32Array(N);
  for (let k = 0; k < N; k++) if (owner[k] !== SKY && owner[k] !== WATER) dark[k] = Math.min(.6, Math.max(-.6, rest[k] - 1));
  soften(dark, hollow, w, h, owner); soften(hollow, dark, w, h, owner);
  // Thing by thing, the plate is raised, lit by the photograph's own sun and held against the
  // particulars. That fits how deep each thing's relief is, and says whether it is relief at all.
  const plain = resolveLight(scene, light, { ...eye, bloom: 0 }), kept = emboss(scene, height), raised = resolveLight(scene, light, { ...eye, bloom: 0, exposure: plain.gain });
  scene.normal.set(kept);
  const things = new Map();
  for (let k = 0; k < N; k++) {
    if (!(dir[2 * k] || dir[2 * k + 1])) continue;
    const a = rest[k] - 1, b = (seen(raised.rgb, 3 * k) + .002) / (seen(plain.rgb, 3 * k) + .002) - 1, m = things.get(owner[k]) ?? things.set(owner[k], { ab: 0, aa: 0, bb: 0 }).get(owner[k]);
    m.ab += a * b; m.aa += a * a; m.bb += b * b;
  }
  let ab = 0, aa = 0, bb = 0;
  for (const m of things.values()) {
    m.agrees = m.aa && m.bb ? m.ab / Math.sqrt(m.aa * m.bb) : 0;
    m.depth = m.agrees >= holds ? Math.min(most, m.ab / m.bb) : 0;
    if (m.depth) { ab += m.depth * m.ab; aa += m.aa; bb += m.depth * m.depth * m.bb; }
  }
  for (let k = 0; k < N; k++) {
    const m = things.get(owner[k]);
    if (!m) continue;
    height[k] *= m.depth;
  }
  for (let k = 0; k < N; k++) height[k] += deep * dark[k];
  // What the relief does not account for is matter: a dark band of rock is dark under any sun.
  // So the relief at its fitted depth is lit once more by the photograph's sun, and what is left
  // of the particulars when its shading is taken out stays where it is. Lit that same way again,
  // the three parts give the particulars back whole.
  emboss(scene, height);
  const own = resolveLight(scene, light, { ...eye, bloom: 0, exposure: plain.gain });
  scene.normal.set(kept);
  for (let k = 0; k < N; k++) {
    if (!(dir[2 * k] || dir[2 * k + 1])) continue;
    const shade = Math.min(span[1], Math.max(span[0], (seen(own.rgb, 3 * k) + .002) / (seen(plain.rgb, 3 * k) + .002)));
    for (let c = 0; c < 3; c++) matter[3 * k + c] *= rest[k] / shade;
  }
  return { matter, cavity, height, things: new Map([...things].map(([own, m]) => [own, { depth: m.depth, agrees: m.agrees }])), agrees: aa && bb ? ab / Math.sqrt(aa * bb) : 0 };
}

// The same parts for particulars whose sun is not known (a score's, imagined for a plate). No
// slope can be told, so only the painter's reading is left: a narrow dark gap is a hollow and
// what is broadly darker lies deeper (`deep`). The light and dark stay as matter too (`keep`, all
// of it unless said): a sun square on the surface then shows the particulars as they were
// imagined, and a sun from the side adds the relief's own lights and shadows to them.
export function readHollows(picture, ratio, { gap = 2, deep = 2.5, keep = 1 } = {}) {
  const { w, h, seen: { owner } } = picture, N = w * h;
  if (ratio.length !== 3 * N) throw Error('photo: particulars are three numbers a sample of the picture');
  const tone = new Float32Array(N), wide = new Float32Array(N), closed = new Float32Array(N), matter = new Float32Array(3 * N), cavity = new Float32Array(N), dark = new Float32Array(N), height = new Float32Array(N);
  for (let k = 0; k < N; k++) tone[k] = Math.max(1e-3, luma(ratio, 3 * k));
  sweep(tone, wide, Math.max, w, h, gap); sweep(wide, closed, Math.min, w, h, gap);
  for (let k = 0; k < N; k++) {
    cavity[k] = Math.min(1, tone[k] / Math.max(tone[k], closed[k]));
    const rest = tone[k] / cavity[k];
    dark[k] = owner[k] === SKY || owner[k] === WATER ? 0 : Math.min(.6, Math.max(-.6, rest - 1));
    for (let c = 0; c < 3; c++) matter[3 * k + c] = ratio[3 * k + c] / tone[k] * rest ** keep;
  }
  soften(dark, height, w, h, owner); soften(height, dark, w, h, owner);
  for (let k = 0; k < N; k++) height[k] = deep * dark[k];
  return { matter, cavity, height };
}

// The plate lit another way, with what the photograph knew: the plain picture to paint, and the
// particulars as this light makes them. The relief is raised, lit and taken down again, so its
// slopes catch the new sun on their other side; matter and hollows are as they were.
export function relight(scene, relief, light, eye = {}, { span = [.4, 1.8], through = false } = {}) {
  const picture = resolveLight(scene, light, eye), kept = emboss(scene, relief.height), { W, H, w, scale, albedo } = scene, N = picture.w * picture.h, out = new Float32Array(3 * N);
  // `through`: matter and hollows are laid on the plate too, so the air between dims them as it
  // dims the thing. A photograph's parts were measured through its own air and are not laid twice.
  const plain = through && Float32Array.from(albedo);
  if (through) for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) {
    const k = 3 * (j * W + i), p = Math.floor(j / scale) * w + Math.floor(i / scale);
    for (let c = 0; c < 3; c++) albedo[k + c] = Math.min(1, albedo[k + c] * relief.matter[3 * p + c] * relief.cavity[p]);
  }
  const raised = resolveLight(scene, light, { ...eye, exposure: picture.gain });
  scene.normal.set(kept);
  if (through) albedo.set(plain);
  for (let k = 0; k < N; k++) for (let c = 0; c < 3; c++) {
    const lit = through ? (toLinear(raised.rgb[3 * k + c]) + .002) / (toLinear(picture.rgb[3 * k + c]) + .002) : (seen(raised.rgb, 3 * k) + .002) / (seen(picture.rgb, 3 * k) + .002);
    out[3 * k + c] = through ? Math.min(2.4, Math.max(span[0], lit)) : Math.min(span[1], Math.max(span[0], lit)) * relief.matter[3 * k + c] * relief.cavity[k];
  }
  return { picture, particulars: out };
}
