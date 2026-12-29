// Drive the game through its public input surface, including the walk between every pair of goals.
// The browser and the headless check use this same function.
export function replay(game, detour = false) {
  const frames = {}
  const snapshot = name => { frames[name] = structuredClone(game.g) }
  const tick = (input = {}) => game.tick(input)
  const check = (condition, reason) => {
    if (condition) return
    const { s: { p }, flags, mode, foe } = game.g
    throw Error(reason + ' ' + JSON.stringify({ x: p.x, z: p.z, flags, mode, foe }))
  }
  function talk() {
    check(game.g.mode === 'talk', 'Expected conversation')
    game.resume()
  }
  function use(id) {
    check(game.interact()?.[0] === id, 'Cannot reach ' + id)
    tick({ use: true })
  }
  function begin() {
    game.begin()
    talk()
  }
  function walk(x, z, slow = false) {
    for (let j = 0; j < 1500; j++) {
      const { foe, mode, yaw, s: { p } } = game.g
      if (foe || mode !== 'play') return
      const dx = x - p.x, dz = z - p.z, d = Math.hypot(dx, dz)
      if (d < .044) return
      const angle = Math.atan2(dx, dz) - yaw
      tick({
        turn: Math.max(-.05, Math.min(.05, Math.atan2(Math.sin(angle), Math.cos(angle)))),
        x: (-Math.cos(yaw)*dx + Math.sin(yaw)*dz)/d,
        z: (Math.sin(yaw)*dx + Math.cos(yaw)*dz)/d,
        slow
      })
    }
    check(false, 'Stuck approaching ' + [x,z])
  }
  function win(n) {
    check(game.g.foe === n, 'Expected duel ' + n)
    if (n === 4 && game.g.flags.forged) {
      const p = game.g.s.p
      check(p.ward, 'Missing ward')
      const hp = p.hp
      for (let j = 0; p.ward && j < 410; j++) tick()
      check(!p.ward && hp === p.hp && game.g.s.e.shots > 0, 'Ward failed to open a counter')
      snapshot('wardSpent')
    }
    snapshot('fight' + n)
    let witnessed = false
    for (let j = 0; game.g.foe && j < 3200; j++) {
      const { p,e } = game.g.s
      tick({
        parry: e.strike-e.age === 11 && !e.spent,
        attack: e.shots > 0 && (!p.duration || p.age+6 >= p.duration),
        heal: p.hp < 40, z: Math.hypot(e.x-p.x,e.z-p.z) > 2.62 ? 1 : 0
      })
      if (!witnessed && game.g.stops === 3 && game.g.s.events.some(v => v.type === 'parry')) {
        snapshot('parry' + n)
        witnessed = true
      }
      if (game.g.mode === 'dead') break
    }
    check(!game.g.foe && game.g.flags[n], 'Lost duel ' + n)
  }
  function garden(slow) {
    walk(-3,-.28)
    walk(-13.26,-.28)
    walk(-13.26,-11.28,slow)
    if (!slow) {
      win(2)
      walk(-13.26,-11.28)
    }
    use('reed')
    talk()
    walk(-13.29,6.6)
    use('gift')
    talk()
    walk(-13.26,-.28)
    walk(-3,-.28)
  }
  function river(choice) {
    walk(-3,-6.5)
    walk(4.28,-6.5)
    snapshot('beforebridge')
    tick({ echo: true })
    walk(5.96,-6.5)
    walk(7.33,-6.5)
    use('tide')
    talk()
    if (detour) {
      walk(12.56,-6.5)
      snapshot('market')
      walk(15,-6.5)
      walk(15,3.22)
      use('coil')
      talk()
      check(game.g.flags.coil && game.wall(6,-13.5), 'Missing rope or premature crossing')
      if (choice === 'bridge') {
        walk(14.42,-13.5)
        walk(10.68,-13.5)
        use('winch')
        talk()
        const f = game.g.flags
        check(!f.coil && f.span && !f.forged && !game.wall(6,-13.5), 'Winch outcome')
        for (let j = 0; j < 144; j++) tick()
        snapshot('crossing')
        game.restore(JSON.parse(JSON.stringify(game.g)))
        walk(3.35,-13.5)
        check(game.g.s.p.x < 4.2, 'North crossing failed')
        return
      }
      walk(15,-6.5)
      walk(18.73,-6.46)
      use('kiln')
      talk()
      const f = game.g.flags
      check(!f.coil && !f.span && f.forged && game.wall(6,-13.5), 'Forge outcome')
    }
    walk(1,-6.5)
  }

  begin()
  walk(0,6)
  for (let j = 0; j < 2500 && game.g.mode === 'play'; j++) tick()
  check(game.g.mode === 'dead', 'Expected first checkpoint')
  game.resume()
  check(game.g.deaths === 1 && game.g.s.p.hp === 100, 'Recovery')
  for (const riverFirst of [false,true]) {
    begin()
    tick()
    snapshot('start')
    walk(0,6)
    win(1)
    walk(-.12,-4)
    walk(-5.87,-4)
    snapshot('inn')
    use('inn')
    talk()
    walk(-7.22,-5.86)
    walk(-9.43,-5.86)
    use('letter')
    talk()
    walk(-6.52,-5.86)
    walk(-6.52,-4)
    walk(-3,-4)
    if (riverFirst) {
      river('ward')
      garden(true)
      check(game.g.flags.spared, 'Lost quiet passage')
    } else {
      garden(false)
      river('bridge')
    }
    walk(1,-6.6)
    walk(1.8,-14)
    win(3)
    walk(2,-16.97)
    use('gate')
    walk(2,-20)
    walk(4.18,-27)
    snapshot('steps')
    walk(6.34,-34.28)
    use('bell')
    game.choose(2)
    check(game.g.wrong, 'Wrong prayer accepted')
    for (const key of [0,1,2]) game.choose(key)
    talk()
    walk(6.34,-34)
    walk(2,-20)
    walk(2,-17.4)
    walk(1,-10)
    win(4)
    talk()
    walk(-1,-4)
    walk(-5.91,-4)
    use('inn')
    talk()
    check(game.g.mode === 'done', 'Missing ending')
    snapshot(riverFirst ? 'quiet' : 'duels')
  }
  return frames
}
