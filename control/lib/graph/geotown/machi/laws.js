/**
 * THE MACHI'S LAWS — what a machi's map is measured by, its principles (plan.js) made measurable. Each advises and never
 * refuses: { law, ok, value, want }. None of the geotown's yard laws is here: there is no back yard to keep.
 *
 *   machiLaws(design) → [{ law, ok, value, want }]
 */
import { LOTS, SURFACES } from './plan.js';

const r2 = (v) => Math.round(v * 100) / 100;
const area = (r) => Math.max(0, r[2] - r[0]) * Math.max(0, r[3] - r[1]);
// a shrine within this walk of every lot's door (m, along the lane)
export const SHRINE_REACH = 600;
// how much of the lane's frontage its buildings hold, each row (the street a wall, its roji and its ends' gates apart)
export const BUILT_UP = 0.8;
// the steepest lane a post town keeps (a rise over its run)
export const LANE_GRADE = 0.12;

export const MACHI_LAWS = Object.freeze({
  closes: 'every square metre of the frame is one surface, and every lot\'s plan sums to the lot',
  frontage: 'every lot\'s frontage inside its type\'s rail: a townhouse narrow on the trading street, a free-standing house wider',
  'open-within': 'every lot keeps its open ground inside it (a pocket court and a garden behind its back wing, a house\'s garden) at least its type\'s share, and none of it a yard between its house and the lane',
  'sun-side': 'a free-standing house\'s garden lies on its south side, whichever side of the lane it stands',
  'lane-shared': 'the lane has no kerb and no walk: the houses are built to its gutters',
  'no-lawn': 'no lawn anywhere: the soft ground is courts, gardens, a precinct, paddies and their bunds',
  'built-up': 'the lane is walled by its buildings: each row\'s townhouses hold most of its frontage between its ends\' houses',
  'field-edge': 'every lot\'s back meets the paddies (or the shrine\'s precinct), never a road or another lot\'s yard',
  'sacred-in-reach': 'a shrine within a walk of every lot',
  grade: 'no stretch of the lane steeper than a post town walks',
});

export function machiLaws(d) {
  const out = [], law = (k, ok, value) => out.push({ law: k, ok, value, want: MACHI_LAWS[k] });
  // closes
  const sum = Object.values(d.ledger).reduce((a, b) => a + b, 0), all = d.frame.W * d.frame.D;
  const plans = d.lots.map((pl) => Math.abs(Object.values(pl.alloc).reduce((a, b) => a + b, 0) - pl.w * pl.d));
  law('closes', Math.abs(sum - all) < 0.5 && Math.max(0, ...plans) < 0.01, `ledger ${r2(sum)} m² of ${r2(all)}; worst lot off by ${r2(Math.max(0, ...plans))} m²`);
  // frontage
  const off = d.lots.filter((pl) => { const F = LOTS[pl.type].frontage; return pl.w < F[0] - 0.01 || pl.w > F[1] + 0.01; });
  law('frontage', off.length === 0, `${d.lots.length} lots (${d.lots.filter((p) => p.type === 'machiya').length} townhouses); ${off.length} outside their rail${off.length ? ` (${off.map((p) => `${p.id} ${r2(p.w)} m`).join(', ')})` : ''}`);
  // open-within: its share, and a townhouse's open ground all behind its house
  const short = d.lots.filter((pl) => { const open = (pl.alloc.court ?? 0) + pl.alloc.garden; return open / (pl.w * pl.d) < LOTS[pl.type].open - 1e-6; });
  const fronted = d.lots.filter((pl) => pl.type === 'machiya' && pl.plan.house[1] > 1e-6);
  law('open-within', short.length === 0 && fronted.length === 0, `least open share ${r2(Math.min(...d.lots.map((pl) => ((pl.alloc.court ?? 0) + pl.alloc.garden) / (pl.w * pl.d))))}; ${short.length} short; ${fronted.length} townhouses set back from the lane`);
  // sun-side: the garden's middle south of the body's, in the world
  const ies = d.lots.filter((pl) => pl.type === 'ie');
  const north = ies.filter((pl) => {
    const P = pl.plan, gv = P.body[1] <= P.stall[3] + LOTS.ie.gap + 1e-6 ? (P.ring[3] + pl.d) / 2 : (P.stall[3] + P.ring[1]) / 2, bv = (P.body[1] + P.body[3]) / 2;
    return pl.ey[1] * (gv - bv) > 0;
  });
  law('sun-side', north.length === 0, `${ies.length} free-standing houses; ${north.length} with their garden to the north`);
  // lane-shared: the lane's section has no kerb and no walk (a gutter its only edge)
  law('lane-shared', d.lane.gutter > 0 && d.lane.gutter < d.lane.width / 4, `lane ${r2(d.lane.width)} m, a ${d.lane.gutter} m gutter each edge, no kerb, no walk`);
  // no-lawn: every surface of the ledger is a machi surface; none is a lawn
  const lawn = Object.keys(d.ledger).filter((k) => !SURFACES[k] || /lawn|yard|verge/.test(k));
  law('no-lawn', lawn.length === 0, `soft ground ${r2(Object.entries(d.ledger).filter(([k]) => SURFACES[k]?.soft).reduce((a, [, v]) => a + v, 0))} m² (${Object.keys(SURFACES).filter((k) => SURFACES[k].soft).join(', ')}); ${lawn.length} other`);
  // built-up: each row's buildings across its frontage
  // (between its ends' houses: their walls and gates are the lane's edge there)
  const L = d.frame.X1 - d.frame.X0, rows = d.rows.map((r) => { const mine = d.lots.filter((pl) => pl.side === r.side), ends = mine.filter((pl) => pl.type !== 'machiya').reduce((a, pl) => a + pl.w, 0); return mine.filter((pl) => pl.type === 'machiya').reduce((a, pl) => a + pl.w, 0) / (L - ends); });
  law('built-up', rows.every((s) => s >= BUILT_UP), `the rows' townhouses hold ${rows.map((s) => `${Math.round(s * 100)}%`).join(' and ')} of the lane`);
  // field-edge: every lot's back line on the row's back line, which the fields (or the precinct) meet
  const loose = d.lots.filter((pl) => { const r = d.rows.find((q) => q.side === pl.side); return Math.abs(pl.d - r.depth) > 0.01; });
  law('field-edge', loose.length === 0, `${d.lots.length} lots backing onto the paddies; ${loose.length} short of the row's back line`);
  // sacred-in-reach
  if (d.shrine) {
    const far = Math.max(...d.lots.map((pl) => Math.abs(d.shrine.torii[0] - (pl.rect[0] + pl.rect[2]) / 2)));
    law('sacred-in-reach', far <= SHRINE_REACH, `the farthest lot ${Math.round(far)} m from the shrine's torii`);
  } else law('sacred-in-reach', false, 'no shrine (shrine: false)');
  // grade: the lane's ground sampled each 4 m
  let worst = 0;
  for (let x = d.lane.rect[0]; x + 4 <= d.lane.rect[2]; x += 4) worst = Math.max(worst, Math.abs(d.land.S(x + 4, d.lane.yc) - d.land.S(x, d.lane.yc)) / 4);
  law('grade', worst <= LANE_GRADE, `steepest stretch ${r2(worst * 100)}%`);
  return out;
}

/** A lot's open share (its court and garden over its area). */
export const openShare = (pl) => ((pl.alloc.court ?? 0) + pl.alloc.garden) / (pl.w * pl.d);
export { area };
