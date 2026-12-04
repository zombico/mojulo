/**
 * THE URBAN VILLAGE (segments.js `village`): a Chinese city's village swallowed by it (a chengzhongcun: a Shenzhen's
 * Baishizhou, its Nantou), laid on its block. Its villagers' HOUSES are built plot by plot to six or ten storeys (no lift
 * past that), each a hand's reach from the next across its gap (the "handshake buildings"); LANES cross them every few
 * plots, street to street; a SQUARE at its middle where the block is big enough, its ancestral HALL on its north side
 * facing south over it.
 *
 *   VILLAGE   the card's defaults (a metro's `village` changes them): a plot's side (m), the gap between two houses (m),
 *             a lane's width (m) and how many plots between two, the walk it keeps at its streets (m), its storeys' rail,
 *             the share of its houses still the old low ones (three or four storeys), its square's share of its ground
 *             and its hall's width (m)
 *   villageOf(rect, V, R) → { houses: [{ rect, storeys }], lanes: [rect], square: rect | null, hall: rect | null }
 *     rect the block [x0, y0, x1, y1]; R the block's dice
 *
 * Pure: every length in metres, the dice the block's own.
 */
export const VILLAGE = Object.freeze({
  plot: Object.freeze([9, 12]),
  gap: Object.freeze([1.2, 2.4]),
  lane: Object.freeze([4, 6]),
  every: 3,
  edge: 2.5,
  storeys: Object.freeze([6, 10]),
  old: 0.12,
  square: 0.1,
  hall: Object.freeze([12, 16]),
});
// (the least block a square is cleared in, each side, m; an old house's storeys)
const LEAST = Object.freeze({ square: 70, old: Object.freeze([3, 4]) });

const r3 = (v) => Math.round(v * 1000) / 1000 + 0;
const roll = (R, [lo, hi]) => lo + (hi - lo) * R();

// the plots along one axis from a to b: a plot's run, then a gap, a lane after every `every` plots; centred in what is left
function stripsOf(a, b, V, R) {
  const plots = [], lanes = [];
  let at = a, k = 0;
  for (;;) {
    const p = roll(R, V.plot);
    if (at + p > b) break;
    plots.push([at, at + p]); at += p; k++;
    if (k % V.every === 0) { const w = roll(R, V.lane); lanes.push([at, at + w]); at += w; } else at += roll(R, V.gap);
  }
  // (a lane left trailing past the last plot is no lane)
  if (lanes.length && plots.length && lanes[lanes.length - 1][0] >= plots[plots.length - 1][1] - 1e-9) lanes.pop();
  const end = plots.length ? plots[plots.length - 1][1] : a, s = (b - end) / 2;
  return { plots: plots.map(([u, v]) => [u + s, v + s]), lanes: lanes.map(([u, v]) => [u + s, v + s]) };
}

export function villageOf(rect, V, R) {
  const e = V.edge, [x0, y0, x1, y1] = [rect[0] + e, rect[1] + e, rect[2] - e, rect[3] - e], iw = x1 - x0, ih = y1 - y0;
  const out = { houses: [], lanes: [], square: null, hall: null };
  if (iw < V.plot[0] || ih < V.plot[0]) return out;
  const X = stripsOf(x0, x1, V, R), Y = stripsOf(y0, y1, V, R);
  // its square at its middle, cleared of the houses it touches; its hall on its north side
  if (V.square > 0 && iw >= LEAST.square && ih >= LEAST.square) {
    const s = Math.sqrt(V.square * iw * ih), cx = (x0 + x1) / 2, cy = (y0 + y1) / 2;
    out.square = [cx - s / 2, cy - s / 2, cx + s / 2, cy + s / 2].map(r3);
    const hw = Math.min(s * 0.8, roll(R, V.hall)), hd = hw * 0.62;
    out.hall = [cx - hw / 2, cy + s / 2 - hd - 1, cx + hw / 2, cy + s / 2 - 1].map(r3);
  }
  const Q = out.square, clear = (q) => !Q || q[2] <= Q[0] || q[0] >= Q[2] || q[3] <= Q[1] || q[1] >= Q[3];
  for (const [b0, b1] of Y.plots) for (const [a0, a1] of X.plots) {
    const q = [a0, b0, a1, b1].map(r3);
    if (!clear(q)) continue;
    const storeys = R() < V.old ? Math.round(roll(R, LEAST.old)) : Math.round(roll(R, V.storeys));
    out.houses.push({ rect: q, storeys });
  }
  for (const [u, v] of X.lanes) out.lanes.push([u, y0, v, y1].map(r3));
  for (const [u, v] of Y.lanes) out.lanes.push([x0, u, x1, v].map(r3));
  return out;
}
