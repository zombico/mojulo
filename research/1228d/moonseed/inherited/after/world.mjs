// Each exposure samples the same travelling wave at the requested time.
export function pond({ t, stones, pads, speed, reach }) {
  const rings = []
  const sources = []
  const duration = 0.9

  for (const { x, y, at } of stones) {
    if (t < at) continue
    const end = at + reach / speed
    if (t <= end) rings.push({ x, y, at, r: speed * (t - at) })

    // The crest can have left the pond while its wake is still settling.
    if (t < end + duration) sources.push({ x, y, at })
  }

  function rise(x, y) {
    let height = 0
    for (const source of sources) {
      const distance = Math.hypot(x - source.x, y - source.y)
      if (distance > reach) continue

      const arrival = source.at + distance / speed
      if (t < arrival || t >= arrival + duration) continue

      // A crest, a trough and a smaller rebound fade to a flat surface.
      const phase = (t - arrival) / duration
      const lift = 0.1 - 0.055 * (distance / reach)
      const envelope = (1 - phase) ** 2
      height += lift * envelope * Math.cos(3 * Math.PI * phase)
    }
    return height
  }

  return { rings, rise, lit: pads.map(() => null) }
}
