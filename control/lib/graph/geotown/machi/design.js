/**
 * THE MACHI, DESIGNED — a town's map composed of PIECES (plan.js BLOCKS), laid before anything is drawn, layer by layer,
 * pure. Each layer reads only the layers before it and rolls only its own dice (city/plan/dice.js `streamOf`).
 *
 *   1 layout   the recipe's letters, a cell each (the first string the north row, as a map is read), in a band of fields
 *   2 joins    every two neighbouring pieces that carry a lane joined (a shrine to one neighbour only); a cell's lane its
 *              joins' shape: a straight, a bend, a tee, a crossing (one join runs straight through, none west to east);
 *              a lane that leaves the layout runs on through the band to the frame's edge, a PORT
 *   3 lanes    each cell's lane as rects in the region's section (no kerb, no walk: a gutter each edge), one width for
 *              the town, centred in its cell, so a lane meets its neighbour's at their shared edge
 *   4 rows     every side of a lane that faces open ground a ROW of lots, its depth the region's; colinear sides merged,
 *              an inner corner given to the row along the lane running east and west; each row cut into its piece's lots
 *              (a free-standing house where the street ends), narrow roji between them back to the fields
 *   5 plans    each lot its own plan in its own frame (a townhouse's court, wing, garden and storehouse behind its house;
 *              a free-standing house's garden to the south, whichever way its lane runs)
 *   6 shrine   a shrine piece's precinct, its torii where its lane meets it, its approach, its hall at its far side
 *   7 fields   what the rows leave, the fields' pieces and the band: paddies, each level within its bunds
 *   8 levels   the land (geotown/design.js geotownLand): the lanes on the streets' ground, each lot a pad at its front
 *   9 ledger   every square metre one surface (plan.js SURFACES), summed
 *
 *   readMachi(spec) → the plan as the design reads it
 *   designMachi(spec, { seed, field?, streets? }) → { spec, seed, region, frame, lane, cells, lanes, rows, lots, roji,
 *     shrines, paddies, ports, land, ledger, laws, plots, surfaces }
 *
 * Metres, x east, y north, z up, the south-west corner the origin. A lot's frame is its front corner `A` on its lane's
 * edge, `ex` along its frontage and `ey` into it (ex × ey up), as the geotown speaks a plot. `ports` are the lanes'
 * ends on the frame's edge (each its side, its rank, its width, its two edges `from` and `to` and its ground `z`): where
 * a geocity's streets, or another machi's lanes, join it.
 */
import { MACHI_KEYS, BLOCKS, PIECE_LETTERS, LOTS, SACRED, REGIONS } from './plan.js';
import { HILLS } from '../read.js';
import { geotownLand } from '../design.js';
import { streamOf } from '../../city/plan/dice.js';
import { machiLaws } from './laws.js';
import { area, lessAll, overlap } from './rects.js';

const r3 = (v) => Math.round(v * 1000) / 1000 + 0;
const roll = (R, [lo, hi]) => lo + (hi - lo) * R();
const mean = ([lo, hi]) => (lo + hi) / 2;
const no = (msg) => { throw new Error(`geotown (machi): ${msg}`); };
const isObj = (v) => v !== null && typeof v === 'object' && !Array.isArray(v);
const R3 = (r) => r.map(r3);

// (an urban machi, a city's neighbourhood, may run to more pieces a side: `urban` its most)
export const LAYOUT = Object.freeze({ most: 6, urban: 10, default: Object.freeze(['TTS']) });
// a post town's land is gentler than a suburb's: the default hills lower
export const MACHI_HILLS = Object.freeze({ ...HILLS, height: 4 });
// a car's stall inside a free-standing house's gate (m)
export const STALL = Object.freeze({ w: 2.6, d: 5.2 });
export const SIDES = Object.freeze({ w: [-1, 0], e: [1, 0], s: [0, -1], n: [0, 1] });
const OPP = { w: 'e', e: 'w', s: 'n', n: 's' };
// which neighbour a shrine joins first, and the order its sides are tried
const JOIN_FIRST = ['shukuba', 'modern', 'houses', 'road', 'shrine'], SIDE_ORDER = ['w', 's', 'e', 'n'];
const LOT_PIECES = new Set(['shukuba', 'houses', 'modern']);
// the lane kinds a piece's lane is drawn in its cell (a shrine's lane ends at its edge)
const LANES = new Set(['lane', 'street', 'road']);

/** The recipe's machi plan, checked. */
export function readMachi(spec = {}) {
  if (!isObj(spec)) no(`geotown is { ${MACHI_KEYS.join(', ')} }`);
  for (const k of Object.keys(spec)) if (!MACHI_KEYS.includes(k)) no(`'${k}' is not a setting of a machi (${MACHI_KEYS.join(', ')})`);
  if (spec.plan !== 'machi') no(`plan is 'machi' (got ${JSON.stringify(spec.plan)})`);
  const region = spec.region ?? 'japan', Rg = REGIONS[region];
  if (!Rg) no(`region is ${Object.keys(REGIONS).map((b) => `'${b}'`).join(', ')} (got ${JSON.stringify(spec.region)})`);
  const layout = spec.layout ?? LAYOUT.default, letters = Object.keys(PIECE_LETTERS).join(''), most = spec.urban ? LAYOUT.urban : LAYOUT.most;
  const bad = () => no(`layout is rows of letters, the first the north row, each a piece: ${Object.entries(PIECE_LETTERS).map(([l, id]) => `${l} ${id}`).join(', ')}; 1 to ${most} rows of 1 to ${most}, all as long (got ${JSON.stringify(spec.layout)})`);
  if (!Array.isArray(layout) || !layout.length || layout.length > most || layout.some((r) => typeof r !== 'string' || r.length !== layout[0].length || !r.length || r.length > most || [...r].some((c) => !letters.includes(c)))) bad();
  if (!layout.some((r) => /[THM]/.test(r))) no('layout holds a piece with lots (T shukuba, H houses, M modern)');
  const C = Rg.cell, cell = spec.cell ?? C.default;
  if (!(typeof cell === 'number' && cell >= C.least && cell <= C.most)) no(`cell is a piece's metres across, ${C.least} to ${C.most}`);
  let hills = null;
  if (spec.hills !== false) {
    const h = spec.hills ?? {};
    if (!isObj(h)) no('hills is false (level land) or { height?, span?, from? }');
    for (const k of Object.keys(h)) if (!['height', 'span', 'from'].includes(k)) no(`hills.${k} is not a setting (height, span, from)`);
    hills = { ...MACHI_HILLS, ...(Rg.hills ?? {}), ...h };
    if (!(typeof hills.height === 'number' && hills.height >= 0 && hills.height <= 20)) no('hills.height is metres from the land\'s lowest to its highest under the town, 0 to 20');
    if (!(typeof hills.span === 'number' && hills.span >= 100 && hills.span <= 2000)) no('hills.span is the metres the land\'s painting spans, 100 to 2000');
    if (hills.height === 0) hills = null;
  }
  for (const k of ['roji', 'wires', 'urban']) if (spec[k] !== undefined && typeof spec[k] !== 'boolean') no(`${k} is true or false`);
  const modern = spec.modern ?? Rg.modern;
  if (!(typeof modern === 'number' && modern >= 0 && modern <= 1)) no('modern is the share of the townhouse pieces\' lots rebuilt as contemporary ones, 0 (a preserved district) to 1');
  const margin = spec.margin ?? 30;
  if (!(typeof margin === 'number' && margin >= 0 && margin <= 120)) no('margin is 0 to 120 m');
  // (an urban machi, a city's neighbourhood: no band of paddies round it, what its rows leave a back lot; its key only when said)
  return { plan: 'machi', region, layout: [...layout], cell, modern, hills, roji: spec.roji ?? true, wires: spec.wires ?? Rg.wires, margin, ...(spec.urban ? { urban: true } : {}) };
}

/** A row's frontages along its run: its ends' houses where its street ends, its lots spread to fill exactly, its roji. */
function cutRow(L, R, Rg, spec, type, endType, ends) {
  const M = LOTS[type], E = endType && endType !== type ? LOTS[endType] : null;
  if (L < M.frontage[0] - 1e-9) return [];
  let e0 = ends[0] && E ? roll(R, E.frontage) : 0, e1 = ends[1] && E ? roll(R, E.frontage) : 0;
  if (L - e0 - e1 < M.frontage[0]) { e0 = 0; e1 = 0; }
  // (roji between a townhouse's lots, or a row's whose type keeps them: a kampung's gangs)
  const rj = spec.roji && (type === 'machiya' || M.roji) ? Rg.roji : null;
  let nR = rj ? Math.floor(L / mean(rj.every)) : 0;
  let avail = L - e0 - e1 - nR * (rj?.width ?? 0);
  if (avail < M.frontage[0] * (nR + 1)) { nR = 0; avail = L - e0 - e1; }
  // (as many lots as their rails let fill the row, their rolled frontages spread to fill it exactly: each scaled, held to
  // its rail, the rest shared among those still free, until none is held)
  const [lo, hi] = M.frontage, n1 = Math.max(1, Math.floor(avail / lo)), n2 = Math.max(1, Math.ceil(avail / hi));
  // (as near their mean as the rails let; where no count fills it inside them, the count that strays least)
  const n = n2 <= n1 ? Math.max(n2, Math.min(n1, Math.round(avail / mean(M.frontage)))) : avail / n1 - hi <= lo - avail / n2 ? n1 : n2;
  let ws = Array.from({ length: n }, () => roll(R, M.frontage));
  // (held to their rails only where n of them can fill the row inside them; else spread past them, the frontage law advising)
  const feasible = avail >= n * M.frontage[0] - 1e-9 && avail <= n * M.frontage[1] + 1e-9;
  const held = new Array(n).fill(!feasible);
  if (!feasible) ws = ws.map(() => avail / n);
  for (let t = 0; t < 12; t++) {
    const fixed = ws.reduce((a, w, i) => a + (held[i] ? w : 0), 0), free = ws.reduce((a, w, i) => a + (held[i] ? 0 : w), 0);
    if (free <= 0) break;
    const k = (avail - fixed) / free;
    let again = false;
    ws = ws.map((w, i) => { if (held[i]) return w; const v = w * k; if (v < M.frontage[0] && n > 1) { held[i] = true; again = true; return M.frontage[0]; } if (v > M.frontage[1] && n > 1) { held[i] = true; again = true; return M.frontage[1]; } return v; });
    if (!again) break;
  }
  // (the roji after the lots nearest their even stride, jittered a lot either way)
  const at = new Set();
  for (let i = 1; i <= nR; i++) at.add(Math.max(0, Math.min(n - 2, Math.round((i * n) / (nR + 1)) - 1 + Math.floor(R() * 3) - 1)));
  const seq = [];
  if (e0) seq.push({ type: endType, w: e0 });
  ws.forEach((w, i) => { seq.push({ type, w }); if (at.has(i) && i < n - 1) seq.push({ type: 'roji', w: rj.width }); });
  if (e1) seq.push({ type: endType, w: e1 });
  return seq;
}

/** A contemporary row's frontages: its types drawn by their weights, each inside its rail, filling the row exactly; its
 *  ends' type where its street ends. */
function cutMixed(L, R, mix, endType, ends) {
  const E = endType ? LOTS[endType] : null, least = Math.min(...Object.keys(mix).map((t) => LOTS[t].frontage[0]));
  if (L < least - 1e-9) return [];
  let e0 = ends[0] && E ? roll(R, E.frontage) : 0, e1 = ends[1] && E ? roll(R, E.frontage) : 0;
  if (L - e0 - e1 < least) { e0 = 0; e1 = 0; }
  let rem = L - e0 - e1;
  const seq = [], ts = Object.keys(mix);
  while (rem > 1e-6) {
    const cand = ts.filter((t) => LOTS[t].frontage[0] <= rem + 1e-9);
    if (!cand.length) { if (seq.length) seq[seq.length - 1].w += rem; else seq.push({ type: ts[0], w: rem }); break; }
    let t = R() * cand.reduce((a, k) => a + mix[k], 0), type = cand[cand.length - 1];
    for (const k of cand) { t -= mix[k]; if (t <= 0) { type = k; break; } }
    const [lo, hi] = LOTS[type].frontage;
    let w = Math.min(roll(R, [lo, hi]), rem);
    // (what it would leave too narrow for any lot is its own, or a type whose rail holds it all, or left for the narrowest)
    if (rem - w < least) {
      const fit = rem <= hi ? type : cand.find((k) => LOTS[k].frontage[0] <= rem && rem <= LOTS[k].frontage[1]);
      if (fit) { type = fit; w = rem; } else w = Math.max(lo, rem - least);
    }
    seq.push({ type, w }); rem -= w;
  }
  return [...(e0 ? [{ type: endType, w: e0 }] : []), ...seq, ...(e1 ? [{ type: endType, w: e1 }] : [])];
}

/** A contemporary lot's plan in its own frame: its body, its storeys, its PARTS (each rect its surface), the stalls its
 *  cars stand in ([u, v] their middles, noses into the lot). */
function modernPlan(type, w, d, R, south = null) {
  const L = LOTS[type], parts = (xs) => xs.filter(([r]) => r[2] - r[0] > 1e-6 && r[3] - r[1] > 1e-6);
  const stalls = (v, u0 = 0.3, u1 = w - 0.3) => { const n = Math.max(0, Math.floor((u1 - u0) / 2.5)), o = u0 + (u1 - u0 - n * 2.5) / 2; return Array.from({ length: n }, (_, i) => [o + 2.5 * (i + 0.5), v]); };
  if (L.arcade) {
    // (its arcade under its front, its shop behind, its upper storeys over both; its paved yard behind)
    const a = roll(R, L.arcade), bd = Math.min(roll(R, L.body), (1 - L.open) * d - 0.05), n = L.storeys[0] + Math.floor(R() * (L.storeys[1] - L.storeys[0] + 1));
    return { body: [0, 0, w, bd], arcade: a, storeys: n, parts: parts([[[0, 0, w, a], 'arcade'], [[0, a, w, bd], 'house'], [[0, bd, w, d], 'service']]), slots: [] };
  }
  if (type === 'bieshu' || type === 'teres') {
    const yd = roll(R, L.yard), bd = Math.min(roll(R, L.body), (1 - L.open) * d - yd - 0.05), n = L.storeys[0] + Math.floor(R() * (L.storeys[1] - L.storeys[0] + 1));
    return { body: [0, yd, w, yd + bd], yard: yd, storeys: n, parts: parts([[[0, 0, w, yd], 'stall'], [[0, yd, w, yd + bd], 'house'], [[0, yd + bd, w, d], 'garden']]), slots: [[w / 2, yd / 2 + 0.1]] };
  }
  if (type === 'hanok') {
    // (its wings round its court: its front wing on the alley (its gate in it), a side wing, its main wing behind; a
    // terraced garden behind that)
    const f = L.front, sw = Math.min(L.side, w * 0.3), cd = Math.min(roll(R, L.court), d - f - L.back[0] - 1.5), b = Math.min(roll(R, L.back), d - f - cd - 1.5), side = R() < 0.5 ? 'L' : 'R';
    const [s0, s1] = side === 'L' ? [0, sw] : [w - sw, w], court = side === 'L' ? [sw, f, w, f + cd] : [0, f, w - sw, f + cd], gw = 2.2, gu = side === 'L' ? w - 1.2 - gw : 1.2;
    const wings = [[0, 0, w, f, 'u'], [s0, f, s1, f + cd, 'v'], [0, f + cd, w, f + cd + b, 'u']];
    return { body: [0, 0, w, f + cd + b], wings, court, gate: [gu, gu + gw], side, storeys: 1, parts: parts([...wings.map(([a, b0, c, e]) => [[a, b0, c, e], 'house']), [court, 'court'], [[0, f + cd + b, w, d], 'garden']]), slots: [] };
  }
  if (type === 'villa') {
    // (its ground storey open on its columns over its parking at its front, its stair hall behind them)
    const bd = Math.min(roll(R, L.body), (1 - L.open) * d - 0.05), pd = bd * 0.55, n = L.storeys[0] + Math.floor(R() * (L.storeys[1] - L.storeys[0] + 1)), e = 0.4;
    const stalls = Math.max(0, Math.floor((w - 2 * e - 0.4) / 2.5)), o = e + (w - 2 * e - stalls * 2.5) / 2;
    return { body: [e, 0, w - e, bd], piloti: pd, storeys: n, parts: parts([[[0, 0, w, pd], 'carpark'], [[e, pd, w - e, bd], 'house'], [[0, pd, e, bd], 'gap'], [[w - e, pd, w, bd], 'gap'], [[0, bd, w, d], 'garden']]), slots: Array.from({ length: stalls }, (_, i) => [o + 2.5 * (i + 0.5), pd / 2 + 0.3]) };
  }
  if (type === 'dandok') {
    const yd = roll(R, L.yard), bd = Math.min(roll(R, L.body), (1 - L.open) * d - yd - 0.05), sd = L.side, body = [sd, yd, w - sd, yd + bd];
    return { body, yard: yd, storeys: L.storeys, parts: parts([[[0, 0, w, yd], 'stall'], [body, 'house'], [[0, yd, sd, yd + bd], 'gap'], [[w - sd, yd, w, yd + bd], 'gap'], [[0, yd + bd, w, d], 'garden']]), slots: [[w * (R() < 0.5 ? 0.3 : 0.7), yd / 2 + 0.2]] };
  }
  if (type === 'sangga' || type === 'bahaynabato' || type === 'riad' || type === 'bayt') {
    const bd = Math.min(roll(R, L.body), (1 - L.open) * d - 0.05), n = typeof L.storeys === 'number' ? L.storeys : L.storeys[0] + Math.floor(R() * (L.storeys[1] - L.storeys[0] + 1));
    return { body: [0, 0, w, bd], storeys: n, parts: parts([[[0, 0, w, bd], 'house'], [[0, bd, w, d], 'service']]), slots: [] };
  }
  if (type === 'siheyuan') {
    // (its four wings round its court, its main hall on the court's north side facing south: at the lot's front where its
    // north is toward the lane, at its back otherwise; its gate at a corner of the wing on the lane)
    const hd = roll(R, L.hall), f = L.front, sw = Math.min(L.side, w * 0.22), cd = Math.min(roll(R, L.court), d - hd - f - 1.5), north = south && south.v > 0.5;
    const [wa, wb] = north ? [hd, f] : [f, hd], rear = [0, wa + cd + wb, w, d], gw = 2.0, gu = R() < 0.5 ? 0.9 : w - 0.9 - gw;
    const wings = [[0, 0, w, wa, 'u'], [0, wa, sw, wa + cd, 'v'], [w - sw, wa, w, wa + cd, 'v'], [0, wa + cd, w, wa + cd + wb, 'u']];
    return { body: [0, 0, w, wa + cd + wb], wings, hall: north ? 0 : 3, court: [sw, wa, w - sw, wa + cd], gate: [gu, gu + gw], storeys: 1, parts: parts([...wings.map(([a, b0, c, e]) => [[a, b0, c, e], 'house']), [[sw, wa, w - sw, wa + cd], 'court'], [rear, 'garden']]), slots: [] };
  }
  if (L.apron) {
    // (its paved apron on the lane, its shop and its storeys behind, its yard behind them)
    const a = roll(R, L.apron), bd = Math.min(roll(R, L.body), (1 - L.open) * d - a - 0.05), n = typeof L.storeys === 'number' ? L.storeys : L.storeys[0] + Math.floor(R() * (L.storeys[1] - L.storeys[0] + 1));
    return { body: [0, a, w, a + bd], apron: a, storeys: n, parts: parts([[[0, 0, w, a], 'apron'], [[0, a, w, a + bd], 'house'], [[0, a + bd, w, d], 'service']]), slots: [] };
  }
  if (type === 'nongfang' || type === 'bungalow' || type === 'rumah' || type === 'kothi' || type === 'dar') {
    const yd = roll(R, L.yard), bd = Math.min(roll(R, L.body), (1 - L.open) * d - yd - 0.05), sd = L.side, body = [sd, yd, w - sd, yd + bd], n = L.storeys[0] + Math.floor(R() * (L.storeys[1] - L.storeys[0] + 1));
    return { body, yard: yd, storeys: n, parts: parts([[[0, 0, w, yd], 'stall'], [body, 'house'], [[0, yd, sd, yd + bd], 'gap'], [[w - sd, yd, w, yd + bd], 'gap'], [[0, yd + bd, w, d], 'garden']]), slots: [[w * (R() < 0.5 ? 0.3 : 0.7), yd / 2 + 0.3]] };
  }
  if (type === 'ruanyok' || type === 'nhavuon') {
    // (its yard before it inside its gate, its body (on its stilts, or under its porch's tile), its garden behind)
    const yd = roll(R, L.yard), bw = Math.min(roll(R, L.body), w - 2 * L.side), bd = Math.min(roll(R, L.body), (1 - L.open) * d - yd - 0.05), u0 = (w - bw) / 2, body = [u0, yd, u0 + bw, yd + bd];
    return { body, yard: yd, parts: parts([[[0, 0, w, yd], 'forecourt'], [body, 'house'], [[0, yd, u0, yd + bd], 'gap'], [[u0 + bw, yd, w, yd + bd], 'gap'], [[0, yd + bd, w, d], 'garden']]), slots: [] };
  }
  if (type === 'vacant') return { parts: [[[0, 0, w, d], 'scrub']], shack: R() < 0.45 ? [w * (0.2 + 0.5 * R()), d * (0.3 + 0.4 * R())] : null, slots: [] };
  if (type === 'tenpo') {
    const bd = Math.min(roll(R, L.body), (1 - L.open) * d - 0.05), n = L.storeys[0] + Math.floor(R() * (L.storeys[1] - L.storeys[0] + 1));
    return { body: [0, 0, w, bd], storeys: n, parts: parts([[[0, 0, w, bd], 'house'], [[0, bd, w, d], 'service']]), slots: [] };
  }
  if (type === 'parking') return { parts: [[[0, 0, w, d], 'carpark']], slots: [...stalls(3), ...(d >= 13 ? stalls(d - 3) : [])], lines: [3, ...(d >= 13 ? [d - 3] : [])] };
  const sb = roll(R, type === 'konbini' ? L.park : L.setback), sd = L.side;
  if (type === 'konbini') {
    const bd = Math.min(roll(R, L.body), d - sb - 1), body = [sd, sb, w - sd, sb + bd];
    return { body, storeys: 1, parts: parts([[[0, 0, w, sb], 'carpark'], [body, 'house'], [[0, sb, sd, sb + bd], 'gap'], [[w - sd, sb, w, sb + bd], 'gap'], [[0, sb + bd, w, d], 'service']]), slots: stalls(sb - 2.7, 0.3, w - 2.6), lines: [sb - 2.7] };
  }
  const n = typeof L.storeys === 'number' ? L.storeys : L.storeys[0] + Math.floor(R() * (L.storeys[1] - L.storeys[0] + 1));
  const bd = Math.min(roll(R, L.body), d - sb - (type === 'mansion' ? 5.6 : 2)), body = [sd, sb, w - sd, sb + bd];
  const back = [0, sb + bd, w, d];
  return {
    body, storeys: n,
    parts: parts([[[0, 0, w, sb], 'carpark'], [body, 'house'], [[0, sb, sd, sb + bd], 'gap'], [[w - sd, sb, w, sb + bd], 'gap'], [back, type === 'mansion' ? 'carpark' : 'garden']]),
    slots: type === 'mansion' && d - sb - bd >= 5.4 ? stalls(sb + bd + 2.8) : [], lines: type === 'mansion' && d - sb - bd >= 5.4 ? [sb + bd + 2.8] : [],
  };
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
    if ((w - cw) * c + w * gd - kw * kd >= M.open * w * d) kura = [u0, d - 0.6 - kd, u0 + kw, d - 0.6];
  }
  const court = side === 'L' ? [cw, h, w, h + c] : [0, h, w - cw, h + c];
  return { house: [0, 0, w, h], corridor: [k0, h, k1, h + c], court, wing, garden, kura, wingStoreys: R() < 0.4 ? 2 : 1, side };
}

/** Where a lot's south lies in its own frame: { u, v } (world south, (0, −1), spoken along ex and ey). */
const southOf = (ex, ey) => ({ u: -ex[1], v: -ey[1] });

/** A free-standing house's plan: its stall inside its gate, its body away from the sun, its garden to the south. */
function iePlan(w, d, south, R) {
  const I = LOTS.ie, g = I.gap;
  if (Math.abs(south.v) >= Math.abs(south.u)) {
    // (its south along its depth: at its back (its body at its front behind its stall) or at its front (its body at its back))
    // (a south behind: a gravel forecourt before the body from the lane, the body short enough to leave its garden its share)
    const back = south.v > 0, bw = Math.max(3, Math.min(roll(R, I.body.w), w - 2 * g)), bd = Math.min(roll(R, I.body.d), d - STALL.d - 2 * g - 3, back ? (1 - I.open) * d - STALL.d - 2 * g - 0.1 : Infinity);
    const u0 = R() < 0.5 ? g : w - g - bw, v0 = back ? STALL.d + g : d - g - bd, su = u0 < w / 2 ? [w - g - STALL.w, w - g] : [g, g + STALL.w];
    return { body: [u0, v0, u0 + bw, v0 + bd], ring: [u0 - g, back ? 0 : v0 - g, u0 + bw + g, v0 + bd + g], stall: [su[0], 0, su[1], STALL.d], gate: [su[0] - 1.2, su[1]], storeys: I.storeys };
  }
  // (its south along its frontage: its body turned narrow to the north side, a gravel approach before it from the lane, its
  // stall and its garden strip to the south side, the rest of its garden behind)
  const bw = Math.max(3, Math.min(w - 2 * g, Math.max(5.6, Math.min(roll(R, I.body.d), w - 2 * g - 3.6)))), bd = Math.min(roll(R, I.body.w), d - STALL.d - 2 * g - 3);
  const u0 = south.u > 0 ? g : w - g - bw, v0 = STALL.d + g, su = south.u > 0 ? [w - g - STALL.w, w - g] : [g, g + STALL.w];
  return { body: [u0, v0, u0 + bw, v0 + bd], ring: [u0 - g, 0, u0 + bw + g, v0 + bd + g], stall: [su[0], 0, su[1], STALL.d], gate: [su[0] - 1.2, su[1]], storeys: I.storeys };
}

/** A free-standing house's garden: its lot less its body's ring and its stall, as rects in its frame. */
export const ieGarden = (pl) => lessAll([[0, 0, pl.w, pl.d]], [pl.plan.ring, pl.plan.stall]);

/** The paddies over a field rect: cells of the region's sizes (a strip too narrow for one a bank). */
function paddiesOf(rect, Rg, R, id) {
  const [x0, y0, x1, y1] = rect, P = Rg.paddy;
  if (x1 - x0 < 4 || y1 - y0 < 4) return [{ id, rect: R3(rect), kind: 'bank' }];
  const cuts = (a, b, rail) => { const n = Math.max(1, Math.round((b - a) / mean(rail))), ws = Array.from({ length: n }, () => 0.75 + 0.5 * R()), s = ws.reduce((p, q) => p + q, 0); const xs = [a]; ws.forEach((w) => xs.push(xs[xs.length - 1] + ((b - a) * w) / s)); xs[n] = b; return xs; };
  const xs = cuts(x0, x1, P.w), ys = cuts(y0, y1, P.d), out = [];
  for (let j = 0; j + 1 < ys.length; j++) for (let i = 0; i + 1 < xs.length; i++) out.push({ id: `${id}.${i}.${j}`, rect: [r3(xs[i]), r3(ys[j]), r3(xs[i + 1]), r3(ys[j + 1])], kind: 'paddy' });
  return out;
}

/** An urban machi's BACK LOTS: what its rows leave inside a block, never paddy: a coin car park where a car's stall and
 *  its aisle fit, else a kitchen garden or a patch of scrub waiting for its next building, by the dice. */
export const BACKLOTS = Object.freeze(['carpark', 'garden', 'scrub']);
function backlotsOf(rect, R, id) {
  const [x0, y0, x1, y1] = rect, w = x1 - x0, d = y1 - y0, u = R();
  if (w < 2 || d < 2) return [{ id, rect: R3(rect), kind: 'scrub' }];
  return [{ id, rect: R3(rect), kind: Math.min(w, d) >= 9 && Math.max(w, d) >= 12 && u < 0.45 ? 'carpark' : u < 0.8 ? 'garden' : 'scrub' }];
}

/** A cell's lane as rects ({ rect, axis }): its east–west run and its north–south arms, centred in its cell. */
function laneRects(c, h) {
  const [x0, y0, x1, y1] = c.rect, [cx, cy] = c.centre, a = c.arms, out = [];
  const H = a.has('w') || a.has('e');
  if (H) out.push({ rect: [a.has('w') ? x0 : cx - h, cy - h, a.has('e') ? x1 : cx + h, cy + h], axis: 'x' });
  if (H) { if (a.has('s')) out.push({ rect: [cx - h, y0, cx + h, cy - h], axis: 'y' }); if (a.has('n')) out.push({ rect: [cx - h, cy + h, cx + h, y1], axis: 'y' }); }
  else out.push({ rect: [cx - h, a.has('s') ? y0 : cy - h, cx + h, a.has('n') ? y1 : cy + h], axis: 'y' });
  return out.map((l) => ({ ...l, rect: R3(l.rect) }));
}

/**
 * A cell's rows: every side of its lane facing open ground (none on the cell's edge, none against more lane), colinear
 * sides merged; at an inner corner the row along the east–west run keeps the corner, the north–south row starting past
 * its depth. → [{ line: 'x' | 'y', at, lo, hi, n: [nx, ny], strip }]
 */
function rowsOf(c, lanes, d) {
  const [x0, y0, x1, y1] = c.rect, e = 1e-6, segs = [];
  for (const { rect: [a0, b0, a1, b1] } of lanes) {
    segs.push({ line: 'y', at: b0, lo: a0, hi: a1, n: [0, -1] }, { line: 'y', at: b1, lo: a0, hi: a1, n: [0, 1] });
    segs.push({ line: 'x', at: a0, lo: b0, hi: b1, n: [-1, 0] }, { line: 'x', at: a1, lo: b0, hi: b1, n: [1, 0] });
  }
  // (less what lies on the cell's edge, and what another lane rect lies against)
  const cut = (s) => {
    if (s.line === 'y' ? Math.abs(s.at - y0) < e || Math.abs(s.at - y1) < e : Math.abs(s.at - x0) < e || Math.abs(s.at - x1) < e) return [];
    let parts = [[s.lo, s.hi]];
    for (const { rect: [a0, b0, a1, b1] } of lanes) {
      const on = s.line === 'y' ? (s.n[1] > 0 ? Math.abs(b0 - s.at) < e : Math.abs(b1 - s.at) < e) : (s.n[0] > 0 ? Math.abs(a0 - s.at) < e : Math.abs(a1 - s.at) < e);
      if (!on) continue;
      const [p, q] = s.line === 'y' ? [a0, a1] : [b0, b1];
      parts = parts.flatMap(([lo, hi]) => (q <= lo + e || p >= hi - e ? [[lo, hi]] : [[lo, Math.max(lo, p)], [Math.min(hi, q), hi]].filter(([u, v]) => v - u > e)));
    }
    return parts.map(([lo, hi]) => ({ ...s, lo, hi }));
  };
  let rows = segs.flatMap(cut);
  // (colinear sides facing one way, touching, are one row)
  rows.sort((p, q) => (p.line + p.at + p.n).localeCompare(q.line + q.at + q.n) || p.lo - q.lo);
  const merged = [];
  for (const s of rows) { const m = merged[merged.length - 1]; if (m && m.line === s.line && Math.abs(m.at - s.at) < e && m.n[0] === s.n[0] && m.n[1] === s.n[1] && s.lo <= m.hi + e) m.hi = Math.max(m.hi, s.hi); else merged.push({ ...s }); }
  const strip = (s) => (s.line === 'y' ? (s.n[1] > 0 ? [s.lo, s.at, s.hi, s.at + d] : [s.lo, s.at - d, s.hi, s.at]) : (s.n[0] > 0 ? [s.at, s.lo, s.at + d, s.hi] : [s.at - d, s.lo, s.at, s.hi]));
  // (an inner corner: the north–south row starts past the east–west row's depth)
  for (const v of merged.filter((s) => s.line === 'x')) for (const hz of merged.filter((s) => s.line === 'y')) {
    const A = strip(v), B = strip(hz), oy0 = Math.max(A[1], B[1]), oy1 = Math.min(A[3], B[3]);
    if (Math.max(A[0], B[0]) >= Math.min(A[2], B[2]) - e || oy0 >= oy1 - e) continue;
    if (oy0 <= v.lo + e) v.lo = oy1; else if (oy1 >= v.hi - e) v.hi = oy0;
  }
  return merged.filter((s) => s.hi - s.lo > 1).map((s) => ({ ...s, lo: r3(s.lo), hi: r3(s.hi), strip: R3(strip(s)) }));
}

export function designMachi(spec = {}, { seed = 1, field = null, streets = null } = {}) {
  const S0 = readMachi(spec), Rg = REGIONS[S0.region], cell = S0.cell, B = S0.urban ? 0 : Rg.paddy.fields;
  // ── 1 the layout ──
  const Rn = S0.layout.length, C = S0.layout[0].length, W = r3(2 * B + C * cell), D = r3(2 * B + Rn * cell);
  const frame = { W, D, margin: S0.margin, band: B, cell, cols: C, rows: Rn };
  const Rs = streamOf(seed, 'machi-street'), lw = r3(roll(Rs, Rg.lane.width)), h = lw / 2, depth = r3(roll(Rs, Rg.row.depth));
  const cells = [];
  for (let k = 0; k < Rn; k++) for (let i = 0; i < C; i++) {
    const j = Rn - 1 - k, piece = PIECE_LETTERS[S0.layout[k][i]], rect = R3([B + i * cell, B + j * cell, B + (i + 1) * cell, B + (j + 1) * cell]);
    cells.push({ id: `${String.fromCharCode(65 + i)}${j + 1}`, i, j, piece, lane: BLOCKS[piece].lane, rect, centre: [r3((rect[0] + rect[2]) / 2), r3((rect[1] + rect[3]) / 2)] });
  }
  const at = (i, j) => cells.find((c) => c.i === i && c.j === j) ?? null, nbr = (c, s) => at(c.i + SIDES[s][0], c.j + SIDES[s][1]);
  // ── 2 the joins: every two neighbouring lane pieces; a shrine joins one only ──
  for (const c of cells) if (c.lane === 'end') {
    const cand = SIDE_ORDER.map((s) => [s, nbr(c, s)]).filter(([, q]) => q && q.lane);
    cand.sort(([sa, a], [sb, b]) => JOIN_FIRST.indexOf(a.piece) - JOIN_FIRST.indexOf(b.piece) || SIDE_ORDER.indexOf(sa) - SIDE_ORDER.indexOf(sb));
    c.entry = cand[0]?.[0] ?? SIDE_ORDER.find((s) => !nbr(c, s)) ?? 'w';
  }
  const joined = (c, s) => { const q = nbr(c, s); if (!q || !c.lane || !q.lane) return false; if (c.lane === 'end' && c.entry !== s) return false; if (q.lane === 'end' && q.entry !== OPP[s]) return false; return true; };
  for (const c of cells) {
    if (!c.lane) { c.arms = new Set(); continue; }
    if (c.lane === 'end') { c.arms = new Set([c.entry]); c.joins = joined(c, c.entry) ? [c.entry] : []; continue; }
    const js = SIDE_ORDER.filter((s) => joined(c, s));
    c.joins = js;
    c.arms = new Set(js.length === 0 ? ['w', 'e'] : js.length === 1 ? [js[0], OPP[js[0]]] : js);
    // (an urban machi's lanes run on out of its frame on every side, to meet the city's streets round it)
    if (S0.urban) for (const s of SIDE_ORDER) if (!nbr(c, s)) c.arms.add(s);
  }
  // ── 3 the lanes: each lane cell's rects; a lane leaving the layout on through the band to the frame's edge, a port ──
  const lanes = [], ports = [];
  for (const c of cells) if (LANES.has(c.lane)) for (const l of laneRects(c, h)) lanes.push({ ...l, kind: c.lane, cell: c.id });
  for (const c of cells) for (const s of c.arms ?? []) {
    if (nbr(c, s)) continue;
    const [cx, cy] = c.centre, [x0, y0, x1, y1] = c.rect;
    const rect = R3({ w: [0, cy - h, x0, cy + h], e: [x1, cy - h, W, cy + h], s: [cx - h, 0, cx + h, y0], n: [cx - h, y1, cx + h, D] }[s]);
    // (an urban machi's lanes reach its frame's edge themselves: no road on through a band)
    if (B > 0) lanes.push({ rect, axis: s === 'w' || s === 'e' ? 'x' : 'y', kind: 'road', cell: c.id, out: s });
    const ends = { w: [[0, cy - h], [0, cy + h]], e: [[W, cy - h], [W, cy + h]], s: [[cx - h, 0], [cx + h, 0]], n: [[cx - h, D], [cx + h, D]] }[s];
    ports.push({ id: `${s}-${c.id}`, side: s, rank: 'lane', width: lw, cell: c.id, from: ends[0].map(r3), to: ends[1].map(r3) });
  }
  // ── 4 the rows and their lots ──
  const rows = [], lots = [], roji = [];
  for (const c of cells) {
    if (!LOT_PIECES.has(c.piece)) continue;
    // (what fills it is its region's: its rows' types, the type where its street ends, what it is rebuilt as)
    const mine = lanes.filter((l) => l.cell === c.id && !l.out), Bk = Rg.pieces[c.piece];
    rowsOf(c, mine, depth).forEach((rw, k) => {
      const ey = rw.n, ex = [ey[1], -ey[0]], dir = rw.line === 'y' ? ex[0] : ex[1], L = rw.hi - rw.lo;
      // (a row's ends: a free-standing house where its street ends at the cell's edge, its neighbour no street of lots)
      const endAt = (t) => {
        const [x0, y0, x1, y1] = c.rect, side = rw.line === 'y' ? (Math.abs(t - x0) < 1e-6 ? 'w' : Math.abs(t - x1) < 1e-6 ? 'e' : null) : (Math.abs(t - y0) < 1e-6 ? 's' : Math.abs(t - y1) < 1e-6 ? 'n' : null);
        if (!side) return false;
        const q = nbr(c, side);
        return !(q && LOT_PIECES.has(q.piece));
      };
      const ends = dir > 0 ? [endAt(rw.lo), endAt(rw.hi)] : [endAt(rw.hi), endAt(rw.lo)];
      const Rr = streamOf(seed, 'machi-row', `${c.id}:${k}`);
      let seq = Bk.mix ? cutMixed(L, Rr, Bk.mix, Bk.ends, ends) : cutRow(L, Rr, Rg, S0, Bk.street, Bk.ends, ends);
      // (a townhouse piece's lots rebuilt as contemporary ones, its `modern` share, each by its own dice: a shop building,
      // or a coin car park where it is wide enough to park in)
      // (a lot wider than its rebuilt type's rail split into as few of it as its rail holds: a wide courtyard house rebuilt
      // as two or three narrow houses)
      if (Bk.rebuilt && S0.modern > 0) {
        const out = [], fits = (t, w) => { const [lo, hi] = LOTS[t].frontage; if (w >= lo - 1e-9 && w <= hi + 1e-9) return 1; const n = Math.ceil(w / hi - 1e-9); return n >= 2 && w / n >= lo - 1e-9 ? n : 0; };
        seq.forEach((it, q) => {
          if (it.type !== Bk.street) { out.push(it); return; }
          const Rm = streamOf(seed, 'machi-modern', `${c.id}:${k}:${q}`);
          if (Rm() >= S0.modern) { out.push(it); return; }
          const ok = Object.entries(Bk.rebuilt).filter(([t]) => fits(t, it.w) > 0), sum = ok.reduce((a, [, v]) => a + v, 0);
          let t = Rm() * sum, ty = null;
          for (const [tt, v] of ok) { t -= v; if (t <= 0) { ty = tt; break; } }
          if (!ty) { out.push(it); return; }
          const n = fits(ty, it.w);
          for (let i = 0; i < n; i++) out.push({ type: ty, w: it.w / n });
        });
        seq = out;
      }
      rows.push({ id: `${c.id}:${k}`, cell: c.id, piece: c.piece, ...rw, depth, length: r3(L), lots: [] });
      const pt = (t) => (rw.line === 'y' ? [t, rw.at] : [rw.at, t]);
      let u = 0, n = 0;
      for (const it of seq) {
        const ta = dir > 0 ? rw.lo + u : rw.hi - u - it.w, tb = ta + it.w;
        u += it.w;
        const A = pt(dir > 0 ? ta : tb), far = [A[0] + ex[0] * it.w + ey[0] * depth, A[1] + ex[1] * it.w + ey[1] * depth];
        const rect = R3([Math.min(A[0], far[0]), Math.min(A[1], far[1]), Math.max(A[0], far[0]), Math.max(A[1], far[1])]);
        if (it.type === 'roji') { roji.push({ id: `${c.id}:${k}.r${roji.length}`, rect, axis: rw.line === 'y' ? 'y' : 'x', cell: c.id }); continue; }
        const id = `${c.id}:${k}.${n++}`, w = r3(it.w), R = streamOf(seed, 'machi-lot', id);
        const plan = it.type === 'machiya' ? machiyaPlan(w, depth, R) : it.type === 'ie' ? iePlan(w, depth, southOf(ex, ey), R) : modernPlan(it.type, w, depth, R, southOf(ex, ey));
        lots.push({ id, cell: c.id, row: `${c.id}:${k}`, type: it.type, rect, A: A.map(r3), ex, ey, w, d: depth, plan, shop: it.type === 'machiya' && R() < LOTS.machiya.shop });
        rows[rows.length - 1].lots.push(id);
      }
    });
  }
  // ── 6 the shrines: a precinct its cell, its frame's front where its lane meets it ──
  const shrines = cells.filter((c) => c.lane === 'end').map((c) => {
    const ey = SIDES[OPP[c.entry]], ex = [ey[1], -ey[0]], [x0, y0, x1, y1] = c.rect;
    // (its front corner: the one from which ex and ey both run into the cell)
    const A = [ex[0] + ey[0] >= 0 ? x0 : x1, ex[1] + ey[1] >= 0 ? y0 : y1];
    const kind = Rg.pieces.shrine.sacred, K = SACRED[kind], [hw, hd] = K.hall, m = cell / 2, base = { id: c.id, cell: c.id, rect: c.rect, entry: c.entry, joined: (c.joins ?? []).length > 0, frame: { A, ex, ey } };
    // (a shrine: its torii at its mouth, its approach on to its hall at the far side; a temple: its plaza before its hall
    // at the cell's middle, its incense burner on the plaza, its lions at its doors)
    // (a mosque: its paved forecourt, its prayer hall behind, its minaret at its corner, its ablution fountain on its court;
    // a church on its town's plaza: its long nave behind its front, its bell tower beside it, a monument at the plaza's middle)
    if (kind === 'masjid') { const pd = cell * K.plaza, h0 = pd + 1; return { ...base, kind, gate: [m, 1.5], plaza: [0, 0, cell, pd], hall: [m - hw / 2, h0, m + hw / 2, h0 + hd], minaret: [m + hw / 2 + 2.6, h0 + 2.6], fountain: [m, pd * 0.6] }; }
    // (a Javanese mosque: its forecourt and its pool, its serambi out over the court before its square hall, its tower
    // beside them)
    if (kind === 'tajug') { const pd = cell * K.plaza, h0 = pd + 1; return { ...base, kind, gate: [m, 1.5], plaza: [0, 0, cell, pd], hall: [m - hw / 2, h0, m + hw / 2, h0 + hd], serambi: [m - hw / 2 - 1, h0 - K.serambi, m + hw / 2 + 1, h0], minaret: [m + hw / 2 + 5, h0 - K.serambi - 3], pool: [m, (h0 - K.serambi) * 0.5] }; }
    // (a Hindu temple: its torana at its court's mouth, its stepped tank on its court, its hall and sanctum behind)
    if (kind === 'mandir') { const pd = cell * K.plaza, h0 = pd + 3; return { ...base, kind, gate: [m, 1.5], plaza: [0, 0, cell, pd], hall: [m - hw / 2, h0, m + hw / 2, h0 + hd], kund: [m + Math.min(hw, cell / 4), pd * 0.55] }; }
    // (a Maghrebi mosque: its forecourt, its sahn behind its gate and its fountain on it, its hall behind, its minaret at
    // the sahn's corner on the street)
    if (kind === 'jamaa') { const pd = cell * K.plaza, c0 = pd + 1, h0 = c0 + K.sahn; return { ...base, kind, gate: [m, 1.5], plaza: [0, 0, cell, pd], sahn: [m - hw / 2, c0, m + hw / 2, h0], hall: [m - hw / 2, h0, m + hw / 2, h0 + hd], minaret: [m + hw / 2 + 3.6, c0 + 3.2], fountain: [m, c0 + K.sahn / 2] }; }
    // (a Mamluk mosque: its forecourt and its sabil, its hall behind its front, its founder's tomb at its front corner
    // under its dome, its minaret at the other)
    if (kind === 'mamluk') { const pd = cell * K.plaza, h0 = pd + 1, dr = Math.min(hw, hd) * 0.2 + 0.6; return { ...base, kind, gate: [m, 1.5], plaza: [0, 0, cell, pd], hall: [m - hw / 2, h0, m + hw / 2, h0 + hd], dome: [m - hw / 2 + dr, h0 + dr], minaret: [m + hw / 2 + 2.8, h0 + 2.8], fountain: [m, pd * 0.55] }; }
    if (kind === 'iglesia') { const pd = cell * K.plaza, h0 = pd + 1; return { ...base, kind, gate: [m, 1.5], plaza: [0, 0, cell, pd], hall: [m - hw / 2, h0, m + hw / 2, h0 + hd], belfry: [m + hw / 2 + 3.2, h0 + 3.2], monument: [m, pd * 0.5] }; }
    if (kind === 'miao') { const pd = cell * K.plaza, h0 = pd + 1; return { ...base, kind, gate: [m, 1.5], plaza: [0, 0, cell, pd], hall: [m - hw / 2, h0, m + hw / 2, h0 + hd], burner: [m, pd * 0.62], lions: [[m - 3.4, h0 - 1.6], [m + 3.4, h0 - 1.6]] }; }
    // (a Buddhist temple: its gate at its mouth, its path on to its pagoda before its hall)
    // (a Chinese temple: its gate hall at its mouth, its path across its court past its burner to its hall)
    if (kind === 'si') { const hv = cell - 7 - hd, [gw, gd] = K.gatehall; return { ...base, kind, gate: [m, 1.5], gatehall: [m - gw / 2, 1, m + gw / 2, 1 + gd], sando: [m - K.sando / 2, 1 + gd, m + K.sando / 2, hv - 2.5], hall: [m - hw / 2, hv, m + hw / 2, hv + hd], burner: [m, (1 + gd + hv) / 2] }; }
    // (a Thai wat: its gate, its path to its ordination hall (its gable to the path), its chedi beside it; a Vietnamese
    // pagoda: its three-door gate, its path past its tower to its hall)
    if (kind === 'wat') { const hv = cell - 7 - hd; return { ...base, kind, gate: [m, 2], sando: [m - K.sando / 2, 0, m + K.sando / 2, hv - 2.5], hall: [m - hw / 2, hv, m + hw / 2, hv + hd], chedi: [m + hw / 2 + 7, hv + hd * 0.4] }; }
    if (kind === 'chua') { const hv = cell - 7 - hd, [gw, gd] = K.gatehall; return { ...base, kind, gate: [m, 1.5], gatehall: [m - gw / 2, 1, m + gw / 2, 1 + gd], sando: [m - K.sando / 2, 1 + gd, m + K.sando / 2, hv - 2.5], hall: [m - hw / 2, hv, m + hw / 2, hv + hd], tower: [m - hw / 2 - 2, (1 + gd + hv) / 2] }; }
    if (kind === 'sachal') { const hv = cell - 7 - hd; return { ...base, kind, gate: [m, 3], sando: [m - K.sando / 2, 0, m + K.sando / 2, hv - 9.5], hall: [m - hw / 2, hv, m + hw / 2, hv + hd], pagoda: [m, hv - 7] }; }
    return { ...base, kind, gate: [m, 3], torii: [m, 3], sando: [m - K.sando / 2, 0, m + K.sando / 2, cell - 6 - hd], hall: [m - hw / 2, cell - 6 - hd, m + hw / 2, cell - 6], toro: [m, cell * 0.45] };
  });
  const toW = (F, u, v) => [F.A[0] + F.ex[0] * u + F.ey[0] * v, F.A[1] + F.ex[1] * u + F.ey[1] * v];
  // (its paved ground in the world: a shrine's approach, a temple's plaza)
  for (const s of shrines) { const P = s.sando ?? s.plaza, a = toW(s.frame, P[0], P[1]), b = toW(s.frame, P[2], P[3]); s.pavedRect = R3([Math.min(a[0], b[0]), Math.min(a[1], b[1]), Math.max(a[0], b[0]), Math.max(a[1], b[1])]); }
  // ── 7 the fields: what the rows leave in the lane pieces, the fields' pieces, the band ──
  const Rp = streamOf(seed, 'machi-fields'), paddies = [];
  for (const c of cells) {
    if (c.lane === 'end') continue;
    const cuts = [...lanes.filter((l) => l.cell === c.id && !l.out).map((l) => l.rect), ...rows.filter((r) => r.cell === c.id && r.lots.length).map((r) => r.strip)];
    lessAll([c.rect], cuts).forEach((r, k) => paddies.push(...(S0.urban ? backlotsOf(r, Rp, `${c.id}.${k}`) : paddiesOf(r, Rg, Rp, `${c.id}.${k}`))));
  }
  const band = [['bs', [0, 0, W, B]], ['bn', [0, D - B, W, D]], ['bw', [0, B, B, D - B]], ['be', [W - B, B, W, D - B]]];
  if (B > 0) for (const [id, r] of band) lessAll([r], lanes.filter((l) => l.out).map((l) => l.rect)).forEach((q, k) => paddies.push(...paddiesOf(q, Rg, Rp, `${id}${k}`)));
  // (the satoyama's edge: the north band's two far corner paddies a bamboo grove)
  const north = paddies.filter((p) => p.id.startsWith('bn') && p.kind === 'paddy' && Math.abs(p.rect[3] - D) < 1e-6).sort((p, q) => p.rect[0] - q.rect[0]);
  if (north.length) { north[0].kind = 'grove'; north[north.length - 1].kind = 'grove'; }
  // ── 8 the levels ──
  const land = geotownLand(S0.hills, frame, seed, field, streets);
  for (const pl of lots) { const fx = pl.A[0] + pl.ex[0] * pl.w / 2, fy = pl.A[1] + pl.ex[1] * pl.w / 2; pl.pad = r3(land.S(fx, fy)); }
  for (const p of paddies) { const [x0, y0, x1, y1] = p.rect; p.level = r3(land.N((x0 + x1) / 2, (y0 + y1) / 2)); }
  for (const s of shrines) { const e = toW(s.frame, cell / 2, 0); s.pad = r3(land.S(e[0], e[1])); }
  for (const p of ports) p.z = [r3(land.S(...p.from)), r3(land.S(...p.to))];
  // ── 9 the ledger ──
  const ledger = Object.fromEntries(['lane', 'street', 'gutter', 'road', 'roji', 'house', 'court', 'garden', 'kura', 'stall', 'service', 'carpark', 'gap', 'precinct', 'sando', 'plaza', 'arcade', 'apron', 'forecourt', 'scrub', 'paddy', 'bund', 'grove'].map((k) => [k, 0]));
  const gut = Math.min(Rg.lane.gutter, lw / 4);
  for (const l of lanes) {
    if (l.kind === 'road') { ledger.road += area(l.rect); continue; }
    const run = l.axis === 'x' ? l.rect[2] - l.rect[0] : l.rect[3] - l.rect[1];
    ledger.gutter += 2 * gut * run; ledger[l.kind] += area(l.rect) - 2 * gut * run;
  }
  for (const r of roji) ledger.roji += area(r.rect);
  for (const pl of lots) {
    const P = pl.plan;
    pl.alloc = P.parts ? P.parts.reduce((a, [r, k]) => ({ ...a, [k]: (a[k] ?? 0) + area(r) }), {}) : pl.type === 'machiya'
      ? { house: area(P.house) + area(P.corridor) + area(P.wing), court: area(P.court), kura: P.kura ? area(P.kura) : 0, garden: area(P.garden) - (P.kura ? area(P.kura) : 0) }
      : { house: area(P.body), gap: area(P.ring) - area(P.body) - overlap(P.ring, P.stall), stall: area(P.stall), garden: ieGarden(pl).reduce((a, r) => a + area(r), 0) };
    for (const [k, v] of Object.entries(pl.alloc)) ledger[k] += v;
  }
  for (const s of shrines) { const a = area(s.pavedRect); ledger[s.plaza ? 'plaza' : 'sando'] += a; ledger.precinct += area(s.rect) - a; }
  for (const p of paddies) {
    if (p.kind === 'grove') { ledger.grove += area(p.rect); continue; }
    if (p.kind === 'bank') { ledger.bund += area(p.rect); continue; }
    if (BACKLOTS.includes(p.kind)) { ledger[p.kind] += area(p.rect); continue; }
    const [x0, y0, x1, y1] = p.rect, b = Rg.paddy.bund / 2, inner = area([x0 + b, y0 + b, x1 - b, y1 - b]); ledger.paddy += inner; ledger.bund += area(p.rect) - inner;
  }
  for (const k of Object.keys(ledger)) ledger[k] = r3(ledger[k]);
  // (what a geocity reads of a composed town: its plots and their pads, its buildings' ground, its ledger as a town's)
  const lotRect = (pl, [u0, v0, u1, v1]) => { const a = [pl.A[0] + pl.ex[0] * u0 + pl.ey[0] * v0, pl.A[1] + pl.ex[1] * u0 + pl.ey[1] * v0], b = [pl.A[0] + pl.ex[0] * u1 + pl.ey[0] * v1, pl.A[1] + pl.ex[1] * u1 + pl.ey[1] * v1]; return R3([Math.min(a[0], b[0]), Math.min(a[1], b[1]), Math.max(a[0], b[0]), Math.max(a[1], b[1])]); };
  const surfaces = lots.flatMap((pl) => (pl.type === 'machiya' ? [pl.plan.house, pl.plan.wing, ...(pl.plan.kura ? [pl.plan.kura] : [])] : pl.plan.body ? [pl.plan.body] : []).map((r) => ({ cls: 'house', plot: pl.id, rect: lotRect(pl, r) })));
  const design = {
    spec: S0, seed, region: { id: S0.region, ...Rg }, frame, lane: { width: lw, gutter: Rg.lane.gutter, drop: Rg.lane.drop }, depth,
    cells: cells.map(({ arms, ...c }) => ({ ...c, arms: [...(arms ?? [])] })), lanes, rows, lots, roji, shrines, paddies, ports, land,
    plots: lots, surfaces,
  };
  design.ledger = ledger;
  design.laws = machiLaws(design);
  return design;
}
