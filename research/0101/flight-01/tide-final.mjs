function clip(x, limit=1) {
  return Math.max(-limit, Math.min(limit, x))
}

function angle(a) {
  return Math.atan2(Math.sin(a), Math.cos(a))
}

function lookAhead(o, length) {
  const start = o.gate ? o.targets[o.gate-1] : [0, 0, 180]
  const goal = o.targets[o.gate]
  const dx = goal[0]-start[0], dy = goal[1]-start[1]
  const dist = Math.hypot(dx, dy)
  const station = ((o.x-start[0])*dx + (o.y-start[1])*dy)/dist
  let d = station + length
  if (d > dist && o.targets[o.gate+1]) {
    const next = o.targets[o.gate+1]
    const f = (d-dist)/Math.hypot(next[0]-goal[0],next[1]-goal[1])
    return [0,1,2].map(i=>goal[i]+f*(next[i]-goal[i]))
  }
  return [0,1,2].map(i=>start[i]+d/dist*(goal[i]-start[i]))
}

export default {
  earth:{
    title:'Level Service',
    intent:'Keep the cabin comfortable with banks below 30° and pitch below 11° throughout.',
    craft:1,
    play(o) {
      const [x,y,z] = lookAhead(o, Math.max(245, o.speed*4))
      const err = angle(Math.atan2(y-o.y,x-o.x)-o.heading)
      const range = Math.hypot(x-o.x,y-o.y)
      const bank = clip(-Math.atan2(2*o.speed*o.speed*Math.sin(err),9.81*range),.49)
      const pitch = clip(Math.atan2(z-o.z, range),.18)
      const cruise = o.gate===o.targets.length-1 && Math.abs(err)<.065 ? o.top : Math.max(69, 1.24*o.stall)
      const lever = (cruise + 1.25*(cruise-o.speed))/o.top
      return {
        turn:clip(7*(bank-o.bank)/1.8),
        lift:clip(5*(pitch-o.pitch)/o.pitchRate),
        forward:clip(8*(lever-o.lever))
      }
    },
    goal(r) {
      return r.finish && r.maxBank < Math.PI/6 && r.maxPitch < 11*Math.PI/180 && r.stalled===0
    }
  },
  space:{
    title:'Soft Capture',
    intent:'Enter the final rendezvous at 12 m/s or less within 43 seconds.',
    craft:2,
    play(o) {
      const [x,y,z,r] = o.targets[o.gate]
      const dx=x-o.x, dy=y-o.y, dz=z-o.z
      const remaining = Math.hypot(dx,dy,dz)-r
      const dh = angle(Math.atan2(dy,dx)-o.heading)
      const dp = Math.atan2(dz,Math.hypot(dx,dy))-o.pitch
      const vmax=o.top*(1+.15*(o.enginePips-2))
      const approach = o.gate === o.targets.length-1 ? Math.sqrt(25+.52*o.top*Math.max(remaining-6,0)) : vmax
      const speed = Math.min(vmax, approach)
      const lever = speed/vmax
      o.memo.reallocate=o.enginePips<4 && !o.memo.reallocate
      return {
        power:o.memo.reallocate ? 'engines' : undefined,
        yaw:clip(-8*dh/o.yawRate),
        pitch:clip(8*dp/o.pitchRate),
        forward:clip(14*(lever-o.lever))
      }
    },
    goal(r) {
      return r.finish && r.endSpeed<=12 && r.time<=43
    }
  }
}
