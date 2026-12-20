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
// Nothing here decodes a file: a photograph arrives as bytes at the picture's own size.
import { linToOklab, oklabToLin } from '../color-theorist/oklab.js';
import { resolveLight } from './light.js';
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
