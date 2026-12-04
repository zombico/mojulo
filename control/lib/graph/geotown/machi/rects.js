/**
 * The machi's rects: axis-aligned [x0, y0, x1, y1], metres. Pure.
 *
 *   area(r), less(r, cut) → what is left of r, as up to four rects; lessAll(rs, cuts); overlap(a, b) → its area
 */
export const area = (r) => Math.max(0, r[2] - r[0]) * Math.max(0, r[3] - r[1]);
export const less = (r, c) => {
  const [x0, y0, x1, y1] = r, a0 = Math.max(c[0], x0), b0 = Math.max(c[1], y0), a1 = Math.min(c[2], x1), b1 = Math.min(c[3], y1);
  if (a0 >= a1 - 1e-9 || b0 >= b1 - 1e-9) return [r];
  return [[x0, y0, x1, b0], [x0, b1, x1, y1], [x0, b0, a0, b1], [a1, b0, x1, b1]].filter((q) => q[2] - q[0] > 1e-6 && q[3] - q[1] > 1e-6);
};
export const lessAll = (rs, cuts) => cuts.reduce((acc, c) => acc.flatMap((r) => less(r, c)), rs);
export const overlap = (a, b) => area([Math.max(a[0], b[0]), Math.max(a[1], b[1]), Math.min(a[2], b[2]), Math.min(a[3], b[3])]);
