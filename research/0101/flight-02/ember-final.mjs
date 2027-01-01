const clamp = (x, lo=-1, hi=1) => Math.min(hi, Math.max(lo,x))
const angle = x => Math.atan2(Math.sin(x), Math.cos(x))

export default {
  title: 'Late Kick',
  intent: 'Crab along the centerline, then straighten the nose and level the wings just above the pavement.',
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

    // Track the centerline with bank. Let slip carry the crosswind correction
    // through the last fraction of a second while bringing the nose in line.
    const left = o.z/Math.max(0.65,-o.vz)
    const nose = clamp(Math.asin(clamp(-o.windY/o.speed)), -0.012, 0.012)
    const wind = -o.windY - o.speed*Math.sin(nose)
    const lead = clamp((1.10-left)*5,0,1)
    // Set up slightly downwind to leave space for a final correction.
    const offset = 0.053*wind*clamp((4-left),0,1)
    const accel = -0.95*(o.y+offset) - 1.95*o.vy + 0.43*wind*lead
    const bank = clamp(-Math.atan((accel+o.speed*o.slip/1.6)/9.81),-0.52,0.52)
    const fade = clamp((left-0.18)/0.26,0,1)
    const kick = 0.22 + Math.abs(angle(o.heading-nose))/0.42
    if (left < kick) o.memo.align = true
    return {
      turn: clamp(13*(bank*fade-o.bank)/o.rollRate),
      forward: clamp(7*(lever-o.lever)),
      lift: clamp(8*(pitch-o.pitch)/o.pitchRate),
      rudder: o.memo.align ? clamp(12*angle(o.heading-nose)/0.42) : 0
    }
  }
}
