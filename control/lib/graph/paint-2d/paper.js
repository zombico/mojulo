// Flat analogue of the actor sand tattoo. Accumulate grains in page coordinates,
// bake once, keep light, type and illustrations independent of the stock.
import { STOCKS } from './materials.js';
import { mulberry32 } from '../city/plan/dice.js';

export function readParchment(value) {
  if (value === undefined || value === false) return null;
  const spec = value === true ? {} : value;
  if (!spec || typeof spec !== 'object' || Array.isArray(spec) ||
      Object.keys(spec).some(k => !['seed', 'wear', 'sizing', 'stock'].includes(k))) {
    throw Error('publication: parchment takes true, false or { seed, wear, sizing, stock }');
  }
  const { seed = 1, wear = 0.55 } = spec;
  if (!Number.isInteger(seed) || seed < 0 || seed > 0xffffffff) throw Error('publication: parchment.seed is a uint32');
  if (!Number.isFinite(wear) || wear < 0 || wear > 1) throw Error('publication: parchment.wear is 0 to 1');
  const { sizing, stock } = spec;
  if (stock !== undefined && (typeof stock !== 'string' || !Object.hasOwn(STOCKS, stock))) {
    throw Error('publication: parchment.stock takes ' + Object.keys(STOCKS).join(', '));
  }
  if (sizing !== undefined && (!Number.isFinite(sizing) || sizing < 0 || sizing > 1)) throw Error('publication: parchment.sizing is 0 to 1');
  return { seed, wear, ...(stock ? { stock } : {}), ...(sizing === undefined ? {} : { sizing }) };
}

export function paperGrain({ seed, wear, stock = 'parchment', sizing = STOCKS[stock].sizing }, { fibres = false } = {}) {
  const profile = STOCKS[stock];
  const random = mulberry32(seed), w = 448, h = 608;
  const density = new Float32Array(w * h);
  // Only wet proofs need the directional weights of the original fibre deposits.
  const alongX = fibres ? new Float32Array(w * h) : null;
  const alongY = fibres ? new Float32Array(w * h) : null;
  // A compact, soft footprint lets adjacent deposits merge into a tide mark.
  function deposit(x, y, r, load, axis) {
    for (let j = Math.max(0, Math.ceil(y - r)); j <= Math.min(h - 1, y + r); j++) {
      for (let i = Math.max(0, Math.ceil(x - r)); i <= Math.min(w - 1, x + r); i++) {
        const t = 1 - ((i - x) ** 2 + (j - y) ** 2) / (r * r);
        if (t <= 0) continue;
        const at = j * w + i;
        density[at] += load * t * t;
        if (fibres && axis !== undefined) {
          alongX[at] += axis * t * t;
          alongY[at] += (1 - axis) * t * t;
        }
      }
    }
  }
  // Large washes, soft clumps, then individual flecks and dragged fibres.
  for (const [count, radius, strength] of [[110, 93, 5], [3200, 14, 4], [16000, 3, 6], [2200, 1.8, 38]]) {
    for (let i = 0; i < count; i++) {
      deposit(random() * w, random() * h, radius * (.4 + .6 * random()), strength * (random() - .37));
    }
  }
  for (let i = 0; i < 3600; i++) {
    const x = w * random(), y = h * random(), a = random() * Math.PI, load = (random() - .5) * 18 * profile.fibre;
    const length = (3 + random() * 12) * profile.length;
    for (let k = 0; k < length; k++) deposit(x + k * Math.cos(a), y + k * Math.sin(a), 1.1, load, Math.cos(a) ** 2);
  }
  // Uneven handling and water collecting at the outer edges.
  for (let i = 0; i < 170; i++) {
    const side = i % 4;
    deposit(side < 2 ? side * w : random() * w, side < 2 ? random() * h : (side - 2) * h,
      4 + random() ** 2 * 64, random() * 22 * wear);
  }
  const capacity = new Float32Array(w * h), damage = new Float32Array(w * h);
  const rgb = new Uint8Array(w * h * 3), relief = new Float32Array(w * h);
  // Short clustered deposits make the hollows of a cold-pressed sheet.
  if (stock === 'coldpress') {
    for (let k = 0; k < 23000; k++) deposit(random() * w, random() * h, 1.6 + random() * 3, (random() - .5) * 24);
  }
  for (let i = 0; i < density.length; i++) {
    const x = i % w, y = Math.floor(i / w);
    const edge = Math.min(x, w - x - 1, y, h - y - 1);
    // Laid and chain lines follow the wire screen that formed the sheet.
    const wire = stock === 'laid' ? (y % 6 === 0 ? 7 : y % 6 === 1 ? -5 : 0) + (x % 78 < 2 ? 6 : 0) : 0;
    const d = density[i] + (random() - .5) * 10 + wire;
    relief[i] = Math.tanh((d - 2) / 6) * profile.tooth;
    const stain = wear * (9 + 30 * Math.exp(-edge / 11) + 25 * Math.exp(-edge / 2));
    // Dark clumps hold more pigment. Surface sizing closes the pores.
    // A worn edge also exposes more of the deposited pigment.
    capacity[i] = (1 - sizing) * 1.65 * profile.pores / (1 + Math.exp(-(d - 3) / 2.4));
    damage[i] = wear * Math.exp(-edge / 24);
    const tone = Math.max(-6, Math.min(78, 2 * Math.round((d * (.6 + wear) * profile.grain + stain * profile.age) / 2)));
    for (let c = 0; c < 3; c++) {
      const falloff = stock === 'parchment' ? [1, 1.34, 1.68][c] : 1;
      rgb[3 * i + c] = Math.max(0, Math.min(255, profile.base[c] - falloff * tone));
    }
  }
  return { w, h, rgb, capacity, damage, alongX, alongY, relief, stock };
}
