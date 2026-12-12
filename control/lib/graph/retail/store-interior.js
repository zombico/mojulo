// An entered shop already has a plan and fixtures. Dress its sales floor in
// the template's frame, leaving the door, shelves, cells and collision alone.
// Geometry and vertex colours work in compact repeats without new atlases or
// one live light per tenant.
import { hexToRgb, rgbToHex } from '../polygonizer/vexar.js';

const PROFILES = Object.freeze({
  bookstore:   { floor: 'boards', trim: '#4a5743', wall: '#d8ccb0', ceiling: '#eee6d5', lamp: '#ffe3b6', round: true },
  cafe:        { floor: 'boards', trim: '#72503d', wall: '#e7d6c0', ceiling: '#e9dbcb', lamp: '#ffe5ba', round: true },
  diner:       { floor: 'checker', trim: '#9f3a35', wall: '#eee1cc', ceiling: '#f1e9dc', lamp: '#fff1d8' },
  convenience: { floor: 'tile', trim: '#23765e', wall: '#e7eee4', ceiling: '#e9ece7', lamp: '#f3fbff' },
  pharmacy:    { floor: 'tile', trim: '#3f817a', wall: '#edf1ef', ceiling: '#f4f6f5', lamp: '#efffff' },
  electronics: { floor: 'tile', trim: '#415873', wall: '#dae0e8', ceiling: '#e0e6ed', lamp: '#e7f3ff' },
});
const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
const mix = (a, b, t) => rgbToHex(a.map((c, i) => c + (b[i] - c) * t));
const r5 = (v) => Math.round(v * 1e5) / 1e5 + 0;
const range = (f, k) => [Math.min(...f.corners.map((p) => p[k])), Math.max(...f.corners.map((p) => p[k]))];
const quad = (x0, x1, y0, y1, z) => [[x0, y0, z], [x1, y0, z], [x1, y1, z], [x0, y1, z]];
const noise = (a, b) => ((Math.imul(a + 1, 0x45d9f3b) ^ Math.imul(b + 1, 0x119de1f3)) >>> 13 & 31) / 31;

function paving(floor, style, sales, allowance) {
  const [x0, x1] = range(floor, 0), [y0, y1] = range(floor, 1), Z = floor.corners[0][2];
  const base = hexToRgb(floor.fill), boards = style === 'boards', checks = style === 'checker', out = [];
  const stepX = boards ? 0.28 : checks ? 0.54 : 0.72, stepY = boards ? 2.3 : stepX;
  const w = x1 - x0, d = sales - y0;
  if (!(w > 0 && d > 0) || allowance < 14) return out;
  const step = Math.max(1, Math.sqrt((Math.ceil(w / stepX) * (Math.ceil(d / stepY) + 1)) / allowance));
  const cols = Math.min(Math.ceil(w / (stepX * step)), Math.floor(allowance / 3));
  const rows = Math.max(1, Math.floor(allowance / cols) - (boards ? 1 : 0));
  const dx = w / cols, dy = Math.max(stepY * step, d / rows), gap = boards ? 0.004 : 0.009;
  for (let i = 0; i < cols; i++) {
    const a = x0 + i * dx + gap, b = x0 + (i + 1) * dx - gap, stagger = boards ? ((i * 2) % 5) / 5 : 0;
    let j = 0;
    for (let start = y0 - dy * stagger; start < sales - 0.01; start += dy, j++) {
      const c = Math.max(y0, start) + gap, e = Math.min(sales, start + dy) - gap;
      if (e - c < 0.01) continue;
      const t = noise(i, j), color = checks ? ((i + j) % 2 ? '#665d56' : '#e1d7c5')
        : mix(base, t < 0.5 ? [56, 41, 30] : [255, 252, 239], boards ? 0.07 + 0.11 * Math.abs(2 * t - 1) : 0.015 + 0.04 * Math.abs(2 * t - 1));
      out.push({ corners: quad(a, b, c, e, Z + 0.0015).map((p) => p.map(r5)), normal: [0, 0, 1], fill: color, part: 'sales-floor' });
    }
  }
  // A whole field or none. Never taper the pattern because the allowance ran
  // out mid-row. The service cells retain the existing slab.
  return out.length <= allowance && y1 >= sales - 0.001 ? out : [];
}

function ceilingFixture(out, [x, y, z], style) {
  const light = style.lamp, surround = style.round ? '#474136' : '#7c8386', h = style.round ? 0.08 : 0.055;
  if (style.round) {
    const ring = (r, zz) => Array.from({ length: 10 }, (_, k) => [x + r * Math.cos(Math.PI * k / 5), y + r * Math.sin(Math.PI * k / 5), zz].map(r5));
    const A = ring(0.16, z), B = ring(0.22, z - h);
    for (let i = 0; i < 10; i++) {
      const j = (i + 1) % 10, a = (i + 0.5) * Math.PI / 5;
      out.push({ corners: [A[i], B[i], B[j], A[j]], normal: [Math.cos(a), Math.sin(a), 0.6], fill: surround, part: 'lighting' });
    }
    out.push({ corners: B.slice().reverse(), normal: [0, 0, -1], fill: light, part: 'lighting' });
  } else {
    const A = quad(x - 0.11, x + 0.11, y - 0.61, y + 0.61, z), B = quad(x - 0.09, x + 0.09, y - 0.58, y + 0.58, z - h);
    for (const [i, n] of [[0, [0, -1, 0]], [1, [1, 0, 0]], [2, [0, 1, 0]], [3, [-1, 0, 0]]]) {
      const j = (i + 1) % 4;
      out.push({ corners: [A[i], B[i], B[j], A[j]], normal: n, fill: surround, part: 'lighting' });
    }
    out.push({ corners: B.slice().reverse(), normal: [0, 0, -1], fill: light, part: 'lighting' });
  }
}

export function dressStoreInterior(faces, { card, inside, sales, limit, ceilingRows = false }) {
  const finish = card.finishes ?? {}, floor = faces.find((f) => f.part === 'floor' && f.normal[2] > 0.9);
  const style = PROFILES[card.id] ?? {
    floor: finish.floor === 'floorboards' ? 'boards' : 'tile', trim: finish.sign ?? '#61574b',
    wall: finish.paint ?? '#e5dfd3', ceiling: '#eee9df', lamp: '#fff0d4', round: finish.floor === 'floorboards',
  };
  const allowance = Math.max(0, Math.min(limit - faces.length, 250)), lights = [], fixtures = [];
  const yEnd = Math.min(sales, inside.y1), mid = (inside.x0 + inside.x1) / 2, span = inside.x1 - inside.x0;
  const cols = span >= 6 ? [mid - span * 0.24, mid + span * 0.24] : [mid];
  for (const x of cols) for (let y = 1.9; y < yEnd - 0.65; y += 2.7) {
    const p = [x, y, inside.h - 0.014];
    lights.push(p);
    // Existing pendant runs are physical pieces on some cards; keep them,
    // rather than crowding the ceiling with a second family of lights.
    if (!ceilingRows) ceilingFixture(fixtures, p, style);
  }
  if (fixtures.length > allowance) fixtures.length = 0;
  const trim = hexToRgb(style.trim), wall = hexToRgb(style.wall), ceiling = hexToRgb(style.ceiling), lamp = hexToRgb(style.lamp);
  function lightAt(c, p, n, mode) {
    const window = Math.exp(-Math.max(p[1], 0) / 2.6), insideSales = p[1] <= yEnd + 0.1;
    const artificial = insideSales ? lights.reduce((max, [x, y, z]) => {
      const dx = p[0] - x, dy = p[1] - y, dz = p[2] - z, r2 = dx*dx + dy*dy + 0.4*dz*dz;
      return Math.max(max, Math.exp(-r2 / 4.7));
    }, 0) : 0;
    const br = mode === 'sales-floor' ? 0.89 + 0.16 * window + 0.11 * artificial
      : mode === 'ceiling' ? 0.91 + 0.08 * window + 0.06 * artificial
        : 0.9 + 0.13 * window + 0.12 * artificial + (n?.[2] > 0.6 ? 0.04 : 0);
    return mix(c.map((v) => clamp(v * br, 0, 255)), lamp, artificial * (mode ? 0.053 : 0.032));
  }
  const insideWall = (f) => {
    const N = f.normal, [a, b] = range(f, 1);
    return N && Math.abs(N[2]) < 0.1 && a >= -0.005 && b <= inside.y1 + 0.01
      && ((N[0] > 0.9 && Math.abs(range(f, 0)[0] - inside.x0) < 0.19)
        || (N[0] < -0.9 && Math.abs(range(f, 0)[0] - inside.x1) < 0.19)
        || (N[1] < -0.9 && a >= yEnd - 0.19));
  };
  // A real cut in the receiving wall makes a clean rail line without laying
  // a second wall over the trim or blocking a doorway.
  const rail = 1.02;
  let left = allowance - fixtures.length;
  const panelled = new Map();
  if (finish.wall === 'wainscot') for (const f of faces) {
    if (f.part !== 'wall' || f.corners.length !== 4 || !insideWall(f) || range(f, 1)[1] > yEnd + 0.19) continue;
    const [lo, hi] = range(f, 2);
    if (!f.corners.every((p) => Math.abs(p[2] - lo) < 1e-5 || Math.abs(p[2] - hi) < 1e-5)) continue;
    if (lo < rail - 0.03 && hi > rail + 0.03 && left > 0) {
      const lower = { ...f, corners: f.corners.map(([x, y, z]) => [x, y, Math.min(z, rail)]) };
      const upper = { ...f, corners: f.corners.map(([x, y, z]) => [x, y, Math.max(z, rail)]) };
      panelled.set(f, [[lower, true], [upper, false]]);
      left--;
    } else if (hi <= rail) panelled.set(f, [[f, true]]);
  }
  const tiles = floor ? paving(floor, style.floor, yEnd, left) : [];
  return [...faces, ...tiles].flatMap((f) => panelled.get(f) ?? [[f, false]]).map(([f, panel]) => {
    const part = f === floor ? 'sales-floor' : f.part, rgb = hexToRgb(f.fill), W = part === 'wall' && insideWall(f);
    const base = f === floor && tiles.length ? rgb.map((v) => v * (style.floor === 'boards' ? 0.61 : 0.77)) : rgb;
    const cornerFills = f.corners.map((p) => {
      let c = base;
      if (W && p[1] < yEnd + 0.19) {
        const low = panel ? 0.86 : finish.wall === 'wainscot' ? 0 : clamp((0.58 - p[2]) / 0.58, 0, 1) * 0.24;
        c = wall.map((v, i) => v + (trim[i] - v) * low);
      } else if (part === 'ceiling') c = ceiling;
      return lightAt(c, p, f.normal, part);
    });
    return { ...f, fill: cornerFills[0], cornerFills };
  }).concat(fixtures);
}
