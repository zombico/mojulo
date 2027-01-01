const limit = (x, cap = 1) => Math.max(-cap, Math.min(x, cap))
const angle = x => Math.atan2(Math.sin(x), Math.cos(x))
function sight(o, lead) {
  const target = o.targets[o.gate]
  const next = o.targets[o.gate+1]
  const path = next ? next.slice(0,3).map((v,i) => v-target[i]) : [0,0,0]
  const scale = lead / Math.max(1, Math.hypot(...path))
  const [dx,dy,dz] = [o.x,o.y,o.z].map((v,i) => target[i]-v+path[i]*scale)
  const range = Math.hypot(dx,dy)
  return {
    heading: angle(Math.atan2(dy,dx)-o.heading),
    pitch: Math.atan2(dz,range)-o.pitch,
    range,
    gap: Math.hypot(range,dz)-target[3]
  }
}
const throttle = (o, speed) => limit(6*(speed/o.top-o.lever))

export default {
  earth: {
    title: 'Level Teacup',
    intent: 'Keep the cabin banked under 26° on every turn.',
    craft: 1,
    play(o) {
      const prev = o.targets[o.gate-1] || [0,0,180]
      const cur = o.targets[o.gate]
      const next = o.targets[o.gate+1] || cur
      const inbound = Math.atan2(cur[1]-prev[1],cur[0]-prev[0])
      const outbound = Math.atan2(next[1]-cur[1],next[0]-cur[0])
      const bend = Math.abs(angle(outbound-inbound))
      const aim = sight(o,Math.min(175,0.63*cur[3]/Math.max(0.1,bend)))
      const final = o.gate === o.targets.length-1
      const cruise = Math.min(o.top, Math.max(o.stall+12, 95 - 100*Math.max(0,bend-0.5)))
      const speed = final ? (Math.abs(aim.heading) < 0.22 ? o.top : o.stall+12) : cruise
      const rate = 3 * aim.heading * o.speed / Math.max(aim.range,140)
      const bank = limit(-Math.atan(rate * o.speed / 9.81), 24*Math.PI/180)
      return {
        turn: limit(5*(bank-o.bank)),
        lift: limit(4*aim.pitch/o.pitchRate),
        forward: throttle(o,speed)
      }
    },
    goal(r) { return r.finish && r.maxBank < 26*Math.PI/180 }
  },
  space: {
    title: 'Velvet Dock',
    intent: 'Cross the final ring at 22 m/s or slower.',
    craft: 0,
    play(o) {
      const aim = sight(o,0)
      const cruise = o.top * (1 + 0.15 * (o.enginePips-2))
      const speed = o.gate === o.targets.length-1
        ? Math.min(cruise,Math.sqrt(18*18 + 0.5*o.top*Math.max(0,aim.gap-26)))
        : cruise
      return {
        yaw: limit(-4*aim.heading/o.yawRate),
        pitch: limit(4*aim.pitch/o.pitchRate),
        power: o.enginePips < 4 && Math.round(o.t / o.dt) % 2 === 0 ? "engines" : undefined,
        forward: limit(6*(speed/cruise-o.lever))
      }
    },
    goal(r) { return r.finish && r.endSpeed <= 22 }
  }
}
