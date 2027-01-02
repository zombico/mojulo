const clamp = (x, lo=-1, hi=1) => Math.min(hi, Math.max(lo,x))
const angle = x => Math.atan2(Math.sin(x), Math.cos(x))

export default {
  title: 'Wing Low',
  intent: 'Hold the nose parallel to the runway with the upwind wing low until leveling off at touchdown.',
  play(o) {
    // Join the shallow final segment 92 metres short of the aim point.
    const remaining = 277-o.x
    const along = Math.max(15, o.vx)
    const slope = remaining > 92 ? (71-92*0.029)/(1327-92) : 0.029
    const path = 0.029*Math.min(remaining,92)+slope*Math.max(remaining-92,0)
    const sink = clamp(along*slope+0.7*(o.z-path),0.65,2.65)
    const pitch = -Math.asin(sink/Math.max(20,o.speed))

    // Balance drag against the component of gravity along the glide.
    const thrust = 0.411*o.speed*o.speed + 1090*(9.81*Math.sin(pitch)+0.3*(36-o.speed))
    const lever = clamp(thrust/2900,0.004,0.5)

    // Balance rudder against bank from the start to keep the nose parallel.
    const left = o.z/Math.max(0.65,-o.vz)
    // Move slightly downwind first to absorb the last upwind correction.
    const offset = 0.046*o.windY*clamp(4-left,0,1)
    const accel = -0.95*(o.y-offset) - 1.95*o.vy - 0.42*o.windY*clamp((1.0-left)*4,0,1)
    const bank = clamp(-Math.atan((accel+o.speed*o.slip/1.6)/9.81),-0.6,0.6)
    const fade = clamp((left-0.16)/0.27,0,1)
    const bankRate = -9.81*Math.tan(o.bank)/o.speed
    return {
      turn: clamp(14*(bank*fade-o.bank)/o.rollRate),
      forward: clamp(7*(lever-o.lever)),
      lift: clamp(8*(pitch-o.pitch)/o.pitchRate),
      rudder: clamp((bankRate+2*angle(o.heading))/0.42)
    }
  }
}
