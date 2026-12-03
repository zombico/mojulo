/**
 * THE ESTATE (segments.js `estate`): an apartment estate's block laid out, the residential estate of an Asian city (a
 * Korean danji, a Chinese xiaoqu, a Japanese danchi, a Malaysian or Philippine block of flats): its buildings in ROWS
 * facing south (their long sides east and west), each row its sunlight apart from the next (the gap a share of their
 * height: the rule these estates are laid by), set back inside its fence; a strip of parking along each row's north
 * face, where its entrances are, and a play court in the middle of each gap.
 *
 *   ESTATE           the card's defaults (a metro's `estate` changes them): its forms' weights (`slab` a long plate,
 *                    `tower` a point tower in a row of them), a slab's depth and its run, a tower's sides, `sun` (a row's
 *                    gap over its height), its `setback` inside the block, its storeys' rail; and (opt-in) its `rim`,
 *                    { storeys: [lo, hi], depth }: a strip of shops along the sides it fronts its streets on (the
 *                    Chinese compound's 底商), its rows set back behind it
 *   estateOf(rect, storeys, E, R, storey, fronts?) → { form, masses: [{ rect, storeys }], lots: [rect], courts: [rect],
 *                    rims: [{ rect, storeys }] }
 *     rect the block [x0, y0, x1, y1]; storeys its median; R the block's dice; storey a floor's height (m); fronts the
 *     sides ('n', 'e', 's', 'w') its rim stands on (none, no rim)
 *
 * Pure: every length in metres, the dice the block's own.
 */
export const ESTATE = Object.freeze({
  form: Object.freeze({ slab: 1, tower: 1 }),
  depth: Object.freeze([12, 15]),
  run: Object.freeze([40, 80]),
  tower: Object.freeze([20, 26]),
  sun: 0.8,
  setback: 6,
  storeys: Object.freeze([12, 25]),
});
export const ESTATE_FORMS = Object.freeze(['slab', 'tower']);
// (the least gap between two rows however low they are, and between two buildings along a row; a slab's least run)
const LEAST = Object.freeze({ gap: 16, apart: 10, run: 28, lot: 6 });
// (a rim's walk at its street, and the yard behind it before the rows, m)
const RIM = Object.freeze({ walk: 3, yard: 8 });

const r3 = (v) => Math.round(v * 1000) / 1000 + 0;
const roll = (R, [lo, hi]) => lo + (hi - lo) * R();

export function estateOf(rect, storeys, E, R, storey, fronts = []) {
  const S = E.setback, rim = E.rim && fronts.length ? E.rim : null, F = new Set(rim ? fronts : []);
  // (its rows behind its rim where it has one: the rim's walk, its depth, its yard)
  const back = (k) => (F.has(k) ? Math.max(S, RIM.walk + rim.depth + RIM.yard) : S);
  const [x0, y0, x1, y1] = [rect[0] + back('w'), rect[1] + back('s'), rect[2] - back('e'), rect[3] - back('n')], iw = x1 - x0, ih = y1 - y0;
  const out = { form: 'slab', masses: [], lots: [], courts: [], rims: [] };
  if (iw < 12 || ih < 10) return out;
  const es = Object.entries(E.form).filter(([, w]) => w > 0), t = es.reduce((a, [, w]) => a + w, 0);
  let u = R() * t, form = es[es.length - 1][0];
  for (const [k, w] of es) if ((u -= w) < 0) { form = k; break; }
  // (a block too narrow for a slab's least run its towers)
  if (form === 'slab' && iw < LEAST.run) form = 'tower';
  out.form = form;
  const side = roll(R, E.tower), dp = Math.min(ih, form === 'slab' ? roll(R, E.depth) : side * 0.85);
  const gap = Math.max(LEAST.gap, E.sun * storeys * storey);
  // its rows: as many as their gaps allow, spread to fill its depth (one centred)
  const n = Math.max(1, Math.floor((ih + gap) / (dp + gap))), g = n > 1 ? (ih - n * dp) / (n - 1) : 0;
  const rows = Array.from({ length: n }, (_, k) => (n > 1 ? y0 + k * (dp + g) : y0 + (ih - dp) / 2));
  // each row's buildings along it: a slab's run, or a tower's side, as many as fit, spread to fill its width
  const len = form === 'slab' ? Math.min(iw, roll(R, E.run)) : Math.min(iw, side);
  const apart = form === 'slab' ? LEAST.apart : Math.max(LEAST.apart + 4, side * 0.7);
  const k = Math.max(1, Math.floor((iw + apart) / (len + apart))), L = k > 1 ? Math.min(form === 'slab' ? E.run[1] : side, (iw - (k - 1) * apart) / k) : len;
  const step = k > 1 ? (iw - L) / (k - 1) : 0;
  rows.forEach((ry, j) => {
    for (let i = 0; i < k; i++) {
      const ax = k > 1 ? x0 + i * step : x0 + (iw - L) / 2;
      out.masses.push({ rect: [ax, ry, ax + L, ry + dp].map(r3), storeys: Math.max(3, Math.round(storeys * (0.9 + 0.2 * R()))) });
    }
    // its north face's parking strip, and a play court in the middle of the gap beyond it (none past the last row)
    const top = ry + dp, room = j + 1 < n ? g : y1 - top;
    if (room >= LEAST.lot + 2) out.lots.push([x0, top + 1, x1, top + 1 + Math.min(14, room * 0.4)].map(r3));
    if (j + 1 < n && room >= 24) { const cw = Math.min(30, iw * 0.4), cd = Math.min(18, room * 0.35), cy = top + room * 0.62; out.courts.push([(x0 + x1 - cw) / 2, cy - cd / 2, (x0 + x1 + cw) / 2, cy + cd / 2].map(r3)); }
  });
  // its rim: a strip along each side it fronts, the east and west ones stopping short of the north and south ones
  if (rim) {
    const w = RIM.walk, dp = rim.depth, st = Math.max(1, Math.round(roll(R, rim.storeys))), [a0, b0, a1, b1] = rect;
    const yl = F.has('s') ? b0 + w + dp : b0 + w, yh = F.has('n') ? b1 - w - dp : b1 - w;
    const strips = { s: [a0 + w, b0 + w, a1 - w, b0 + w + dp], n: [a0 + w, b1 - w - dp, a1 - w, b1 - w], w: [a0 + w, yl, a0 + w + dp, yh], e: [a1 - w - dp, yl, a1 - w, yh] };
    // (each as long as twice its depth at least, else none)
    for (const k of ['s', 'e', 'n', 'w']) { const q = strips[k], run = k === 's' || k === 'n' ? q[2] - q[0] : q[3] - q[1]; if (F.has(k) && run >= 2 * dp) out.rims.push({ rect: q.map(r3), storeys: st }); }
  }
  return out;
}
