// The brush owns only its finite pigment. A caller owns the raster, history
// and rendering. All charge and debit amounts are in pigment-sample units.
import { mulberry32 } from '../city/plan/dice.js';
import { rBrush2DProfileConfig, rBrush2DStrokeEnvelope, hashString, lerp } from './envelope.js';

const unit = n => Number.isFinite(n) && n >= 0 && n <= 1;
const sum = a => a.reduce((s, x) => s + x, 0);
export function newBrush({ seed = 38, count = 28, capacity = 32000 } = {}) {
  if (!Number.isInteger(seed) || seed < 0 || seed > 0xffffffff ||
      !Number.isInteger(count) || count < 1 || count > 128 ||
      !Number.isFinite(capacity) || capacity < 1 || capacity > 1e8) throw Error('Invalid brush seed, count or capacity');
  const dice = mulberry32(seed);
  const sizes = Array.from({ length: count }, () => .36 + dice() * 1.28);
  const total = sum(sizes);
  const limits = sizes.map(size => capacity * size / total);
  return { version: 1, seed, limits, pigment: limits.slice() };
}

export function brushLevel(brush) {
  const { version, seed, limits, pigment } = brush;
  if (version !== 1 || !Number.isInteger(seed) || seed < 0 || seed > 0xffffffff ||
      !Array.isArray(limits) || !Array.isArray(pigment) || limits.length !== pigment.length ||
      !limits.length || limits.length > 128 ||
      !limits.every((v,i) => Number.isFinite(v) && v > 0 && v <= 1e8 &&
        Number.isFinite(pigment[i]) && pigment[i] >= 0 && pigment[i] <= v)) throw Error('Invalid brush state');
  return { remaining: sum(pigment), capacity: sum(limits), active: pigment.filter(x => x > 0).length };
}

// Refill a fraction of the available space. Never discard a partial charge.
export function dipBrush(brush, fraction = 1) {
  brushLevel(brush);
  if (!unit(fraction)) throw Error('Dip is a fraction from 0 to 1');
  return { ...brush, pigment: brush.limits.map((v,i) => fraction === 1 ? v : lerp(brush.pigment[i], v, fraction)) };
}

export function strokeEnvelope({ points, profile = 'brush-pen', width = 26, seed = 'brush' }) {
  if (!['ink-pen', 'brush-pen', 'dry-brush', 'marker', 'calligraphy'].includes(profile) ||
      !Number.isFinite(width) || width <= 0 || width > 256 || !Array.isArray(points) ||
      points.length < 2 || points.length > 512 ||
      !points.every(p => Array.isArray(p) && p.length === 2 && p.every(v => Number.isFinite(v) && Math.abs(v) <= 8192))) {
    throw Error('Invalid rBrush profile, width or points');
  }
  const config = rBrush2DProfileConfig(profile);
  const outline = rBrush2DStrokeEnvelope({ ...config, points, samples: config.points, width,
    seed: hashString(String(seed) + ':rbrush:ink-2d') });
  // The vector polygon closes by walking the right edge backwards.
  return { ...outline, right: outline.right.slice().reverse() };
}

// Walk the paired edges of an unmerged rBrush ribbon in travel order.
// An optional control redistributes each dab over every contacting tip,
// preserving the exact debit history but erasing the location of empty tips.
export function dragBrush(brush, surface, stroke, { pooled = false, target } = {}) {
  const before = brushLevel(brush);
  const { w, h, relief, capacity } = surface;
  const { pressure = .8 } = stroke;
  if (!unit(pressure) || !Number.isInteger(w) || !Number.isInteger(h) ||
      w <= 0 || h <= 0 || w * h > 16777216 ||
      [relief,capacity].some(a => a && a.length !== w*h)) throw Error('Invalid pressure or drawing surface');
  const { left, right } = strokeEnvelope(stroke);
  const pigment = brush.pigment.slice(), count = pigment.length;
  if (target !== undefined && (!(target instanceof Float64Array) || target.length !== w*h)) throw Error('Invalid deposit buffer');
  const deposit = target ?? new Float64Array(w*h), tips = new Float64Array(count);
  const weights = new Float64Array(count), xs = new Float64Array(count), ys = new Float64Array(count);
  let work = 0;
  for (let k = 1; k < left.length; k++) {
    const a = left[k-1], b = right[k-1], c = left[k], d = right[k];
    const distance = Math.hypot(c[0]+d[0]-a[0]-b[0], c[1]+d[1]-a[1]-b[1]) / 2;
    const samples = Math.ceil(distance * 1.5);
    work += samples * count;
    if (work > 2000000) throw Error('Stroke exceeds brush sample budget');
    if (!before.remaining || !pressure) break;
    for (let j = 0; j < samples; j++) {
      const t = (j + .5) / samples;
      const lx = lerp(a[0],c[0],t), ly = lerp(a[1],c[1],t);
      const dx = lerp(b[0],d[0],t)-lx, dy = lerp(b[1],d[1],t)-ly;
      const area = distance / samples * Math.hypot(dx,dy) / count;
      let released = 0, contact = 0;
      for (let i = 0; i < count; i++) {
        const u = (i + .5) / count;
        const x = xs[i] = lx + dx*u, y = ys[i] = ly + dy*u;
        const at = Math.floor(y)*w + Math.floor(x);
        // Raised grain makes contact first. Open paper draws a larger charge.
        const tooth = relief?.[at] ?? 0, pore = capacity?.[at] ?? .5;
        const weight = x < 0 || x >= w || y < 0 || y >= h ? 0 :
          Math.max(0, pressure + .55*tooth) * (.75 + .5*pore);
        weights[i] = weight;
        contact += weight;
        const amount = Math.min(pigment[i], area * weight);
        pigment[i] -= amount;
        tips[i] = amount;
        released += amount;
      }
      if (!released) continue;
      for (let i = 0; i < count; i++) {
        const amount = pooled ? released * weights[i] / contact : tips[i];
        if (!amount) continue;
        const x = xs[i], y = ys[i], col = Math.floor(x), row = Math.floor(y);
        const fx = x-col, fy = y-row, nextX = Math.min(col+1,w-1), nextY = Math.min(row+1,h-1);
        deposit[row*w+col] += amount*(1-fx)*(1-fy);
        deposit[row*w+nextX] += amount*fx*(1-fy);
        deposit[nextY*w+col] += amount*(1-fx)*fy;
        deposit[nextY*w+nextX] += amount*fx*fy;
      }
    }
  }
  const state = { ...brush, pigment };
  return { state, deposit, spent: before.remaining - sum(pigment) };
}
