/**
 * THE HERO MOUND, PAINTED — one designed mountain stood at mid distance as the walk's landmark ahead (era/isekai.js lays
 * it on an arc of cards round the play, out past the near land): a sixth-gen matte painting, its light, its colours and
 * its silhouette painted in, the page multiplying it by the land's own light, so it sits in the world as the land does.
 *
 *   The SHAPE (`shape`): a PEAK (a main summit, a lower shoulder beside it, its flanks falling to the land) or a MESA (a
 *   flat cap on steep walls, a talus apron at their foot). Its skyline cragged finely, its flanks running out at the
 *   arc's ends into the land.
 *   The FORM: a dome over its whole breadth, so the mountain has a lit half and a shaded half (the big shapes, read at
 *   any distance). A peak in FACETS, the world's own low-poly: ridges radiating down from its summit, each facet a pair
 *   of planes creased down its middle, lit or shaded whole. A mesa's walls ribbed by SPURS and GULLIES, finer as they
 *   fall.
 *   The MATTER: ROCK where the form is steep or high (a mesa's walls), GRASS where it lies back below (the world's own
 *   ramps, walked by the light); a crisp snow line where the world has snow ramps is not painted yet.
 *   SNOW over a snow line (`snow`), wandering down the gullies, white where the sun finds it and blue in its shade; MIST
 *   lying in its foot (`mist`), thinning up the slope, as a valley holds it.
 *   The LIGHT: the world's sun as it falls on each column of the arc (its own facing), the form turned toward it lit up
 *   its ramp and away from it shaded down; the light a touch warmer, the shade cooler.
 *
 *   readMound(v)                                 a trail's `mound` word, checked (MOUND_DEFAULT where it says nothing)
 *   heroMoundKey(spec) / readHeroMoundKey(key)   the key a mound is drawn by: every word of it in the key
 *   paintHeroMound(spec) → { W, H, rgba, url }   column x across the arc (its angle from a0 to a1), row 0 its top
 *   moundTop(spec) → (u) → metres                its skyline across the arc (u 0..1)
 *   spec: { shape, seed, R, a0, a1, zLo, zTop, H, ppm, grass: [hex…], rock: [hex…], far: [hex…], sun: [x, y, z], snow?
 *         (a share of its height capped in snow, 0 none), mist? (0..1, a valley's mist in its foot), mistColour? hex }
 *
 * Pure: seeded noise only (era/dirt.js), integer-exact; the same spec, the same bytes.
 */
import { vnoise, hash3 } from '../era/dirt.js';
import { encodePngRgba, registerTextureResolver } from '../landscape/surface-textures.js';

const mix = (a, b, t) => a + (b - a) * t;
const smooth = (a, b, v) => { const t = Math.max(0, Math.min(1, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
const hexRgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
const lin = (u) => { const v = u / 255; return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; };
const srgb = (v) => Math.round(255 * (v <= 0.0031308 ? Math.max(0, v) * 12.92 : 1.055 * v ** (1 / 2.4) - 0.055));
const r3 = (v) => Math.round(v * 1000) / 1000;

export const MOUND_SHAPES = Object.freeze(['peak', 'mesa']);
/** The painter's words: pixels a metre; the crag's height (a share of the mound's) and stride (m); the spurs' and the
 *  gullies' strides (shares of its height) and how far a spur fans from the summit's line; the dome's share of the form;
 *  the light (a column's facing, the form's turn toward the sun, the value it moves either way, how far it warms and
 *  cools); where the rock takes over (steepness, height); how much of the far ramp's air it wears (`air`, at its foot
 *  `foot`); how far along its ramps the shade and the light reach (`ramp`, the middle stops: a mound is no glow); a
 *  peak's facets (how many ridges fan down from its summit, how deep each facet's crease stands, how its ridges bend as
 *  they fall, how soft the crease, and how far each facet's own tone strays). */
export const MOUND_PAINT = Object.freeze({ ppm: 5, crag: 0.035, cragStride: 7, spur: 0.42, gully: 0.13, fan: 0.55, dome: 0.75, facing: 0.25, turn: 1.4, value: 0.42, temper: 0.07, rock: Object.freeze({ steep: Object.freeze([1.1, 1.9]), high: Object.freeze([0.58, 0.85]) }), air: 0.32, foot: 0.55, ramp: Object.freeze([0.12, 0.62]), facets: 5, facet: 0.55, bend: 0.18, crease: 0.12, tone: 0.1 });

/** The mound's skyline across its arc (u 0..1), in metres over zLo's land (its own seeded summit and shoulder). */
export function moundTop(s) {
  const S = (s.seed | 0) + 5101, u0 = 0.42 + 0.16 * hash3(1, 0, S), side = hash3(2, 0, S) < 0.5 ? -1 : 1, u1 = u0 + side * (0.2 + 0.08 * hash3(3, 0, S));
  // (its flanks run out into the land at the arc's ends)
  const flank = (u) => smooth(0, 0.2, u) * smooth(1, 0.8, u);
  if (s.shape === 'mesa') {
    const half = 0.24 + 0.06 * hash3(4, 0, S);
    return (u) => { const d = Math.abs(u - u0) / half, wall = 1 - smooth(0.82, 1.08, d), apron = 0.28 * (1 - smooth(1, 1.9, d)); return s.H * flank(u) * Math.max(wall * (0.97 + 0.03 * vnoise(u * 9, 1, S)), apron); };
  }
  const peak = (u, c, h, w) => h * Math.max(0, 1 - Math.abs(u - c) / w) ** 1.35;
  return (u) => s.H * flank(u) * Math.max(peak(u, u0, 1, 0.55), peak(u, u1, 0.66, 0.3), 0.12);
}

/** A trail's `mound`: true (a peak straight ahead), or { shape?, side? (-1..1, across the view ahead), distance? (metres
 *  past the land's far edge), height?, width? (metres) }; false/absent → null. Throws naming the word. */
export const MOUND_DEFAULT = Object.freeze({ shape: 'peak', side: 0, distance: 10, height: 38, width: 120 });
export function readMound(v, at = 'trail.mound') {
  if (v === undefined || v === null || v === false) return null;
  if (v === true) return { ...MOUND_DEFAULT };
  if (typeof v !== 'object' || Array.isArray(v)) throw new Error(`stage: ${at} is true, or { shape?, side?, distance?, height?, width? }: a hero mountain painted at mid distance, the walk's landmark ahead`);
  for (const k of Object.keys(v)) if (!(k in MOUND_DEFAULT)) throw new Error(`stage: ${at}.${k} is not a setting (${Object.keys(MOUND_DEFAULT).join(', ')})`);
  const M = { ...MOUND_DEFAULT, ...v };
  if (!MOUND_SHAPES.includes(M.shape)) throw new Error(`stage: ${at}.shape is ${MOUND_SHAPES.join(' or ')}`);
  for (const [k, lo, hi] of [['side', -1, 1], ['distance', 0, 160], ['height', 12, 90], ['width', 40, 260]]) if (!(typeof M[k] === 'number' && M[k] >= lo && M[k] <= hi)) throw new Error(`stage: ${at}.${k} is ${lo} to ${hi}`);
  return M;
}

export function heroMoundKey(s) {
  return `heromound:${[s.shape, s.seed, r3(s.R), r3(s.a0), r3(s.a1), r3(s.zLo), r3(s.zTop), r3(s.H), r3(s.ppm), s.grass.map((h) => h.slice(1)).join('.'), s.rock.map((h) => h.slice(1)).join('.'), s.far.map((h) => h.slice(1)).join('.'), s.sun.map(r3).join('_'), r3(s.snow ?? 0), r3(s.mist ?? 0), (s.mistColour ?? '#ffffff').slice(1)].join(':')}`;
}
export function readHeroMoundKey(key) {
  if (typeof key !== 'string' || !key.startsWith('heromound:')) return null;
  const p = key.slice('heromound:'.length).split(':');
  if (p.length !== 16 || !MOUND_SHAPES.includes(p[0])) return null;
  const ramp = (q) => q.split('.').map((h) => `#${h}`);
  return { shape: p[0], seed: +p[1], R: +p[2], a0: +p[3], a1: +p[4], zLo: +p[5], zTop: +p[6], H: +p[7], ppm: +p[8], grass: ramp(p[9]), rock: ramp(p[10]), far: ramp(p[11]), sun: p[12].split('_').map(Number), snow: +p[13], mist: +p[14], mistColour: `#${p[15]}` };
}

/** The mound, painted (above). */
export function paintHeroMound(s) {
  const P = MOUND_PAINT, span = Math.abs(s.a1 - s.a0) * s.R, W = Math.max(8, Math.round(span * s.ppm)), H = Math.max(8, Math.round((s.zTop - s.zLo) * s.ppm));
  const S = (s.seed | 0) + 5201, top0 = moundTop(s), u0 = 0.42 + 0.16 * hash3(1, 0, (s.seed | 0) + 5101);
  const ramps = { grass: s.grass.map((h) => hexRgb(h).map(lin)), rock: s.rock.map((h) => hexRgb(h).map(lin)), far: s.far.map((h) => hexRgb(h).map(lin)) }, mistC = hexRgb(s.mistColour ?? '#ffffff').map(lin);
  const at = (R, t) => { const last = R.length - 1, x = Math.max(0, Math.min(last, t * last)), i = Math.min(last - 1, Math.floor(x)), f = x - i; return R[i].map((v, j) => v + (R[i + 1][j] - v) * f); };
  // (the skyline in metres over zLo, cragged)
  const topAt = (u) => { const m = u * span, q = vnoise(m / P.cragStride, 0.5, S + 1); return s.zLo + top0(u) + s.H * P.crag * ((1 - Math.abs(2 * q - 1)) ** 2 + (vnoise(m / (P.cragStride * 0.35), 1.7, S + 3) - 0.5) * 0.6); };
  // the form seen from the play: the dome across its breadth, spurs fanning from the summit's line, gullies between
  // (a PEAK in facets, the world's own low-poly: ridges radiating down from the summit, each facet between two a pair of
  // planes creased along its middle, so the sun lights or shades each facet as a whole)
  const sumX = u0 * span, sumZ = s.zLo + top0(u0), nR = P.facets, ridges = Array.from({ length: nR + 1 }, (_, i) => mix(-Math.PI + 0.18, -0.18, (i + (i && i < nR ? (hash3(i, 9, S) - 0.5) * 0.85 : 0)) / nR));
  // (which facet a point is on, and how far across it: the ridges bending a little as they fall)
  const facetAt = (m, z) => {
    const dx = m - sumX, dz = z - sumZ, r = Math.hypot(dx, dz), ph = Math.atan2(dz, dx) + P.bend * (r / s.H) * Math.sign(dx);
    let i = 0; while (i < nR - 1 && ph > ridges[i + 1]) i++;
    return { i, r, t: Math.max(0, Math.min(1, (ph - ridges[i]) / (ridges[i + 1] - ridges[i]))) };
  };
  const facets = (m, z) => { const F = facetAt(m, z), c = 2 * F.t - 1; return F.r * P.facet * (0.6 + 0.4 * hash3(F.i, 7, S)) * Math.sqrt(c * c + P.crease); };
  const form = (m, z) => {
    if (s.shape === 'peak') { const u = m / span, below = Math.max(0, topAt(u) - z); return P.dome * s.H * Math.sqrt(Math.max(0, 1 - ((u - u0) / 0.62) ** 2)) + facets(m, z) + s.H * 0.012 * vnoise(m / 3, z / 3, S + 41) + Math.sqrt(below) * 0.4; }
    const u = m / span, top = topAt(u), below = Math.max(0, top - z), fall = below / Math.max(1, top - s.zLo);
    const dome = P.dome * s.H * Math.sqrt(Math.max(0, 1 - ((u - u0) / 0.62) ** 2));
    const fanned = m + (u - u0) * P.fan * below * 1.6, w = 0.18 * s.H * (vnoise(m / (s.H * 1.2), z / (s.H * 0.6), S + 21) - 0.5) * 2;
    const spur = (1 - Math.abs(2 * vnoise((fanned + w) / (s.H * P.spur), 0.5, S + 5) - 1)) ** 1.3;
    const gully = (1 - Math.abs(2 * vnoise((fanned + 1.4 * w) / (s.H * P.gully), 2.5, S + 7) - 1)) ** 2;
    return dome + Math.sqrt(below) * 1.2 + s.H * (0.14 * spur * Math.min(1, 0.25 + 1.6 * fall) + 0.04 * gully * smooth(0.25, 0.8, fall));
  };
  const rgba = new Uint8Array(W * H * 4);
  for (let x = 0; x < W; x++) {
    const u = (x + 0.5) / W, m = u * span, top = topAt(u), a = mix(s.a0, s.a1, u);
    const t = [-Math.sin(a), Math.cos(a), 0], v = [-Math.cos(a), -Math.sin(a), 0], sun = [s.sun[0] * t[0] + s.sun[1] * t[1], s.sun[2], s.sun[0] * v[0] + s.sun[1] * v[1]], dir = s.a1 > s.a0 ? 1 : -1;
    for (let y = 0; y < H; y++) {
      const z = s.zTop - ((y + 0.5) / H) * (s.zTop - s.zLo), i = (y * W + x) * 4;
      if (z > top) continue;
      const e = 0.5, hx = dir * (form(m + e, z) - form(m - e, z)) / (2 * e), hz = (form(m, z + e) - form(m, z - e)) / (2 * e);
      const nl = Math.hypot(hx, hz, 1), N = [-hx / nl, -hz / nl, 1 / nl], steep = Math.hypot(hx, hz);
      const lit = Math.max(0, Math.min(1, 0.5 + P.facing * sun[2] + P.turn * (N[0] * sun[0] + N[1] * sun[1] + N[2] * sun[2] - sun[2])));
      // (rock where steep or high, grass where the form lies back below; walked up its ramp by the light)
      const h = (z - s.zLo) / Math.max(1, s.H), rocky = Math.max(smooth(P.rock.steep[0], P.rock.steep[1], steep), smooth(P.rock.high[0], P.rock.high[1], h)) * (0.85 + 0.3 * vnoise(m / 9, z / 7, S + 31));
      const g = (lit - 0.5) * 2, k = mix(P.ramp[0], P.ramp[1], 0.5 + 0.5 * g), cg = at(ramps.grass, k), cr = at(ramps.rock, k), q = Math.min(1, Math.max(0, rocky));
      // (a peak's facet its own painterly tone, a little lighter or darker than its neighbours)
      const val = (1 + g * P.value * 0.5) * (s.shape === 'peak' && z < top ? 1 + P.tone * (hash3(facetAt(m, z).i, 3, S) - 0.5) * 2 : 1);
      let c = cg.map((w0, j) => (w0 * (1 - q) + cr[j] * q) * val * (1 + P.temper * g * [1, 0.2, -1][j]));
      // (SNOW over its snow line (`snow`, a share of its height; a peak's), the line wandering down the gullies and up the
      // spurs: white where the sun finds it, the sky's blue in its shade)
      if (s.snow > 0) {
        const line = s.zLo + s.H * (1 - s.snow) + s.H * 0.08 * (vnoise(m / 11, 0.5, S + 51) - 0.5) * 2 - 6 * (form(m, z) - form(m, z + 3)) / 3;
        const w = smooth(line - 1.2, line + 1.2, z);
        if (w > 0) { const snowLit = [1, 0.985, 0.95].map((v) => v * (0.82 + 0.18 * lit)), snowShade = at(ramps.far, 0.75).map((v) => v * 0.95), sc = snowShade.map((v, j) => mix(v, snowLit[j], smooth(0.35, 0.65, lit))); c = c.map((w0, j) => mix(w0, sc[j], w)); }
      }
      // (seen through the air at its distance, its foot more: the far ramp's nearest stop)
      const air = P.air + (P.foot - P.air) * (1 - smooth(s.zLo, s.zLo + 0.45 * s.H, z)), fa = at(ramps.far, 0.35);
      c = c.map((w0, j) => Math.min(1, mix(w0, fa[j], air)));
      // (MIST, `mist`: a valley's lying in its foot, the light's own colour, thinning up the slope)
      if (s.mist > 0) { const mw = s.mist * (1 - smooth(s.zLo + 4, s.zLo + 4 + 0.35 * s.H, z + 3 * (vnoise(m / 23, 3.5, S + 61) - 0.5))); if (mw > 0) c = c.map((w0, j) => mix(w0, mistC[j], mw)); }
      for (let j = 0; j < 3; j++) rgba[i + j] = srgb(c[j]);
      rgba[i + 3] = 255;
    }
    // (the sky over the column takes the colour at its skyline, so the cut's edge never filters to black)
    let y0 = 0; while (y0 < H && rgba[(y0 * W + x) * 4 + 3] === 0) y0++;
    if (y0 < H) for (let y = 0; y < y0; y++) for (let j = 0; j < 3; j++) rgba[(y * W + x) * 4 + j] = rgba[(y0 * W + x) * 4 + j];
  }
  return { W, H, rgba, url: `data:image/png;base64,${encodePngRgba(Buffer.from(rgba), W, H).toString('base64')}` };
}

const URLS = new Map();
/** The mound a key names, as a data URL (memoized), or null. */
export function heroMoundTexture(key) {
  if (URLS.has(key)) return URLS.get(key);
  const s = readHeroMoundKey(key), url = s ? paintHeroMound(s).url : null;
  URLS.set(key, url);
  return url;
}
registerTextureResolver('heromound:', heroMoundTexture);
