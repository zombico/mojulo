function clip(x, bound=1) {
  return Math.max(-bound,Math.min(bound,x))
}

export default {
  title:'Wing Low',
  intent:'Point down the runway throughout, banking into the wind against opposite rudder until the wheels are inches above the strip.',
  play(o) {
    // A smooth change from a 5.6% descent to a 2.8% touchdown slope.
    const distance = 275-o.x
    const blend = Math.min(132,Math.max(0,distance-34))
    const height = .028*(distance+blend*blend/264+Math.max(0,distance-166))
    const slope = .028*(1+blend/132)
    const descent = slope*o.vx+.8*(o.z-height)
    const pitch = -Math.asin(clip(descent/o.speed,.12))
    const lift = clip(7*(pitch-o.pitch)/o.pitchRate)
    const acceleration = .65*(37-o.speed)+.411*o.speed*o.speed/1090+9.81*Math.sin(pitch)
    const throttle = Math.max(.005,acceleration*1090/2900)
    const forward = clip(12*(throttle-o.lever)/.6)

    // Track the runway centerline with bank while preserving room to yaw independently.
    const cross = -o.windY-clip(.42*o.y,4)
    const crab = Math.asin(clip(cross/(o.speed*Math.cos(o.pitch)),.65))
    const seconds = o.z/Math.max(.5,-o.vz)
    // Oppose every bank-induced heading change with rudder, keeping the nose straight.
    const rudder = clip((6*o.heading-9.81*Math.tan(o.bank)/o.speed)/.42)
    // Use a sustained sideslip to offset wind and roll out at the last moment.
    const error = crab-o.heading-o.slip
    const trackRate = 1.8*error+o.slip/1.6
    const bankLimit = Math.min(.55,.035+1.6*Math.max(0,seconds-.103))
    const bank = clip(-Math.atan(trackRate*o.speed/9.81),bankLimit)
    const turn = clip(17*(bank-o.bank)/o.rollRate)
    return {turn,forward,lift,rudder}
  }
}
