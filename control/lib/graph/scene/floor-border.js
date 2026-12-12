/**
 * An inlaid border on an axis-aligned floor. World units, so separate tiles can share a register:
 * axis 'y' runs along Y at each X in centers; 'x' transposes it. Diamond centres are origin + k * pitch.
 * A strip clips to this floor; a motif which would cross its edge (or a grout line) is omitted whole.
 *
 * Emit a partition, not an overlay: one diamond and four triangular offcuts replace a square of stock.
 * No overlapping quad bounds for the renderer's coplanar stagger; the walk plane never moves. Callers
 * supply the same (corners, colour) emitter as for the plain floor, including its lights and shell group.
 */
export function emitFloorBorder({ axis, centers, width, pitch, origin = 0, diamond, band }, xRange, yRange, z, base, emit) {
  const hex = (s) => typeof s === 'string' && /^#[0-9a-f]{6}$/i.test(s);
  if (!['x', 'y'].includes(axis) || !Array.isArray(centers) || !centers.length || centers.length > 16 ||
      ![...centers].every(Number.isFinite) || !Number.isFinite(origin) || !Number.isFinite(width) || width <= 0 ||
      !Number.isFinite(pitch) || pitch <= 0 || !hex(diamond) || (band !== undefined && !hex(band))) {
    throw new RangeError('floorBorder: axis x or y, 1–16 finite centers, positive width and pitch, optional finite origin, diamond and optional band in #rrggbb');
  }
  const strips = [...centers].sort((a, b) => a - b);
  const acrossX = axis === 'y';
  const [left, right] = acrossX ? xRange : yRange, [start, end] = acrossX ? yRange : xRange;
  const point = (u, v) => acrossX ? [u, v, z] : [v, u, z];
  // Keep the lower-left start and positive winding on either axis, including a completely untouched tile.
  const tile = (color, ...corners) => emit(acrossX ? corners : [corners[0], ...corners.slice(1).reverse()], color);
  const rect = (a, b, lo, hi, color) => {
    if (b > a && hi > lo) tile(color, point(a, lo), point(b, lo), point(b, hi), point(a, hi));
  };
  // Leave a third of the narrower measure for the two margins. Count before iterating: a tiny pitch
  // must never turn a room into an unbounded tessellation, even when the first index exceeds 2^53.
  const r = Math.min(width, pitch) / 3, stock = band ?? base;
  const first = Math.ceil((start + r - origin) / pitch), last = Math.floor((end - r - origin) / pitch);
  let cursor = left, budget = 512;
  for (const [i, u] of strips.entries()) {
    if (i && u - strips[i - 1] < width) throw new RangeError('floorBorder: strips must not overlap');
    const a = Math.max(left, u - width / 2), b = Math.min(right, u + width / 2);
    const complete = u - r >= a && u + r <= b && first <= last;
    if (b <= a || (!complete && band === undefined)) continue;
    rect(cursor, a, start, end, base);
    cursor = b;
    if (!complete) {
      rect(a, b, start, end, stock);
      continue;
    }
    budget -= last - first + 1;
    if (!Number.isSafeInteger(first) || !Number.isSafeInteger(last) || budget < 0) throw new RangeError('floorBorder: at most 512 motifs per floor');
    rect(a, u - r, start, end, stock);
    rect(u + r, b, start, end, stock);
    let top = start;
    for (let k = first; k <= last; k++) {
      const v = origin + k * pitch;
      rect(u - r, u + r, top, v - r, stock);
      const s = point(u, v - r), e = point(u + r, v), n = point(u, v + r), w = point(u - r, v);
      tile(diamond, s, e, n, w);
      tile(stock, point(u - r, v - r), s, w);
      tile(stock, point(u + r, v - r), e, s);
      tile(stock, point(u + r, v + r), n, e);
      tile(stock, point(u - r, v + r), w, n);
      top = v + r;
    }
    rect(u - r, u + r, top, end, stock);
  }
  rect(cursor, right, start, end, base);
}
