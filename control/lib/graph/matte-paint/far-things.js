/**
 * FAR THINGS, PAINTED — what a backdrop (matte-paint/backdrop.js) stands besides its mountains and its wood, each a
 * sixth-gen matte painting hung on a card arc as they are: its world's colours, its sun, painted in code to a PNG its
 * key alone describes.
 *
 *   LANDMARK   the walk's destination on the horizon, in the world's stone and its roofs' red (`kind`):
 *              keep   a curtain wall, a great tower and a lesser one, conical roofs, smoke rising from the keep
 *              tower  one tall tower on a knoll, a lit window near its top
 *              ruin   broken columns and an arch fallen half away, on a knoll
 *              each block lit on the side the sun falls on and shaded on the other, its windows dark slits; a grassed
 *              knoll under it; hazed toward the far ramp as far things are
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

const mix = (a, b, t) => a + (b - a) * t;
const smooth = (a, b, v) => { const t = Math.max(0, Math.min(1, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
const hexRgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
const lin = (u) => { const v = u / 255; return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; };
const srgb = (v) => Math.round(255 * (v <= 0.0031308 ? Math.max(0, v) * 12.92 : 1.055 * Math.min(1, v) ** (1 / 2.4) - 0.055));
const r3 = (v) => Math.round(v * 1000) / 1000;
const ramp = (hs) => hs.map((h) => hexRgb(h).map(lin));
const at = (R, t) => { const last = R.length - 1, x = Math.max(0, Math.min(last, t * last)), i = Math.min(last - 1, Math.floor(x)), f = x - i; return R[i].map((v, j) => v + (R[i + 1][j] - v) * f); };
const png = (W, H, rgba) => `data:image/png;base64,${encodePngRgba(Buffer.from(rgba), W, H).toString('base64')}`;

export const LANDMARK_KINDS = Object.freeze(['keep', 'tower', 'ruin']);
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
// a cone over it, crenels?, broken? (its top a ragged line), windows? }, and its smoke's foot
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
  } else {
    for (let i = 0; i < 5; i++) { const x = (-0.3 + 0.15 * i) * W, h = (12 + 14 * hash3(i, 2, S)) * k; out.push({ x0: x - 1.2 * k, x1: x + 1.2 * k, y0: knoll, y1: knoll + h, broken: true }); }
    out.push({ x0: -0.32 * W, x1: 0.02 * W, y0: knoll + 20 * k, y1: knoll + 23 * k, broken: true });
  }
  return { blocks: out, knoll };
}

function paintLandmark(s) {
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
      if (y < kn) c = at(grass, 0.35 + 0.25 * Math.sign(x) * lightSide * lit + 0.1 * (y / knoll));
      for (const B of blocks) {
        const w = B.x1 - B.x0, cx = (B.x0 + B.x1) / 2;
        let top = B.y1;
        if (B.crenels && Math.floor((x - B.x0) / B.crenels) % 2 === 1) top -= B.crenels * 0.8;
        if (B.broken) top -= (B.y1 - B.y0) * 0.25 * vnoise((x - B.x0) * 2.2, B.y1, S + 3) + (B.y1 - B.y0) * 0.1 * hash3(Math.floor((x - B.x0) * 3), 4, S);
        const inBody = x >= B.x0 && x <= B.x1 && y >= B.y0 && y <= top, rh = B.roof ? B.roof * (1 - Math.abs(x - cx) / (w * 0.6)) : 0;
        const inRoof = B.roof && Math.abs(x - cx) <= w * 0.6 && y > B.y1 && y <= B.y1 + rh;
        if (!inBody && !inRoof) continue;
        // (its side: the share of its breadth on the side the sun is not, shaded; the sunward face lit)
        const u = (x - B.x0) / w, shaded = lightSide > 0 ? u < P.side : u > 1 - P.side;
        if (inRoof) { c = at(roof, shaded ? 0.25 : 0.55 + 0.2 * lit); continue; }
        c = at(stone, (shaded ? 0.3 : 0.55 + 0.25 * lit) + 0.06 * (vnoise(x * 0.6, y * 0.6, S + 5) - 0.5));
        // (its windows: dark slits on its face, a lamp's lit near a tower's top)
        if (B.windows) for (let w0 = 0; w0 < B.windows; w0++) {
          const wy = B.y0 + (B.y1 - B.y0) * (0.35 + 0.55 * (w0 + 0.5) / B.windows), wx = cx + (shaded ? 0 : 0);
          if (Math.abs(x - wx) < Math.max(0.35, w * 0.07) && Math.abs(y - wy) < Math.max(0.7, (B.y1 - B.y0) * 0.035)) c = B.lamp && w0 === B.windows - 1 ? [1, 0.78, 0.35] : at(stone, 0.05);
        }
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
