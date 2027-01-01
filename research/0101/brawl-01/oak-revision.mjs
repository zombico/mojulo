function play({t, p, foes}) {
  const [knife, heavy, charger] = foes
  const q = [knife, charger, heavy].find(enemy => enemy.hp > 0 && !enemy.gone)
  if (!q) return {}
  const x = Math.sign(q.x - p.x), z = Math.sign(q.z - p.z)
  const gap = Math.abs(q.x - p.x), depth = Math.abs(q.z - p.z)
  if (p.st === 'hold') return {x:p.face, a:t%4 === 0}

  // The light foes can slip away between kicks. Save the second kick for the heavy.
  if (p.mv === 'chain.1' && q === heavy) return {a:t%3 === 0}
  if (p.mv === 'chain.2' || p.mv === 'chain.1') return {x:-p.face, s:t%3 === 0}
  if (!['stand','walk','run'].includes(p.st)) return {}

  // Meet the charger with the fast kick. Serein's rush takes too long to start.
  const reach = q === charger ? 1150 : 1900
  if (p.face !== x || gap > reach || depth > 315) return {x, z:depth > 160 ? z : 0}
  if (q === heavy && q.hp <= 110 && gap <= 825) return {x, s:true}
  if (gap <= 1150) return {a:true}
  return {x:-p.face, s:true}
}

export default {
  intent: 'Intercept the charger with a quick kick before rushing, then add a second kick against the heavy.',
  play
}
