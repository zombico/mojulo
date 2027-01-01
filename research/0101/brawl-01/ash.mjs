// Force the charger toward the left curb before taking off. The jump
// direction stays held until the button reader has committed the jump.
const fight = useBoom => ({t,p,foes,memo}) => {
  if (t < 58) return {x:-1, z:1, j:t===54}

  // Track the shared cooldown for the dive and the standing Thai kick.
  if (p.mv==='strong' || p.mv==='strong.dive') memo.ready ??= t+69
  if (t>=memo.ready && p.mv!=='strong') delete memo.ready

  const pulse = t%3===0
  if (p.st==='hold') return {a:pulse, x:p.face}
  if (p.mv==='strong' || p.mv?.startsWith('chain.')) {
    if (useBoom && (p.mv==='strong' || p.mv==='chain.2')) return {s:pulse}
    return {a:pulse}
  }
  if (p.mv) return {}

  // Prefer a foe already in the kicking lane. Avoid chasing fallen bodies.
  const distance = q => Math.abs(q.x-p.x) + 2*Math.abs(q.z-p.z)
  const target = foes.filter(q=>q.hp>0 && !['down','fall','rise'].includes(q.st))
    .sort((a,b)=>distance(a)-distance(b))[0]
  if (!target) return {}
  const dx = target.x-p.x, dz = target.z-p.z
  const x = Math.sign(dx), z = Math.abs(dz)>25 ? Math.sign(dz) : 0
  if (p.face===x && Math.abs(dz)<=310 && Math.abs(dx)<=1260)
    return memo.ready ? {a:pulse} : {h:pulse}
  return {x:Math.abs(dx)>900 || x!==p.face ? x : 0, z}
}

export default {
  fighter: 1,
  title: 'Curbside counter',
  intent: 'Dive at the charger, then follow a heavy kick or two quick kicks with a projectile to clear all three with as little damage taken as possible.',
  contrast: 'Keep the same jump, targeting and openers, then continue the attack chain instead of firing a projectile.',
  play: fight(true),
  control: fight(false)
}
