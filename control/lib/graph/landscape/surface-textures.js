/**
 * Procedural SURFACE textures for any box-world face — repeating tiles the World renderer
 * (scene-three) draws MULTIPLY-lit (texel * bakedLight) via the `textureLit` face flag, and
 * the CSS-3D path ignores (it keeps painting `fill`). Not road-specific: any face producer
 * (roads, floors, building cladding, furniture, slabs) can opt a face into a surface by
 * setting `texture: '<key>'` + `uv` + `textureLit: true`.
 *
 * Each tile is generated procedurally and encoded to a `data:image/png` URL, so no binary
 * asset is committed and the emitted World stays self-contained (the data URL rides the
 * existing payload.textures → emitThreeWorld TEXTURES[key] path, same as the curtainwall
 * reveal wallpaper). Memoized: each tile is built once per process.
 *
 * Two texture FAMILIES, differing in how UV should be mapped (see SURFACE_TILING):
 *   • 'repeat'  — isotropic grain (asphalt, gravel): randomness hides tile seams, so tile it
 *     SMALL via world-XY UV (roads do `uv = corner.xy / tileScale`).
 *   • 'slab'    — structured/veined (marble): large directional features expose repetition, so
 *     map ONE tile across the whole face (uv 0→1 per slab), not a small repeat.
 *
 * Server-only (node:zlib). scene-css3d is not bundled client-side (sketch-manifest, the one
 * client touchpoint, imports nothing from here). See the multiply-lit-texture spike:
 * lite-template/integration/0620/spike-output/multiply-lit-texture/SPIKE-RESULT.md.
 */
import zlib from 'node:zlib';
import { dressedTile } from '../matte-paint/dressed.js';

// ── minimal dependency-free PNG encoder (truecolour RGB) ──
const CRC_TABLE = (() => {
  const t = new Uint32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    t[n] = c >>> 0;
  }
  return t;
})();
function crc32(buf) {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) c = CRC_TABLE[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}
function chunk(type, data) {
  const len = Buffer.alloc(4); len.writeUInt32BE(data.length, 0);
  const body = Buffer.concat([Buffer.from(type, 'ascii'), data]);
  const crc = Buffer.alloc(4); crc.writeUInt32BE(crc32(body), 0);
  return Buffer.concat([len, body, crc]);
}
// Exported for skin-atlas.js (skin-over-mesh.plan.md phase 2) — the atlas page
// rides the same dependency-free truecolour encoder as the procedural tiles.
export function encodePng(rgb, W, H) {
  const sig = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(W, 0); ihdr.writeUInt32BE(H, 4);
  ihdr[8] = 8; ihdr[9] = 2;   // 8-bit, colour type 2 (RGB)
  const raw = Buffer.alloc(H * (1 + W * 3));
  for (let y = 0; y < H; y++) {
    const o = y * (1 + W * 3);
    raw[o] = 0;                                  // filter: none
    rgb.copy(raw, o + 1, y * W * 3, (y + 1) * W * 3);
  }
  const idat = zlib.deflateSync(raw, { level: 9 });
  return Buffer.concat([sig, chunk('IHDR', ihdr), chunk('IDAT', idat), chunk('IEND', Buffer.alloc(0))]);
}

/** The same encoder for a greyscale tile (colour type 0; with `alpha`, a W·H byte buffer, type 4): a third of the
 *  bytes of the RGB tile it was drawn from (era/tone.js). */
export function encodePngGrey(grey, W, H, alpha = null) {
  const sig = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), ch = alpha ? 2 : 1;
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(W, 0); ihdr.writeUInt32BE(H, 4);
  ihdr[8] = 8; ihdr[9] = alpha ? 4 : 0;
  const raw = Buffer.alloc(H * (1 + W * ch));
  for (let y = 0; y < H; y++) {
    const o = y * (1 + W * ch);
    raw[o] = 0;
    for (let x = 0; x < W; x++) { raw[o + 1 + x * ch] = grey[y * W + x]; if (alpha) raw[o + 2 + x * ch] = alpha[y * W + x]; }
  }
  const idat = zlib.deflateSync(raw, { level: 9 });
  return Buffer.concat([sig, chunk('IHDR', ihdr), chunk('IDAT', idat), chunk('IEND', Buffer.alloc(0))]);
}

/** The same encoder for a tile with alpha (colour type 6, RGBA): a cutout card (era/leaf-cards.js) whose clear texels
 *  the World page alpha-tests away. `rgba` is a Buffer of W·H·4 bytes. */
export function encodePngRgba(rgba, W, H) {
  const sig = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(W, 0); ihdr.writeUInt32BE(H, 4);
  ihdr[8] = 8; ihdr[9] = 6;   // 8-bit, colour type 6 (RGBA)
  const raw = Buffer.alloc(H * (1 + W * 4));
  for (let y = 0; y < H; y++) { const o = y * (1 + W * 4); raw[o] = 0; rgba.copy(raw, o + 1, y * W * 4, (y + 1) * W * 4); }
  const idat = zlib.deflateSync(raw, { level: 9 });
  return Buffer.concat([sig, chunk('IHDR', ihdr), chunk('IDAT', idat), chunk('IEND', Buffer.alloc(0))]);
}

// ── asphalt: charcoal base + dense crushed aggregate, seamless under RepeatWrapping ──
// `floor` lifts the blacks (v → floor + v·(1 − floor/255)): the same grain, sun-bleached and aged
function asphaltPng({ size = 128, seed = 1357, floor = 0 } = {}) {
  const W = size, H = size;
  let s = seed >>> 0;
  const rand = () => { s = (s * 1103515245 + 12345) & 0x7fffffff; return s / 0x7fffffff; };
  const rgb = Buffer.alloc(W * H * 3);
  for (let i = 0; i < W * H; i++) {            // base charcoal with constant fine noise
    const n = (30 + rand() * 24) | 0;
    rgb[i * 3] = n; rgb[i * 3 + 1] = n; rgb[i * 3 + 2] = n;
  }
  const put = (x, y, v) => {                    // modulo writes → tile wraps on both axes
    const xi = ((x % W) + W) % W, yi = ((y % H) + H) % H, o = (yi * W + xi) * 3;
    rgb[o] = v; rgb[o + 1] = v; rgb[o + 2] = v;
  };
  const grains = Math.round(W * H * 1.1);
  for (let i = 0; i < grains; i++) {
    const cx = (rand() * W) | 0, cy = (rand() * H) | 0, r = rand() * 1.2 + 0.4, v = rand();
    let c;
    if (v < 0.55) c = 18 + v * 44;             // dark pits
    else if (v < 0.9) c = 50 + (v - 0.55) * 115;   // mid aggregate
    else c = 100 + (v - 0.9) * 850;            // bright quartz flecks (sparse)
    c = Math.min(210, c) | 0;
    const ri = Math.ceil(r);
    for (let dy = -ri; dy <= ri; dy++) for (let dx = -ri; dx <= ri; dx++) {
      if (dx * dx + dy * dy <= r * r) put(cx + dx, cy + dy, c);
    }
  }
  if (floor) for (let i = 0; i < rgb.length; i++) rgb[i] = Math.round(floor + rgb[i] * (1 - floor / 255));
  return `data:image/png;base64,${encodePng(rgb, W, H).toString('base64')}`;
}

// ── tileable value noise (periodic → seamless under RepeatWrapping) ──
// Lattice wraps at `period` cells so the tile edges match. fBm sums octaves whose periods
// double (period, 2·period, …) — all divide the tile, so the sum stays seamless.
function makeNoise(seed) {
  const S = seed >>> 0;
  const hash = (ix, iy, p) => {
    let h = (Math.imul(ix, 374761393) + Math.imul(iy, 668265263) + Math.imul(p, 2147483647) + S) >>> 0;
    h = Math.imul(h ^ (h >>> 13), 1274126177) >>> 0;
    return ((h ^ (h >>> 16)) >>> 0) / 4294967295;
  };
  const smooth = (t) => t * t * (3 - 2 * t);
  const wrap = (a, p) => ((a % p) + p) % p;
  const vnoise = (x, y, p) => {                // x,y in [0,1); p lattice cells across the tile
    const fx = x * p, fy = y * p, ix = Math.floor(fx), iy = Math.floor(fy);
    const tx = smooth(fx - ix), ty = smooth(fy - iy);
    const x0 = wrap(ix, p), x1 = wrap(ix + 1, p), y0 = wrap(iy, p), y1 = wrap(iy + 1, p);
    const a = hash(x0, y0, p), b = hash(x1, y0, p), c = hash(x0, y1, p), d = hash(x1, y1, p);
    return (a * (1 - tx) + b * tx) * (1 - ty) + (c * (1 - tx) + d * tx) * ty;
  };
  const fbm = (x, y, base, octaves) => {
    let sum = 0, amp = 0.5, p = base, norm = 0;
    for (let o = 0; o < octaves; o++) { sum += amp * vnoise(x, y, p); norm += amp; amp *= 0.5; p *= 2; }
    return sum / norm;
  };
  // ANISOTROPIC: separate lattice periods per axis (px, py both integers → still seamless).
  // Wood grain needs fine detail ACROSS the grain (high px) stretched ALONG it (low py).
  const vnoiseA = (x, y, px, py) => {
    const fx = x * px, fy = y * py, ix = Math.floor(fx), iy = Math.floor(fy);
    const tx = smooth(fx - ix), ty = smooth(fy - iy), pp = px + py;
    const x0 = wrap(ix, px), x1 = wrap(ix + 1, px), y0 = wrap(iy, py), y1 = wrap(iy + 1, py);
    const a = hash(x0, y0, pp), b = hash(x1, y0, pp), c = hash(x0, y1, pp), d = hash(x1, y1, pp);
    return (a * (1 - tx) + b * tx) * (1 - ty) + (c * (1 - tx) + d * tx) * ty;
  };
  const fbmA = (x, y, bpx, bpy, octaves) => {
    let sum = 0, amp = 0.5, px = bpx, py = bpy, norm = 0;
    for (let o = 0; o < octaves; o++) { sum += amp * vnoiseA(x, y, px, py); norm += amp; amp *= 0.5; px *= 2; py *= 2; }
    return sum / norm;
  };
  return { fbm, fbmA };
}

// ── marble: domain-warped ridged veins over a base, with subtle mottle ──
// cfg.base/vein/vein2 are [r,g,b] 0..255. Veins = ridged sine of a warped coordinate (thin
// bright seams); a second finer crossing set + low-freq mottle break the regularity.
function marblePng(cfg, { size = 256, seed = 99 } = {}) {
  const W = size, H = size, n = makeNoise(seed), rgb = Buffer.alloc(W * H * 3);
  const period = cfg.period ?? 3;
  const mix = (a, b, t) => a + (b - a) * t;
  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      const u = x / W, v = y / H;
      const warp = n.fbm(u, v, period, 5);
      const warp2 = n.fbm(u + 0.37, v + 0.61, period, 5);
      const t1 = (u * cfg.dirX + v * cfg.dirY) * cfg.freq + warp * cfg.warp;
      let vein = Math.pow(1 - Math.abs(Math.sin(t1 * Math.PI)), cfg.sharp);
      const t2 = (u * cfg.dirY - v * cfg.dirX) * cfg.freq * 2.3 + warp2 * cfg.warp * 0.7;
      const vein2 = Math.pow(1 - Math.abs(Math.sin(t2 * Math.PI)), cfg.sharp * 1.7) * (cfg.secondary ?? 0.4);
      const mott = (warp - 0.5) * (cfg.mottle ?? 12);
      const o = (y * W + x) * 3;
      const k1 = Math.min(1, vein), k2 = Math.min(1, vein2);
      for (let ch = 0; ch < 3; ch++) {
        let c = cfg.base[ch] + mott;             // mottled base
        c = mix(c, cfg.vein[ch], k1);            // primary veins
        c = mix(c, (cfg.vein2 || cfg.vein)[ch], k2);   // secondary veins
        rgb[o + ch] = Math.max(0, Math.min(255, c)) | 0;
      }
    }
  }
  return `data:image/png;base64,${encodePng(rgb, W, H).toString('base64')}`;
}

const MARBLE = {
  'marble-carrara': { base: [231, 232, 230], vein: [150, 160, 172], vein2: [196, 201, 207], freq: 3.2, warp: 1.0, sharp: 6, secondary: 0.45, mottle: 12, dirX: 1, dirY: 0.32, period: 3, seed: 71 },
  'marble-calacatta': { base: [243, 238, 229], vein: [176, 142, 78], vein2: [150, 156, 162], freq: 2.5, warp: 1.15, sharp: 5, secondary: 0.5, mottle: 14, dirX: 1, dirY: 0.5, period: 3, seed: 12 },
  'marble-verde': { base: [29, 56, 46], vein: [205, 226, 213], vein2: [120, 168, 142], freq: 4.0, warp: 1.25, sharp: 7, secondary: 0.5, mottle: 10, dirX: 0.85, dirY: 1, period: 4, seed: 33 },
  'marble-nero': { base: [22, 21, 19], vein: [232, 229, 221], vein2: [120, 118, 110], freq: 2.7, warp: 1.0, sharp: 5, secondary: 0.4, mottle: 8, dirX: 1, dirY: 0.7, period: 3, seed: 54 },
};

// ── wood: earlywood↔latewood cathedral RINGS across the grain + fine streaks ALONG it ──
// Grain runs along +v. Rings = ridged sine of (u·ringFreq + warp + arc(v)); the arc gives the
// cathedral figure. Streaks use anisotropic noise (high px across grain, low py along it).
// ringFreq + streakFreq must be INTEGERS so the tile stays seamless under RepeatWrapping.
function woodPng(cfg, { size = 256, seed = 7 } = {}) {
  const W = size, H = size, n = makeNoise(seed), rgb = Buffer.alloc(W * H * 3);
  const P = cfg.period ?? 3, mix = (a, b, t) => a + (b - a) * t;
  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      const u = x / W, v = y / H;
      const warp = n.fbm(u, v, P, 5);
      const g = u * cfg.ringFreq + warp * cfg.ringWarp + Math.sin(v * Math.PI * 2) * cfg.cathedral;
      const ring = Math.pow(Math.abs(Math.sin(g * Math.PI)), cfg.ringSharp);
      const streak = n.fbmA(u, v, cfg.streakFreq, Math.max(1, Math.round(cfg.streakFreq * 0.1)), 4);
      const mott = (warp - 0.5) * (cfg.mottle ?? 6);
      const o = (y * W + x) * 3;
      for (let ch = 0; ch < 3; ch++) {
        let c = mix(cfg.early[ch], cfg.late[ch], ring);   // earlywood → latewood bands
        c *= 1 - (streak - 0.5) * cfg.streakAmt;           // fine grain streaks
        c += mott;
        rgb[o + ch] = Math.max(0, Math.min(255, c)) | 0;
      }
    }
  }
  return `data:image/png;base64,${encodePng(rgb, W, H).toString('base64')}`;
}

// ── asphalt 3-tab shingle: horizontal courses, half-offset tabs, butt-edge shadow ──
// N. American "staple-gun" roof. Tiled SMALL (repeat family): `rows` courses stacked up the
// tile, each course split into `tabs` shingles by thin vertical keyways. Alternate courses
// shift half a tab (running-bond) — a 2-course vertical period, so the tile stays seamless
// (rows even). A darker band along each course's BUTT edge reads as the overlap shadow line.
// Grain = per-texel granular noise over a per-tab tint jitter (weathering). cfg.base/butt/key
// are [r,g,b]; `rows`,`tabs` integers.
function shinglePng(cfg, { size = 256, seed = 41 } = {}) {
  const W = size, H = size, rgb = Buffer.alloc(W * H * 3);
  let s = (seed >>> 0) || 1;
  const rand = () => { s = (s * 1103515245 + 12345) & 0x7fffffff; return s / 0x7fffffff; };
  const rows = cfg.rows ?? 8, tabs = cfg.tabs ?? 6;
  const courseH = H / rows, tabW = W / tabs;
  // per-(course,tab) weathering tint jitter, precomputed so a tab is internally consistent
  const jitter = [];
  for (let r = 0; r < rows; r++) { jitter[r] = []; for (let t = 0; t < tabs + 1; t++) jitter[r][t] = (rand() - 0.5) * 2 * (cfg.weather ?? 26); }
  const mix = (a, b, t) => a + (b - a) * t;
  for (let y = 0; y < H; y++) {
    const row = Math.min(rows - 1, (y / courseH) | 0);
    const fy = y / courseH - row;                       // 0 (butt/bottom) .. 1 (top, overlapped)
    const offset = (row % 2) * 0.5;                     // running-bond half-tab shift
    for (let x = 0; x < W; x++) {
      const xs = x / tabW + offset;
      const tab = ((xs | 0) % tabs + tabs) % tabs;
      const fx = xs - Math.floor(xs);                   // 0..1 within a tab
      const jit = jitter[row][tab];
      const o = (y * W + x) * 3;
      // butt-edge shadow: a dark band low in the course (where the course above laps over).
      const butt = fy < (cfg.shadowBand ?? 0.16) ? 1 - fy / (cfg.shadowBand ?? 0.16) : 0;
      // keyway: thin dark vertical slot between tabs.
      const key = (fx < (cfg.keyway ?? 0.05) || fx > 1 - (cfg.keyway ?? 0.05)) ? 1 : 0;
      const grain = (rand() - 0.5) * (cfg.grain ?? 22);
      for (let ch = 0; ch < 3; ch++) {
        let c = cfg.base[ch] + jit + grain;
        c = mix(c, cfg.butt[ch], butt * 0.85);          // overlap shadow line
        c = mix(c, cfg.key[ch], key);                   // keyway slot
        rgb[o + ch] = Math.max(0, Math.min(255, c)) | 0;
      }
    }
  }
  return `data:image/png;base64,${encodePng(rgb, W, H).toString('base64')}`;
}

const SHINGLE = {
  'shingle-weathered': { base: [86, 90, 92], butt: [44, 47, 50], key: [30, 32, 34], rows: 8, tabs: 6, weather: 24, grain: 20, shadowBand: 0.18, keyway: 0.045, seed: 41 },
  'shingle-brown':     { base: [96, 78, 58], butt: [52, 41, 30], key: [34, 27, 20], rows: 8, tabs: 6, weather: 26, grain: 22, shadowBand: 0.18, keyway: 0.045, seed: 77 },
  'shingle-green':     { base: [68, 82, 66], butt: [36, 46, 36], key: [26, 33, 26], rows: 8, tabs: 6, weather: 22, grain: 20, shadowBand: 0.18, keyway: 0.045, seed: 53 },
};

// ── clay barrel / pantile: vertical barrels (down-slope) + course overlap shadows ──
// Asian / Central-American terracotta. Barrels run along +v (down the slope when UV's v is the
// slope axis): a sinusoidal crown→valley shade across u gives the rounded ridges; `barrels`
// integer → seamless in u. Across v, every course laps the one below — a periodic dark overlap
// line (`courses` integer → seamless in v) plus a slight per-course hue drift (kiln variation).
// cfg.crown/valley/shadow are [r,g,b]; `barrels`,`courses` integers.
function clayTilePng(cfg, { size = 256, seed = 19 } = {}) {
  const W = size, H = size, n = makeNoise(seed), rgb = Buffer.alloc(W * H * 3);
  const barrels = cfg.barrels ?? 6, courses = cfg.courses ?? 5;
  const mix = (a, b, t) => a + (b - a) * t;
  for (let y = 0; y < H; y++) {
    const v = y / H;
    const cf = v * courses, course = cf | 0, fc = cf - course;   // 0 (top, overlapped) .. 1 (butt)
    for (let x = 0; x < W; x++) {
      const u = x / W;
      const bf = u * barrels, fb = bf - Math.floor(bf);          // 0..1 across one barrel
      // rounded barrel: cosine crown (bright at center, dark in the valley between barrels)
      const round = Math.cos((fb - 0.5) * Math.PI);              // 1 crown .. ~0 valley
      const valley = Math.pow(1 - round, 1.6);                   // dark seam between barrels
      // course overlap shadow: dark band where this course's head is lapped by the one above
      const lap = fc < (cfg.lapBand ?? 0.2) ? 1 - fc / (cfg.lapBand ?? 0.2) : 0;
      const kiln = (n.fbm(u, v, 3, 4) - 0.5) * (cfg.kiln ?? 22);
      const o = (y * W + x) * 3;
      for (let ch = 0; ch < 3; ch++) {
        let c = mix(cfg.valley[ch], cfg.crown[ch], round) + kiln;  // barrel cross-shade
        c = mix(c, cfg.valley[ch], valley * 0.5);                  // deepen the seam
        c = mix(c, cfg.shadow[ch], lap * 0.8);                     // course overlap shadow
        rgb[o + ch] = Math.max(0, Math.min(255, c)) | 0;
      }
    }
  }
  return `data:image/png;base64,${encodePng(rgb, W, H).toString('base64')}`;
}

const CLAY = {
  'clay-terracotta': { crown: [196, 104, 64], valley: [120, 56, 38], shadow: [78, 36, 26], barrels: 6, courses: 5, kiln: 24, lapBand: 0.22, seed: 19 },
  'clay-sand':       { crown: [206, 158, 108], valley: [138, 98, 64], shadow: [96, 66, 44], barrels: 6, courses: 5, kiln: 22, lapBand: 0.22, seed: 63 },
  'clay-slate':      { crown: [110, 116, 120], valley: [62, 68, 74], shadow: [40, 44, 50], barrels: 6, courses: 5, kiln: 18, lapBand: 0.22, seed: 88 },
};

const WOOD = {
  'wood-oak': { early: [183, 143, 96], late: [138, 99, 60], ringFreq: 6, ringWarp: 0.5, ringSharp: 0.7, cathedral: 0.55, streakFreq: 48, streakAmt: 0.16, mottle: 8, period: 3, seed: 21 },
  'wood-walnut': { early: [104, 74, 52], late: [58, 39, 27], ringFreq: 5, ringWarp: 0.55, ringSharp: 0.7, cathedral: 0.6, streakFreq: 44, streakAmt: 0.2, mottle: 6, period: 3, seed: 8 },
  'wood-birch': { early: [224, 206, 172], late: [197, 174, 135], ringFreq: 7, ringWarp: 0.4, ringSharp: 0.8, cathedral: 0.4, streakFreq: 52, streakAmt: 0.12, mottle: 6, period: 3, seed: 14 },
  'wood-cherry': { early: [157, 92, 63], late: [115, 59, 41], ringFreq: 6, ringWarp: 0.5, ringSharp: 0.7, cathedral: 0.5, streakFreq: 46, streakAmt: 0.16, mottle: 7, period: 3, seed: 30 },
};

// ── grass: OMNIDIRECTIONAL blade mat (flat, isotropic → 'repeat' family) ──
// A patchy green base (fbm clumps of dark↔mid) overlaid with thousands of tiny blade STROKES
// at random orientations and shades (dark/mid/light green, sparse near-black for the soil gaps
// between blades, optional dry tips). No direction → reads the same from any rotation, and the
// modulo-wrapped strokes keep the small tile seamless under RepeatWrapping. cfg colours [r,g,b].
function grassPng(cfg, { size = 128, seed = 5 } = {}) {
  const W = size, H = size, n = makeNoise(seed), rgb = Buffer.alloc(W * H * 3);
  let s = (seed >>> 0) || 1;
  const rand = () => { s = (s * 1103515245 + 12345) & 0x7fffffff; return s / 0x7fffffff; };
  const lerp = (a, b, t) => a + (b - a) * t;
  // patchy base: large clumps (lighter/darker turf) so it isn't a flat green field
  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      const t = Math.min(1, Math.max(0, n.fbm(x / W, y / H, 4, 4) * 0.85 + n.fbm(x / W + 0.3, y / H + 0.7, 8, 3) * 0.35));
      const o = (y * W + x) * 3;
      for (let ch = 0; ch < 3; ch++) rgb[o + ch] = lerp(cfg.dark[ch], cfg.mid[ch], t) | 0;
    }
  }
  const put = (x, y, col) => { const xi = ((x % W) + W) % W, yi = ((y % H) + H) % H, o = (yi * W + xi) * 3; rgb[o] = col[0]; rgb[o + 1] = col[1]; rgb[o + 2] = col[2]; };
  const blades = Math.round(W * H * 1.15);
  for (let i = 0; i < blades; i++) {
    const cx = rand() * W, cy = rand() * H, ang = rand() * Math.PI * 2, len = 1.3 + rand() * 3.2;
    const v = rand();
    let col;
    if (v < 0.10) col = cfg.black;                              // soil gap / deep shadow
    else if (v < 0.48) col = cfg.mid;
    else if (v < 0.84) col = cfg.light;
    else if (v < 0.84 + (cfg.dryMix ?? 0.05)) col = cfg.dry;    // dry/yellowed tip
    else col = cfg.dark;
    const dx = Math.cos(ang), dy = Math.sin(ang), steps = Math.ceil(len);
    for (let t = 0; t <= steps; t++) put(Math.round(cx + dx * t), Math.round(cy + dy * t), col);
  }
  return `data:image/png;base64,${encodePng(rgb, W, H).toString('base64')}`;
}

const GRASS = {
  'grass-lawn':   { dark: [26, 50, 20], mid: [50, 88, 34], light: [104, 150, 60], dry: [132, 150, 66], black: [10, 16, 7], dryMix: 0.06, seed: 91 },
  'grass-dry':    { dark: [62, 68, 32], mid: [98, 102, 48], light: [150, 150, 80], dry: [172, 160, 92], black: [26, 28, 14], dryMix: 0.42, seed: 24 },
  'grass-meadow': { dark: [30, 58, 24], mid: [58, 96, 40], light: [120, 162, 72], dry: [158, 156, 84], black: [12, 18, 9], dryMix: 0.18, seed: 47 },
};

// ── brick: running-bond courses with mortar joints (head + bed) + per-brick value jitter ──
// Authored NEUTRAL (light field, mid joints) so a face's `fill` tint colours it under multiply-
// light — one pattern serves red/buff/grey brick by the wall's tint. cfg.brick/mortar [r,g,b].
function brickPng(cfg, { size = 256, seed = 11 } = {}) {
  const W = size, H = size, rgb = Buffer.alloc(W * H * 3);
  let s = (seed >>> 0) || 1; const rand = () => { s = (s * 1103515245 + 12345) & 0x7fffffff; return s / 0x7fffffff; };
  const rows = cfg.rows ?? 8, cols = cfg.cols ?? 4, mt = cfg.mortarThick ?? 0.11;
  const courseH = H / rows, brickW = W / cols;
  const jit = []; for (let r = 0; r < rows; r++) { jit[r] = []; for (let c = 0; c < cols + 1; c++) jit[r][c] = (rand() - 0.5) * 2 * (cfg.vary ?? 14); }
  for (let y = 0; y < H; y++) {
    const rf = y / courseH, row = rf | 0, fy = rf - row, offset = (row % 2) * 0.5;   // running bond half-brick shift
    for (let x = 0; x < W; x++) {
      const xf = x / brickW + offset, col = ((xf | 0) % cols + cols) % cols, fx = xf - Math.floor(xf);
      const mortar = fy < mt || fx < mt * 0.5 || fx > 1 - mt * 0.5;                  // bed joint + head joints
      const grain = (rand() - 0.5) * (cfg.grain ?? 9), o = (y * W + x) * 3;
      for (let ch = 0; ch < 3; ch++) rgb[o + ch] = Math.max(0, Math.min(255, (mortar ? cfg.mortar[ch] : cfg.brick[ch] + jit[row][col] + grain))) | 0;
    }
  }
  return `data:image/png;base64,${encodePng(rgb, W, H).toString('base64')}`;
}

// ── ceramic TILE: a grid of glossy tiles with grout joints, a soft bevel, per-tile tone
// variation and a top-down sheen (subway-station cladding). 'repeat' family — tile small. ──
function tilePng(cfg, { size = 256, seed = 41 } = {}) {
  const W = size, H = size, rgb = Buffer.alloc(W * H * 3);
  let s = (seed >>> 0) || 1; const rand = () => { s = (s * 1103515245 + 12345) & 0x7fffffff; return s / 0x7fffffff; };
  const rows = cfg.rows ?? 6, cols = cfg.cols ?? 6, gw = cfg.groutW ?? 0.06, bevel = cfg.bevel ?? 0.16, bond = cfg.bond ?? 0;
  const tileH = H / rows, tileW = W / cols;
  const jit = []; for (let r = 0; r < rows; r++) { jit[r] = []; for (let c = 0; c < cols; c++) jit[r][c] = (rand() - 0.5) * 2 * (cfg.vary ?? 7); }
  for (let y = 0; y < H; y++) {
    const rf = y / tileH, row = rf | 0, fy = rf - row, off = bond ? (row % 2) * bond : 0;   // running-bond half-tile offset
    for (let x = 0; x < W; x++) {
      const cf = x / tileW + off, col = (((cf | 0) % cols) + cols) % cols, fx = cf - Math.floor(cf), o = (y * W + x) * 3;
      if (fx < gw || fx > 1 - gw || fy < gw || fy > 1 - gw) { for (let ch = 0; ch < 3; ch++) rgb[o + ch] = cfg.groutCol[ch]; continue; }
      const ex = Math.min(fx - gw, 1 - gw - fx) / bevel, ey = Math.min(fy - gw, 1 - gw - fy) / bevel;
      const bev = 0.84 + 0.16 * Math.min(1, Math.min(ex, ey));   // edge darker, centre full
      const gloss = 1.06 - fy * 0.14;                            // top sheen → bottom dimmer
      for (let ch = 0; ch < 3; ch++) rgb[o + ch] = Math.max(0, Math.min(255, (cfg.tile[ch] + jit[row][col]) * bev * gloss)) | 0;
    }
  }
  return `data:image/png;base64,${encodePng(rgb, W, H).toString('base64')}`;
}

// neutral, tint-driven ceramic tiles (the wall/column `fill` supplies the colour cast).
const TILE = {
  'tile-white': { tile: [236, 238, 238], groutCol: [120, 124, 128], rows: 6, cols: 6, groutW: 0.055, bevel: 0.18, vary: 5, seed: 41 },
  'tile-cream': { tile: [228, 219, 201], groutCol: [150, 139, 122], rows: 6, cols: 6, groutW: 0.06, bevel: 0.18, vary: 7, seed: 42 },
  // classic running-bond rectangular "subway tile" (wide tiles, offset courses) — a different
  // pattern from the square pillar tiles above.
  'tile-subway': { tile: [225, 223, 215], groutCol: [138, 133, 122], rows: 5, cols: 3, groutW: 0.05, bevel: 0.22, vary: 5, bond: 0.5, seed: 44 },
};

// ── clapboard / lap siding: horizontal boards, each with a shadow lip at its lower lap edge ──
function clapboardPng(cfg, { size = 256, seed = 7 } = {}) {
  const W = size, H = size, rgb = Buffer.alloc(W * H * 3);
  let s = (seed >>> 0) || 1; const rand = () => { s = (s * 1103515245 + 12345) & 0x7fffffff; return s / 0x7fffffff; };
  const boards = cfg.boards ?? 7, boardH = H / boards, lapBand = cfg.lapBand ?? 0.14;
  const jit = []; for (let b = 0; b < boards + 1; b++) jit[b] = (rand() - 0.5) * 2 * (cfg.vary ?? 8);
  const mix = (a, b, t) => a + (b - a) * t;
  for (let y = 0; y < H; y++) {
    const bf = y / boardH, b = bf | 0, fy = bf - b;                                  // 0 board top .. 1 lap edge
    const shade = 1 - fy * 0.18, lap = fy > 1 - lapBand ? (fy - (1 - lapBand)) / lapBand : 0;
    for (let x = 0; x < W; x++) {
      const grain = (rand() - 0.5) * (cfg.grain ?? 5), o = (y * W + x) * 3;
      for (let ch = 0; ch < 3; ch++) { let c = cfg.board[ch] * shade + jit[b] + grain; c = mix(c, cfg.shadow[ch], lap * 0.75); rgb[o + ch] = Math.max(0, Math.min(255, c)) | 0; }
    }
  }
  return `data:image/png;base64,${encodePng(rgb, W, H).toString('base64')}`;
}

// ── stucco / plaster: fine isotropic mottle, very low contrast ──
function stuccoPng(cfg, { size = 128, seed = 3 } = {}) {
  const W = size, H = size, n = makeNoise(seed), rgb = Buffer.alloc(W * H * 3);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const t = n.fbm(x / W, y / H, 6, 4), o = (y * W + x) * 3;
    for (let ch = 0; ch < 3; ch++) rgb[o + ch] = Math.max(0, Math.min(255, cfg.base[ch] + (t - 0.5) * (cfg.vary ?? 18))) | 0;
  }
  return `data:image/png;base64,${encodePng(rgb, W, H).toString('base64')}`;
}

// neutral, tint-driven facade textures (one per family; the wall's `fill` supplies the colour).
const MASONRY = {
  brick:     { brick: [210, 204, 196], mortar: [166, 160, 150], rows: 8, cols: 4, mortarThick: 0.12, vary: 14, grain: 9, seed: 11 },
  clapboard: { board: [216, 212, 204], shadow: [150, 146, 138], boards: 7, lapBand: 0.16, vary: 8, grain: 5, seed: 7 },
  stucco:    { base: [212, 206, 196], vary: 16, seed: 3 },
};

// ── rock / cave wall: fbm mottle + a ridged crack network, authored LUMINANCE-led
// (a near-neutral rock value modulated to mid-grey) so it multiplies cleanly over a
// face's lit rock `fill` — the pattern is in value, the colour comes from the fill.
// One flexible generator; the variations are config (cracks, ridging, strata, speckle,
// moss). Seamless: every field is makeNoise fbm, which wraps on the tile. Family is
// 'repeat' (isotropic-ish), so cave faces tile it small via local UV.
function rockPng(cfg, { size = 256, seed = 1 } = {}) {
  const W = size, H = size, n = makeNoise(seed), rgb = Buffer.alloc(W * H * 3);
  const base = cfg.base ?? [178, 172, 162], MID = 178;
  const baseFreq = cfg.baseFreq ?? 5, oct = cfg.octaves ?? 5, amp = cfg.amp ?? 70;
  const ridged = cfg.ridged ?? 0, ax = cfg.anisoX ?? 0, ay = cfg.anisoY ?? 0;
  const crackFreq = cfg.crackFreq ?? 7, crackW = cfg.crackWidth ?? 0.05, crackD = cfg.crackDepth ?? 0.55;
  const speckle = cfg.speckle ?? 0, speckleHi = cfg.speckleHi ?? 1.5, speckleLo = cfg.speckleLo ?? 0.55;   // crystalline grains (feldspar/mica)
  const moss = cfg.moss ?? null, mossFreq = cfg.mossFreq ?? 4, mossAmt = cfg.mossAmt ?? 0;
  const bands = cfg.bands ?? 0, bandAmp = cfg.bandAmp ?? 0;       // horizontal sediment/cleavage layers (integer count → seamless)
  let s = (Math.imul(seed, 2654435761) >>> 0) || 1; const rand = () => { s = (s * 1103515245 + 12345) & 0x7fffffff; return s / 0x7fffffff; };
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const u = x / W, v = y / H, o = (y * W + x) * 3;
    let t = ax ? n.fbmA(u, v, ax, ay, oct) : n.fbm(u, v, baseFreq, oct);
    if (ridged) { const r = 1 - Math.abs(2 * t - 1); t = t * (1 - ridged) + r * ridged; }
    let L = MID + (t - 0.5) * amp;                                   // rock value around mid-grey
    if (bands) { const warp = (n.fbm(u, v * 0.5, 3, 3) - 0.5) * 0.1; L += Math.sin((v + warp) * bands * Math.PI * 2) * bandAmp; }   // stacked layers
    const cf = n.fbm(u + 4.2, v + 2.7, crackFreq, 4), cr = 1 - Math.abs(2 * cf - 1);   // ridged crack field → fissure lines
    if (cr > 1 - crackW) L *= (1 - crackD * ((cr - (1 - crackW)) / crackW));           // darken in the fissure
    let col = [base[0] * L / MID, base[1] * L / MID, base[2] * L / MID];
    if (speckle && rand() < speckle) { const g = rand() < 0.5 ? speckleLo : speckleHi; col = col.map((c) => c * g); }   // crystalline grains
    if (moss && mossAmt) { const m = n.fbm(u + 7.7, v + 5.3, mossFreq, 3), mm = Math.max(0, (m - (1 - mossAmt)) / mossAmt); if (mm > 0) col = col.map((c, ch) => c * (1 - mm * 0.8) + moss[ch] * mm * 0.9); }
    rgb[o] = Math.max(0, Math.min(255, col[0])) | 0; rgb[o + 1] = Math.max(0, Math.min(255, col[1])) | 0; rgb[o + 2] = Math.max(0, Math.min(255, col[2])) | 0;
  }
  return `data:image/png;base64,${encodePng(rgb, W, H).toString('base64')}`;
}

const ROCK = {
  'rock-cave':    { base: [176, 168, 156], baseFreq: 5, amp: 64, crackFreq: 7, crackWidth: 0.05, crackDepth: 0.5, seed: 41 },   // baseline cavern rock
  'rock-craggy':  { base: [168, 158, 146], baseFreq: 4, amp: 94, ridged: 0.7, crackFreq: 6, crackWidth: 0.07, crackDepth: 0.66, seed: 17 },   // sharp ridged crags, high contrast
  'rock-strata':  { base: [184, 171, 152], anisoX: 2, anisoY: 20, amp: 30, bands: 7, bandAmp: 40, crackFreq: 12, crackWidth: 0.025, crackDepth: 0.4, seed: 63 },   // sedimentary horizontal layers
  'rock-granite': { base: [172, 170, 168], baseFreq: 6, amp: 40, crackFreq: 9, crackWidth: 0.025, crackDepth: 0.3, speckle: 0.22, seed: 8 },   // speckled granite
  'rock-breccia': { base: [180, 169, 153], baseFreq: 4, amp: 50, crackFreq: 4, crackWidth: 0.13, crackDepth: 0.64, seed: 5 },   // chunky cobble/breccia (wide crack net = stone gaps)
  'rock-mossy':   { base: [150, 150, 138], baseFreq: 5, amp: 58, crackFreq: 7, crackWidth: 0.05, crackDepth: 0.5, moss: [70, 96, 54], mossFreq: 3, mossAmt: 0.5, seed: 29 },   // damp rock with moss
};

// Golden cliff sandstone — strata bands + vertical weather-streaks, low-contrast macro so
// the world-repeat hides. A FAMILY (stone-wall doctrine): one structural DNA, four seeds.
// 'rock-sandstone' is the standalone tile; the -a..d variants exist to be MIXED per
// tile-repeat region (terrain's ground channel rotates them via the family registry) so a
// large cliff face never shows the same patch twice. Bands share phase across seeds, so
// strata read continuous across a variant switch.
const SANDSTONE_DNA = { base: [196, 162, 106], anisoX: 20, anisoY: 5, octaves: 6, amp: 38, bands: 7, bandAmp: 8, crackFreq: 14, crackWidth: 0.025, crackDepth: 0.38 };
const SANDSTONE_SEEDS = [['a', 57], ['b', 131], ['c', 289], ['d', 411]];
const SANDSTONE = {
  'rock-sandstone': { ...SANDSTONE_DNA, seed: 57 },
  ...Object.fromEntries(SANDSTONE_SEEDS.map(([suf, seed]) => [`rock-sandstone-${suf}`, { ...SANDSTONE_DNA, seed }])),
};

// Snowbound crag — cold pale rock with ridged relief and dark fissures where the stone
// shows through the snow. Same family doctrine as sandstone: one DNA, four seeds, mixed
// per tile-repeat region by the terrain ground channel.
const SNOWCRAG_DNA = { base: [198, 205, 214], baseFreq: 4, octaves: 6, amp: 58, ridged: 0.55, crackFreq: 7, crackWidth: 0.045, crackDepth: 0.42 };
const SNOWCRAG_SEEDS = [['a', 23], ['b', 97], ['c', 211], ['d', 349]];
const SNOWCRAG = {
  'rock-snowcrag': { ...SNOWCRAG_DNA, seed: 23 },
  ...Object.fromEntries(SNOWCRAG_SEEDS.map(([suf, seed]) => [`rock-snowcrag-${suf}`, { ...SNOWCRAG_DNA, seed }])),
};

// Dressed stone (slate, granite) — coloured stones for floors / castle interiors. Carry
// their own characteristic COLOUR, so apply over a neutral/light face fill (not the warm
// cave fill) to keep the hue. Same rockPng generator; slate = low-contrast cool cleavage,
// granite = speckled crystal.
// Slate + granite are PALETTE-PARAMETERIZED like stone-wall: one structural DNA per stone
// (cleavage for slate, crystal speckle for granite), and COLOUR (base, + the odd per-tone
// tweak) as a parameter → a stone in many tones from one structure. ROCK_DNA is exported
// and defineRockTile(name, { style, base }) mints custom tones at runtime.
const ROCK_DNA = {
  cave:    { baseFreq: 5, amp: 64, crackFreq: 7, crackWidth: 0.05, crackDepth: 0.5 },
  slate:   { baseFreq: 5, amp: 24, bands: 9, bandAmp: 14, crackFreq: 14, crackWidth: 0.02, crackDepth: 0.45 },
  granite: { baseFreq: 6, amp: 34, speckle: 0.26, speckleHi: 1.7, speckleLo: 0.5, crackFreq: 10, crackWidth: 0.02, crackDepth: 0.28 },
};
const SLATE_TONES = {                                                 // smooth slate, fine cleavage
  'slate':        { base: [138, 148, 160], seed: 71 },               // blue-grey
  'slate-purple': { base: [150, 132, 150], seed: 73 },               // plum
  'slate-green':  { base: [126, 146, 130], seed: 75 },               // sea-green
};
const GRANITE_TONES = {                                               // speckled crystal
  'granite-pink':  { base: [190, 152, 142], seed: 13 },              // warm feldspar
  'granite-grey':  { base: [158, 156, 152], seed: 17 },              // classic salt-and-pepper
  'granite-black': { base: [74, 74, 80], speckleHi: 3.2, speckleLo: 0.6, seed: 22 },   // gabbro: dark w/ bright flecks
};
const SLATE = Object.fromEntries(Object.entries(SLATE_TONES).map(([k, t]) => [k, { ...ROCK_DNA.slate, ...t }]));
const GRANITE = Object.fromEntries(Object.entries(GRANITE_TONES).map(([k, t]) => [k, { ...ROCK_DNA.granite, ...t }]));
// riven (rough split-face) slate is a STRUCTURAL variant, kept standalone (its own DNA).
const SLATE_RIVEN = { 'slate-riven': { base: [128, 130, 126], baseFreq: 4, amp: 50, ridged: 0.4, bands: 6, bandAmp: 22, crackFreq: 8, crackWidth: 0.05, crackDepth: 0.55, seed: 88 } };

// ── stone-brick masonry (castle walls + hallways): running-bond dressed stone with
// recessed mortar joints, per-stone value jitter, fbm grain, and a top-lit/bottom-
// shadowed bevel so each block reads as carved. Designed as a FAMILY (see STONE_WALL):
// every variant shares the SAME course grid + mortar + palette + scale, varying only the
// seed (per-stone values + grain). Mixing variants across a wall therefore keeps courses
// continuous (it reads as one wall) while no patch repeats — harmony without spam.
// BONDS, opt-in (`bond`; absent or 'running' ⇒ the running bond, every byte as before): the stone's cell, in course
// units, for (x, y): { id, px, py, len, hgt, vy } — px along its length, py across it, vy how far down the stone a
// texel sits in the world (the bevel's light comes from above whichever way the stone lies). Every bond tiles.
const BONDS = ['running', 'stack', 'flemish', 'ashlar', 'herringbone', 'basketweave', 'hex', 'rubble'];
function bondCells(bond, W, H, rows, cols, seed) {
  const ih = (a, b, c) => { let h = Math.imul(a | 0, 0x27d4eb2d) ^ Math.imul(b | 0, 0x165667b1) ^ Math.imul(c | 0, 0x1b873593); h = Math.imul(h ^ (h >>> 15), 0x2c1b3c6d); h ^= h >>> 13; return h >>> 0; };
  const wrap = (v, m) => ((v % m) + m) % m;
  if (bond === 'hex' || bond === 'rubble') {
    // CELLS (Voronoi on wrapped points): 'hex' jitters a hexagonal lattice a little, so each stone is a hexagon gone
    // asymmetric; 'rubble' scatters them freely, big and small — shaped field stones piled in the mortar, as an English
    // rubble wall. A texel's stone is its nearest point; its distance to the joint is half the gap to the second
    const N = Math.max(3, rows), u = H / N, pts = [], ru = (k, a) => ih(seed, k, a) / 4294967296;
    if (bond === 'hex') {
      const cols2 = Math.max(2, Math.round(W / (u * 1.1547)));
      for (let r = 0; r < N; r++) for (let c = 0; c < cols2; c++) pts.push([((c + (r % 2) * 0.5) * W) / cols2 + (ru(r * 97 + c, 1) - 0.5) * 0.42 * (W / cols2), (r + 0.5) * u + (ru(r * 97 + c, 2) - 0.5) * 0.42 * u]);
    } else {
      // jittered grid, then thinned and nudged: no two stones alike, none tiny, a few large where a point was dropped
      let a = (seed * 2654435761) >>> 0; const R = () => { a |= 0; a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
      const g = Math.max(3, Math.round(W / (u * 0.9))), gs = W / g;
      for (let r = 0; r < g; r++) for (let c = 0; c < g; c++) { if (R() < 0.18) continue; pts.push([(c + 0.15 + 0.7 * R()) * gs, (r + 0.15 + 0.7 * R()) * gs]); }
    }
    // a coarse bucket grid over the wrapped points, so each texel looks at a few neighbours, not all of them
    const B = Math.max(1, Math.floor(W / (u * 1.5))), cw = W / B, grid = Array.from({ length: B * B }, () => []);
    for (const p of pts) { p[0] = wrap(p[0], W); p[1] = wrap(p[1], H); }
    pts.forEach((p, i) => grid[Math.min(B - 1, Math.floor(p[1] / cw)) * B + Math.min(B - 1, Math.floor(p[0] / cw))].push(i));
    return { unit: u, at(x, y) {
      const X = wrap(x, W), Y = wrap(y, H), bx = Math.floor(X / cw), by = Math.floor(Y / cw);
      let d1 = Infinity, d2 = Infinity, best = 0, bp = null;
      for (let j = -2; j <= 2; j++) for (let i = -2; i <= 2; i++) {
        const gx = wrap(bx + i, B), gy = wrap(by + j, B), ox = Math.floor((bx + i) / B) * W, oy = Math.floor((by + j) / B) * H;
        for (const k of grid[gy * B + gx]) {
          const px = pts[k][0] + ox, py = pts[k][1] + oy, d = Math.hypot(X - px, Y - py);
          if (d < d1) { d2 = d1; d1 = d; best = k; bp = [px, py]; } else if (d < d2) d2 = d;
        }
      }
      // in course units: a cell has no length or height, only its distance to the joint (passed through `edge`)
      const e = (d2 - d1) / 2 / u;
      return { id: ih(best, 11, 0), px: e, py: e, len: 99, hgt: 99, vy: Math.min(1, Math.max(0, (Y - bp[1]) / u + 0.5)), cell: e };
    } };
  }
  if (bond === 'herringbone' || bond === 'basketweave') {
    const N = 4 * Math.max(2, Math.round(rows / 2)), u = W / N;   // square cells, a multiple of four a side
    return { unit: u, at(x, y) {
      const X = wrap(x, W) / u, Y = wrap(y, H) / u, i = X | 0, j = Y | 0, fu = X - i, fv = Y - j;
      if (bond === 'herringbone') {
        const d = wrap(i - j, 4);
        if (d < 2) return { id: ih(i - d, j, 1), px: d + fu, py: fv, len: 2, hgt: 1, vy: fv };
        const top = d === 3 ? j : j - 1;
        return { id: ih(i, top, 2), px: (j - top) + fv, py: fu, len: 2, hgt: 1, vy: ((j - top) + fv) / 2 };
      }
      const I = i >> 1, J = j >> 1, bi = i & 1, bj = j & 1;
      if (((I + J) & 1) === 0) return { id: ih(I, J, 3 + bj), px: bi + fu, py: fv, len: 2, hgt: 1, vy: fv };
      return { id: ih(I, J, 5 + bi), px: bj + fv, py: fu, len: 2, hgt: 1, vy: (bj + fv) / 2 };
    } };
  }
  const ch = H / rows, bwU = W / cols / ch;   // course height in px; a stretcher's length in course units
  let breaks = null;
  if (bond === 'ashlar') {   // coursed ashlar: each course cut at its own random lengths, summing to the tile's width
    breaks = [];
    for (let r = 0; r < rows; r++) {
      const L = []; let t = 0; for (let k = 0; t < W / ch - 1e-9 && k < 64; k++) { const l = (0.55 + 0.9 * (ih(seed, r, k) / 4294967296)) * bwU; L.push(l); t += l; }
      const f = (W / ch) / t; let acc = 0; breaks.push(L.map((l) => (acc += l * f)));
    }
  }
  return { unit: ch, at(x, y) {
    const Y = wrap(y, H) / ch, row = Y | 0, fy = Y - row, X = wrap(x, W) / ch;
    if (bond === 'stack') { const c = Math.floor(X / bwU); return { id: ih(row, c, 7), px: X - c * bwU, py: fy, len: bwU, hgt: 1, vy: fy }; }
    if (bond === 'flemish') {   // stretcher, header, stretcher, header …; each course shifted half a pair
      const pair = bwU * 1.5, xs = wrap(X + (row % 2) * pair / 2, W / ch), k = Math.floor(xs / pair), o = xs - k * pair;
      return o < bwU ? { id: ih(row, k, 8), px: o, py: fy, len: bwU, hgt: 1, vy: fy } : { id: ih(row, k, 9), px: o - bwU, py: fy, len: pair - bwU, hgt: 1, vy: fy };
    }
    const B = breaks[row], xs = wrap(X + (row % 2) * bwU * 0.37, W / ch);
    let k = 0; while (k < B.length - 1 && xs >= B[k]) k++;
    const a = k ? B[k - 1] : 0;
    return { id: ih(row, k, 10), px: xs - a, py: fy, len: B[k] - a, hgt: 1, vy: fy };
  } };
}

/** The bonded stone wall: the running bond's paint (jitter, accents, grain, bevel, wear, radius, shadow) on any bond. */
function bondedBrickPng(cfg, opts) { const { rgb, W, H } = bondedBrickTile(cfg, opts); return `data:image/png;base64,${encodePng(rgb, W, H).toString('base64')}`; }
/** A bonded brick tile's texels (stone-brick's bonds other than running: herringbone, basketweave, …) → { rgb, W, H }. */
export function bondedBrickTile(cfg, { size = 256, seed = 1 } = {}) {
  const W = size, H = size, n = makeNoise(seed * 7 + 1), rgb = Buffer.alloc(W * H * 3);
  const rows = cfg.rows ?? 6, cols = cfg.cols ?? 4, mt = cfg.mortarThick ?? 0.1;
  const stone = cfg.stone ?? [150, 145, 135], mortar = cfg.mortar ?? [92, 88, 80];
  const vary = cfg.vary ?? 26, grain = cfg.grain ?? 10, bevel = cfg.bevel ?? 0.18;
  const accent = cfg.accent ?? 0.14, accentDark = cfg.accentDark ?? 40, accentLight = cfg.accentLight ?? 26;
  const jd = cfg.jointDepth ?? 0, gr = cfg.grime ?? 0, chp = cfg.chips ?? 0, rad = cfg.radius ?? 0, sh = cfg.shadow ?? 0;
  const C = bondCells(cfg.bond, W, H, rows, cols, seed), m = mt, clamp = (v) => Math.max(0, Math.min(255, v)) | 0;
  const jit = (id) => { const a = ((id * 2654435761) >>> 0) / 4294967296, b = (((id ^ 0x5bd1e995) * 1597334677) >>> 0) / 4294967296; let j = (a - 0.5) * 2 * vary; if (b < accent) j -= accentDark; else if (b > 1 - accent * 0.6) j += accentLight; return j; };
  // the stone's distance to its edge (course units), negative in the joint; rounded at the corners by `radius`
  const inside = (c) => {
    if (c.cell !== undefined) return c.cell - m * 0.5 - rad * 0.12 * Math.max(0, 0.35 - c.cell);   // a cell's edge; radius softens its corners a little
    const x0 = m * 0.5, x1 = c.len - m * 0.5, y0 = m, y1 = c.hgt - m, rr = rad * Math.min((y1 - y0) / 2, (x1 - x0) / 2);
    let d = Math.min(c.px - x0, x1 - c.px, c.py - y0, y1 - c.py);
    if (rr > 0 && d >= 0) { const cx = Math.min(Math.max(c.px, x0 + rr), x1 - rr), cy = Math.min(Math.max(c.py, y0 + rr), y1 - rr), q = Math.hypot(c.px - cx, c.py - cy); if (q > 0) d = Math.min(d, rr - q); }
    return d;
  };
  const so = mt * C.unit * 1.1;
  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      const c = C.at(x, y), o = (y * W + x) * 3, edge = inside(c);
      let joint = edge < 0;
      if (!joint && chp > 0 && edge < 0.07 && n.fbm(x / W * 3, y / H * 3, 40, 2) > 1 - chp * 0.55) joint = true;
      if (joint) {
        const mn = (n.fbm(x / W, y / H, 8, 3) - 0.5) * 10, deep = jd > 0 ? jd * 34 * Math.min(1, -edge / m) : 0;
        const cast = sh > 0 ? sh * (34 * (inside(C.at(x - so * 0.5, y - so)) >= 0) + 26 * (inside(C.at(x - so * 0.25, y - so * 0.5)) >= 0)) : 0;
        for (let k = 0; k < 3; k++) rgb[o + k] = clamp(mortar[k] + mn - deep - cast);
      } else {
        const g = (n.fbm(x / W + (c.id % 97) * 0.013, y / H + (c.id % 89) * 0.017, 10, 4) - 0.5) * grain * 2;
        const bev = (0.5 - c.vy) * bevel * 120;
        let wear = 0;
        if (jd > 0) wear += jd * 30 * Math.max(0, 1 - edge / 0.09);
        if (gr > 0) { const streak = n.fbm(x / W * 2, 0.37, 26, 2), run = Math.max(0, 1 - c.vy / 0.7); wear += gr * (52 * Math.max(0, streak - 0.45) * 2 * run + 16 * (n.fbm(x / W, y / H, 3, 3) - 0.35)); }
        const j = jit(c.id);
        for (let k = 0; k < 3; k++) rgb[o + k] = clamp(stone[k] + j + g + bev - wear);
      }
    }
  }
  return { rgb, W, H };
}

function stoneBrickPng(cfg, { size = 256, seed = 1, relief = null } = {}) {
  if (cfg.bond && cfg.bond !== 'running') return bondedBrickPng(cfg, { size, seed });
  const W = size, H = size, n = makeNoise(seed * 7 + 1), rgb = Buffer.alloc(W * H * 3);
  let s = (seed >>> 0) || 1; const rand = () => { s = (s * 1103515245 + 12345) & 0x7fffffff; return s / 0x7fffffff; };
  const rows = cfg.rows ?? 6, cols = cfg.cols ?? 4, mt = cfg.mortarThick ?? 0.1;       // rows even → running bond wraps across stacked tiles
  const stone = cfg.stone ?? [150, 145, 135], mortar = cfg.mortar ?? [92, 88, 80];
  const vary = cfg.vary ?? 26, grain = cfg.grain ?? 10, bevel = cfg.bevel ?? 0.18;
  const courseH = H / rows, brickW = W / cols;
  // per-stone value: jitter + occasional weathered ACCENT (darker/lighter standout
  // stones) so each seed gets distinctive blocks → mixing the family visibly varies.
  const accent = cfg.accent ?? 0.14, accentDark = cfg.accentDark ?? 40, accentLight = cfg.accentLight ?? 26;
  const jit = []; for (let r = 0; r < rows; r++) { jit[r] = []; for (let c = 0; c < cols + 1; c++) { let j = (rand() - 0.5) * 2 * vary; const a = rand(); if (a < accent) j -= accentDark; else if (a > 1 - accent * 0.6) j += accentLight; jit[r][c] = j; } }
  const clamp = (v) => Math.max(0, Math.min(255, v)) | 0;
  // WEAR, opt-in (absent ⇒ every byte as before): `jointDepth` recesses the mortar and lets grime settle along the
  // stone's edges; `grime` runs streaks down from each bed joint; `chips` breaks the stone's arrises back to the joint
  const jd = cfg.jointDepth ?? 0, gr = cfg.grime ?? 0, chp = cfg.chips ?? 0, worn = jd > 0 || gr > 0 || chp > 0;
  const hx = (brickW / courseH) * 0.5;                                                 // head-joint distances in course units
  // RADIUS, opt-in (absent ⇒ every byte as before): each stone's corners rounded, as a share (0–1) of its shorter half
  // side — a little softens the grid, 1 makes a stone a disc or a stadium (bone ends, cobbles, river stones)
  const rad = cfg.radius ?? 0, bw = hx * 2, sx0 = mt * 0.5 * bw, sx1 = (1 - mt * 0.5) * bw, rr = rad * Math.min((1 - 2 * mt) / 2, (sx1 - sx0) / 2);
  // SHADOW, opt-in (absent ⇒ every byte as before): each stone casts a soft shadow into the mortar below and to its
  // right, lit from the top left (a box-shadow): the joint reads as a recess, the stone as standing proud of it
  const sh = cfg.shadow ?? 0, so = mt * courseH * 1.1;
  const stoneAt = (x, y) => {   // is texel (x, y) stone? (the joint test, wrapped so the shadow tiles seamlessly)
    const yy = ((y % H) + H) % H, rf = yy / courseH, row = rf | 0, fy = rf - row, xf = (((x % W) + W) % W) / brickW + (row % 2) * 0.5, fx = xf - Math.floor(xf);
    if (fy < mt || fy > 1 - mt || fx < mt * 0.5 || fx > 1 - mt * 0.5) return false;
    if (rr <= 0) return true;
    const px = fx * bw, cx = Math.min(Math.max(px, sx0 + rr), sx1 - rr), cy = Math.min(Math.max(fy, mt + rr), 1 - mt - rr);
    return Math.hypot(px - cx, fy - cy) <= rr;
  };
  for (let y = 0; y < H; y++) {
    const rf = y / courseH, row = rf | 0, fy = rf - row, offset = (row % 2) * 0.5;     // running bond half-shift
    for (let x = 0; x < W; x++) {
      const xf = x / brickW + offset, col = (((xf | 0) % cols) + cols) % cols, fx = xf - Math.floor(xf), o = (y * W + x) * 3;
      let joint = fy < mt || fy > 1 - mt || fx < mt * 0.5 || fx > 1 - mt * 0.5;       // bed + head joints
      // the stone's distance to its nearest joint, in course heights
      let edge = worn || relief ? Math.min(fy - mt, 1 - mt - fy, (fx - mt * 0.5) * hx * 2, (1 - mt * 0.5 - fx) * hx * 2) : 1;
      if (rr > 0 && !joint) {
        const px = fx * bw, cx = Math.min(Math.max(px, sx0 + rr), sx1 - rr), cy = Math.min(Math.max(fy, mt + rr), 1 - mt - rr), d = Math.hypot(px - cx, fy - cy);
        if (d > rr) joint = true; else if (d > 0) edge = Math.min(edge, rr - d);
      }
      if (!joint && chp > 0 && edge < 0.07 && n.fbm(x / W * 3, y / H * 3, 40, 2) > 1 - chp * 0.55) joint = true;
      if (joint) {
        const mn = (n.fbm(x / W, y / H, 8, 3) - 0.5) * 10;
        const deep = jd > 0 ? jd * 34 * (1 - Math.min(1, Math.abs(Math.min(fy, 1 - fy, fx * hx * 2, (1 - fx) * hx * 2)) / mt)) : 0;
        const cast = sh > 0 ? sh * (34 * stoneAt(x - so * 0.5, y - so) + 26 * stoneAt(x - so * 0.25, y - so * 0.5)) : 0;
        for (let ch = 0; ch < 3; ch++) rgb[o + ch] = clamp(mortar[ch] + mn - deep - cast);
      } else {
        const g = (n.fbm(x / W + col * 0.13, y / H + row * 0.17, 10, 4) - 0.5) * grain * 2;
        if (relief) relief[o / 3] = 0.22 + 0.65 * Math.min(1, edge / 0.095) + g * 0.005 + jit[row][col] * 0.001;
        const bev = (0.5 - fy) * bevel * 120;                                            // lighter top, darker bottom → carved relief
        let wear = 0;
        if (jd > 0) wear += jd * 30 * Math.max(0, 1 - edge / 0.09);                      // grime settled along the arris
        if (gr > 0) {
          const streak = n.fbm(x / W * 2, 0.37, 26, 2), run = Math.max(0, 1 - (fy - mt) / 0.7);
          wear += gr * (52 * Math.max(0, streak - 0.45) * 2 * run + 16 * (n.fbm(x / W, y / H, 3, 3) - 0.35));
        }
        for (let ch = 0; ch < 3; ch++) rgb[o + ch] = clamp(stone[ch] + jit[row][col] + g + bev - wear);
      }
    }
  }
  return `data:image/png;base64,${encodePng(rgb, W, H).toString('base64')}`;
}

// The stone-wall FAMILY is PALETTE-PARAMETERIZED. Structural DNA (grid / mortar geometry
// / wear / scale) is shared so every family stays harmonious; the PALETTE (stone + mortar
// colour) is a parameter, so the same masonry is grey, sandstone, bluestone, red — not
// tied to one stone. Each palette expands to N seeded variants (mix them per the family
// rule). Mint more at runtime with defineStoneWallFamily(name, { stone, mortar }).
const STONE_WALL_DNA = { rows: 6, cols: 4, mortarThick: 0.1, vary: 28, grain: 11, bevel: 0.2, accent: 0.14, accentDark: 40, accentLight: 26 };
const STONE_WALL_SEEDS = [['a', 13], ['b', 47], ['c', 88], ['d', 124]];
const STONE_PALETTES = {
  'stone-wall':           { stone: [152, 146, 134], mortar: [90, 86, 78] },    // neutral grey-tan
  'stone-wall-sandstone': { stone: [198, 168, 126], mortar: [150, 126, 92] },  // warm tan
  'stone-wall-bluestone': { stone: [118, 128, 140], mortar: [70, 78, 88] },    // cool grey-blue
  'stone-wall-redrock':   { stone: [176, 114, 88],  mortar: [120, 78, 60] },   // red sandstone
};
const stoneWallVariants = (name, palette, dna = STONE_WALL_DNA) => STONE_WALL_SEEDS.map(([suf, seed]) => [`${name}-${suf}`, { ...dna, ...palette, seed }]);
const STONE_WALL = Object.fromEntries(Object.entries(STONE_PALETTES).flatMap(([name, palette]) => stoneWallVariants(name, palette)));

// ── FLAGSTONE paving (floors): a different SHAPE from the coursed wall masonry. An N×N grid of
// square base cells merged, per seed, into 2×2 / 2×1 / 1×2 / 1×1 flags (random ashlar), with joints
// that wobble off the ruler line, edges worn darker where grime settles, the odd cracked flag and the
// odd flag lost to its gravel bed. Every tile EDGE is a joint, so each variant may have its own layout
// and still meet its neighbours on a clean line: a floor laid one tile per bay reads as paved in bays.
// Unlike the wall family, variants differ in LAYOUT, so mix them per tile repeat, not per sub-face.
function flagstonePng(cfg, { size = 256, seed = 1, relief = null } = {}) {
  const W = size, H = size, n = makeNoise(seed * 13 + 5), rgb = Buffer.alloc(W * H * 3);
  let s = (seed >>> 0) || 1; const rand = () => { s = (s * 1103515245 + 12345) & 0x7fffffff; return s / 0x7fffffff; };
  const N = cfg.cells ?? 5, mt = cfg.mortarThick ?? 0.05, wob = cfg.wobble ?? 2.2;
  const stone = cfg.stone ?? [140, 132, 120], mortar = cfg.mortar ?? [58, 54, 48], gravel = cfg.gravel ?? [96, 90, 80];
  const vary = cfg.vary ?? 22, grain = cfg.grain ?? 12;
  // lay the flags: raster order, the largest shape that fits wins its dice roll
  const owner = Array.from({ length: N }, () => new Array(N).fill(-1)), stones = [];
  const SHAPES = [[2, 2, 0.3], [2, 1, 0.25], [1, 2, 0.25], [1, 1, 1]];
  for (let cy = 0; cy < N; cy++) for (let cx = 0; cx < N; cx++) {
    if (owner[cy][cx] >= 0) continue;
    let w = 1, h = 1;
    for (const [sw, sh, p] of SHAPES) {
      const fits = cx + sw <= N && cy + sh <= N && [...Array(sw * sh).keys()].every((i) => owner[cy + ((i / sw) | 0)][cx + (i % sw)] < 0);
      if (fits && rand() < p) { w = sw; h = sh; break; }
    }
    const id = stones.length, r = rand();
    stones.push({
      x0: cx, y0: cy, w, h, jit: (rand() - 0.5) * 2 * vary, warm: (rand() - 0.5) * 10,
      lost: r < (cfg.lost ?? 0.04), cracked: r > 1 - (cfg.cracked ?? 0.2),
      ca: rand() * Math.PI, co: (rand() - 0.5) * 0.5,   // crack angle + offset through the flag's centre
    });
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) owner[cy + j][cx + i] = id;
  }
  const own = (cx, cy) => (cx < 0 || cy < 0 || cx >= N || cy >= N ? -1 : owner[cy][cx]);
  const cellPx = W / N, clamp = (v) => Math.max(0, Math.min(255, v)) | 0;
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const o = (y * W + x) * 3;
    // wobble the sample point so joints wander; the tile border stays a joint (outside owns −1)
    const wx = x + (n.fbm(x / W, y / H, 6, 3) - 0.5) * 2 * wob, wy = y + (n.fbm(x / W + 7.3, y / H + 2.1, 6, 3) - 0.5) * 2 * wob;
    const gx = wx / cellPx, gy = wy / cellPx, cx = Math.floor(gx), cy = Math.floor(gy), fx = gx - cx, fy = gy - cy;
    const id = own(cx, cy);
    // distance (in cells) to the nearest side whose neighbour is another flag
    let d = 1;
    if (own(cx - 1, cy) !== id) d = Math.min(d, fx);
    if (own(cx + 1, cy) !== id) d = Math.min(d, 1 - fx);
    if (own(cx, cy - 1) !== id) d = Math.min(d, fy);
    if (own(cx, cy + 1) !== id) d = Math.min(d, 1 - fy);
    if (id < 0 || d < mt) {
      const mn = (n.fbm(x / W, y / H, 12, 3) - 0.5) * 14;
      for (let ch = 0; ch < 3; ch++) rgb[o + ch] = clamp(mortar[ch] + mn);
      continue;
    }
    const st = stones[id];
    if (st.lost) {   // the flag is gone: its gravel bed, coarse and dark at the rim
      const g = (n.fbm(x / W * 3, y / H * 3, 24, 2) - 0.5) * 60 - (1 - Math.min(1, d / (mt * 4))) * 30;
      for (let ch = 0; ch < 3; ch++) rgb[o + ch] = clamp(gravel[ch] + g);
      continue;
    }
    const g = (n.fbm(x / W + id * 0.31, y / H + id * 0.17, 9, 4) - 0.5) * grain * 2;
    const edge = Math.min(1, (d - mt) / (mt * 3));            // worn, grimy rim → clean centre
    if (relief) relief[o / 3] = 0.19 + 0.68 * Math.min(1, (d - mt) / 0.077) + g * 0.004 + st.jit * 0.002;
    let v = st.jit + g - (1 - edge) * 26;
    if (st.cracked) {
      const lx = (gx - st.x0) / st.w - 0.5, ly = (gy - st.y0) / st.h - 0.5;
      const dist = Math.abs(lx * Math.sin(st.ca) - ly * Math.cos(st.ca) - st.co * 0.5 + (n.fbm(lx + id, ly, 5, 2) - 0.5) * 0.12);
      if (relief && dist < 0.03) relief[o / 3] *= dist < 0.012 ? 0.3 : 0.8;
      if (dist < 0.012) v -= 55; else if (dist < 0.03) v -= 14;
    }
    rgb[o] = clamp(stone[0] + v + st.warm); rgb[o + 1] = clamp(stone[1] + v); rgb[o + 2] = clamp(stone[2] + v - st.warm);
  }
  return `data:image/png;base64,${encodePng(rgb, W, H).toString('base64')}`;
}
const FLAGSTONE_DNA = { cells: 5, mortarThick: 0.05, wobble: 2.2, vary: 22, grain: 12, lost: 0.04, cracked: 0.2 };
const FLAGSTONE_SEEDS = [['a', 17], ['b', 59], ['c', 101], ['d', 163]];
const FLAGSTONE_PALETTES = {
  'flagstone':       { stone: [140, 132, 120], mortar: [58, 54, 48], gravel: [96, 90, 80] },    // grey-tan
  'flagstone-warm':  { stone: [156, 134, 108], mortar: [66, 56, 44], gravel: [104, 92, 76] },   // ochre
  'flagstone-slate': { stone: [104, 108, 114], mortar: [44, 46, 50], gravel: [82, 84, 86] },    // dark, cool
};
const FLAGSTONE = Object.fromEntries(Object.entries(FLAGSTONE_PALETTES).flatMap(([name, pal]) => FLAGSTONE_SEEDS.map(([suf, seed]) => [`${name}-${suf}`, { ...FLAGSTONE_DNA, ...pal, seed }])));

// ── wood-panel paneling (interior walls / wainscot): vertical tongue-and-groove boards.
// DIRECTIONAL — grain runs UP the board (along the tile's +v), so a wall must map the
// tile's vertical to world-up. Each board carries its own cathedral grain phase + tone
// jitter so neighbours differ; grooves (a dark reveal + bevel) separate them and sit on
// the tile edges so it tiles horizontally with the seam hidden in a groove. Built as a
// palette FAMILY parameterized by wood SPECIES (early/late wood colour).
function woodPanelPng(cfg, { size = 256, seed = 7 } = {}) {
  const W = size, H = size, n = makeNoise(seed), rgb = Buffer.alloc(W * H * 3);
  let s = (seed >>> 0) || 1; const rand = () => { s = (s * 1103515245 + 12345) & 0x7fffffff; return s / 0x7fffffff; };
  const boards = cfg.boards ?? 4, boardW = W / boards;
  const early = cfg.early, late = cfg.late;
  const groove = cfg.groove ?? 0.05, grooveDark = cfg.grooveDark ?? 0.5, bevel = cfg.bevel ?? 18, vary = cfg.vary ?? 12;
  const ringFreq = cfg.ringFreq ?? 7, ringWarp = cfg.ringWarp ?? 0.5, ringSharp = cfg.ringSharp ?? 0.7, cathedral = cfg.cathedral ?? 0.5;
  const streakFreq = cfg.streakFreq ?? 48, streakAmt = cfg.streakAmt ?? 0.16, mottle = cfg.mottle ?? 7;
  const jit = [], phase = []; for (let b = 0; b < boards; b++) { jit[b] = (rand() - 0.5) * 2 * vary; phase[b] = rand() * 10; }
  const mix = (a, b, t) => a + (b - a) * t, clamp = (v) => Math.max(0, Math.min(255, v)) | 0;
  for (let y = 0; y < H; y++) {
    const v = y / H;
    for (let x = 0; x < W; x++) {
      const b = Math.min(boards - 1, (x / boardW) | 0), fx = (x - b * boardW) / boardW, o = (y * W + x) * 3;
      const warp = n.fbm(fx * 0.5 + phase[b], v, Math.max(2, Math.round(ringFreq * 0.5)), 5);
      const g = fx * ringFreq + warp * ringWarp + Math.sin(v * Math.PI * 2 + phase[b]) * cathedral;   // cathedral grain up the board
      const ring = Math.pow(Math.abs(Math.sin(g * Math.PI)), ringSharp);
      const streak = n.fbmA(fx + phase[b], v, streakFreq, Math.max(1, Math.round(streakFreq * 0.1)), 4);
      const mott = (warp - 0.5) * mottle;
      const edge = Math.min(fx, 1 - fx);
      let shade = 1, add = 0;
      if (edge < groove) shade = 1 - grooveDark * (1 - edge / groove);      // groove reveal (V valley to the edge)
      else add = (0.5 - fx) * bevel;                                        // soft bevel: left lit, right shadowed
      for (let ch = 0; ch < 3; ch++) {
        let c = mix(early[ch], late[ch], ring);
        c *= 1 - (streak - 0.5) * streakAmt;
        c += mott + jit[b];
        rgb[o + ch] = clamp(c * shade + add);
      }
    }
  }
  return `data:image/png;base64,${encodePng(rgb, W, H).toString('base64')}`;
}

const WOOD_PANEL_DNA = { boards: 4, groove: 0.05, grooveDark: 0.5, bevel: 18, ringFreq: 7, ringWarp: 0.5, ringSharp: 0.7, cathedral: 0.5, streakFreq: 48, streakAmt: 0.16, mottle: 7, vary: 12 };
const WOOD_PANEL_SPECIES = {
  'wood-panel-oak':      { early: [183, 143, 96], late: [138, 99, 60] },    // golden oak
  'wood-panel-walnut':   { early: [104, 74, 52], late: [58, 39, 27] },      // dark walnut
  'wood-panel-pine':     { early: [214, 186, 138], late: [178, 148, 102] }, // pale pine
  'wood-panel-mahogany': { early: [150, 80, 58], late: [104, 52, 38] },     // red mahogany
};
const WOOD_PANEL_SEEDS = [['a', 5], ['b', 19], ['c', 41]];
const woodPanelVariants = (name, species, dna = WOOD_PANEL_DNA) => WOOD_PANEL_SEEDS.map(([suf, seed]) => [`${name}-${suf}`, { ...dna, ...species, seed }]);
const WOOD_PANEL = Object.fromEntries(Object.entries(WOOD_PANEL_SPECIES).flatMap(([name, sp]) => woodPanelVariants(name, sp)));

// ── SOILS / ground surfaces (the terrain vocabulary): coloured seamless tiles via the rock
// generator (hue + grain from `base`/DNA) — dirt, sand, dune-sand, mud, gravel, riverbed
// cobbles, scree, cracked clay, banded red canyon rock. 'repeat' family (small world-XY
// tiling). Grasses live in GRASS; concrete + wildflower + snow are below.
const SOIL = {
  'soil-dirt':   { base: [120, 94, 66],  baseFreq: 6, amp: 26, speckle: 0.16, speckleHi: 1.6, speckleLo: 0.55, crackFreq: 10, crackWidth: 0.02, crackDepth: 0.14, seed: 171 },
  'soil-sand':   { base: [210, 192, 150], baseFreq: 6, amp: 12, speckle: 0.05, crackFreq: 10, crackWidth: 0.02, crackDepth: 0,    seed: 172 },
  'dune-sand':   { base: [214, 194, 150], baseFreq: 5, amp: 16, bands: 5, bandAmp: 12, crackFreq: 14, crackWidth: 0.02, crackDepth: 0, seed: 173 },
  'soil-mud':    { base: [82, 64, 47],    baseFreq: 6, amp: 13, speckle: 0.04, crackFreq: 10, crackWidth: 0.02, crackDepth: 0.1,  seed: 174 },
  'soil-gravel': { base: [140, 130, 114], baseFreq: 5, amp: 46, crackFreq: 7, crackWidth: 0.12, crackDepth: 0.6, seed: 175 },
  riverbed:      { base: [126, 132, 128], baseFreq: 5, amp: 40, crackFreq: 7, crackWidth: 0.14, crackDepth: 0.5, seed: 176 },
  'soil-scree':  { base: [178, 168, 148], baseFreq: 5, amp: 54, crackFreq: 7, crackWidth: 0.05, crackDepth: 0.5, seed: 177 },
  'soil-clay':   { base: [164, 124, 86],  baseFreq: 5, amp: 18, crackFreq: 5, crackWidth: 0.03, crackDepth: 0.55, seed: 178 },
  'red-rock':    { base: [168, 92, 62],   baseFreq: 5, amp: 26, bands: 6, bandAmp: 20, crackFreq: 12, crackWidth: 0.03, crackDepth: 0.45, seed: 179 },
};

// ── board-form CONCRETE (structures / walls): cement mottle + horizontal form-board seams +
// form-tie dimples + one vertical panel joint. Luminance-led (cool grey `base` × value) so it
// multiplies over a light face fill; seamless (mottle is periodic fbm; seams/ties sit on a grid
// that divides the tile). 'repeat' family.
function concretePng(cfg, { size = 256, seed = 7 } = {}) {
  const W = size, H = size, n = makeNoise(seed), rgb = Buffer.alloc(W * H * 3);
  const base = cfg.base ?? [176, 178, 183], boards = cfg.boards ?? 4, bh = H / boards, tieR = cfg.tieR ?? 3.4;
  const mott = cfg.mottle ?? 0.12, pore = cfg.pore ?? 0.05, seam = cfg.seam ?? 0.17, tie = cfg.tie ?? 0.15, joint = cfg.joint ?? 0.19;
  const cxs = [], cys = []; for (let i = 0; i < boards; i++) { cxs.push(bh * (i + 0.5)); cys.push(bh * i); }
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const u = x / W, v = y / H;
    let L = 1 + (n.fbm(u, v, 5, 4) - 0.5) * mott + (n.fbm(u + 0.5, v + 0.2, 22, 3) - 0.5) * pore;
    const fy = (y % bh) / bh; if (fy < 0.03 || fy > 0.97) L -= seam;           // form-board seam grooves
    if (u < 0.014 || u > 0.986) L -= joint;                                     // vertical panel joint (wraps at tile edge)
    for (const cx of cxs) for (const cy of cys) {                               // form-tie dimples on the seam grid
      const dx = Math.min(Math.abs(x - cx), W - Math.abs(x - cx)), dy = Math.min(Math.abs(y - cy), H - Math.abs(y - cy));
      if (dx * dx + dy * dy < tieR * tieR) L -= tie;
    }
    const o = (y * W + x) * 3;
    for (let ch = 0; ch < 3; ch++) rgb[o + ch] = Math.max(0, Math.min(255, base[ch] * L)) | 0;
  }
  return `data:image/png;base64,${encodePng(rgb, W, H).toString('base64')}`;
}
const CONCRETE = { 'concrete-board': { base: [176, 178, 183], boards: 4, seed: 7 } };

// ── WILDFLOWER meadow: grassy fbm base + short blades + scattered flower clusters. Full-colour
// (like grass) — ride on a light fill. put() wraps → seamless-ish. ──
function wildflowerPng(cfg = {}, { size = 192, seed = 13 } = {}) {
  const W = size, H = size, n = makeNoise(seed), rgb = Buffer.alloc(W * H * 3);
  let s = (seed >>> 0) || 1; const rand = () => { s = (s * 1103515245 + 12345) & 0x7fffffff; return s / 0x7fffffff; };
  const lerp = (a, b, t) => a + (b - a) * t, dark = cfg.dark ?? [30, 58, 26], mid = cfg.mid ?? [74, 116, 50], lite = cfg.lite ?? [124, 168, 78];
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const t = Math.min(1, n.fbm(x / W, y / H, 4, 4) * 0.9 + n.fbm(x / W + 0.3, y / H + 0.6, 9, 3) * 0.3), o = (y * W + x) * 3;
    for (let ch = 0; ch < 3; ch++) rgb[o + ch] = (t < 0.5 ? lerp(dark[ch], mid[ch], t * 2) : lerp(mid[ch], lite[ch], (t - 0.5) * 2)) | 0;
  }
  const put = (x, y, c) => { const xi = ((x % W) + W) % W, yi = ((y % H) + H) % H, o = (yi * W + xi) * 3; rgb[o] = c[0]; rgb[o + 1] = c[1]; rgb[o + 2] = c[2]; };
  for (let i = 0; i < W * H * 0.9; i++) { const cx = rand() * W, cy = rand() * H, a = rand() * Math.PI * 2, len = 1 + rand() * 2.4, dx = Math.cos(a), dy = Math.sin(a), col = rand() < 0.5 ? mid : lite; for (let k = 0; k <= len; k++) put(Math.round(cx + dx * k), Math.round(cy + dy * k), col); }
  const flowers = cfg.flowers ?? [[242, 242, 236], [236, 210, 74], [176, 128, 214], [226, 112, 122], [240, 158, 70]];
  for (let i = 0; i < W * H * 0.004; i++) { const cx = (rand() * W) | 0, cy = (rand() * H) | 0, col = flowers[(rand() * flowers.length) | 0]; put(cx, cy, col); put(cx + 1, cy, col); put(cx - 1, cy, col); put(cx, cy + 1, col); put(cx, cy - 1, col); }
  return `data:image/png;base64,${encodePng(rgb, W, H).toString('base64')}`;
}

// ── SNOW: bright cool base with drift mottle + sparkle specks. Full-colour — ride on a light fill. ──
function snowPng(cfg = {}, { size = 192, seed = 21 } = {}) {
  const W = size, H = size, n = makeNoise(seed), rgb = Buffer.alloc(W * H * 3);
  let s = (seed >>> 0) || 1; const rand = () => { s = (s * 1103515245 + 12345) & 0x7fffffff; return s / 0x7fffffff; };
  const b = cfg.base ?? 236;
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const u = x / W, v = y / H, drift = n.fbm(u, v, 4, 4), fine = n.fbm(u + 0.4, v + 0.7, 16, 3);
    let L = b + (drift - 0.5) * 26 + (fine - 0.5) * 8; L = Math.max(0, Math.min(255, L));
    const o = (y * W + x) * 3;
    rgb[o] = Math.min(255, L - 6) | 0; rgb[o + 1] = Math.min(255, L - 1) | 0; rgb[o + 2] = Math.min(255, L + 6) | 0;
  }
  const put = (x, y, v) => { const o = ((((y % H) + H) % H) * W + (((x % W) + W) % W)) * 3; rgb[o] = v; rgb[o + 1] = v; rgb[o + 2] = Math.min(255, v + 2); };
  for (let i = 0; i < W * H * 0.02; i++) put((rand() * W) | 0, (rand() * H) | 0, 252);
  return `data:image/png;base64,${encodePng(rgb, W, H).toString('base64')}`;
}

// ── SPACE surfaces: asteroid rock, metal hull plating, solar panels (the space-arena objects). ──
// Asteroids reuse the rock generator (dark, cratered — wide deep cracks read as pits). 'repeat'.
const ASTEROID = {
  asteroid:      { base: [98, 92, 84],  baseFreq: 4, amp: 62, ridged: 0.5, crackFreq: 5, crackWidth: 0.13, crackDepth: 0.62, seed: 181 }, // grey stony
  'asteroid-iron': { base: [116, 84, 66], baseFreq: 4, amp: 58, ridged: 0.45, crackFreq: 5, crackWidth: 0.12, crackDepth: 0.58, speckle: 0.12, speckleHi: 1.8, seed: 182 }, // rusty metallic
  'asteroid-ice':  { base: [170, 184, 198], baseFreq: 5, amp: 38, crackFreq: 6, crackWidth: 0.08, crackDepth: 0.5, speckle: 0.1, speckleHi: 1.9, seed: 183 }, // dirty ice
};

// metal HULL plating (station / ship): rectangular panel grid with recessed seams + corner rivets +
// a faint brushed mottle. Luminance-led cool steel `base` × value → multiplies over a light fill.
// Seamless (panel grid + rivets sit on a grid that divides the tile; mottle is periodic fbm). 'repeat'.
function hullPlatePng(cfg, { size = 256, seed = 5 } = {}) {
  const W = size, H = size, n = makeNoise(seed), rgb = Buffer.alloc(W * H * 3);
  const base = cfg.base ?? [150, 156, 164], rows = cfg.rows ?? 4, cols = cfg.cols ?? 4;
  const seam = cfg.seam ?? 0.045, seamD = cfg.seamDepth ?? 0.22, rivetR = cfg.rivet ?? 2.6, rivetD = cfg.rivetDepth ?? 0.2;
  const ph = H / rows, pw = W / cols;
  const rxs = [], rys = []; for (let i = 0; i <= cols; i++) rxs.push(i * pw); for (let j = 0; j <= rows; j++) rys.push(j * ph);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const u = x / W, v = y / H;
    let L = 1 + (n.fbm(u, v * 3, 6, 3) - 0.5) * 0.07 + (n.fbm(u + 0.3, v + 0.5, 24, 2) - 0.5) * 0.05;   // brushed mottle
    const fx = (x % pw) / pw, fy = (y % ph) / ph;
    if (fx < seam || fx > 1 - seam || fy < seam || fy > 1 - seam) L -= seamD;   // recessed panel seams
    for (const rx of rxs) for (const ry of rys) {                               // corner rivets (wrap-aware)
      const dx = Math.min(Math.abs(x - rx), W - Math.abs(x - rx)), dy = Math.min(Math.abs(y - ry), H - Math.abs(y - ry));
      if (dx * dx + dy * dy < rivetR * rivetR) { L -= rivetD; }
    }
    const o = (y * W + x) * 3;
    for (let ch = 0; ch < 3; ch++) rgb[o + ch] = Math.max(0, Math.min(255, base[ch] * L)) | 0;
  }
  return `data:image/png;base64,${encodePng(rgb, W, H).toString('base64')}`;
}
const HULL = { 'hull-plate': { base: [150, 156, 164], rows: 4, cols: 4, seed: 51 }, 'hull-plate-dark': { base: [98, 104, 114], rows: 3, cols: 3, seed: 52 } };

// solar PANELS: a dark-blue photovoltaic cell grid (reuses the ceramic-tile generator — cells +
// busbar grout + a top sheen). 'repeat'.
const SOLAR = { 'solar-panel': { tile: [36, 52, 96], groutCol: [10, 14, 26], rows: 8, cols: 8, groutW: 0.05, bevel: 0.12, vary: 8, seed: 61 } };

// ── structural METAL (columns, girders, struts, collapsed beams): one flexible generator over a
// brushed-steel base with optional vertical FLUTES (ribs), a rivet-band grid, and CORROSION (rust
// patches + downward streaks + pitting). Distinct from hull-plate's flat panel grid — this is for the
// UPRIGHT elements (pillars, beams) that want a heavier, ribbed/riveted or rusted-out read. Colour-led
// (base steel × value, rust blended IN) so it multiplies over a face fill; apply with a near-neutral
// tint on rusted variants so the corrosion colour survives. Seamless: brushed streaks + rust are
// wrapping (aniso)fbm, ribs are an integer count across the tile, rivets sit on a wrap-aware grid,
// pitting is per-texel. 'repeat'.
function metalPng(cfg, { size = 256, seed = 1 } = {}) {
  const W = size, H = size, n = makeNoise(seed), rgb = Buffer.alloc(W * H * 3);
  let s = (seed >>> 0) || 1; const rand = () => { s = (s * 1103515245 + 12345) & 0x7fffffff; return s / 0x7fffffff; };
  const base = cfg.base ?? [150, 156, 164];
  const ribs = cfg.ribs ?? 0, ribAmp = cfg.ribAmp ?? 0.14;
  const brush = cfg.brush ?? 0.05, mottle = cfg.mottle ?? 0.04;
  const rCols = cfg.rivetCols ?? 0, rRows = cfg.rivetRows ?? 0, rivetR = cfg.rivetR ?? 2.6, rivetD = cfg.rivetDepth ?? 0.2;
  const rust = cfg.rust ?? 0, rustCol = cfg.rustCol ?? [112, 66, 42], rustFreq = cfg.rustFreq ?? 5, streak = cfg.streak ?? 0;
  const pit = cfg.pit ?? 0, pitD = cfg.pitDepth ?? 0.5;
  const clamp = (v) => Math.max(0, Math.min(255, v)) | 0;
  const rxs = []; for (let i = 0; i < rCols; i++) rxs.push((i + 0.5) * W / rCols);
  const rys = []; for (let j = 0; j < rRows; j++) rys.push((j + 0.5) * H / rRows);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const u = x / W, v = y / H, o = (y * W + x) * 3;
    // brushed vertical streaks (fine across u, stretched along v) + faint mottle
    let L = 1 + (n.fbmA(u, v, 44, 4, 3) - 0.5) * brush + (n.fbm(u, v, 7, 3) - 0.5) * mottle;
    // vertical flutes: bright ridge across u, deeper valley between
    if (ribs) { const r = Math.sin(u * ribs * Math.PI * 2); L += r * ribAmp - Math.max(0, -r) * ribAmp * 0.5; }
    // rivets: bright dome + dark recessed ring (wrap-aware distance so the grid tiles)
    for (const rx of rxs) for (const ry of rys) {
      const dx = Math.min(Math.abs(x - rx), W - Math.abs(x - rx)), dy = Math.min(Math.abs(y - ry), H - Math.abs(y - ry)), d2 = dx * dx + dy * dy;
      if (d2 < rivetR * rivetR) L += d2 < rivetR * rivetR * 0.3 ? 0.16 : -rivetD;
    }
    let col = [base[0] * L, base[1] * L, base[2] * L];
    // corrosion: rust patches (optionally with downward streaks) blended over the steel
    if (rust) {
      let rr = n.fbm(u + 3.1, v + 1.7, rustFreq, 4);
      if (streak) rr = Math.max(rr, n.fbmA(u, v, 3, 16, 3) * (0.6 + streak));
      const m = Math.max(0, Math.min(1, (rr - (1 - rust)) / rust));
      if (m > 0) { const t = m * (0.6 + n.fbm(u, v, 12, 2) * 0.6); col = col.map((c, ch) => c * (1 - t) + rustCol[ch] * L * t); }
    }
    // pitting: scattered dark corrosion pocks
    if (pit && rand() < pit) col = col.map((c) => c * (1 - pitD * (0.5 + rand() * 0.5)));
    rgb[o] = clamp(col[0]); rgb[o + 1] = clamp(col[1]); rgb[o + 2] = clamp(col[2]);
  }
  return `data:image/png;base64,${encodePng(rgb, W, H).toString('base64')}`;
}

// The vertical-element metal family: two clean structural steels (a FLUTED riveted column, a
// densely-BOLTED strut) and two dead ones (RUSTED and SCORCHED collapse metal).
const METAL = {
  'steel-column':   { base: [150, 158, 168], ribs: 5, ribAmp: 0.15, brush: 0.05, rivetRows: 5, rivetCols: 3, rivetR: 2.4, rivetDepth: 0.18, seed: 131 },  // fluted + rivet bands — pillars
  'steel-strut':    { base: [140, 148, 158], brush: 0.06, rivetRows: 6, rivetCols: 6, rivetR: 2.2, rivetDepth: 0.2, seed: 132 },                            // densely bolted plate strut
  'metal-corroded': { base: [128, 124, 118], brush: 0.05, rust: 0.62, rustCol: [104, 62, 40], rustFreq: 5, streak: 0.5, pit: 0.10, pitDepth: 0.55, seed: 133 }, // rusted collapse beam
  'metal-scorched': { base: [98, 98, 102], brush: 0.05, rust: 0.4, rustCol: [56, 48, 44], rustFreq: 4, pit: 0.14, pitDepth: 0.62, seed: 134 },              // burnt/blast-darkened metal
};

// ── DECK floors: bolder, higher-contrast metal floor tilings (vs. hull-plate's flat panels). Two
// generators: a two-tone CHECKER of riveted plates, and a diamond TREAD plate. ──

// riveted plate floor on a CHECKER of two tones — recessed seams + a rivet at every tile corner + a
// brushed mottle + per-tile value jitter. The alternating tones give the visual interest a single-
// tone grid lacks. Seamless (tile grid + corner rivets divide the tile; brushed streaks are wrapping
// fbm). Colour-led (tone × value) so a face tint recolours the whole deck. 'repeat'.
function deckPlatePng(cfg, { size = 256, seed = 1 } = {}) {
  const W = size, H = size, n = makeNoise(seed), rgb = Buffer.alloc(W * H * 3);
  let s = (seed >>> 0) || 1; const rand = () => { s = (s * 1103515245 + 12345) & 0x7fffffff; return s / 0x7fffffff; };
  const rows = cfg.rows ?? 4, cols = cfg.cols ?? 4;
  const toneA = cfg.toneA ?? [150, 156, 166], toneB = cfg.toneB ?? [96, 102, 114];
  const seam = cfg.seam ?? 0.05, seamD = cfg.seamDepth ?? 0.26, rivetR = cfg.rivet ?? 2.3, rivetD = cfg.rivetDepth ?? 0.2;
  const vary = cfg.vary ?? 9, brush = cfg.brush ?? 0.05;
  const th = H / rows, tw = W / cols;
  const clamp = (v) => Math.max(0, Math.min(255, v)) | 0;
  const jit = []; for (let r = 0; r < rows; r++) { jit[r] = []; for (let c = 0; c < cols; c++) jit[r][c] = (rand() - 0.5) * 2 * vary; }
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const u = x / W, v = y / H, o = (y * W + x) * 3;
    const ci = Math.min(cols - 1, (x / tw) | 0), ri = Math.min(rows - 1, (y / th) | 0);
    const fx = (x - ci * tw) / tw, fy = (y - ri * th) / th;
    const tone = (ci + ri) % 2 === 0 ? toneA : toneB;
    let L = 1 + (n.fbmA(u, v, 44, 4, 3) - 0.5) * brush;
    if (fx < seam || fx > 1 - seam || fy < seam || fy > 1 - seam) L -= seamD;          // recessed seam
    const dx = Math.min(fx, 1 - fx) * tw, dy = Math.min(fy, 1 - fy) * th, d2 = dx * dx + dy * dy;
    if (d2 < rivetR * rivetR) L += d2 < rivetR * rivetR * 0.3 ? 0.16 : -rivetD;         // corner rivet
    for (let ch = 0; ch < 3; ch++) rgb[o + ch] = clamp((tone[ch] + jit[ri][ci]) * L);
  }
  return `data:image/png;base64,${encodePng(rgb, W, H).toString('base64')}`;
}

// diamond TREAD / safety-checker plate: two crossing families of diagonal raised bars form a diamond
// hatch; the ridges catch light, the base sits between. `freq` integer → seamless. 'repeat'.
function treadPlatePng(cfg, { size = 256, seed = 1 } = {}) {
  const W = size, H = size, n = makeNoise(seed), rgb = Buffer.alloc(W * H * 3);
  const base = cfg.base ?? [140, 146, 156], freq = cfg.freq ?? 7, barW = cfg.barW ?? 0.34, bump = cfg.bump ?? 0.5;
  const clamp = (v) => Math.max(0, Math.min(255, v)) | 0;
  const ridge = (p) => { const f = p - Math.floor(p); return f < barW ? Math.sin((f / barW) * Math.PI) : 0; };   // 0→1→0 rounded bar
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const u = x / W, v = y / H, o = (y * W + x) * 3;
    const raised = Math.max(ridge((u + v) * freq), ridge((u - v) * freq));             // crossing diagonal ridges → diamonds
    const L = 0.8 + raised * bump + (n.fbm(u, v, 10, 2) - 0.5) * 0.05;
    for (let ch = 0; ch < 3; ch++) rgb[o + ch] = clamp(base[ch] * L);
  }
  return `data:image/png;base64,${encodePng(rgb, W, H).toString('base64')}`;
}

// DECK floor family: a cool steel/graphite checker, a warm brass/graphite checker, and a tread plate.
const DECK = {
  'deck-checker':      { rows: 4, cols: 4, toneA: [150, 156, 166], toneB: [92, 99, 112], seamDepth: 0.26, rivet: 2.3, vary: 9, seed: 141 },   // cool steel / graphite
  'deck-checker-warm': { rows: 4, cols: 4, toneA: [172, 156, 126], toneB: [110, 98, 82], seamDepth: 0.26, rivet: 2.3, vary: 10, seed: 142 },   // warm brass / graphite
  'deck-tread':        { base: [140, 146, 156], freq: 7, barW: 0.34, bump: 0.55, seed: 143 },                                                  // diamond safety tread
};

// ── CONCRETE floor with STEEL highlights: a calm, UNIFORM concrete field (broad mottle + fine grain +
// aggregate speckle + faint wear) — reads as a poured floor, not a pattern — divided into large slabs
// by thin brushed-STEEL seam strips with corner BOLTS (the highlights). Colour-led (concrete × value,
// steel strips a touch brighter) so a light-blue face tint themes the whole floor while the steel
// seams keep their metallic pop. Seamless: mottle/wear are wrapping fbm, the slab grid + bolts sit on
// a wrap-aware panel grid, speckle is per-texel. 'repeat'.
function concreteFloorPng(cfg, { size = 256, seed = 1 } = {}) {
  const W = size, H = size, n = makeNoise(seed), rgb = Buffer.alloc(W * H * 3);
  let s = (seed >>> 0) || 1; const rand = () => { s = (s * 1103515245 + 12345) & 0x7fffffff; return s / 0x7fffffff; };
  const base = cfg.base ?? [192, 197, 203], steel = cfg.steel ?? [176, 184, 194];
  const panels = cfg.panels ?? 2, strip = cfg.strip ?? 0.03, boltR = cfg.bolt ?? 0, boltD = cfg.boltDepth ?? 0.22;
  const mottle = cfg.mottle ?? 0.10, speckle = cfg.speckle ?? 0.05, wear = cfg.wear ?? 0.10;
  const clamp = (v) => Math.max(0, Math.min(255, v)) | 0;
  const ph = H / panels, pw = W / panels;
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const u = x / W, v = y / H, o = (y * W + x) * 3;
    let L = 1 + (n.fbm(u, v, 5, 4) - 0.5) * mottle + (n.fbm(u + 0.4, v + 0.7, 18, 3) - 0.5) * 0.05;  // concrete value
    const w = n.fbm(u + 2.3, v + 1.1, 3, 3); if (w > 1 - wear) L -= (w - (1 - wear)) / wear * 0.12;   // faint wear stains
    const fx = (x % pw) / pw, fy = (y % ph) / ph;
    let col;
    if (fx < strip || fx > 1 - strip || fy < strip || fy > 1 - strip) {                               // steel seam strip
      const sl = 1 + (n.fbmA(u, v, 40, 4, 3) - 0.5) * 0.08;
      col = [steel[0] * sl, steel[1] * sl, steel[2] * sl];
    } else {
      col = [base[0] * L, base[1] * L, base[2] * L];
      if (rand() < speckle) { const g = rand() < 0.5 ? 0.86 : 1.12; col = col.map((c) => c * g); }    // aggregate flecks
    }
    if (boltR) {                                                                                       // bolts at slab corners
      const dx = Math.min(x % pw, pw - (x % pw)), dy = Math.min(y % ph, ph - (y % ph)), d2 = dx * dx + dy * dy;
      if (d2 < boltR * boltR) { const t = d2 < boltR * boltR * 0.3 ? 1.14 : 1 - boltD; col = [steel[0] * t, steel[1] * t, steel[2] * t]; }
    }
    rgb[o] = clamp(col[0]); rgb[o + 1] = clamp(col[1]); rgb[o + 2] = clamp(col[2]);
  }
  return `data:image/png;base64,${encodePng(rgb, W, H).toString('base64')}`;
}
const CONCRETE_FLOOR = {
  'concrete-steel': { base: [196, 201, 208], steel: [178, 187, 198], panels: 2, strip: 0.028, bolt: 2.2, boltDepth: 0.22, mottle: 0.10, speckle: 0.05, wear: 0.11, seed: 151 },
};

// key → lazy, memoized generator. Extend with new surfaces (concrete, gravel...) here.
const GENERATORS = {
  brick: () => brickPng(MASONRY.brick, { size: 256, seed: MASONRY.brick.seed }),
  clapboard: () => clapboardPng(MASONRY.clapboard, { size: 256, seed: MASONRY.clapboard.seed }),
  stucco: () => stuccoPng(MASONRY.stucco, { size: 128, seed: MASONRY.stucco.seed }),
  asphalt: () => asphaltPng({ size: 128, seed: 20620 }),
  'asphalt-aged': () => asphaltPng({ size: 128, seed: 20620, floor: 96 }),   // the metro city's roads: mid-grey, not charcoal
  ...Object.fromEntries(Object.entries(TILE).map(([k, cfg]) => [k, () => tilePng(cfg, { size: 256, seed: cfg.seed })])),
  ...Object.fromEntries(Object.entries(MARBLE).map(([k, cfg]) => [k, () => marblePng(cfg, { size: 256, seed: cfg.seed })])),
  ...Object.fromEntries(Object.entries(WOOD).map(([k, cfg]) => [k, () => woodPng(cfg, { size: 256, seed: cfg.seed })])),
  ...Object.fromEntries(Object.entries(SHINGLE).map(([k, cfg]) => [k, () => shinglePng(cfg, { size: 256, seed: cfg.seed })])),
  ...Object.fromEntries(Object.entries(CLAY).map(([k, cfg]) => [k, () => clayTilePng(cfg, { size: 256, seed: cfg.seed })])),
  ...Object.fromEntries(Object.entries(GRASS).map(([k, cfg]) => [k, () => grassPng(cfg, { size: 128, seed: cfg.seed })])),
  ...Object.fromEntries(Object.entries(ROCK).map(([k, cfg]) => [k, () => rockPng(cfg, { size: 256, seed: cfg.seed })])),
  ...Object.fromEntries(Object.entries(SANDSTONE).map(([k, cfg]) => [k, () => rockPng(cfg, { size: 256, seed: cfg.seed })])),
  ...Object.fromEntries(Object.entries(SNOWCRAG).map(([k, cfg]) => [k, () => rockPng(cfg, { size: 256, seed: cfg.seed })])),
  ...Object.fromEntries(Object.entries(SLATE).map(([k, cfg]) => [k, () => rockPng(cfg, { size: 256, seed: cfg.seed })])),
  ...Object.fromEntries(Object.entries(SLATE_RIVEN).map(([k, cfg]) => [k, () => rockPng(cfg, { size: 256, seed: cfg.seed })])),
  ...Object.fromEntries(Object.entries(GRANITE).map(([k, cfg]) => [k, () => rockPng(cfg, { size: 256, seed: cfg.seed })])),
  ...Object.fromEntries(Object.entries(STONE_WALL).map(([k, cfg]) => [k, () => stoneBrickPng(cfg, { size: 256, seed: cfg.seed })])),
  ...Object.fromEntries(Object.entries(FLAGSTONE).map(([k, cfg]) => [k, () => flagstonePng(cfg, { size: 256, seed: cfg.seed })])),
  ...Object.fromEntries(Object.entries(WOOD_PANEL).map(([k, cfg]) => [k, () => woodPanelPng(cfg, { size: 256, seed: cfg.seed })])),
  ...Object.fromEntries(Object.entries(SOIL).map(([k, cfg]) => [k, () => rockPng(cfg, { size: 256, seed: cfg.seed })])),
  ...Object.fromEntries(Object.entries(ASTEROID).map(([k, cfg]) => [k, () => rockPng(cfg, { size: 256, seed: cfg.seed })])),
  ...Object.fromEntries(Object.entries(CONCRETE).map(([k, cfg]) => [k, () => concretePng(cfg, { size: 256, seed: cfg.seed })])),
  ...Object.fromEntries(Object.entries(HULL).map(([k, cfg]) => [k, () => hullPlatePng(cfg, { size: 256, seed: cfg.seed })])),
  ...Object.fromEntries(Object.entries(METAL).map(([k, cfg]) => [k, () => metalPng(cfg, { size: 256, seed: cfg.seed })])),
  ...Object.fromEntries(Object.entries(DECK).map(([k, cfg]) => [k, () => (cfg.freq ? treadPlatePng(cfg, { size: 256, seed: cfg.seed }) : deckPlatePng(cfg, { size: 256, seed: cfg.seed }))])),
  ...Object.fromEntries(Object.entries(CONCRETE_FLOOR).map(([k, cfg]) => [k, () => concreteFloorPng(cfg, { size: 256, seed: cfg.seed })])),
  ...Object.fromEntries(Object.entries(SOLAR).map(([k, cfg]) => [k, () => tilePng(cfg, { size: 256, seed: cfg.seed })])),
  wildflower: () => wildflowerPng({}, { size: 192, seed: 13 }),
  snow: () => snowPng({}, { size: 192, seed: 21 }),
};

// UV family per key: 'repeat' → tile small via world-XY; 'slab' → map one tile 0→1 per face.
// Wood is directional, so it's 'slab' (grain runs along the face's +v); a plank-floor variant
// that repeats along its length would be added as its own 'repeat'-family key later.
export const SURFACE_TILING = {
  asphalt: 'repeat', 'asphalt-aged': 'repeat',
  brick: 'repeat', clapboard: 'repeat', stucco: 'repeat',   // tint-driven facade textures, small world-XY/local repeat
  ...Object.fromEntries(Object.keys(TILE).map((k) => [k, 'repeat'])),   // ceramic tiles, small local repeat (face-authored uv)
  ...Object.fromEntries(Object.keys(MARBLE).map((k) => [k, 'slab'])),
  ...Object.fromEntries(Object.keys(WOOD).map((k) => [k, 'slab'])),
  // Roof tiles tile SMALL across the slope. They're directional (shingle courses horizontal,
  // clay barrels down-slope), so the roof builder authors per-face `uv` in a local slope basis
  // rather than relying on world-XY projection — but the family is still 'repeat'.
  ...Object.fromEntries(Object.keys(SHINGLE).map((k) => [k, 'repeat'])),
  ...Object.fromEntries(Object.keys(CLAY).map((k) => [k, 'repeat'])),
  // Grass is omnidirectional/isotropic — small world-XY repeat, exactly like asphalt.
  ...Object.fromEntries(Object.keys(GRASS).map((k) => [k, 'repeat'])),
  // Rock/cave tiles are isotropic-ish (cracks every which way) — small repeat over the
  // cave faces' local UV. Strata is directional but still seamless, so it stays 'repeat'.
  ...Object.fromEntries(Object.keys(ROCK).map((k) => [k, 'repeat'])),
  ...Object.fromEntries(Object.keys(SANDSTONE).map((k) => [k, 'repeat'])),
  ...Object.fromEntries(Object.keys(SNOWCRAG).map((k) => [k, 'repeat'])),
  ...Object.fromEntries(Object.keys(SLATE).map((k) => [k, 'repeat'])),
  ...Object.fromEntries(Object.keys(SLATE_RIVEN).map((k) => [k, 'repeat'])),
  ...Object.fromEntries(Object.keys(GRANITE).map((k) => [k, 'repeat'])),
  ...Object.fromEntries(Object.keys(STONE_WALL).map((k) => [k, 'repeat'])),
  ...Object.fromEntries(Object.keys(FLAGSTONE).map((k) => [k, 'repeat'])),   // per-variant layouts: mix per tile repeat
  // Wood paneling is a DIRECTIONAL repeat (boards run vertically); the wall builder must
  // author per-face UV with the tile's +v along world-up, like the roof tiles do.
  ...Object.fromEntries(Object.keys(WOOD_PANEL).map((k) => [k, 'repeat'])),
  // Ground/terrain soils, concrete structures, and the wildflower/snow surfaces all tile small
  // over world-XY (the terrain builder authors per-face uv). All 'repeat'.
  ...Object.fromEntries(Object.keys(SOIL).map((k) => [k, 'repeat'])),
  ...Object.fromEntries(Object.keys(ASTEROID).map((k) => [k, 'repeat'])),
  ...Object.fromEntries(Object.keys(CONCRETE).map((k) => [k, 'repeat'])),
  ...Object.fromEntries(Object.keys(HULL).map((k) => [k, 'repeat'])),
  ...Object.fromEntries(Object.keys(METAL).map((k) => [k, 'repeat'])),
  ...Object.fromEntries(Object.keys(DECK).map((k) => [k, 'repeat'])),
  ...Object.fromEntries(Object.keys(CONCRETE_FLOOR).map((k) => [k, 'repeat'])),
  ...Object.fromEntries(Object.keys(SOLAR).map((k) => [k, 'repeat'])),
  wildflower: 'repeat', snow: 'repeat',
};

/**
 * Texture FAMILIES — sets of tiles sharing DNA (palette / scale / joint structure) meant
 * to be MIXED across a surface instead of spamming one tile, so a wall stays harmonious
 * (continuous courses, common palette) yet non-repeating. Rotate variants per face/patch
 * via pickFamilyTile.
 */
export const TEXTURE_FAMILIES = {
  ...Object.fromEntries(Object.keys(STONE_PALETTES).map((name) => [name, STONE_WALL_SEEDS.map(([suf]) => `${name}-${suf}`)])),
  ...Object.fromEntries(Object.keys(FLAGSTONE_PALETTES).map((name) => [name, FLAGSTONE_SEEDS.map(([suf]) => `${name}-${suf}`)])),
  ...Object.fromEntries(Object.keys(WOOD_PANEL_SPECIES).map((name) => [name, WOOD_PANEL_SEEDS.map(([suf]) => `${name}-${suf}`)])),
  'slate-blend': Object.keys(SLATE),   // variegated slate (grey/purple/green) — a real roofing blend
  'rock-sandstone': SANDSTONE_SEEDS.map(([suf]) => `rock-sandstone-${suf}`),   // golden cliff rock, mixed per tile-repeat region
  'rock-snowcrag': SNOWCRAG_SEEDS.map(([suf]) => `rock-snowcrag-${suf}`),      // snowbound crag, mixed per tile-repeat region
};

/** The rock structural styles available to defineRockTile. */
export const ROCK_STYLES = Object.keys(ROCK_DNA);
/** A rock style's structural DNA (a copy), for a recipe's own rock tile spec. */
export const rockDnaOf = (style) => ({ ...(ROCK_DNA[style] || ROCK_DNA.cave) });

// Runtime-registered generators (e.g. custom stone-wall palettes minted via
// defineStoneWallFamily). surfaceTexture() consults this after the built-in GENERATORS.
const RUNTIME_GEN = {};

/**
 * Mint a NEW stone-wall family in any palette at runtime — recolour without editing this
 * file. Registers `${name}-a..d` tiles (shared DNA, your stone+mortar colours), marks them
 * 'repeat', and adds the family to TEXTURE_FAMILIES. Returns the new tile keys.
 *   defineStoneWallFamily('stone-wall-obsidian', { stone:[60,58,66], mortar:[34,32,38] })
 *   pickFamilyTile('stone-wall-obsidian', i)
 * `opts` may also override DNA (rows, cols, vary, grain, bevel, accent…).
 */
export function defineStoneWallFamily(name, { stone, mortar, ...opts } = {}) {
  if (!Array.isArray(stone) || !Array.isArray(mortar)) throw new Error('defineStoneWallFamily requires { stone:[r,g,b], mortar:[r,g,b] }');
  const variants = stoneWallVariants(name, { stone, mortar }, { ...STONE_WALL_DNA, ...opts });
  for (const [k, cfg] of variants) { RUNTIME_GEN[k] = () => stoneBrickPng(cfg, { size: 256, seed: cfg.seed }); SURFACE_TILING[k] = 'repeat'; }
  TEXTURE_FAMILIES[name] = variants.map(([k]) => k);
  return TEXTURE_FAMILIES[name].slice();
}

/**
 * Mint a single rock tile in a custom TONE at runtime — recolour any rock style without
 * editing this file. `style` picks the structural DNA (ROCK_STYLES: 'cave'|'slate'|
 * 'granite'); `base` is the [r,g,b] tone; `opts` overrides DNA (amp, bands, speckle…).
 *   defineRockTile('slate-rust', { style:'slate', base:[150,120,98] })
 */
export function defineRockTile(name, { style = 'cave', base, ...opts } = {}) {
  if (!Array.isArray(base)) throw new Error('defineRockTile requires { base:[r,g,b] }');
  const cfg = { ...(ROCK_DNA[style] || ROCK_DNA.cave), ...opts, base, seed: opts.seed ?? 1 };
  RUNTIME_GEN[name] = () => rockPng(cfg, { size: 256, seed: cfg.seed });
  SURFACE_TILING[name] = 'repeat';
  return name;
}

/**
 * Mint a NEW wood-panel family in a custom SPECIES at runtime — recolour the paneling
 * (a stain / different timber) without editing this file. `early`/`late` are the wood's
 * earlywood/latewood [r,g,b]; `opts` overrides DNA (boards, groove, cathedral, vary…).
 *   defineWoodPanelFamily('wood-panel-ebony', { early:[60,52,46], late:[30,26,24] })
 */
export function defineWoodPanelFamily(name, { early, late, ...opts } = {}) {
  if (!Array.isArray(early) || !Array.isArray(late)) throw new Error('defineWoodPanelFamily requires { early:[r,g,b], late:[r,g,b] }');
  const variants = woodPanelVariants(name, { early, late }, { ...WOOD_PANEL_DNA, ...opts });
  for (const [k, cfg] of variants) { RUNTIME_GEN[k] = () => woodPanelPng(cfg, { size: 256, seed: cfg.seed }); SURFACE_TILING[k] = 'repeat'; }
  TEXTURE_FAMILIES[name] = variants.map(([k]) => k);
  return TEXTURE_FAMILIES[name].slice();
}

export const BRICK_BONDS = Object.freeze(BONDS);

// ── FRIEZE: a MOTIF, small, carved into a band (a plinth's face, a cornice's) — a key, a zigzag, teeth, a rope, shells,
// diamonds, rosettes. The tile is four motifs across and the band's height tall: lay it with u = along / (4 · band
// height), v = up the band. The figure stands proud of the ground (lit along its top, casting down into the ground);
// fillets run along both edges. `relief` 0–1: how deep it reads.
const MEANDER = ['########', '#......#', '#.####.#', '#.#..#.#', '#.#.##.#', '#.#....#', '#.######', '#.......'];
const FRIEZE = {
  meander: (u, v) => { const x = (u - 0.1) / 0.8, y = (v - 0.16) / 0.68; return x >= 0 && x < 1 && y >= 0 && y < 1 && MEANDER[(y * 8) | 0][(x * 8) | 0] === '#'; },
  chevron: (u, v) => Math.abs(v - (0.26 + 0.48 * Math.abs(((u * 2) % 1) * 2 - 1))) < 0.1,
  dentil: (u, v) => ((u * 2) % 1) < 0.62 && v > 0.2 && v < 0.72,
  rope: (u, v) => v > 0.16 && v < 0.84 && (((u * 2 + v * 0.9) % 1) < 0.56),
  scallop: (u, v) => { const d = Math.hypot(u - 0.5, v - 0.22); return (v > 0.22 && d > 0.3 && d < 0.43) || d < 0.07; },
  diamond: (u, v) => { const d = Math.abs(u - 0.5) * 1.5 + Math.abs(v - 0.5); return (d > 0.26 && d < 0.38) || d < 0.08; },
  rosette: (u, v) => { const r = Math.hypot(u - 0.5, v - 0.5), a = Math.atan2(v - 0.5, u - 0.5); return (r < 0.36 * (0.72 + 0.28 * Math.cos(6 * a)) && r > 0.11) || r < 0.06; },
};
export const FRIEZE_PATTERNS = Object.freeze(Object.keys(FRIEZE));
function friezePng(cfg, { size = 256, seed = 1 } = {}) {
  const W = size, H = size, cw = W / 4, n = makeNoise(seed), rgb = Buffer.alloc(W * H * 3), f = FRIEZE[cfg.pattern] || FRIEZE.chevron;
  const g = cfg.ground || [120, 110, 98], fg = cfg.figure || [170, 160, 140], rl = cfg.relief ?? 0.6, off = Math.round(H * 0.025);
  const fig = (x, y) => { const v = y / H; if (v < 0.07 || v > 0.93) return true; const xx = ((x % W) + W) % W; return f((xx % cw) / cw, v); };
  const clamp = (v) => Math.max(0, Math.min(255, v)) | 0;
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const o = (y * W + x) * 3, grain = (n.fbm(x / W, y / H, 6, 3) - 0.5) * 14;
    if (fig(x, y)) {
      const lit = !fig(x, y - off) ? 26 * rl : fig(x, y + off) ? 0 : -18 * rl;   // the top edge catches the light, the foot turns away
      for (let k = 0; k < 3; k++) rgb[o + k] = clamp(fg[k] + grain + lit);
    } else {
      const cast = fig(x - off * 0.5, y - off) ? 34 * rl : 0;                       // the figure's shadow in the ground below it
      for (let k = 0; k < 3; k++) rgb[o + k] = clamp(g[k] + grain - cast);
    }
  }
  return `data:image/png;base64,${encodePng(rgb, W, H).toString('base64')}`;
}
/** Dressed stone (matte-paint/dressed.js): ashlar painted from relief, at the metres it is laid at (`metres`). */
function dressedPng(cfg, { size = 512, seed }) { const { rgb, W, H } = dressedTile(cfg, { size, seed }); return `data:image/png;base64,${encodePng(rgb, W, H).toString('base64')}`; }
/** The generators a recipe may name in a tile spec (era/tile-specs.js holds their rails). */
const SPEC_GENERATORS = { 'stone-brick': stoneBrickPng, flagstone: flagstonePng, rock: rockPng, wood: woodPng, frieze: friezePng, dressed: dressedPng };
// a generator's texels a side, where it is not 256: dressed stone is drawn past the sixth generation's density
const SPEC_SIZE = { dressed: 512 };
const SPEC_VARIANT_SEEDS = [['a', 13], ['b', 47], ['c', 88], ['d', 124]];

/**
 * Register a family of four seeded variants from a recipe's own tile spec: `${name}-a..d`, each a 'repeat' tile. The
 * spec travels in the recipe and the name is derived from it (tile-specs.js), so the family is rebuilt from the recipe
 * on every read, never kept anywhere else. Idempotent: the same name with the same spec registers the same tiles.
 */
export function defineGeneratedFamily(name, gen, cfg) {
  const make = SPEC_GENERATORS[gen];
  if (!make) throw new Error(`defineGeneratedFamily: unknown generator '${gen}' (known: ${Object.keys(SPEC_GENERATORS).join(', ')})`);
  const base = cfg.seed ?? 1;
  const variants = SPEC_VARIANT_SEEDS.map(([suf, s]) => [`${name}-${suf}`, base * 1009 + s]);
  for (const [k, seed] of variants) { if (!RUNTIME_GEN[k]) RUNTIME_GEN[k] = () => make({ ...cfg, seed }, { size: SPEC_SIZE[gen] ?? 256, seed }); SURFACE_TILING[k] = 'repeat'; SPEC_OF[k] = { gen, cfg: { ...cfg, seed }, size: SPEC_SIZE[gen] ?? 256, seed }; }
  TEXTURE_FAMILIES[name] = variants.map(([k]) => k);
  return TEXTURE_FAMILIES[name].slice();
}
// what each generated tile was painted from, so a reader can paint it again another way (the form render's material:
// form/room-form.js)
const SPEC_OF = {};
/** The spec a generated tile key was painted from ({ gen, cfg, size, seed }), or null for a key no spec made. */
export function generatedSpecOf(key) { return SPEC_OF[key] ? { ...SPEC_OF[key], cfg: { ...SPEC_OF[key].cfg } } : null; }

/** The tile keys in a family (or [] for unknown). */
export function familyKeys(family) { return TEXTURE_FAMILIES[family] ? TEXTURE_FAMILIES[family].slice() : []; }

/** Pick a family tile by index (cycles), for stable per-face/patch variation:
 *  `pickFamilyTile('stone-wall', faceIndex)`. Returns null for an unknown/empty family. */
export function pickFamilyTile(family, index = 0) {
  const keys = TEXTURE_FAMILIES[family];
  if (!keys || !keys.length) return null;
  return keys[((index % keys.length) + keys.length) % keys.length];
}
const cache = {};

// Prefix resolvers: a family whose texture is a function of its KEY (the key encodes every parameter), so it needs no
// registration per texture and holds no state here — e.g. construction/textures.js's `timber:` figures, one per member
// face. The resolver owns its own caching. Keys with a registered generator never reach a resolver.
const RESOLVERS = [];
/** Resolve every key starting with `prefix` through `resolve(key) → dataURL | null` (idempotent per prefix). */
export function registerTextureResolver(prefix, resolve) {
  if (typeof prefix !== 'string' || !prefix || typeof resolve !== 'function') throw new Error('registerTextureResolver(prefix, resolve)');
  if (!RESOLVERS.some((r) => r.prefix === prefix)) RESOLVERS.push({ prefix, resolve });
}

/**
 * Resolve a surface-texture key to its `data:image/png` URL (memoized), or null for an
 * unknown key. Used by assembleBoxCityScene to populate the payload `textures` map when a
 * ribbon/face opts into a surface via `texture: '<key>'`.
 */
export function surfaceTexture(key) {
  const gen = key && (GENERATORS[key] || RUNTIME_GEN[key]);
  if (!gen) {
    const r = typeof key === 'string' ? RESOLVERS.find((x) => key.startsWith(x.prefix)) : null;
    return r ? r.resolve(key) : null;
  }
  if (!cache[key]) cache[key] = gen();
  return cache[key];
}

/** Keys with a registered generator (so callers can validate an opt-in). */
export const SURFACE_TEXTURE_KEYS = Object.keys(GENERATORS);

/**
 * Scan a baked face list for `texture` opt-ins and resolve each to its data-URL, building
 * the `{ key: dataURL }` map a scene attaches as `payload.textures` for emitThreeWorld.
 * Any face producer (subway pillars, mezzanine marble floor, …) just sets `texture:'<key>'`.
 */
export function collectFaceTextures(faces = [], into = {}) {
  for (const f of faces) {
    if (f && f.texture && !into[f.texture]) {
      const url = surfaceTexture(f.texture);
      if (url) into[f.texture] = url;
    }
  }
  return into;
}

// Sample the same seeded masonry layout as the colour tile, including joint
// damage and lost flags. Neighbours wrap so the generated normals tile.
export function masonrySurface(key) {
  const spec = generatedSpecOf(key);
  const cfg = spec?.cfg ?? FLAGSTONE[key] ?? STONE_WALL[key];
  const flag = spec?.gen === 'flagstone' || Object.hasOwn(FLAGSTONE, key);
  if (!cfg || (!flag && spec?.gen !== 'stone-brick' && !Object.hasOwn(STONE_WALL,key))) return null;
  if (cfg.bond && cfg.bond !== 'running') return null;
  const size = spec?.size ?? 256, count = size * size;
  const relief = new Float32Array(count);
  const base = (flag ? flagstonePng : stoneBrickPng)(cfg, { size, seed: cfg.seed, relief });
  const normal = Buffer.alloc(count*3), orm = Buffer.alloc(count*3), height = Buffer.alloc(count);
  const metres = cfg.metres ?? 2, depth = flag ? 0.014 : 0.021;
  const slope = depth * size / (2 * metres);
  for (let i=0; i<count; i++) {
    const h = Math.min(1,Math.max(0,relief[i])), x = i % size;
    const dx = (relief[i+(x ? -1 : size-1)] - relief[i+(x === size-1 ? 1-size : 1)]) * slope;
    const dy = (relief[(i+size)%count] - relief[(i+count-size)%count]) * slope;
    const k = 127 / Math.hypot(dx,dy,1);
    normal[i*3] = Math.round(128+k*dx);
    normal[i*3+1] = Math.round(128+k*dy);
    normal[i*3+2] = Math.round(128+k);
    height[i] = Math.round(255*h);
    orm[i*3] = Math.round(152+103*h);
    orm[i*3+1] = Math.round(252-(flag ? 85 : 39)*h);
  }
  const url = bytes => 'data:image/png;base64,' + bytes.toString('base64');
  return { base, normal: url(encodePng(normal,size,size)), orm: url(encodePng(orm,size,size)),
    height: url(encodePngGrey(height,size,size)), rough: 1, depth, metres };
}
