// Resolve the pincer by choosing who gets Darya's attention after the knife falls.
function chase({t, p, foes, memo}, priority) {
  const live = foes.filter(q => q.hp > 0 && !q.gone)
  if (!live.length) return {}
  const range = q => Math.abs(q.x - p.x) + 2 * Math.abs(q.z - p.z)
  const focus = live.find(q => q.id === 1) || live.find(q => q.id === priority)
  const q = focus || live.sort((a,b) => range(a) - range(b))[0]
  const x = Math.sign(q.x - p.x), z = Math.sign(q.z - p.z)
  const gap = Math.abs(q.x - p.x), depth = Math.abs(q.z - p.z)

  // Strong kick into teep, elbow and rush.
  if (p.st === 'hold') return {x:p.face, a:t%4 === 0}
  if (p.mv === 'strong' || p.mv === 'chain.2') return {a:t%3 === 0}
  if (p.mv === 'chain.3') return {x:-p.face, s:t%3 === 0}
  if (!['stand','walk','run'].includes(p.st)) return {}

  // Leave the slower combination for a single opponent. Launch to finish.
  if (live.length === 1 && gap < 1050 && p.face === x && depth < 250) {
    if (q.hp <= 110) return {x, s:true}
    if (t >= (memo.nextKick || 0)) {
      memo.nextKick = t + 76
      return {h:true}
    }
  }
  if (p.face !== x || gap > 1900 || depth > 315) return {x, z:depth > 160 ? z : 0}
  return {x:-p.face, s:true}
}

export default {
  fighter: 1,
  title: 'Cut off the charge',
  intent: 'Rush through the knife, turn to catch the charger mid-run, then finish the heavy without taking a hit.',
  contrast: 'After the knife falls, keep pressing the heavy and leave the charger for last.',
  play: obs => chase(obs, 3),
  control: obs => chase(obs, 2)
}
