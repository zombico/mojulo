// A painter in front of a motif. The lit plate (light.js) is what is seen; this is what is done
// about it. Light is stated the way paint states it, not measured: lights and shadows are massed
// into a few values, shadows are kept quiet and joined, colour is broken stroke by stroke, an edge
// is lost where two values are close and found where they are not, the big brush comes first and
// the small one only where the picture still disagrees with the motif, paint is thin in the shadow
// and thick in the light, and the thick paint is itself a surface the room's light falls across.
// Every stroke is a real brush with a finite charge (reservoir.js) on a toothed ground.
import { linToOklab, oklabToLin } from '../color-theorist/oklab.js';
import { newBrush, dragBrush } from './reservoir.js';
import { paperGrain } from './paper.js';
import { fitSand } from './sand.js';
import { directEmphasis } from './emphasis.js';
import { bear } from './photo.js';
import { mulberry32 } from '../city/plan/dice.js';

const toLinear = v => (v /= 255) <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4;
const encode = x => 255 * (x <= .0031308 ? 12.92 * x : 1.055 * x ** (1 / 2.4) - .055);
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;

// Coarse to fine. `error` is how far the canvas may stand from the motif before this brush is
// picked up (OKLab distance); `stop` is the change of colour that ends a stroke: an edge is found.
export const LAYERS = Object.freeze([
  { name: 'block-in', size: 64, reach: 10, stop: .11, load: 1.5, pressure: .85, bands: 3, body: 3.2, thick: .35 },
  { name: 'shapes', size: 26, reach: 9, error: .045, stop: .08, load: 1.25, pressure: .8, bands: 3, body: 3.4, thick: .6 },
  { name: 'drawing', size: 11, reach: 7, error: .05, stop: .06, load: 1.2, pressure: .8, bands: 2, body: 3.6, thick: .8 },
  { name: 'detail', size: 5, reach: 8, error: .075, stop: .05, load: 1.4, pressure: .85, bands: 1, body: 4, thick: 1 },
  { name: 'line', size: 2.4, reach: 44, error: .06, stop: .06, load: 1.6, pressure: .9, bands: 1, body: 5, thick: .8 },
]);
export const MASSING = Object.freeze({ light: .75, shade: .5, join: .3, chroma: 1.12 });

// The motif as the painter chooses to see it: each thing's light side and shadow side drawn
// towards their own mean, every shadow drawn towards one shadow colour, the lights a little richer.
export function massMotif(picture, massing = MASSING) {
  const { w, h, rgb, seen } = picture, n = w * h, lab = new Float32Array(3 * n), sums = new Map(), shade = [0, 0, 0, 0];
  for (let k = 0; k < n; k++) {
    const c = linToOklab([toLinear(rgb[3 * k]), toLinear(rgb[3 * k + 1]), toLinear(rgb[3 * k + 2])]);
    lab[3 * k] = c[0]; lab[3 * k + 1] = c[1]; lab[3 * k + 2] = c[2];
    if (!seen.owner[k]) continue;
    const key = seen.owner[k] * 2 + seen.lit[k], s = sums.get(key) ?? sums.set(key, [0, 0]).get(key);
    s[0] += c[0]; s[1]++;
    if (!seen.lit[k] && seen.owner[k] !== 2) { shade[0] += c[0]; shade[1] += c[1]; shade[2] += c[2]; shade[3]++; }
  }
  for (let k = 0; k < n; k++) {
    const own = seen.owner[k];
    if (!own) continue;
    const s = sums.get(own * 2 + seen.lit[k]), mean = s[0] / s[1], keep = seen.lit[k] ? massing.light : massing.shade;
    lab[3 * k] = mean + (lab[3 * k] - mean) * (own === 2 ? Math.max(keep, .85) : keep);
    if (seen.lit[k]) { lab[3 * k + 1] *= massing.chroma; lab[3 * k + 2] *= massing.chroma; }
    else if (own !== 2 && shade[3]) for (let c = 1; c < 3; c++) lab[3 * k + c] += (shade[c] / shade[3] - lab[3 * k + c]) * massing.join;
  }
  return lab;
}

export function paintPicture(scene, picture, { seed = 1, layers = LAYERS, massing = MASSING, tooth = .22, accents = 500, impasto = .12, emphasis = null, sand = null } = {}) {
  const { w, h, seen } = picture, n = w * h, rnd = mulberry32(seed), R = (a, b) => a + rnd() * (b - a);
  const motif = massMotif(picture, massing);
  if (Array.isArray(emphasis)) {
    for (const pass of emphasis) directEmphasis(scene, seen, motif, pass);
  } else if (emphasis != null) directEmphasis(scene, seen, motif, emphasis);
  // Which way a stroke runs: along the band of equal light where the form turns, else with the
  // thing's own grain (the ground lies flat, a tall thing stands, a sky sweeps).
  const soft = new Float32Array(n), tmp = new Float32Array(n), br = 4;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { let s = 0; for (let o = -br; o <= br; o++) s += motif[3 * (y * w + clamp(x + o, 0, w - 1))]; tmp[y * w + x] = s / (2 * br + 1); }
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { let s = 0; for (let o = -br; o <= br; o++) s += tmp[clamp(y + o, 0, h - 1) * w + x]; soft[y * w + x] = s / (2 * br + 1); }
  const f1 = R(.006, .011), f2 = R(.008, .014), f3 = R(.003, .006), p1 = R(0, 6.28), p2 = R(0, 6.28), p3 = R(0, 6.28), sway = .32;
  const tall = new Map(scene.standers.map(s => [s.id, s.mh > s.mw * 1.2]));
  function grain(x, y) {
    const i = clamp(Math.round(x), 1, w - 2), j = clamp(Math.round(y), 1, h - 2), k = j * w + i;
    const gx = soft[k + 1] - soft[k - 1], gy = soft[k + w] - soft[k - w], g = Math.hypot(gx, gy);
    if (g > .006) return [-gy / g, gx / g];
    const own = seen.owner[k];
    if (tall.get(own)) return [0, 1];
    // An open passage has no form to follow, so the arm decides: a slow wander about one sweep.
    const a = (own === 0 ? -.17 : 0) + sway * (Math.sin(x * f1 + p1) * Math.cos(y * f2 + p2) + .5 * Math.sin((x + y) * f3 + p3)) * (own === 0 ? 1 : .35);
    return [Math.cos(a), Math.sin(a)];
  }
  // The ground: a warm middle tone, on a toothed sheet the brush will catch on.
  const stock = paperGrain({ seed: seed % 4294967296, wear: 0, stock: 'coldpress' });
  const surface = { w, h, relief: new Float32Array(n), capacity: new Float32Array(n) };
  for (let k = 0; k < n; k++) {
    const at = (Math.floor(k / w) % stock.h) * stock.w + (k % w) % stock.w;
    // Tooth, but no pores: oil sits on a primed ground, so what breaks a stroke is the weave and the
    // brush running dry, not the sheet drinking unevenly.
    surface.relief[k] = stock.relief[at] * tooth; surface.capacity[k] = .5;
  }
  const canvas = new Float32Array(3 * n), height = new Float32Array(n), wet = new Float64Array(n);
  const tone = oklabToLin([.6, .035, .06]);
  for (let k = 0; k < n; k++) for (let c = 0; c < 3; c++) canvas[3 * k + c] = tone[c] * (1 + .05 * surface.relief[k]);
  const gap = (k, lab) => {
    const c = linToOklab([canvas[3 * k], canvas[3 * k + 1], canvas[3 * k + 2]]);
    return Math.hypot(c[0] - lab[0], c[1] - lab[1], c[2] - lab[2]);
  };
  const far = (k, lab) => Math.hypot(motif[3 * k] - lab[0], motif[3 * k + 1] - lab[1], motif[3 * k + 2] - lab[2]);
  let strokes = 0;
  function lay(path, layer, lab, broken, shade = false) {
    const pickup = layer.pickup ?? .18;
    // Shadow is laid thin, so the ground breathes through it; light is laid with body.
    const body = layer.body * (shade ? .72 : 1), thick = layer.thick * (shade ? .35 : 1.25);
    // One loaded brush, not one colour: the charge is uneven across the hairs, so a stroke is laid
    // as a few ribbons side by side, each a shade apart.
    for (let b = 0; b < layer.bands; b++) {
      const off = (b - (layer.bands - 1) / 2) * layer.size / layer.bands, width = layer.size / layer.bands * (layer.bands > 1 ? 1.4 : 1);
      const points = path.map((p, i) => {
        const a = path[Math.max(0, i - 1)], c = path[Math.min(path.length - 1, i + 1)], l = Math.hypot(c[0] - a[0], c[1] - a[1]) || 1;
        return [p[0] - (c[1] - a[1]) / l * off, p[1] + (c[0] - a[0]) / l * off];
      });
      let length = width, x0 = w, y0 = h, x1 = 0, y1 = 0;
      for (let i = 0; i < points.length; i++) {
        if (i) length += Math.hypot(points[i][0] - points[i - 1][0], points[i][1] - points[i - 1][1]);
        x0 = Math.min(x0, points[i][0]); x1 = Math.max(x1, points[i][0]); y0 = Math.min(y0, points[i][1]); y1 = Math.max(y1, points[i][1]);
      }
      const col = oklabToLin([lab[0] + R(-1, 1) * broken * .5, lab[1] + R(-1, 1) * broken, lab[2] + R(-1, 1) * broken]).map(v => Math.max(0, v));
      const brush = newBrush({ seed: Math.floor(rnd() * 4294967295), count: clamp(Math.round(width * .95), 3, 128), capacity: Math.max(1, layer.load * width * length * layer.pressure) });
      dragBrush(brush, surface, { points, width, pressure: layer.pressure, seed: strokes, profile: layer.size > 8 ? 'brush-pen' : 'ink-pen' }, { target: wet });
      const m = width + 2, i0 = clamp(Math.floor(x0 - m), 0, w - 1), i1 = clamp(Math.ceil(x1 + m), 0, w - 1), j0 = clamp(Math.floor(y0 - m), 0, h - 1), j1 = clamp(Math.ceil(y1 + m), 0, h - 1);
      // Wet into wet: the brush takes up some of what it is dragged through, so a stroke leans
      // towards the passage it crosses and no two of one colour come out alike.
      const under = [0, 0, 0];
      let mass = 0;
      for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
        const k = j * w + i, d = wet[k];
        if (!d) continue;
        const a = -Math.expm1(-body * d);
        for (let c = 0; c < 3; c++) under[c] += canvas[3 * k + c] * a;
        mass += a;
      }
      if (mass) for (let c = 0; c < 3; c++) col[c] += (under[c] / mass - col[c]) * pickup;
      for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
        const k = j * w + i, d = wet[k];
        if (!d) continue;
        wet[k] = 0;
        const a = -Math.expm1(-body * d);
        for (let c = 0; c < 3; c++) canvas[3 * k + c] += (col[c] - canvas[3 * k + c]) * a;
        height[k] = height[k] * (1 - .6 * a) + thick * a * a;
      }
    }
    strokes++;
  }
  // Cutting in: the brush is set down inside its own colour, so its side, not its middle, meets the edge.
  const RING = [[0, 0], [1, 0], [.7, .7], [0, 1], [-.7, .7], [-1, 0], [-.7, -.7], [0, -1], [.7, -.7]];
  function settle(x, y, r, lab, limit) {
    let sx = 0, sy = 0, count = 0;
    for (const [u, v] of RING) {
      const i = Math.round(x + u * r), j = Math.round(y + v * r);
      if (i < 0 || j < 0 || i >= w || j >= h || far(j * w + i, lab) > limit) continue;
      sx += x + u * r; sy += y + v * r; count++;
    }
    if (!count) return null;
    // The centroid of what belongs moves less than the brush must: push on past it.
    return [clamp(x + (sx / count - x) * 1.7, 0, w - 1), clamp(y + (sy / count - y) * 1.7, 0, h - 1), count];
  }
  function stroke(x, y, layer) {
    const seed0 = Math.round(y) * w + Math.round(x), first0 = [motif[3 * seed0], motif[3 * seed0 + 1], motif[3 * seed0 + 2]];
    const home = settle(x, y, layer.size * .5, first0, layer.stop);
    if (home) { x = home[0]; y = home[1]; }
    const k0 = Math.round(y) * w + Math.round(x), here = first0;
    // Mix the pile: the mean of what lies under the brush and belongs with this spot.
    const lab = [0, 0, 0], r = layer.size / 2, step = Math.max(1, r / 4);
    let count = 0;
    for (let v = -r; v <= r; v += step) for (let u = -r; u <= r; u += step) {
      if (u * u + v * v > r * r) continue;
      const i = Math.round(x + u), j = Math.round(y + v);
      if (i < 0 || j < 0 || i >= w || j >= h || far(j * w + i, here) > .1) continue;
      for (let c = 0; c < 3; c++) lab[c] += motif[3 * (j * w + i) + c];
      count++;
    }
    for (let c = 0; c < 3; c++) lab[c] /= count || 1;
    if (!count) lab.splice(0, 3, ...here);
    const first = grain(x, y), swing = R(-.12, .12), d0 = [first[0] * Math.cos(swing) - first[1] * Math.sin(swing), first[0] * Math.sin(swing) + first[1] * Math.cos(swing)];
    const path = [[x, y]], pace = layer.size * .5;
    for (const side of [1, -1]) {
      let px = x, py = y, dx = d0[0] * side, dy = d0[1] * side;
      for (let s = 0; s < layer.reach / 2; s++) {
        const nx = px + dx * pace, ny = py + dy * pace;
        const tx = nx + dx * layer.size * .45, ty = ny + dy * layer.size * .45;
        if (nx < 0 || ny < 0 || nx > w - 1 || ny > h - 1 || far(Math.round(ny) * w + Math.round(nx), lab) > layer.stop) break;
        if (tx >= 0 && ty >= 0 && tx <= w - 1 && ty <= h - 1 && far(Math.round(ty) * w + Math.round(tx), lab) > layer.stop) break;
        const sit = settle(nx, ny, layer.size * .5, lab, layer.stop);
        if (!sit || sit[2] < 3) break;
        const mx = .5 * (nx + sit[0]), my = .5 * (ny + sit[1]);
        side > 0 ? path.push([mx, my]) : path.unshift([mx, my]);
        const g = grain(nx, ny), along = g[0] * dx + g[1] * dy < 0 ? -1 : 1;
        dx = .6 * dx + .4 * g[0] * along; dy = .6 * dy + .4 * g[1] * along;
        const l = Math.hypot(dx, dy) || 1;
        dx /= l; dy /= l; px = nx; py = ny;
      }
    }
    if (path.length < 2) path.push([x + d0[0] * layer.size * .4, y + d0[1] * layer.size * .4]);
    // Colour is broken more in the light than in the shadow, which stays quiet.
    const shade = seen.owner[k0] > 0 && !seen.lit[k0];
    lay(path, layer, lab, shade ? .007 : .018, shade);
  }
  for (const layer of layers) {
    const cell = Math.max(3, Math.round(layer.size * .6)), cols = Math.ceil(w / cell), rows = Math.ceil(h / cell), order = Array.from({ length: cols * rows }, (_, i) => i);
    // Darks first and lights over them, loosely: the order a painter works in.
    const rank = order.map(at => soft[clamp(Math.floor(at / cols) * cell + (cell >> 1), 0, h - 1) * w + clamp((at % cols) * cell + (cell >> 1), 0, w - 1)] + R(-.12, .12));
    order.sort((p, q) => rank[p] - rank[q] || p - q);
    const probe = Math.max(1, Math.floor(cell / 4));
    for (const at of order) {
      const cx = (at % cols) * cell, cy = Math.floor(at / cols) * cell;
      if (layer.error === undefined) { stroke(clamp(cx + R(.2, .8) * cell, 0, w - 1), clamp(cy + R(.2, .8) * cell, 0, h - 1), layer); continue; }
      let sum = 0, count = 0, worst = -1, wx = 0, wy = 0;
      for (let j = cy; j < Math.min(h, cy + cell); j += probe) for (let i = cx; i < Math.min(w, cx + cell); i += probe) {
        const k = j * w + i, e = gap(k, [motif[3 * k], motif[3 * k + 1], motif[3 * k + 2]]);
        sum += e; count++;
        if (e > worst) { worst = e; wx = i; wy = j; }
      }
      if (count && sum / count > layer.error) stroke(wx, wy, layer);
    }
  }
  // Last, the accents: the few lightest lights and darkest darks, each one loaded touch.
  const marks = [];
  for (let y = 3; y < h - 3; y += 5) for (let x = 3; x < w - 3; x += 5) {
    let best = 0, bx = x, by = y;
    for (let j = y - 2; j <= y + 2; j++) for (let i = x - 2; i <= x + 2; i++) { const d = motif[3 * (j * w + i)] - soft[j * w + i]; if (Math.abs(d) > Math.abs(best)) { best = d; bx = i; by = j; } }
    if (Math.abs(best) <= .09) continue;
    const own = seen.owner[by * w + bx], lit = seen.lit[by * w + bx];
    let inside = true;
    for (const [u, v] of RING) { const i = clamp(Math.round(bx + u * 5), 0, w - 1), j = clamp(Math.round(by + v * 5), 0, h - 1); if (seen.owner[j * w + i] !== own || seen.lit[j * w + i] !== lit) inside = false; }
    if (inside) marks.push([Math.abs(best), bx, by]);
  }
  marks.sort((a, b) => b[0] - a[0] || a[2] - b[2] || a[1] - b[1]);
  // A touch is drawn, not dotted: it runs along the thing it states for as far as that thing goes.
  const touch = { size: 3.2, reach: 14, stop: .07, bands: 1, load: 2.5, pressure: .95, body: 5, thick: 1.6, pickup: .05 };
  for (const [, x, y] of marks.slice(0, accents)) stroke(x, y, touch);
  // Sand: a fixed pool of small touches, moved to wherever the picture still stands off from the
  // motif. It is spent on the few passages that need it and the rest stays as the brush left it.
  let fit = null;
  if (sand?.n) {
    // The pool is scored against the motif, or against the motif bearing a photograph's particulars.
    let target = sand.particulars ? bear(motif, sand.particulars) : motif;
    // Massing is a choice about the big shapes, and it quiets everything inside them, the grain of
    // a wall with the rest. With `keep`, the pool is scored against the motif's masses bearing the
    // lit picture's own fine detail instead: what lies finer than a brush is the sand's to state,
    // at the strength the plate stated it.
    if (sand.keep > 0) {
      const plain = massMotif(picture, { light: 1, shade: 1, join: 0, chroma: 1 }), R = Math.max(2, Math.round(w / 240)), fine = new Float32Array(3 * n), row = new Float32Array(3 * n);
      const coarse = from => {
        for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) for (let c = 0; c < 3; c++) { let sum = 0; for (let o = -R; o <= R; o++) sum += from[3 * (y * w + clamp(x + o, 0, w - 1)) + c]; row[3 * (y * w + x) + c] = sum / (2 * R + 1); }
        for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) for (let c = 0; c < 3; c++) { let sum = 0; for (let o = -R; o <= R; o++) sum += row[3 * (clamp(y + o, 0, h - 1) * w + x) + c]; fine[3 * (y * w + x) + c] = sum / (2 * R + 1); }
        return fine;
      };
      const out = Float32Array.from(target);
      coarse(plain); for (let k = 0; k < 3 * n; k++) out[k] += sand.keep * (plain[k] - fine[k]);
      coarse(target); for (let k = 0; k < 3 * n; k++) out[k] -= sand.keep * (target[k] - fine[k]);
      target = out;
    }
    fit = fitSand({ w, h, canvas, seed, ...sand, target });
    canvas.set(fit.canvas);
    for (const g of fit.grains) height[Math.min(h - 1, Math.floor(g.y)) * w + Math.min(w - 1, Math.floor(g.x))] += .5;
  }
  // The painting is an object: thick paint catches the room's light on one side of each ridge.
  // Thin paint lies in the sheet's tooth and shows none.
  const ridge = new Float32Array(n);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    let sum = 0;
    for (let j = -2; j <= 2; j++) for (let i = -2; i <= 2; i++) sum += height[clamp(y + j, 0, h - 1) * w + clamp(x + i, 0, w - 1)];
    ridge[y * w + x] = sum / 25;
  }
  const rgb = new Uint8ClampedArray(3 * n);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const k = y * w + x, a = ridge[clamp(y - 1, 0, h - 1) * w + clamp(x - 1, 0, w - 1)], b = ridge[clamp(y + 1, 0, h - 1) * w + clamp(x + 1, 0, w - 1)];
    const relief = 1 + clamp((b - a) * impasto, -.05, .06);
    for (let c = 0; c < 3; c++) rgb[3 * k + c] = encode(clamp(canvas[3 * k + c] * relief, 0, 1));
  }
  return { w, h, rgb, strokes, height, sand: fit && { pool: fit.pool, laid: fit.grains.length, score: fit.score, tiles: fit.tiles, cols: fit.cols, rows: fit.rows } };
}
