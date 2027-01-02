function limit(value, cap=1) {
  return Math.max(-cap, Math.min(cap, value))
}

export default {
  title: 'Wing Low',
  intent: 'Hold a sideslip with the upwind wing low throughout the approach and level the wings just before touchdown.',
  play(o) {
    const distance = 277.5 - o.x
    const flare = 125
    const slope = .0547, finalSlope = .03
    const u = Math.max(0, Math.min(1, distance / flare))
    const height = finalSlope * distance + (slope-finalSlope) *
      (.5 * flare * u*u + Math.max(0, distance-flare))
    const descent = (finalSlope + (slope-finalSlope)*u) * o.vx
    const targetPitch = Math.asin(limit((-descent + .55*(height-o.z))/o.speed, .25))
    const lift = limit(6*(targetPitch-o.pitch)/o.pitchRate)

    // Balance drag and gravity, with a small braking command at idle if needed.
    const force = .411*o.speed**2 + 1090*(9.81*Math.sin(targetPitch)+.23*(34-o.speed))
    const forward = limit(7*(Math.max(0,force/2900)-o.lever) + Math.min(0,force/4200))

    // Control ground acceleration and compensate for slip decay.
    const ay = -1.25*o.vy - .36*o.y
    const desiredBank = -Math.atan((ay + o.speed*o.slip/1.6)/9.81)
    const seconds = o.z / Math.max(.75,-o.vz)
    const bankLimit = .07 + .53*Math.max(0, Math.min(1,(seconds-.30)/.75))
    const turn = limit(8*(limit(desiredBank,bankLimit)-o.bank)/o.rollRate)
    const desiredSlip = Math.asin(limit(-o.windY/o.speed,.26)) * .75
    const rudder = limit((desiredSlip/1.6 + 2*(desiredSlip-o.slip))/.42)
    return {turn, forward, lift, rudder}
  }
}
