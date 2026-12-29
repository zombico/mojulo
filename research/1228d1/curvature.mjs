// Chord error for a regular polygon inscribed in a projected circle.
// Use the largest relevant footprint (including a reflected view or a shadow).
// Call only for smooth spans. Authored flats, creases and collision stay intact.
export function circleSides(radiusPx, tolerancePx = 0.5) {
  if (!Number.isFinite(radiusPx) || radiusPx < 0 ||
      !Number.isFinite(tolerancePx) || tolerancePx <= 0)
    throw new RangeError('Expected a nonnegative radius and a positive tolerance in pixels')
  if (tolerancePx >= radiusPx / 2) return 3
  // gap = 2 R sin²(π / 2n). Invert this form to avoid cancellation near zero.
  const n = Math.ceil(Math.PI / (2 * Math.asin(Math.sqrt(0.5 * (tolerancePx / radiusPx)))))
  if (!Number.isSafeInteger(n)) throw new RangeError('Contour exceeds representable side count')
  return n
}
