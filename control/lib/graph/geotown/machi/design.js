/**
 * THE MACHI, DESIGNED — a post town's map laid before anything is drawn, layer by layer, pure. Each layer reads only the
 * layers before it and rolls only its own dice (city/plan/dice.js `streamOf`, a stream per layer and key).
 *
 *   1 street   the lane along x, in its region's section (no kerb, no walk: a gutter each edge); the road on beyond
 *              the town's west end through the fields; the shrine's precinct closing its east end
 *   2 lots     each row cut along the lane into its block's lots (a free-standing house at each end, townhouses
 *              between), narrow lanes (roji) between them at the region's stride back to the fields; the townhouses'
 *              frontages spread to fill the row exactly inside their rails
 *   3 plans    each lot its own plan in its own frame: a townhouse its house to the lane, its pocket court and corridor,
 *              its back wing, its garden and storehouse; a free-standing house its stall inside its gate, its body on
 *              the side away from the sun, its garden to the south (whichever side its lane is)
 *   4 fields   the land round the town cut into paddies, each level within its bunds, terraced on the land
 *   5 levels   the land (geotown/design.js geotownLand): the lane on the streets' ground, each lot a pad at its front
 *   6 ledger   every square metre one surface (plan.js SURFACES), summed
 *
 *   readMachi(spec) → the plan as the design reads it
 *   designMachi(spec, { seed, field? }) → { spec, seed, region, block, frame, lane, rows, lots, roji, shrine, paddies,
 *     land, ledger, laws }
 *
 * Metres, x east, y north, z up, the south-west corner the origin. A lot's frame is its front corner `A` on the lane's
 * edge, `ex` along its frontage and `ey` into it (ex × ey up), as the geotown speaks a plot.
 */
import { MACHI_KEYS, BLOCKS, LOTS, REGIONS } from './plan.js';
import { HILLS } from '../read.js';
import { geotownLand } from '../design.js';
import { streamOf } from '../../city/plan/dice.js';
import { machiLaws } from './laws.js';

const r3 = (v) => Math.round(v * 1000) / 1000 + 0;
const roll = (R, [lo, hi]) => lo + (hi - lo) * R();
const no = (msg) => { throw new Error(`geotown (machi): ${msg}`); };
const isObj = (v) => v !== null && typeof v === 'object' && !Array.isArray(v);
const area = (r) => Math.max(0, r[2] - r[0]) * Math.max(0, r[3] - r[1]);

export const LENGTH = Object.freeze({ least: 60, most: 480, default: 160 });
// a post town's land is gentler than a suburb's: the default hills lower
export const MACHI_HILLS = Object.freeze({ ...HILLS, height: 4 });
// the road on through the fields beyond the town's west end, and the fields beyond the shrine (m)
const ROAD_RUN = 26, EAST_RUN = 18;
// a car's stall inside a free-standing house's gate (m)
export const STALL = Object.freeze({ w: 2.6, d: 5.2 });

/** The recipe's machi plan, checked. */
export function readMachi(spec = {}) {
  if (!isObj(spec)) no(`geotown is { ${MACHI_KEYS.join(', ')} }`);
  for (const k of Object.keys(spec)) if (!MACHI_KEYS.includes(k)) no(`'${k}' is not a setting of a machi (${MACHI_KEYS.join(', ')})`);
  if (spec.plan !== 'machi') no(`plan is 'machi' (got ${JSON.stringify(spec.plan)})`);
  const block = spec.block ?? 'shukuba', region = spec.region ?? 'japan';
  if (!BLOCKS[block]) no(`block is ${Object.keys(BLOCKS).map((b) => `'${b}'`).join(', ')} (got ${JSON.stringify(spec.block)})`);
  if (!REGIONS[region]) no(`region is ${Object.keys(REGIONS).map((b) => `'${b}'`).join(', ')} (got ${JSON.stringify(spec.region)})`);
  const length = spec.length ?? LENGTH.default;
  if (!(typeof length === 'number' && length >= LENGTH.least && length <= LENGTH.most)) no(`length is the street's metres, ${LENGTH.least} to ${LENGTH.most}`);
  let hills = null;
  if (spec.hills !== false) {
    const h = spec.hills ?? {};
    if (!isObj(h)) no('hills is false (level land) or { height?, span?, from? }');
    for (const k of Object.keys(h)) if (!['height', 'span', 'from'].includes(k)) no(`hills.${k} is not a setting (height, span, from)`);
    hills = { ...MACHI_HILLS, ...h };
    if (!(typeof hills.height === 'number' && hills.height >= 0 && hills.height <= 20)) no('hills.height is metres from the land\'s lowest to its highest under the town, 0 to 20');
    if (!(typeof hills.span === 'number' && hills.span >= 100 && hills.span <= 2000)) no('hills.span is the metres the land\'s painting spans, 100 to 2000');
    if (hills.height === 0) hills = null;
  }
  for (const k of ['roji', 'shrine', 'wires']) if (spec[k] !== undefined && typeof spec[k] !== 'boolean') no(`${k} is true or false`);
  const margin = spec.margin ?? 30;
  if (!(typeof margin === 'number' && margin >= 0 && margin <= 120)) no('margin is 0 to 120 m');
  return { plan: 'machi', block, region, length, hills, roji: spec.roji ?? true, shrine: spec.shrine ?? true, wires: spec.wires ?? REGIONS[region].wires, margin };
}

/** A row's frontages: its ends' houses, its townhouses spread to fill exactly, its roji between them. */
function cutRow(L, R, Rg, spec, block) {
  const M = LOTS[block.lots.street], E = block.lots.ends ? LOTS[block.lots.ends] : null, rj = spec.roji ? Rg.roji : null;
  const ends = E ? [roll(R, E.frontage), roll(R, E.frontage)] : [], mean = (M.frontage[0] + M.frontage[1]) / 2;
  const nR = rj ? Math.max(0, Math.floor(L / ((rj.every[0] + rj.every[1]) / 2)) - 1) : 0;
  const avail = L - ends.reduce((a, b) => a + b, 0) - nR * (rj?.width ?? 0);
  // (as many townhouses as their rails let fill the row, their rolled frontages spread to fill it exactly: each scaled,
  // held to its rail, the rest shared among those still free, until none is held)
  const n = Math.max(1, Math.min(Math.floor(avail / M.frontage[0]), Math.max(Math.ceil(avail / M.frontage[1]), Math.round(avail / mean))));
  let ws = Array.from({ length: n }, () => roll(R, M.frontage)), held = new Array(n).fill(false);
  for (let t = 0; t < 12; t++) {
    const fixed = ws.reduce((a, w, i) => a + (held[i] ? w : 0), 0), free = ws.reduce((a, w, i) => a + (held[i] ? 0 : w), 0);
    if (free <= 0) break;
    const k = (avail - fixed) / free;
    let again = false;
    ws = ws.map((w, i) => { if (held[i]) return w; const v = w * k; if (v < M.frontage[0]) { held[i] = true; again = true; return M.frontage[0]; } if (v > M.frontage[1]) { held[i] = true; again = true; return M.frontage[1]; } return v; });
    if (!again) break;
  }
  // (the roji after the townhouses nearest their even stride, jittered a lot either way)
  const at = new Set();
  for (let i = 1; i <= nR; i++) at.add(Math.max(0, Math.min(n - 2, Math.round((i * n) / (nR + 1)) - 1 + Math.floor(R() * 3) - 1)));
  const seq = [];
  if (E) seq.push({ type: block.lots.ends, w: ends[0] });
  ws.forEach((w, i) => { seq.push({ type: block.lots.street, w }); if (at.has(i)) seq.push({ type: 'roji', w: rj.width }); });
  if (E) seq.push({ type: block.lots.ends, w: ends[1] });
  return seq;
}

/** A townhouse's plan in its own frame (u along its frontage, v into it): its parts as rects [u0, v0, u1, v1]. */
function machiyaPlan(w, d, R) {
  const M = LOTS.machiya;
  const h = Math.min(roll(R, M.house), d - 9), c = roll(R, M.court), side = R() < 0.5 ? 'L' : 'R', cw = Math.min(1.1, w * 0.25), [k0, k1] = side === 'L' ? [0, cw] : [w - cw, w];
  // (the back wing short enough to leave the garden that keeps the lot's open share, its court counted)
  const gdLeast = Math.max(2, M.open * d - ((w - cw) / w) * c + 0.05), g = Math.max(2.5, Math.min(roll(R, M.wing), d - h - c - gdLeast));
  const wing = [0, h + c, w, h + c + g], garden = [0, h + c + g, w, d];
  const gd = d - (h + c + g), K = M.kura;
  let kura = null;
  if (gd >= K.least && R() < K.share) {
    const kw = Math.min(roll(R, K.w), w - 1), kd = Math.min(roll(R, K.d), gd - 2), u0 = (w - kw) * (R() < 0.5 ? 0.15 : 0.85);
    // (a storehouse only where the lot keeps its open share round it)
    if ((w - Math.min(1.1, w * 0.25)) * c + w * gd - kw * kd >= M.open * w * d) kura = [u0, d - 0.6 - kd, u0 + kw, d - 0.6];
  }
  const court = side === 'L' ? [cw, h, w, h + c] : [0, h, w - cw, h + c];
  return { house: [0, 0, w, h], corridor: [k0, h, k1, h + c], court, wing, garden, kura, wingStoreys: R() < 0.4 ? 2 : 1, side };
}

/** A free-standing house's plan: its stall inside its gate, its body away from the sun, its garden to the south. */
function iePlan(w, d, south, R) {
  const I = LOTS.ie, g = I.gap, bw = Math.min(roll(R, I.body.w), w - 2 * g), bd = Math.min(roll(R, I.body.d), d - STALL.d - 2 * g - 3);
  const u0 = R() < 0.5 ? g : w - g - bw;
  // (its south: v grows into the lot, so a lot whose lane lies north of it (`south` true) has its south at the back)
  const v0 = south ? STALL.d + g : d - g - bd, body = [u0, v0, u0 + bw, v0 + bd];
  const su = u0 < w / 2 ? [w - g - STALL.w, w - g] : [g, g + STALL.w];
  return { body, ring: [u0 - g, v0 - g, u0 + bw + g, v0 + bd + g], stall: [su[0], 0, su[1], STALL.d], gate: [su[0] - 1.2, su[1]], storeys: I.storeys };
}

/** The paddies over a field rect: cells of the region's sizes, each its bund round it. */
function paddiesOf(rect, Rg, R, id) {
  const [x0, y0, x1, y1] = rect, P = Rg.paddy, out = [];
  if (x1 - x0 < 4 || y1 - y0 < 4) return out;
  const cuts = (a, b, rail) => { const n = Math.max(1, Math.round((b - a) / ((rail[0] + rail[1]) / 2))), ws = Array.from({ length: n }, () => 0.75 + 0.5 * R()), s = ws.reduce((p, q) => p + q, 0); const xs = [a]; ws.forEach((w) => xs.push(xs[xs.length - 1] + ((b - a) * w) / s)); xs[n] = b; return xs; };
  const xs = cuts(x0, x1, P.w), ys = cuts(y0, y1, P.d);
  for (let j = 0; j + 1 < ys.length; j++) for (let i = 0; i + 1 < xs.length; i++) out.push({ id: `${id}.${i}.${j}`, rect: [r3(xs[i]), r3(ys[j]), r3(xs[i + 1]), r3(ys[j + 1])] });
  return out;
}

export function designMachi(spec = {}, { seed = 1, field = null } = {}) {
  const S0 = readMachi(spec), Rg = REGIONS[S0.region], block = BLOCKS[S0.block], L = S0.length;
  // ── 1 the street ──
  const Rs = streamOf(seed, 'machi-street');
  const lw = r3(roll(Rs, Rg.lane.width)), dS = r3(roll(Rs, Rg.row.depth)), dN = r3(roll(Rs, Rg.row.depth)), F = Rg.paddy.fields;
  const shrineD = S0.shrine ? Rg.shrine.d : 0;
  const X0 = ROAD_RUN, X1 = X0 + L, W = r3(X1 + shrineD + EAST_RUN), D = r3(2 * F + dS + lw + dN);
  const ly0 = F + dS, ly1 = ly0 + lw, lane = { rect: [X0, r3(ly0), r3(X1 + (S0.shrine ? 0 : EAST_RUN)), r3(ly1)], y0: r3(ly0), y1: r3(ly1), yc: r3((ly0 + ly1) / 2), width: lw, gutter: Rg.lane.gutter, drop: Rg.lane.drop };
  const road = { rect: [0, r3(ly0), X0, r3(ly1)] }, frame = { W, D, margin: S0.margin, X0, X1 };
  const rows = [{ side: 's', y0: F, y1: r3(ly0), depth: dS }, { side: 'n', y0: r3(ly1), y1: r3(ly1 + dN), depth: dN }];
  // ── 2 the lots ──
  const lots = [], roji = [];
  for (const row of rows) {
    const seq = cutRow(L, streamOf(seed, 'machi-row', row.side), Rg, S0, block);
    let x = X0, k = 0;
    for (const it of seq) {
      const xa = r3(x), xb = r3(Math.min(X1, x + it.w));
      x += it.w;
      if (it.type === 'roji') { roji.push({ id: `${row.side}.r${roji.length}`, rect: [xa, row.y0, xb, row.y1], side: row.side }); continue; }
      const id = `${row.side}${k++}`, w = r3(xb - xa), d = row.depth;
      // (the south row's lots face north, their frame turned so ex × ey stays up)
      const A = row.side === 's' ? [xb, row.y1] : [xa, row.y0], ex = row.side === 's' ? [-1, 0] : [1, 0], ey = row.side === 's' ? [0, -1] : [0, 1];
      const R = streamOf(seed, 'machi-lot', id);
      const plan = it.type === 'machiya' ? machiyaPlan(w, d, R) : iePlan(w, d, row.side === 's', R);
      lots.push({ id, type: it.type, side: row.side, rect: [xa, row.y0, xb, row.y1], A, ex, ey, w, d, plan, shop: it.type === 'machiya' && R() < LOTS.machiya.shop });
    }
  }
  // ── the shrine closing the street's east end: its precinct across both rows, its torii at the lane, its approach on the
  // lane's line to its hall ──
  const shrine = S0.shrine ? (() => {
    const rect = [X1, F, r3(X1 + shrineD), r3(ly1 + dN)], sw = Rg.shrine.sando, hd = 7.5, hw = 9;
    return { rect, torii: [r3(X1 + 3), lane.yc], sando: [X1, r3(lane.yc - sw / 2), r3(rect[2] - 6 - hd), r3(lane.yc + sw / 2)], hall: [r3(rect[2] - 6 - hd), r3(lane.yc - hw / 2), r3(rect[2] - 6), r3(lane.yc + hw / 2)], toro: [r3(X1 + shrineD * 0.45), lane.yc] };
  })() : null;
  // ── 4 the fields ──
  const Rp = streamOf(seed, 'machi-fields');
  const fields = [['s', [0, 0, W, F]], ['n', [0, r3(ly1 + dN), W, D]], ['ws', [0, F, X0, r3(ly0)]], ['wn', [0, r3(ly1), X0, r3(ly1 + dN)]], ['es', [r3(X1 + shrineD), F, W, r3(ly0)]], ['en', [r3(X1 + shrineD), r3(ly1), W, r3(ly1 + dN)]]];
  // (beyond the shrine the lane's line is paddies too; without one the lane runs on east through the fields, the rows'
  // ends beyond the street paddies)
  if (S0.shrine) fields.push(['el', [r3(X1 + shrineD), r3(ly0), W, r3(ly1)]]);
  const paddies = fields.flatMap(([id, r]) => paddiesOf(r, Rg, Rp, id));
  // (the satoyama's edge: the north fields' outermost corner cells a bamboo grove, not a paddy)
  const nj = Math.max(-1, ...paddies.filter((p) => p.id.startsWith('n.')).map((p) => +p.id.split('.')[2])), ni = Math.max(-1, ...paddies.filter((p) => p.id.startsWith('n.')).map((p) => +p.id.split('.')[1]));
  for (const p of paddies) { const [b, i, j] = p.id.split('.'); if (b === 'n' && +j === nj && (+i === 0 || +i === ni)) p.kind = 'grove'; }
  const east = S0.shrine ? null : { rect: [r3(X1 + EAST_RUN), r3(ly0), W, r3(ly1)] };
  // ── 5 the levels ──
  const land = geotownLand(S0.hills, frame, seed, field);
  for (const pl of lots) { const fx = pl.A[0] + pl.ex[0] * pl.w / 2, fy = pl.A[1]; pl.pad = r3(land.S(fx, fy)); }
  for (const p of paddies) { const [x0, y0, x1, y1] = p.rect; p.level = r3(land.N((x0 + x1) / 2, (y0 + y1) / 2)); }
  if (shrine) shrine.pad = r3(land.S(shrine.rect[0] + 2, lane.yc));
  // ── 6 the ledger ──
  const ledger = Object.fromEntries(['lane', 'gutter', 'road', 'roji', 'house', 'court', 'garden', 'kura', 'stall', 'gap', 'precinct', 'sando', 'paddy', 'bund', 'grove'].map((k) => [k, 0]));
  const gut = Math.min(lane.gutter, lw / 4);
  ledger.gutter += 2 * gut * (lane.rect[2] - lane.rect[0]); ledger.lane += area(lane.rect) - 2 * gut * (lane.rect[2] - lane.rect[0]);
  ledger.road += area(road.rect) + (east ? area(east.rect) : 0);
  for (const r of roji) ledger.roji += area(r.rect);
  for (const pl of lots) {
    const P = pl.plan, A = pl.w * pl.d;
    pl.alloc = pl.type === 'machiya'
      ? { house: area(P.house) + area(P.corridor) + area(P.wing), court: area(P.court), kura: P.kura ? area(P.kura) : 0, garden: area(P.garden) - (P.kura ? area(P.kura) : 0) }
      : { house: area(P.body), gap: area(P.ring) - area(P.body), stall: area(P.stall), garden: A - area(P.ring) - area(P.stall) };
    for (const [k, v] of Object.entries(pl.alloc)) ledger[k] += v;
  }
  if (shrine) { const s = area(shrine.sando); ledger.sando += s; ledger.precinct += area(shrine.rect) - s; }
  for (const p of paddies) {
    if (p.kind === 'grove') { ledger.grove += area(p.rect); continue; }
    const [x0, y0, x1, y1] = p.rect, b = Rg.paddy.bund / 2, inner = area([x0 + b, y0 + b, x1 - b, y1 - b]); ledger.paddy += inner; ledger.bund += area(p.rect) - inner;
  }
  for (const k of Object.keys(ledger)) ledger[k] = r3(ledger[k]);
  const design = { spec: S0, seed, region: { id: S0.region, ...Rg }, block: { id: S0.block, ...block }, frame, lane, road, east, rows, lots, roji, shrine, paddies, land };
  design.ledger = ledger;
  design.laws = machiLaws(design);
  return design;
}
