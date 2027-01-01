function clamp(x, bound = 1) {
  return Math.max(-bound, Math.min(bound, x))
}

function aim(o, corner=0) {
  const [x, y, z, radius] = o.targets[o.gate]
  let dx=x-o.x, dy=y-o.y, dz=z-o.z
  if (corner && o.gate+1<o.targets.length) {
    const [px,py]=o.targets[o.gate-1] || [0,0]
    const [nx,ny]=o.targets[o.gate+1]
    const incoming=Math.atan2(y-py,x-px)
    const outgoing=Math.atan2(ny-y,nx-x)
    const offset=corner*radius*Math.sign(Math.sin(outgoing-incoming))
    dx-=offset*Math.sin(incoming)
    dy+=offset*Math.cos(incoming)
  }
  const range=Math.hypot(dx,dy)
  const angle=Math.atan2(dy,dx)-o.heading
  return {
    heading:Math.atan2(Math.sin(angle),Math.cos(angle)),
    pitch:Math.atan2(dz,range)-o.pitch,
    range,
    remaining:Math.hypot(range,dz)-radius
  }
}

function throttle(o, speed) {
  const lever=clamp((speed+(o.stall ? 3.5 : 1.7)*(speed-o.speed))/o.top)
  return clamp(12*(lever-o.lever))
}

export default {
  earth:{
    title:'Cabin Service',
    intent:'Keep horizontal acceleration below 0.42 g throughout the island crossing.',
    craft:1,
    play(o) {
      const a=aim(o,.68)
      const speed=Math.max(55,1.16*o.stall)
      const g=2*o.speed*o.speed*Math.sin(a.heading)/(9.81*Math.max(10,a.range))
      const bank=-Math.atan(clamp(g,.40))
      return {
        turn:clamp(6*(bank-o.bank)),
        lift:clamp(5*a.pitch/o.pitchRate),
        forward:throttle(o,speed)
      }
    },
    goal(r) {return r.finish && r.peakG<.42}
  },
  space:{
    title:'Soft Dock',
    intent:'Brake to under 30 m/s before entering the final ring.',
    craft:2,
    play(o) {
      const a=aim(o)
      const cruise=Math.min(130,.95*o.top)
      const speed=o.gate===o.targets.length-1 ?
        Math.min(cruise,Math.sqrt(21**2+28*Math.max(0,a.remaining-50))) :
        cruise
      return {
        yaw:clamp(-4*a.heading/o.yawRate),
        pitch:clamp(4*a.pitch/o.pitchRate),
        forward:throttle(o,speed)
      }
    },
    goal(r) {return r.finish && r.endSpeed<30}
  }
}
