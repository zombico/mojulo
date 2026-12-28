// Each patch offers [base, shading, geometry] with respective costs of 0, 1 and 2.
// Errors are supplied by the observer. No camera, material or gameplay state lives here.
// Float32 arithmetic and ascending tie order match Earth 05. An ordinary cap may
// leave pages unused. Exact spend is only for experiments with equal page counts.
export function surfaceBudget(losses, pages, {previous = null, penalty = 0, exact = false} = {}) {
  if (!Array.isArray(losses) || !Number.isSafeInteger(pages) || pages < 0 ||
      !Number.isFinite(penalty) || penalty < 0 || typeof exact !== 'boolean')
    throw new RangeError('Expected patch losses, whole nonnegative pages and a nonnegative penalty')
  const n = losses.length, cap = Math.min(pages, 2*n)
  if (exact && cap !== pages) throw new RangeError('Impossible exact budget')
  if (previous !== null && previous.length !== n) throw new RangeError('History must cover the same patches')
  const width = cap+1
  if (width*n > 16777216) throw new RangeError('Split a large surface into bounded requests')
  const pick = new Uint8Array(n*width)
  let last = new Float32Array(width), next = new Float32Array(width)
  last.fill(Infinity, 1)
  for (let i = 0; i < n; ++i) {
    const prev = previous === null ? -1 : previous[i]
    if (!Number.isInteger(prev) || prev < -1 || prev > 2) throw new RangeError('Invalid prior mode')
    const row = losses[i]
    if (row?.length !== 3) throw new TypeError('Missing patch offers')
    for (let j=0; j<3; ++j)
      if (!Number.isFinite(row[j]) || row[j] < 0) throw new RangeError('Invalid loss')
    for (let b=0; b<=cap; ++b) {
      let best = Infinity, mode = 0
      for (let j=0; j<=2 && j<=b; ++j) {
        const change = prev >= 0 && prev !== j ? penalty : 0
        const value = Math.fround(Math.fround(last[b-j]+Math.fround(row[j]))+Math.fround(change))
        if (value < best) {best = value; mode = j}
      }
      next[b] = best
      pick[i*width+b] = mode
    }
    ;[last,next] = [next,last]
  }
  let spent = exact ? cap : 0
  if (!exact) for (let b=1; b<=cap; ++b) if (last[b] < last[spent]) spent=b
  if (!Number.isFinite(last[spent])) throw new RangeError('Loss overflow')
  const modes = Array(n), counts = [0,0,0]
  let remaining = spent
  for (let i=n-1; i>=0; --i) {
    const mode = pick[i*width+remaining]
    modes[i] = mode
    remaining -= mode
    counts[mode]++
  }
  return {modes, spent, counts, loss:last[spent]}
}
