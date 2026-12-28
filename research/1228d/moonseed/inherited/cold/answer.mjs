export function pond({t, stones, pads, speed, reach}) {
  const sources = stones.filter(s => s.at <= t)
  const lit = pads.map(() => null)
  const next = pads.map(() => Infinity)

  function offer({x, y, at}) {
    pads.forEach((p, i) => {
      const d = Math.hypot(p.x - x, p.y - y)
      if (d <= reach) next[i] = Math.min(next[i], at + d / speed)
    })
  }

  // Finalize the earliest contact first, including any zero-distance hops.
  sources.forEach(offer)
  while (true) {
    let k = -1
    for (let i = 0; i < pads.length; i++) {
      if (lit[i] === null && next[i] <= t && (k < 0 || next[i] < next[k])) k = i
    }
    if (k < 0) break
    lit[k] = next[k]
    const pulse = {...pads[k], at: lit[k]}
    sources.push(pulse)
    offer(pulse)
  }

  const rings = sources
    .filter(s => t <= s.at + reach / speed)
    .map(({x, y, at}) => ({x, y, at, r: speed * (t - at)}))

  // The wake outlasts the visible front, even at the edge of its range.
  function rise(x, y) {
    let z = 0
    for (const s of sources) {
      const d = Math.hypot(x - s.x, y - s.y)
      if (d > reach) continue
      const u = (t - (s.at + d / speed)) / 0.8
      if (u >= 0 && u < 1) z += 0.09 * Math.cos(2 * Math.PI * u) * (1 - u) ** 2
    }
    return z
  }

  return {rings, rise, lit}
}
