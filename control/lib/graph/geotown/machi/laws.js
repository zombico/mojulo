/**
 * THE MACHI'S LAWS — what a machi's map is measured by, its principles (plan.js) made measurable. Each advises and never
 * refuses: { law, ok, value, want }. None of the geotown's yard laws is here: there is no back yard to keep.
 *
 *   machiLaws(design) → [{ law, ok, value, want }]
 */
import { LOTS, SURFACES } from './plan.js';
import { area, lessAll, overlap } from './rects.js';

const r2 = (v) => Math.round(v * 100) / 100;
// a shrine within this reach of every lot (m)
export const SHRINE_REACH = 600;
// how much of a row of townhouses its townhouses hold, its ends' houses apart (the street a wall, its roji its breaks)
export const BUILT_UP = 0.8;
// the steepest lane a post town keeps (a rise over its run)
export const LANE_GRADE = 0.12;

export const MACHI_LAWS = Object.freeze({
  closes: 'every square metre of the frame is one surface, and every lot\'s plan sums to the lot',
  frontage: 'every lot\'s frontage inside its type\'s rail: a townhouse narrow on the trading street, a free-standing house wider',
  'open-within': 'every lot keeps its open ground inside it (a pocket court and a garden behind its back wing, a house\'s garden, a shop building\'s yard) at least its type\'s share; a townhouse and every building that walls the street built to the lane, none of theirs a yard before them',
  'sun-side': 'a free-standing house\'s garden lies to the south of its body, whichever way its lane runs',
  'lane-shared': 'the lane has no kerb and no walk: the houses are built to its gutters',
  'no-lawn': 'no lawn anywhere: the soft ground is courts, gardens, a precinct, paddies, their bunds and groves',
  'built-up': 'the lane is walled by its buildings: the old street\'s townhouses and the buildings rebuilt among them hold most of every row of it, its ends\' houses apart (a coin car park a gap)',
  clear: 'no lot stands on a lane or on another lot: every row turns its corners cleanly',
  'field-edge': 'every lot\'s back meets the paddies, a precinct or another row\'s back, never a lane',
  joined: 'the town\'s pieces are one: every lane joined to every other, every shrine reached by a lane',
  'sacred-in-reach': 'a sacred place (a shrine, a temple) within reach of every lot',
  grade: 'no stretch of a lane steeper than a post town walks',
});

/** A lot's open share (its court, its garden, its paved yard and its car park over its area). */
export const openShare = (pl) => ((pl.alloc.court ?? 0) + (pl.alloc.garden ?? 0) + (pl.alloc.service ?? 0) + (pl.alloc.carpark ?? 0) + (pl.alloc.forecourt ?? 0) + (pl.alloc.scrub ?? 0) + (pl.type === 'ie' ? 0 : pl.alloc.stall ?? 0)) / (pl.w * pl.d);
/** A lot's rect in its frame, in the world. */
const lotRect = (pl, [u0, v0, u1, v1]) => { const a = [pl.A[0] + pl.ex[0] * u0 + pl.ey[0] * v0, pl.A[1] + pl.ex[1] * u0 + pl.ey[1] * v0], b = [pl.A[0] + pl.ex[0] * u1 + pl.ey[0] * v1, pl.A[1] + pl.ex[1] * u1 + pl.ey[1] * v1]; return [Math.min(a[0], b[0]), Math.min(a[1], b[1]), Math.max(a[0], b[0]), Math.max(a[1], b[1])]; };
const mid = (r) => [(r[0] + r[2]) / 2, (r[1] + r[3]) / 2];

export function machiLaws(d) {
  const out = [], law = (k, ok, value) => out.push({ law: k, ok, value, want: MACHI_LAWS[k] });
  // closes
  const sum = Object.values(d.ledger).reduce((a, b) => a + b, 0), all = d.frame.W * d.frame.D;
  const plans = d.lots.map((pl) => Math.abs(Object.values(pl.alloc).reduce((a, b) => a + b, 0) - pl.w * pl.d));
  law('closes', Math.abs(sum - all) < 0.5 && Math.max(0, ...plans) < 0.01, `ledger ${r2(sum)} m² of ${r2(all)}; worst lot off by ${r2(Math.max(0, ...plans))} m²`);
  // frontage
  const off = d.lots.filter((pl) => { const F = LOTS[pl.type].frontage; return pl.w < F[0] - 0.01 || pl.w > F[1] + 0.01; });
  const old = d.region.pieces?.shukuba?.street ?? 'machiya';
  law('frontage', off.length === 0, `${d.lots.length} lots (${d.lots.filter((p) => p.type === old).length} ${old}); ${off.length} outside their rail${off.length ? ` (${off.slice(0, 6).map((p) => `${p.id} ${r2(p.w)} m`).join(', ')})` : ''}`);
  // open-within: its share, and a townhouse's open ground all behind its house
  const short = d.lots.filter((pl) => openShare(pl) < LOTS[pl.type].open - 1e-6), fronted = d.lots.filter((pl) => (pl.type === 'machiya' && pl.plan.house[1] > 1e-6) || (LOTS[pl.type].wall && !LOTS[pl.type].forecourt && pl.plan.body[1] > 1e-6));
  law('open-within', short.length === 0 && fronted.length === 0, `least open share ${d.lots.length ? r2(Math.min(...d.lots.map(openShare))) : '—'}; ${short.length} short; ${fronted.length} townhouses or shop buildings set back from the lane`);
  // sun-side: its garden's middle south of its body's, in the world
  const ies = d.lots.filter((pl) => pl.type === 'ie');
  const north = ies.filter((pl) => {
    const G = lessAll([[0, 0, pl.w, pl.d]], [pl.plan.ring, pl.plan.stall]).map((r) => lotRect(pl, r)), A = G.reduce((a, r) => a + area(r), 0);
    const gy = G.reduce((a, r) => a + area(r) * mid(r)[1], 0) / (A || 1), by = mid(lotRect(pl, pl.plan.body))[1];
    return gy > by + 1e-6;
  });
  law('sun-side', north.length === 0, `${ies.length} free-standing houses; ${north.length} with their garden to the north${north.length ? ` (${north.slice(0, 6).map((p) => p.id).join(', ')})` : ''}`);
  // lane-shared: the lane's section has no kerb and no walk (a gutter its only edge)
  law('lane-shared', d.lane.gutter > 0 && d.lane.gutter < d.lane.width / 4, `lane ${r2(d.lane.width)} m, a ${d.lane.gutter} m gutter each edge, no kerb, no walk`);
  // no-lawn: every surface of the ledger is a machi surface; none is a lawn
  const lawn = Object.keys(d.ledger).filter((k) => !SURFACES[k] || /lawn|yard|verge/.test(k));
  law('no-lawn', lawn.length === 0, `soft ground ${r2(Object.entries(d.ledger).filter(([k]) => SURFACES[k]?.soft).reduce((a, [, v]) => a + v, 0))} m² (${Object.keys(SURFACES).filter((k) => SURFACES[k].soft).join(', ')}); ${lawn.length} other`);
  // built-up: the townhouse rows' walling lots (its townhouses and its shop buildings) over their length, their ends' houses apart
  const T = d.rows.filter((r) => r.piece === 'shukuba' && r.lots.length), byId = new Map(d.lots.map((pl) => [pl.id, pl])), walls = (pl) => pl.type === 'machiya' || LOTS[pl.type].wall;
  const held = T.reduce((a, r) => a + r.lots.map((id) => byId.get(id)).filter(walls).reduce((b, pl) => b + pl.w, 0), 0);
  const run = T.reduce((a, r) => a + r.length - r.lots.map((id) => byId.get(id)).filter((pl) => !walls(pl) && pl.type !== 'parking').reduce((b, pl) => b + pl.w, 0), 0);
  law('built-up', !T.length || held / run >= BUILT_UP, T.length ? `the townhouses and the shop buildings hold ${Math.round((100 * held) / run)}% of their ${T.length} rows` : 'no row of townhouses');
  // clear: no lot on a lane or on another lot
  const lanes = d.lanes.map((l) => l.rect), hits = [];
  for (let i = 0; i < d.lots.length; i++) {
    const a = d.lots[i].rect;
    if (lanes.some((l) => overlap(a, l) > 1e-3)) hits.push(d.lots[i].id);
    for (let j = i + 1; j < d.lots.length; j++) if (overlap(a, d.lots[j].rect) > 1e-3) hits.push(`${d.lots[i].id}×${d.lots[j].id}`);
  }
  law('clear', hits.length === 0, `${d.lots.length} lots in ${d.rows.length} rows; ${hits.length} overlapping${hits.length ? ` (${hits.slice(0, 6).join(', ')})` : ''}`);
  // field-edge: the metre behind each lot's back line on no lane
  const backed = d.lots.filter((pl) => { const b = lotRect(pl, [0.2, pl.d, pl.w - 0.2, pl.d + 1]); return lanes.some((l) => overlap(b, l) > 1e-3); });
  law('field-edge', backed.length === 0, `${d.lots.length} lots; ${backed.length} backing onto a lane${backed.length ? ` (${backed.slice(0, 6).map((p) => p.id).join(', ')})` : ''}`);
  // joined: the lane pieces one graph by their joins, every shrine joined
  const lc = d.cells.filter((c) => c.lane), seen = new Set(), nb = (c, s) => d.cells.find((q) => q.i === c.i + { w: -1, e: 1, s: 0, n: 0 }[s] && q.j === c.j + { w: 0, e: 0, s: -1, n: 1 }[s]);
  if (lc.length) { const st = [lc[0]]; seen.add(lc[0].id); while (st.length) { const c = st.pop(); for (const s of c.joins ?? []) { const q = nb(c, s); if (q && !seen.has(q.id)) { seen.add(q.id); st.push(q); } } } }
  const apart = lc.filter((c) => !seen.has(c.id)), lone = d.shrines.filter((s) => !s.joined);
  law('joined', apart.length === 0 && lone.length === 0, `${lc.length} pieces with lanes, ${d.ports.length} ports on the frame's edge; ${apart.length} apart${apart.length ? ` (${apart.map((c) => c.id).join(', ')})` : ''}; ${lone.length} shrines no lane reaches`);
  // sacred-in-reach
  if (d.shrines.length) {
    const toriis = d.shrines.map((s) => [s.frame.A[0] + s.frame.ex[0] * s.gate[0] + s.frame.ey[0] * s.gate[1], s.frame.A[1] + s.frame.ex[1] * s.gate[0] + s.frame.ey[1] * s.gate[1]]);
    const far = Math.max(0, ...d.lots.map((pl) => { const m = mid(pl.rect); return Math.min(...toriis.map((t) => Math.hypot(t[0] - m[0], t[1] - m[1]))); }));
    law('sacred-in-reach', far <= SHRINE_REACH, `the farthest lot ${Math.round(far)} m from a sacred place's gate`);
  } else law('sacred-in-reach', false, 'no shrine in the layout (an S piece)');
  // grade: each lane's middle line sampled each 4 m
  let worst = 0;
  for (const l of d.lanes) {
    const [x0, y0, x1, y1] = l.rect, ax = l.axis === 'x', L = ax ? x1 - x0 : y1 - y0, c = ax ? (y0 + y1) / 2 : (x0 + x1) / 2;
    for (let t = 0; t + 4 <= L; t += 4) { const p = ax ? [x0 + t, c] : [c, y0 + t], q = ax ? [x0 + t + 4, c] : [c, y0 + t + 4]; worst = Math.max(worst, Math.abs(d.land.S(...q) - d.land.S(...p)) / 4); }
  }
  law('grade', worst <= LANE_GRADE, `steepest stretch ${r2(worst * 100)}%`);
  return out;
}
