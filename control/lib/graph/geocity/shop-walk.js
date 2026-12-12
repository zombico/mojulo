// A walking shot spends its detail on already placed shop bays. It cannot lay out a street,
// open a wall or stand furniture: the frontage and the terrain have already done those jobs.
import { FACINGS, FRONTAGE, TINT } from './frontage.js';
import { streamOf, strHash } from '../city/plan/dice.js';
import { tenantOf } from '../retail/store-enter.js';
import { resolveCard } from '../retail/store-cards.js';
import { signInk } from '../city/street-signs.js';
import { litFactor, scaleHex } from '../polygonizer/vexar.js';

export function readShopWalk(v) {
  if (v === undefined || v === false) return null;
  if (!v || typeof v !== 'object' || Array.isArray(v)) throw new Error('geocity.shopWalk needs { path, radius?, limit? }');
  for (const k of Object.keys(v)) if (!['path', 'radius', 'limit', 'destination', 'families', 'familySeed'].includes(k)) throw new Error('unknown geocity.shopWalk.' + k);
  if (v.families !== undefined && typeof v.families !== 'boolean') throw new Error('geocity.shopWalk.families is boolean');
  if (v.familySeed !== undefined && (!v.families || !Number.isSafeInteger(v.familySeed)))
    throw new Error('geocity.shopWalk.familySeed needs a safe integer and families: true');
  const { path, radius = 16, limit = 24, destination } = v;
  if (!Array.isArray(path) || path.length < 2 || path.length > 32 || !Array.from(path).every(p => Array.isArray(p) &&
    p.length === 2 && Number.isFinite(p[0]) && Number.isFinite(p[1]))) throw new Error('geocity.shopWalk.path is 2–32 [x,y] points in metres');
  if (!path.some(([x, y]) => x !== path[0][0] || y !== path[0][1])) throw new Error('geocity.shopWalk.path needs a nonzero length');
  if (!(Number.isFinite(radius) && radius > 0 && radius <= 60)) throw new Error('geocity.shopWalk.radius is positive, up to 60 m');
  if (!(Number.isInteger(limit) && limit > 0 && limit <= 32)) throw new Error('geocity.shopWalk.limit is 1–32 bays');
  if (destination !== undefined && !(Array.isArray(destination) && destination.length === 2 &&
    Number.isFinite(destination[0]) && Number.isFinite(destination[1]))) throw new Error('geocity.shopWalk.destination is [x,y] in metres');
  return { path: path.map(p => p.slice()), radius, limit, ...(v.families ? { families: true } : {}),
    ...(v.familySeed !== undefined ? { familySeed: v.familySeed } : {}), ...(destination ? { destination: destination.slice() } : {}) };
}

// Nearest point on the *street* side of the wall. A path behind a block does not spend
// the budget on its far side. Repeated points harmless; ties keep the planner's order.
function reach(path, [x, y], [nx, ny]) {
  let d = Infinity;
  for (let i = 1; i < path.length; i++) {
    const [a, b] = path[i - 1], dx = path[i][0] - a, dy = path[i][1] - b;
    const t = Math.max(0, Math.min(1, ((x - a) * dx + (y - b) * dy) / (dx * dx + dy * dy || 1)));
    const u = a + t * dx - x, v = b + t * dy - y;
    if (u * nx + v * ny >= 0) d = Math.min(d, Math.hypot(u, v));
  }
  return d;
}

const LABELS = { apparel: 'THREAD', diner: 'DINER', bookstore: 'BOOKS', homewares: 'HOME', electronics: 'AUDIO',
  pharmacy: 'PHARMACY', convenience: 'MARKET', cafe: 'CAFE', food: 'KITCHEN', pawn: 'PAWN' };

// Called at the end of a bay's native throws, even on an enterable row whose individual
// floors may have sunk. Keep references only to the nearest K; never advance the wall RNG.
export function collectShops(spec, seed, entered, cards) {
  const candidates = [], stores = new Map(entered.map(e => [e.id, e]));
  function observe(block, facing, wall, i, width, pieces, lot) {
    const frame = pieces.find(p => /^shop(open)?-frame:/.test(p.key));
    const d = reach(spec.path, frame.pos, FACINGS[facing]);
    if (!(d <= spec.radius) || (candidates.length === spec.limit && candidates.at(-1).d <= d)) return;
    candidates.push({ block, facing, wall, i, width, pieces, frame, d, lot });
    candidates.sort((a, b) => a.d - b.d);
    if (candidates.length > spec.limit) candidates.pop();
  }
  function finish(pavingAt) {
    const detail = [], bays = [];
    for (const { block, facing, wall, i, width, pieces, frame, d, lot } of candidates) {
      const at = frame.pos, [nx, ny] = FACINGS[facing], N = [nx, ny, 0], has = key => pieces.some(p => p.key.startsWith(key));
      const enterable = has('shopopen-'), closed = has('shutter-'), awning = has('awning-');
      // Reuse the exact ID and lease the scene hands to jobs, or the actual store behind a walk-in.
      const id = enterable ? [block.id, facing, wall.a.map(Math.round).join(','), i].join(':')
        : 'front-' + [block.id, facing, at.slice(0, 2).map(Math.round).join(',')].join(':');
      const store = stores.get(id);
      const card = store?.S.card ?? (cards === undefined && has('life:cafe') ? 'cafe'
        : tenantOf(block.kind === 'edge' ? 'avenue' : 'main-street', streamOf(seed, 'tenant', id), { cards }));
      const paint = resolveCard(card)?.finishes?.sign ?? '#315360', label = LABELS[card] ?? 'SHOP';
      const offset = (enterable ? FRONTAGE.shop.open : FRONTAGE.shop.door).u * width / FRONTAGE.shop.w;
      const door = [at[0] - ny * offset, at[1] + nx * offset, at[2]];
      // A block's walls stand at one pad height; a long row can span several of its
      // *drawn* paving terraces. Seat only the display repeats on the pad under the
      // threshold. A real store already has a floor, a sunk threshold or a forecourt.
      const floor = !enterable && pavingAt ? pavingAt(block, door[0] + nx * 0.22, door[1] + ny * 0.22) : null;
      if (Number.isFinite(floor)) {
        door[2] = floor;
        for (const p of pieces) if (!p.key.startsWith('life:')) p.pos[2] = floor;
      }
      const tier = d <= spec.radius * 0.55 ? 'near' : 'middle';
      const bay = { id, at, N, width, door, card, label, state: closed ? 'closed' : 'open', enterable, awning, tier };
      // Each native stamp owns its tint array. Its transform shares that array (not its
      // palette or template). A lease colours its fascia, bracket board and canopy together.
      for (const p of pieces) if (/^(shop(open)?-sign|blade-board|awning-awning):/.test(p.key)) {
        p.tint.splice(0, 3, ...TINT(paint));
      }
      // Tone down the original ice-white window panel to a warm lamp behind the display.
      const interior = pieces.find(p => p.key.startsWith('interior-lit:'));
      if (interior) interior.tint.splice(0, 3, ...TINT('#eec182'));
      bays.push(bay);
      detail.push({ bay, scale: frame.scale, paint, lit: has('interior-'), facing, ...(spec.families && lot && !enterable ? { lot, wall, i } : {}) });
    }
    return { bays, detail };
  }
  return { observe, finish };
}

export function shopWalkRepeats({ detail }, light, frontLit, kit) {
  return detail.map(({ bay, scale, paint, lit, facing }) => {
    const { N: [nx, ny], label, tier, card, state, enterable } = bay;
    const key = strHash(bay.id), template = [], normal = [nx, ny, 0];
    // A lit bay lights its lettering and merchandise as well as its window; the
    // stock interior template carries its own light, even at night.
    const shade = Math.max(lit ? 0.86 : 0, litFactor(normal, light));
    const face = (points, y, tint) => template.push({
      corners: points.map(([u, v]) => [nx * y - ny * u, ny * y + nx * u, v]), normal,
      fill: frontLit ? tint : scaleHex(tint, shade),
    });
    const panel = (x, y, z, w, h, tint) => face([[x, z], [x + w, z], [x + w, z + h], [x, z + h]], y, tint);
    const cream = '#fff0cb', brass = '#dab271', ink = '#182731';
    const text = (s, x, y, z, width, height, color) => {
      for (const tri of signInk(s, width, height, z, height * 0.72)) face(tri.map(([u, v]) => [x + u, v]), y, color);
    };
    // Lettering stands clear of the original fascia, with or without streetDetail.polish.
    const letters = TINT(paint).reduce((s, c) => s + c, 0) > 1.5 ? ink : cream;
    text(label, 0, 0.255, 3.36, 4.42, 0.59, letters);
    for (const z of [3.395, 3.895]) panel(-2.39, 0.251, z, 4.78, 0.025, brass);
    if (tier === 'near') {
      if (state === 'closed') {
        for (let j = 0; j < 15; j++) panel(-2.18, 0.1, 0.15 + j * 0.19, 4.36, 0.018, '#626a71');
        panel(-0.87, 0.108, 1.32, 1.74, 0.50, ink);
        text('CLOSED', 0, 0.119, 1.32, 1.74, 0.50, cream);
      } else if (!enterable) {
        // Two window lights either side of the existing mullion; a shallow window display
        // in front of the shop's glass, never in an open doorway or on the pavement.
        const stock = [paint, '#bf724e', brass, '#67887f', '#e8d1a0'];
        const books = card === 'bookstore', food = ['diner', 'cafe', 'food'].includes(card);
        panel(-2.14, 0.073, 0.62, 1.47, 1.77, lit ? '#744c37' : ink);
        for (let row = 0; row < 3; row++) {
          const low = 0.68 + row * 0.54;
          panel(-2.13, 0.09, low, 1.46, 0.065, brass);
          const n = books ? 10 : food ? 4 : 6;
          for (let i = 0; i < n; i++) {
            const w = 1.38 / n, k = key + i * 7 + row * 3;
            panel(-2.09 + i * w, 0.083, low + 0.065, w * 0.82, (food ? 0.08 : 0.21) + k % 4 * 0.051, stock[k % stock.length]);
          }
        }
        // The display card is one of the tenant's own colours. A book or dining room
        // gets a list; a market gets a fruit motif, apparel a shirt on its rail.
        panel(0.03, 0.078, 1.14, 0.68, 0.96, cream);
        panel(0.08, 0.09, 1.56, 0.58, 0.49, paint);
        if (card === 'apparel') {
          panel(0.25, 0.099, 1.64, 0.23, 0.35, cream);
          face([[0.48, 1.84], [0.57, 1.80], [0.60, 1.91], [0.48, 1.99]], 0.099, cream);
          face([[0.25, 1.99], [0.14, 1.91], [0.17, 1.80], [0.25, 1.84]], 0.099, cream);
        } else if (card === 'convenience') {
          face([[0.31, 1.64], [0.43, 1.64], [0.52, 1.81], [0.22, 1.81]], 0.099, '#e6733b');
          face([[0.22, 1.81], [0.52, 1.81], [0.45, 1.89], [0.29, 1.89]], 0.099, '#e6733b');
          face([[0.37, 1.91], [0.52, 1.94], [0.48, 1.99]], 0.099, cream);
        } else {
          for (let j = 0; j < 4; j++) panel(0.17, 0.099, 1.65 + j * 0.086, 0.26 + (j % 2) * 0.12, 0.02, brass);
        }
        for (let j = 0; j < 3; j++) panel(0.12, 0.09, 1.24 + j * 0.092, j === 0 ? 0.28 : 0.48, 0.029, ink);
        panel(1.34, 0.074, 0.77, 0.044, 0.62, brass);
        panel(1.47, 0.069, 1.45, 0.54, 0.27, ink);
        text('OPEN', 1.74, 0.079, 1.45, 0.61, 0.27, cream);
      }
    }
    return { group: 'geocity:lease-' + facing + '-' + bay.id, template: frontLit ? frontLit(template) : template,
      transforms: [{ pos: bay.at, ...(scale ? { scale } : {}) }], near: 90, occlude: false, ...kit };
  });
}
