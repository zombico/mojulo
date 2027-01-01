import ash from './ash.mjs'

function play(obs) {
  const {t, p, memo, foes} = obs
  // Stay on the diagonal until Serein has walked the charger into the corner.
  if (t < 90) return {x:-1, z:1, j:t===86}

  // Keep the old dive, combo and cooldown decisions. Serein has a longer
  // roundhouse and a back-input rush where Darya used a projectile.
  const pad = ash.play(obs)
  if (pad.s) return {s:true, x:-p.face}
  if (p.mv || p.st==='hold') return pad

  const distance = q => Math.abs(q.x-p.x) + 2*Math.abs(q.z-p.z)
  const target = foes.filter(q=>q.hp>0 && !['down','fall','rise'].includes(q.st))
    .sort((a,b)=>distance(a)-distance(b))[0]
  if (target && p.face===Math.sign(target.x-p.x) &&
      Math.abs(target.z-p.z)<=310 && Math.abs(target.x-p.x)<=1430) {
    return memo.ready ? {a:t%3===0} : {h:t%3===0}
  }
  return pad
}

export default {
  intent: 'Delay the dive to corner the charger, then follow Serein’s longer kicks with a rush instead of a projectile.',
  play
}
