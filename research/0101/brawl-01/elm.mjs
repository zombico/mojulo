// Vesper. Give the knife runner the centre lane, cut left and into
// the background, then turn on the nearest fighter still on their feet.
const approach = detour => ({t,p,foes,memo}) => {
  if (detour && t < 55) return {x:-1, z:Math.abs(p.z)<1300 ? 1 : 0}
  if (p.st === 'held') return {j:t%3===0, a:t%3===0}
  if (p.st === 'hold') return {x:1, a:t%3===0}

  // Allow time for hitstop as well as the strong kick's cooldown.
  if (p.mv === 'strong' && memo.mv !== 'strong') memo.ready = t+76
  memo.mv = p.mv
  if (p.mv) return {a:t%4===0}

  const score = f => Math.abs(f.x-p.x) + 1.5*Math.abs(f.z-p.z)
                      + (['down','fall','rise'].includes(f.st) ? 3000 : 0)
  const q = foes.filter(f=>!f.ko && !f.gone).sort((a,b)=>score(a)-score(b))[0]
  if (!q) return {}
  const dx = q.x-p.x, dz = q.z-p.z
  const x = Math.sign(dx), z = Math.abs(dz)>40 ? Math.sign(dz) : 0
  if (['down','fall'].includes(q.st)) return {z}

  // Start the kick earlier against a runner closing the gap.
  const reach = q.st==='run' ? 1750 : 1250
  if (Math.abs(dx)<reach && Math.abs(dz)<=300 && p.face===x)
    return t<(memo.ready||0) ? {a:t%3===0} : {h:t%3===0}
  return {x:Math.abs(dx)>1150 || p.face!==x ? x : 0, z}
}

export default {
  fighter:2,
  title:'Cut left, turn and kick',
  intent:'Draw the pack left, then land long kicks on overlapping targets to clear all three with as few hits taken as possible.',
  contrast:'Skip the opening diagonal and use the same targeting and kick sequence from the middle of the street.',
  play:approach(true),
  control:approach(false)
}
