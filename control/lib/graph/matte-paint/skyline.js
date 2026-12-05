/**
 * A SKYLINE, PAINTED — a city by night as a sixth-gen matte painting: the far backdrop a side map hangs behind its open
 * zones (side-map/scene.js, the side map's `backdrop: 'skyline'`), painted in code to a PNG its key alone describes,
 * its sky left clear (cut out) so the cube's own sky shows through above it.
 *
 *   ROWS       three rows of towers one before the other, each its own share of the card's height: the far row tall
 *              and pale in the city's air, the middle row between, the near row low and darkest, so depth reads as
 *              value as it does at night (the near darkest against the glow of the far)
 *   A TOWER    a block on its row's line, its width and height its own (seeded dice), stepped back once or twice
 *              toward its top; on its roof a spire, a mast and its red lamp, a water tank or a sign's frame; its
 *              windows a grid on one module, a share of them lit in the city's lights (warm, cyan, the play's
 *              colour), whole floors dark or lit together as a city's are; its edge toward the moon a thin rim
 *   THE GLOW   the city's light in the air at its foot: every tower lighter and warmer toward the bottom of the card
 *
 *   APART      the skyline stands apart from the play before it, and its light is its distance's (SKYLINE_APART,
 *              skylineFaults): each row a step of value off the lane it is seen behind, duller than the lit play (the
 *              far loses its colour to the air), and the farther a row the nearer the horizon's own colour; never lit
 *              by the lamps and the key that light the play, only by its own windows and the city's glow
 *
 *   skylineKey(spec) / readSkylineKey(key) / paintSkyline(spec) → { W, H, rgba, url }
 *   skylineRows(spec) → [hex…] each row's tower body as painted (far first), its glow aside
 *   skylineFaults({ rows, horizon, lanes: [{ zone, key }] }) → [{ zone, says }]: where APART is lost
 *   solveSkyline({ tone, air, glow, lanes }) → the tone that holds APART (darkened and dulled step by step from the one
 *                   given; the given one where it already holds, the last tried where none does: the law says so)
 *   spec: { seed, W (metres), H (metres), ppm, tone (hex: the city's stone at night), air (hex: the horizon's sky),
 *           glow: [hex…] (the lights the windows are lit in) }
 *   SKYLINE    the painters' words: each row's height range (a share of the card's), its air, its windows' lit share
 *
 * Pure: seeded dice only (era/dirt.js hash3); the same spec, the same bytes.
 */
import { hash3 } from '../era/dirt.js';
import { encodePngRgba, registerTextureResolver } from '../landscape/surface-textures.js';
import { rgbToOklab, deltaE, hexToRgb as rgbOf } from '../color-theorist/oklab.js';

/** The painters' words: each row's height (a share of the card's, low and high), its air (how far toward the horizon's
 *  sky), its windows' lit share, its tower widths (metres); the window module (metres), the glow's share at the foot. */
export const SKYLINE = Object.freeze({
  rows: Object.freeze([
    Object.freeze({ h: [0.5, 0.8], air: 0.58, lit: 0.16, w: [5, 13] }),
    Object.freeze({ h: [0.44, 0.66], air: 0.34, lit: 0.22, w: [6, 15] }),
    Object.freeze({ h: [0.38, 0.54], air: 0.1, lit: 0.3, w: [7, 18] }),
  ]),
  module: Object.freeze([1.4, 1.9]),
  glow: 0.14,
});

/** the cool of a city's night air its far towers are hazed toward, over the horizon's own colour */
const NIGHT = '#4b5fae';
/** The skyline apart from the play: the least step of value (OKLab L) a row stands off its lane, the most of the lane's
 *  colour (OKLab chroma, a share) a row keeps. */
export const SKYLINE_APART = Object.freeze({ value: 0.12, dull: 0.8 });
const r3 = (v) => Math.round(v * 1000) / 1000;
const hexRgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
const lin = (u) => { const v = u / 255; return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; };
const srgb = (v) => Math.round(255 * (v <= 0.0031308 ? Math.max(0, v) * 12.92 : 1.055 * Math.min(1, v) ** (1 / 2.4) - 0.055));
const L = (h) => hexRgb(h).map(lin);
const mixL = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);
const list = (hs) => hs.map((h) => h.slice(1)).join('.'), unlist = (q) => q.split('.').map((h) => `#${h}`);

export function skylineKey(s) {
  return `skyline:${[s.seed, r3(s.W), r3(s.H), r3(s.ppm), s.tone.slice(1), s.air.slice(1), list(s.glow)].join(':')}`;
}
export function readSkylineKey(key) {
  if (typeof key !== 'string' || !key.startsWith('skyline:')) return null;
  const p = key.slice('skyline:'.length).split(':');
  if (p.length !== 7) return null;
  return { seed: +p[0], W: +p[1], H: +p[2], ppm: +p[3], tone: `#${p[4]}`, air: `#${p[5]}`, glow: unlist(p[6]) };
}

const hexOfL = (c) => `#${c.map((v) => srgb(v).toString(16).padStart(2, '0')).join('')}`;
// (a row's body, its haze: the far towers in the city's night air, the near darkest)
const rowColours = (s) => {
  const tone = L(s.tone), air = L(s.air), haze = mixL(air, L(NIGHT), 0.12);
  return { haze, bodies: SKYLINE.rows.map((R, ri) => mixL(mixL(tone, [0, 0, 0], 0.45 * ri / 2), haze, R.air)) };
};
/** Each row's tower body as painted, far first. */
export const skylineRows = (s) => rowColours(s).bodies.map(hexOfL);

const lab = (h) => rgbToOklab(rgbOf(h)), chroma = (h) => { const [, a, b] = lab(h); return Math.hypot(a, b); };
/** Where the skyline is not apart from the play before it, or its light not its distance's. */
export function skylineFaults({ rows, horizon, lanes }) {
  const out = [], A = SKYLINE_APART, names = ['far', 'middle', 'near'];
  for (const { zone, key } of lanes) rows.forEach((r, i) => {
    const dv = Math.abs(lab(r)[0] - lab(key)[0]);
    if (dv < A.value) out.push({ zone, says: `zone ${zone}: the ${names[i]} towers' value ${r3(dv)} off the lane's (under ${A.value}): they read as one with the play` });
    if (chroma(r) > A.dull * chroma(key) + 1e-3) out.push({ zone, says: `zone ${zone}: the ${names[i]} towers as colourful as the lit play (${r3(chroma(r))} against ${r3(chroma(key))}): distance dulls` });
  });
  for (let i = 1; i < rows.length; i++) if (deltaE(rgbOf(rows[i]), rgbOf(horizon)) + 1e-4 < deltaE(rgbOf(rows[i - 1]), rgbOf(horizon))) out.push({ zone: null, says: `the ${names[i]} towers nearer the horizon's colour than the ${names[i - 1]}: the farther a row, the nearer the horizon` });
  return out;
}
/** The tone that holds APART, darkened and dulled step by step from the one given. */
export function solveSkyline({ tone, air, glow, lanes }) {
  const grey = (h, k) => { const c = L(h), y = 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2]; return hexOfL(mixL(c, [y, y, y], k)); };
  let last = tone;
  // (each step duller and darker, toward the night's near black: a tone lighter than the horizon only reads farther
  // the nearer it comes to it, so the near row must fall darker than the sky)
  for (let k = 0; k <= 12; k++) {
    const t = k ? hexOfL(mixL(L(grey(tone, Math.min(0.9, 0.1 * k))), [0, 0, 0], 1 - 0.75 ** k)) : tone;
    last = t;
    if (!skylineFaults({ rows: skylineRows({ tone: t, air, glow }), horizon: air, lanes }).length) return t;
  }
  return last;
}

/** The towers of one row along the card, in metres: { x0, x1, h, steps: [[inset, from]], roof, lit, rim }. */
function rowTowers(R, ri, W, H, S) {
  const out = [];
  let x = -R.w[0] * hash3(ri, 7, S);
  for (let i = 0; x < W; i++) {
    const d = (k) => hash3(i * 13 + k, ri * 101 + 3, S), w = R.w[0] + (R.w[1] - R.w[0]) * d(1), gap = d(2) < 0.25 ? 0.6 + 2 * d(3) : 0;
    const h = H * (R.h[0] + (R.h[1] - R.h[0]) * d(4) ** 1.3);
    // (stepped back toward its top: once on most, twice on the tallest)
    const steps = [];
    if (d(5) < 0.65) steps.push([w * (0.12 + 0.12 * d(6)), h * (0.7 + 0.15 * d(7))]);
    if (h > H * (R.h[0] + R.h[1]) / 2 && d(8) < 0.5) steps.push([w * (0.28 + 0.1 * d(9)), h * (0.86 + 0.06 * d(10))]);
    const roof = ['spire', 'mast', 'tank', 'sign', 'flat', 'flat'][Math.floor(d(11) * 6)];
    out.push({ x0: x + gap, x1: x + gap + w, h, steps, roof, seed: i * 31 + ri });
    x += gap + w;
  }
  return out;
}

/** The skyline a spec names, painted. */
export function paintSkyline(s) {
  const W = Math.max(8, Math.round(s.W * s.ppm)), H = Math.max(8, Math.round(s.H * s.ppm)), ppm = s.ppm, S = s.seed | 0;
  const rgba = new Uint8Array(W * H * 4), air = L(s.air), glows = s.glow.map(L), { haze, bodies } = rowColours(s);
  const put = (px, py, c, a = 1) => {
    if (px < 0 || px >= W || py < 0 || py >= H) return;
    const i = (py * W + px) * 4;
    rgba[i] = srgb(c[0]); rgba[i + 1] = srgb(c[1]); rgba[i + 2] = srgb(c[2]); rgba[i + 3] = Math.round(255 * a);
  };
  // (metres to pixels: x along, y up from the card's foot; a row of pixels counts down from the top)
  const PX = (x) => Math.round(x * ppm), PY = (y) => H - 1 - Math.round(y * ppm);
  const rect = (x0, x1, y0, y1, colour) => {
    const a = Math.max(0, PX(x0)), b = Math.min(W - 1, PX(x1) - 1), top = Math.max(0, PY(y1)), bot = Math.min(H - 1, PY(y0));
    for (let py = top; py <= bot; py++) { const g = SKYLINE.glow * Math.max(0, 1 - (H - 1 - py) / (H * 0.45)); const c = colour(py, g); for (let px = a; px <= b; px++) put(px, py, c); }
  };
  SKYLINE.rows.forEach((R, ri) => {
    const body = bodies[ri], rimC = mixL(body, mixL(air, [1, 1, 1], 0.3), 0.45);
    const shade = (base) => (py, g) => mixL(base, mixL(haze, glows[0], 0.25), g * (1 - 0.4 * ri / 2));
    for (const T of rowTowers(R, ri, s.W, s.H, S)) {
      const d = (k) => hash3(T.seed * 7 + k, ri + 11, S);
      // the block and its setbacks
      const parts = [[T.x0, T.x1, 0, T.steps[0]?.[1] ?? T.h]];
      T.steps.forEach(([inset, from], k) => parts.push([T.x0 + inset, T.x1 - inset, from, T.steps[k + 1]?.[1] ?? T.h]));
      for (const [a, b, y0, y1] of parts) {
        rect(a, b, y0, y1, shade(body));
        // (its rim toward the moon, a pixel wide, and a ledge's lit line at each setback)
        rect(b - 1 / ppm, b, y0, y1, shade(rimC));
        if (y0 > 0) rect(a, b, y1 - 1 / ppm, y1, shade(rimC));
      }
      // the roof's thing
      const top = T.h, mid = (T.x0 + T.x1) / 2, [ia] = T.steps.at(-1) ?? [0], wTop = T.x1 - T.x0 - 2 * ia;
      if (T.roof === 'spire') { for (let k = 0, n = 6; k < n; k++) { const t = k / n, hw = (wTop * 0.18) * (1 - t); rect(mid - hw, mid + hw, top + t * wTop * 0.9, top + (t + 1 / n) * wTop * 0.9, shade(body)); } }
      if (T.roof === 'mast' || T.roof === 'spire') {
        const mh = T.roof === 'mast' ? 3 + 5 * d(1) : wTop * 0.9 + 2;
        rect(mid - 0.6 / ppm, mid + 0.6 / ppm, top, top + mh, shade(body));
        // (its red lamp: a lit pixel pair at its tip)
        const lr = [1, 0.08, 0.05];
        put(PX(mid), PY(top + mh), lr); put(PX(mid) - 1, PY(top + mh), lr);
      }
      if (T.roof === 'tank') { const tx = T.x0 + ia + wTop * (0.2 + 0.4 * d(2)); rect(tx, tx + 2.2, top + 1.2, top + 3.2, shade(body)); rect(tx + 0.2, tx + 0.5, top, top + 1.2, shade(body)); rect(tx + 1.7, tx + 2, top, top + 1.2, shade(body)); }
      if (T.roof === 'sign') {
        const sw = Math.min(wTop * 0.8, 9), sx = mid - sw / 2, neon = glows[Math.floor(d(3) * glows.length)];
        rect(sx, sx + sw, top + 1, top + 3.4, () => mixL(neon, air, R.air * 0.6));
        rect(sx + 0.3, sx + 0.6, top, top + 1, shade(body)); rect(sx + sw - 0.6, sx + sw - 0.3, top, top + 1, shade(body));
      }
      // the windows: a grid on the module, lit in the city's lights, floors dark or lit together
      const [mw, mh] = SKYLINE.module, cols = Math.floor((T.x1 - T.x0 - 0.8) / mw), x0 = T.x0 + (T.x1 - T.x0 - cols * mw) / 2;
      const hue = glows[Math.floor(d(4) * glows.length)];
      for (let f = 0; (f + 1) * mh < (T.steps[0]?.[1] ?? T.h) - 0.6; f++) {
        const floorLit = hash3(f, T.seed, S + 5), all = floorLit < 0.06, none = floorLit > 0.8;
        for (let c = 0; c < cols; c++) {
          if (none) continue;
          const on = all || hash3(c * 17 + f, T.seed * 3 + ri, S + 9) < R.lit;
          const wx = x0 + c * mw + mw * 0.25, wy = 1.2 + f * mh;
          if (!on) { if (ri === 2) rect(wx, wx + mw * 0.5, wy, wy + mh * 0.5, shade(mixL(body, [0, 0, 0], 0.25))); continue; }
          const tint = hash3(c, f + T.seed, S + 13) < 0.7 ? hue : glows[(c + f) % glows.length];
          rect(wx, wx + mw * 0.5, wy, wy + mh * 0.5, () => mixL(mixL(tint, [1, 1, 1], 0.15), air, R.air * 0.75));
        }
      }
    }
  });
  return { W, H, rgba, url: `data:image/png;base64,${encodePngRgba(Buffer.from(rgba), W, H).toString('base64')}` };
}

const URLS = new Map();
export function skylineTexture(key) {
  if (URLS.has(key)) return URLS.get(key);
  const s = readSkylineKey(key), url = s ? paintSkyline(s).url : null;
  URLS.set(key, url);
  return url;
}
registerTextureResolver('skyline:', skylineTexture);
