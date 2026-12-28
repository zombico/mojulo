import { pond as sample } from './world.mjs'

export function pond({ t, stones, pads, speed, reach }) {
  const sources = stones.filter(stone => stone.at <= t)
  const lit = pads.map(() => null)
  const earliest = pads.map(() => Infinity)

  function spread({ x, y, at }) {
    for (let i = 0; i < pads.length; i++) {
      if (lit[i] !== null) continue
      const distance = Math.hypot(pads[i].x - x, pads[i].y - y)
      if (distance > reach) continue
      const arrival = at + distance / speed
      if (arrival <= t && arrival < earliest[i]) earliest[i] = arrival
    }
  }

  for (const stone of sources) spread(stone)

  // Travel times are nonnegative, so the next contact is final even in a tie.
  while (true) {
    let next = -1
    let at = Infinity
    for (let i = 0; i < pads.length; i++) {
      if (lit[i] === null && earliest[i] < at) {
        next = i
        at = earliest[i]
      }
    }
    if (next === -1) break
    lit[next] = at
    const { x, y } = pads[next]
    const pulse = { x, y, at }
    sources.push(pulse)
    spread(pulse)
  }

  return { ...sample({ t, stones: sources, pads, speed, reach }), lit }
}
