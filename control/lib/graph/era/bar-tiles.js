/**
 * BAR TILES — the dive bar's own painted surfaces (RGB, seamless both ways), registered as the `bar:` resolver. Old wood
 * and old brick, dark and warm, worn where hands and feet go:
 *
 *   bar:planks    floorboards: dark stained oak, boards of uneven lengths with butt joints staggered, the grain run along
 *                 them, a dark gap between boards, the finish worn pale in patches
 *   bar:wainscot  a raised-panel wainscot: mahogany, a frame of stiles and rails round a sunk field with a bevel lit on
 *                 its upper and left edges and shaded on the others, the grain vertical in the stiles
 *   bar:plaster   painted plaster: a deep oxblood, a soft mottle and a few hairline cracks, darker toward the foot
 *   bar:brick     old exposed brick: running bond, each brick its own red-brown, the mortar recessed and grey, soot
 *                 and wear over it
 *   bar:tin       a pressed-tin ceiling: a grid of square panels, each a raised rosette and a bead border, dark
 *                 bronze, the raised parts catching light
 *   bar:top       the bar top: one polished length of dark walnut, a long grain, a sheen down its middle, rings
 *   bar:leather   tufted booth leather: oxblood, a diamond of buttons, each pulling the hide into creases toward it
 *   bar:mirror    the back-bar mirror: smoky, its silvering gone dark and spotted at the edges
 *
 * `barTexture(key)` → data:image/png. Deterministic: mulberry32 from the key.
 */
import { encodePng, registerTextureResolver } from '../landscape/surface-textures.js';
import { mulberry32 } from '../vegetation/grow.js';

const SIZE = 256;
const clamp = (v) => (v < 0 ? 0 : v > 255 ? 255 : v | 0);
const wrap = (v) => ((v % SIZE) + SIZE) % SIZE;
function put(rgb, x, y, c, k = 1) { const o = (wrap(y) * SIZE + wrap(x)) * 3; for (let q = 0; q < 3; q++) rgb[o + q] = clamp(c[q] * k); }
function get(rgb, x, y) { const o = (wrap(y) * SIZE + wrap(x)) * 3; return [rgb[o], rgb[o + 1], rgb[o + 2]]; }
function shade(rgb, x, y, k) { put(rgb, x, y, get(rgb, x, y), k); }
// a smooth seamless value noise at `cells` per side (cells along x, cellsY along y)
function noise(R, cells, cellsY = cells) {
  const g = Array.from({ length: cells * cellsY }, () => R());
  return (x, y) => {
    const u = (x / SIZE) * cells, v = (y / SIZE) * cellsY, i = Math.floor(u), j = Math.floor(v), fu = u - i, fv = v - j;
    const at = (a, b) => g[(((b % cellsY) + cellsY) % cellsY) * cells + (((a % cells) + cells) % cells)];
    const s = (t) => t * t * (3 - 2 * t);
    return (at(i, j) * (1 - s(fu)) + at(i + 1, j) * s(fu)) * (1 - s(fv)) + (at(i, j + 1) * (1 - s(fu)) + at(i + 1, j + 1) * s(fu)) * s(fv);
  };
}
// wood grain along x: long stretched noise, a few dark figure lines
function grain(R) {
  const a = noise(R, 2, 32), b = noise(R, 4, 64), c = noise(R, 1, 8);
  return (x, y) => { const g = 0.55 * a(x, y) + 0.3 * b(x, y) + 0.15 * c(x, y), ring = Math.abs(((g * 9) % 1) - 0.5) * 2; return 0.82 + 0.22 * g - 0.12 * Math.pow(1 - ring, 6); };
}

const PAINTERS = {
  planks(rgb, R) {
    const rows = 8, H = SIZE / rows, base = [88, 58, 38], gr = grain(R), wear = noise(R, 9, 5);
    for (let row = 0; row < rows; row++) {
      // (each row its boards: two butt joints at staggered places, each board its own tone)
      const j1 = (R() * SIZE) | 0, j2 = (j1 + 90 + R() * 70) % SIZE, tones = [0.85 + 0.25 * R(), 0.85 + 0.25 * R(), 0.85 + 0.25 * R()];
      for (let y = 0; y < H; y++) for (let x = 0; x < SIZE; x++) {
        const Y = row * H + y, seg = (x >= Math.min(j1, j2) && x < Math.max(j1, j2)) ? 1 : x < Math.min(j1, j2) ? 0 : 2;
        const gap = y === 0 ? 0.35 : y === 1 ? 0.75 : y === H - 1 ? 0.85 : 1, butt = x === j1 || x === j2 ? 0.45 : 1;
        const worn = 1 + 0.1 * Math.max(0, wear(x, Y) - 0.55) / 0.45;
        put(rgb, x, Y, base, tones[seg] * gr(x + row * 37, Y) * gap * butt * worn);
      }
    }
    for (let i = 0; i < 900; i++) shade(rgb, (R() * SIZE) | 0, (R() * SIZE) | 0, 0.7);   // dirt in the grain
  },
  wainscot(rgb, R) {
    const C = [92, 44, 30], gr = grain(R), m = 34, b = 10;   // the frame m wide, the bevel b
    for (let y = 0; y < SIZE; y++) for (let x = 0; x < SIZE; x++) {
      const inF = x >= m && x < SIZE - m && y >= m && y < SIZE - m, inB = x >= m - b && x < SIZE - m + b && y >= m - b && y < SIZE - m + b;
      // (the stiles' grain vertical, the field's across)
      let k = inF ? gr(x, y) * 0.96 : gr(y, x);
      if (inB && !inF) k *= x < m || y < m ? 1.22 : 0.7;   // the bevel: lit above and left, shaded below and right
      if (x === m - b - 1 || y === m - b - 1) k *= 0.6;     // the frame's inner edge
      put(rgb, x, y, C, k);
    }
    for (let x = 0; x < SIZE; x++) { shade(rgb, x, 0, 0.55); shade(rgb, 0, x, 0.55); }   // the joint between panels
  },
  plaster(rgb, R) {
    const C = [112, 30, 30], n = noise(R, 6), f = noise(R, 24);
    for (let y = 0; y < SIZE; y++) for (let x = 0; x < SIZE; x++) put(rgb, x, y, C, 0.84 + 0.2 * n(x, y) + 0.06 * f(x, y));
    for (let c = 0; c < 3; c++) {   // hairline cracks wandering down
      let x = R() * SIZE, y = R() * SIZE;
      for (let s = 0; s < 70; s++) { shade(rgb, Math.round(x), Math.round(y), 0.62); x += (R() - 0.5) * 2.2; y += 1 + R(); }
    }
  },
  brick(rgb, R) {
    const rows = 8, cols = 4, H = SIZE / rows, W = SIZE / cols, n = noise(R, 8), soot = noise(R, 3);
    const tones = Array.from({ length: rows * cols }, () => { const k = 0.8 + 0.35 * R(); return [(104 + 30 * R()) * k, (48 + 16 * R()) * k, (38 + 12 * R()) * k]; });
    for (let y = 0; y < SIZE; y++) for (let x = 0; x < SIZE; x++) {
      const row = (y / H) | 0, off = (row % 2) * (W / 2), X = wrap(x + off), col = (X / W) | 0, fy = y - row * H, fx = X - col * W;
      const mortar = fy < 3 || fx < 3;
      const c = mortar ? [96, 92, 86] : tones[row * cols + col], edge = !mortar && (fy < 5 || fx < 5) ? 0.82 : 1;
      put(rgb, x, y, c, (mortar ? 0.75 : 0.88 + 0.22 * n(x, y)) * edge * (0.62 + 0.4 * soot(x, y)));
    }
    for (let i = 0; i < 1400; i++) shade(rgb, (R() * SIZE) | 0, (R() * SIZE) | 0, R() < 0.5 ? 0.72 : 1.15);   // pits and spalls
  },
  tin(rgb, R) {
    const C = [92, 70, 48], P = 64, n = noise(R, 4);
    for (let y = 0; y < SIZE; y++) for (let x = 0; x < SIZE; x++) {
      const u = (x % P) - P / 2, v = (y % P) - P / 2, d = Math.hypot(u, v), a = Math.atan2(v, u);
      // (the bead border, the rosette's petals and its boss, each raised: lit toward the upper left)
      const border = Math.max(Math.abs(u), Math.abs(v)) > P / 2 - 5, petal = d < 22 && Math.cos(a * 8) * 6 + 16 > d, boss = d < 6;
      const lit = (-u - v) / P;
      let k = 0.72 + 0.12 * n(x, y);
      if (border) k += Math.max(Math.abs(u), Math.abs(v)) > P / 2 - 2 ? -0.25 : 0.28;
      if (petal) k += 0.18 + 0.35 * lit;
      if (boss) k += 0.4 + 0.3 * lit;
      put(rgb, x, y, C, k);
    }
  },
  top(rgb, R) {
    const C = [70, 40, 24], gr = grain(R);
    for (let y = 0; y < SIZE; y++) for (let x = 0; x < SIZE; x++) {
      const sheen = Math.exp(-(((y - SIZE / 2) / (SIZE * 0.22)) ** 2)) * 0.28;
      put(rgb, x, y, C, gr(x, y) * 1.05 + sheen);
    }
    for (let i = 0; i < 6; i++) {   // rings where glasses stood
      const cx = R() * SIZE, cy = R() * SIZE, r = 9 + 4 * R();
      for (let t = 0; t < 6.3; t += 0.02) shade(rgb, Math.round(cx + r * Math.cos(t)), Math.round(cy + r * Math.sin(t)), 1.07);
    }
  },
  leather(rgb, R) {
    const C = [104, 26, 24], n = noise(R, 10), S = 64;
    for (let y = 0; y < SIZE; y++) for (let x = 0; x < SIZE; x++) {
      // (the diamond grid of buttons: the hide puffs between them and creases toward each)
      const u = ((x + y) % S) - S / 2, v = ((x - y + SIZE) % S) - S / 2, d = Math.hypot(u, v), crease = Math.min(Math.abs(u), Math.abs(v)) < 1.6 ? 0.72 : 1;
      const puff = 0.8 + 0.35 * Math.min(1, d / (S / 2)), button = d < 4 ? 0.45 : 1;
      put(rgb, x, y, C, puff * crease * button * (0.92 + 0.14 * n(x, y)));
    }
  },
  mirror(rgb, R) {
    const n = noise(R, 5), f = noise(R, 20);
    for (let y = 0; y < SIZE; y++) for (let x = 0; x < SIZE; x++) {
      const e = Math.min(x, y, SIZE - 1 - x, SIZE - 1 - y) / (SIZE / 2), age = e < 0.25 ? 0.55 + 1.8 * e : 1;
      put(rgb, x, y, [70, 66, 62], (0.78 + 0.3 * n(x, y)) * age * (0.97 + 0.03 * f(x, y)));
    }
    for (let i = 0; i < 260; i++) { const x = (R() * SIZE) | 0, y = (R() * SIZE) | 0; shade(rgb, x, y, 0.55); if (R() < 0.4) shade(rgb, x + 1, y, 0.7); }   // the silvering's pinholes
  },
};

export const BAR_KEYS = Object.freeze(Object.keys(PAINTERS).map((k) => `bar:${k}`));
const built = {};
export function barTexture(key) {
  if (built[key]) return built[key];
  const paint = PAINTERS[key.slice(4)];
  if (!paint) return null;
  let h = 2166136261; for (const c of key) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
  const rgb = Buffer.alloc(SIZE * SIZE * 3); paint(rgb, mulberry32(h >>> 0));
  return (built[key] = `data:image/png;base64,${encodePng(rgb, SIZE, SIZE).toString('base64')}`);
}

registerTextureResolver('bar:', barTexture);
