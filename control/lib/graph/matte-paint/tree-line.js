/**
 * THE TREE LINE, PAINTED — a wood's edge seen across the land, painted as a background painter paints one: rows of firs
 * one behind another along an arc of cards (era/isekai.js backdrop), the back rows taller and paler through the air, the
 * front darker; each fir a stack of tiers to a point, lit along its sunward side and shaded on its lee; mist lying along
 * its foot. Happy little trees: the world's own foliage, the world's own sun.
 *
 *   treeLineKey(spec) / readTreeLineKey(key)   the key a tree line is drawn by: every word of it in the key
 *   paintTreeLine(spec) → { W, H, rgba, url }  column x across the arc (a0 to a1), row 0 its top
 *   spec: { seed, trees (its firs' height, metres: the plan's, from its world's own trees), R, a0, a1, zLo, zTop, ppm,
 *           foliage: [hex…], far: [hex…], sun: [x, y, z], mist, mistColour, form? (graded as form, era-grade.js) }
 *
 * Pure: seeded dice only (era/dirt.js), integer-exact; the same spec, the same bytes.
 */
import { vnoise, hash3 } from '../era/dirt.js';
import { encodePngRgba, registerTextureResolver } from '../landscape/surface-textures.js';
import { urlOf } from './era-grade.js';

const mix = (a, b, t) => a + (b - a) * t;
const smooth = (a, b, v) => { const t = Math.max(0, Math.min(1, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
const hexRgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
const lin = (u) => { const v = u / 255; return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; };
const srgb = (v) => Math.round(255 * (v <= 0.0031308 ? Math.max(0, v) * 12.92 : 1.055 * v ** (1 / 2.4) - 0.055));
const r3 = (v) => Math.round(v * 1000) / 1000;

/** The painter's words: the rows, back to front, each in shares of the strip's fir height (`trees` in the spec: its
 *  world's own, set by the plan, matte-paint/backdrop.js): { h: [lo, hi] its firs' height, gap: between trunks, air: how
 *  far the far ramp shows through, lift: its foot over the front row's }; a fir's tiers and its breadth (a share of its
 *  height); the light's reach either side of the foliage's shade; the gaps a row leaves (a clearing). */
export const TREE_PAINT = Object.freeze({
  rows: Object.freeze([Object.freeze({ h: Object.freeze([0.85, 1]), gap: 0.26, air: 0.42, lift: 0.2 }), Object.freeze({ h: Object.freeze([0.7, 0.9]), gap: 0.24, air: 0.22, lift: 0.1 }), Object.freeze({ h: Object.freeze([0.55, 0.8]), gap: 0.22, air: 0.06, lift: 0 })]),
  tiers: 4, breadth: 0.34, light: 0.5, clearing: 0.22,
});

export function treeLineKey(s) {
  return `treeline:${[s.seed, r3(s.trees), r3(s.R), r3(s.a0), r3(s.a1), r3(s.zLo), r3(s.zTop), r3(s.ppm), s.foliage.map((h) => h.slice(1)).join('.'), s.far.map((h) => h.slice(1)).join('.'), s.sun.map(r3).join('_'), r3(s.mist), s.mistColour.slice(1), s.form ? 1 : 0].join(':')}`;
}
export function readTreeLineKey(key) {
  if (typeof key !== 'string' || !key.startsWith('treeline:')) return null;
  const p = key.slice('treeline:'.length).split(':');
  if (p.length !== 14) return null;
  const ramp = (q) => q.split('.').map((h) => `#${h}`);
  return { seed: +p[0], trees: +p[1], R: +p[2], a0: +p[3], a1: +p[4], zLo: +p[5], zTop: +p[6], ppm: +p[7], foliage: ramp(p[8]), far: ramp(p[9]), sun: p[10].split('_').map(Number), mist: +p[11], mistColour: `#${p[12]}`, form: p[13] === '1' };
}

/** The tree line, painted (above). */
export function paintTreeLine(s) {
  const P = TREE_PAINT, span = Math.abs(s.a1 - s.a0) * s.R, W = Math.max(8, Math.round(span * s.ppm)), H = Math.max(8, Math.round((s.zTop - s.zLo) * s.ppm));
  const S = (s.seed | 0) + 6101, fol = s.foliage.map((h) => hexRgb(h).map(lin)), far = s.far.map((h) => hexRgb(h).map(lin)), mistC = hexRgb(s.mistColour).map(lin);
  const at = (R, t) => { const last = R.length - 1, x = Math.max(0, Math.min(last, t * last)), i = Math.min(last - 1, Math.floor(x)), f = x - i; return R[i].map((v, j) => v + (R[i + 1][j] - v) * f); };
  const rgba = new Uint8Array(W * H * 4), dir = s.a1 > s.a0 ? 1 : -1;
  // (each row's trees: where along the arc, how tall, how broad; a clearing now and then)
  const Tm = s.trees, rows = P.rows.map((Rw, ri) => {
    const out = [], gap = Rw.gap * Tm;
    for (let m = gap * hash3(ri, 0, S); m < span; m += gap * (0.7 + 0.6 * hash3(out.length, ri, S + 1))) {
      if (vnoise(m / (Tm * 4), ri * 2.3, S + 3) < P.clearing) continue;
      out.push({ m, h: Tm * mix(Rw.h[0], Rw.h[1], hash3(out.length, ri, S + 5)) * (0.8 + 0.25 * vnoise(m / (Tm * 6), ri, S + 7)), b: P.breadth * (0.85 + 0.3 * hash3(out.length, ri, S + 9)) });
    }
    return { ...Rw, lift: Rw.lift * Tm, trees: out };
  });
  for (let x = 0; x < W; x++) {
    const m = ((x + 0.5) / W) * span, a = mix(s.a0, s.a1, (x + 0.5) / W);
    const t = [-Math.sin(a), Math.cos(a), 0], sunT = dir * (s.sun[0] * t[0] + s.sun[1] * t[1]);
    // (only the firs within reach of this column, each row's: its trunks lie in order along the arc)
    const near = rows.map((Rw) => ({ ...Rw, trees: Rw.trees.filter((T) => Math.abs(m - T.m) <= T.h * T.b * 1.1) }));
    for (let y = 0; y < H; y++) {
      const z = s.zTop - ((y + 0.5) / H) * (s.zTop - s.zLo), i = (y * W + x) * 4;
      let c = null;
      // (back to front: a nearer row's fir paints over a farther's)
      for (const Rw of near) {
        const foot = s.zLo + 2 + Rw.lift;
        for (const T of Rw.trees) {
          const dx = m - T.m, hz = z - foot;
          if (Math.abs(dx) > T.h * T.b * 1.1 || hz < -0.6 || hz > T.h) continue;   // (its foot a little under the land, no more)
          // (a fir's breadth at its height: narrowing to its point, stepped in tiers)
          const u = Math.max(0, hz) / T.h, tier = (u * P.tiers) % 1, half = T.h * T.b * (1 - u) * (0.72 + 0.28 * (1 - tier));
          if (Math.abs(dx) > half) continue;
          const side = dx / Math.max(1e-3, half), litv = Math.max(0, Math.min(1, 0.5 + P.light * side * Math.sign(sunT || 1) * Math.min(1, Math.abs(sunT) * 2.2) + 0.25 * (1 - tier) - 0.15 * (1 - u)));
          const base = at(fol, 0.1 + 0.45 * litv);
          c = base.map((v, j) => mix(v, at(far, 0.3)[j], Rw.air));
        }
      }
      if (!c) continue;
      if (s.mist > 0) { const mw = s.mist * (1 - smooth(s.zLo + 1.5, s.zLo + 1.5 + 0.4 * Tm, z + 0.1 * Tm * (vnoise(m / 9, 1.5, S + 11) - 0.5))); if (mw > 0) c = c.map((v, j) => mix(v, mistC[j], mw)); }
      for (let j = 0; j < 3; j++) rgba[i + j] = srgb(Math.min(1, c[j]));
      rgba[i + 3] = 255;
    }
    // (the sky over the column takes the colour at its top, so the cut's edge never filters to black)
    let y0 = 0; while (y0 < H && rgba[(y0 * W + x) * 4 + 3] === 0) y0++;
    if (y0 < H) for (let y = 0; y < y0; y++) for (let j = 0; j < 3; j++) rgba[(y * W + x) * 4 + j] = rgba[(y0 * W + x) * 4 + j];
  }
  return { W, H, rgba, url: `data:image/png;base64,${encodePngRgba(Buffer.from(rgba), W, H).toString('base64')}` };
}

const URLS = new Map();
/** The tree line a key names, as a data URL (memoized), or null. */
export function treeLineTexture(key) {
  if (URLS.has(key)) return URLS.get(key);
  const s = readTreeLineKey(key), url = s ? urlOf(paintTreeLine(s), s.form, encodePngRgba) : null;
  URLS.set(key, url);
  return url;
}
registerTextureResolver('treeline:', treeLineTexture);
