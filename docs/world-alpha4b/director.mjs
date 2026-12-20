// Each gesture has an anchor and, where needed, a response across town.
// Values are expression ceilings. Search allocates the shared allowance.
const gestures = [
  [0, { arcade:[.78,.86,0,.36] }],
  [0, { south:[.30,.17,0,.46], middle:[.25,.13,0,.40], north:[.21,.10,0,.34] }],
  [0, { bridge:[.27,.42,0,0], plaza:[.13,.19,0,0] }],
  [1, { belfry:[1,.96,0,.20] }],
  [1, { arcade:[-.17,-.17,0,-.15], bridge:[-.28,-.18,0,0], bank:[-.14,0,0,0] }],
  [1, { ascent:[.21,.15,0,0] }],
  [2, { river:[.60,.67,0,.65] }],
  [2, { 'water stair':[.31,.47,0,.16], bank:[.09,.21,0,0] }],
  [2, { arcade:[.13,.35,0,0] }]
]
const charge = ([e,w,s,g]) => Math.abs(e)+Math.abs(w)+Math.abs(s)+.5*Math.abs(g)
const zero = [0,0,0,0]

function compose(weights, budget, cameras) {
  const plan = [{},{},{}]
  let cost = 0
  gestures.forEach(([t, group], i) => {
    for (const [id, controls] of Object.entries(group)) {
      if (!weights[i] || !cameras.some(view => view[id]?.n > 0)) continue
      const v = controls.map(x => x*weights[i])
      plan[t][id] = v
      cost += charge(v)
    }
  })
  const scale = cost ? Math.min(1,budget/cost) : 0
  for (const frame of plan) for (const [id,v] of Object.entries(frame)) {
    // Truncate inward so that even a fractional allowance is respected.
    frame[id] = v.map(x => Math.trunc(x*scale*1e7)/1e7)
    if (!charge(frame[id])) delete frame[id]
  }
  return plan
}

// Forecast visibility from average colours. The grain term is a preference
// for particulars on smooth material, not a prediction of individual pixels.
function change(sample, a, b=zero) {
  function tint([e,w]) {
    return sample.rgb.map((x,j) => Math.max(0, Math.min(255,x+72*e+40*(1-j)*w)))
  }
  const before = tint(b)
  const [r,g,blue] = tint(a).map((x,j) => x-before[j])
  return Math.hypot(.21*r+.72*g+.07*blue, .54*(r-blue),
    26*(a[3]-b[3])/Math.sqrt(1+sample.detail))
}

function judge(plan,cameras,level) {
  const beats = []
  for (const view of cameras) {
    const area = Object.values(view).reduce((sum,s) => sum+s.n,0)
    if (!area) continue
    for (let t=0;t<3;t++) {
      let presence=0, transition=0
      for (const [id,s] of Object.entries(view)) {
        const now=plan[t][id] || zero
        const prev=plan[t-1]?.[id] || zero
        const weight=Math.sqrt(s.n/area)
        presence += weight*change(s,now)
        transition += weight*change(s,now,prev)
      }
      // A retreat into stillness can be very legible even with little light.
      const aim = [14,11,8][t]*level
      beats.push(Math.min(1,(.72*presence+.28*transition)/aim))
    }
  }
  if (!beats.length) return 0
  const average = xs => xs.reduce((a,b)=>a+b,0)/xs.length
  const readings = gestures.map(([t,group],i) => {
    const values=[]
    for (const view of cameras) for (const id of Object.keys(group)) {
      if (!view[id]?.n) continue
      const s=view[id]
      const [e,w,,g]=plan[t][id] || zero
      const relative = change(s,[e,w,0,g]) / (change(s,group[id]) || 1)
      const target = [.88,.60,.67,.94,.72,.40,.83,.70,.70][i]*level
      values.push(Math.min(1,relative/target))
    }
    return values.length ? average(values) : 1
  })
  const anchors = [readings[0],readings[3],readings[6]]
  return .18*Math.min(...beats)+.08*average(beats)+.23*average(readings)+.13*Math.min(...readings)
       + .20*Math.min(...anchors)+.18*average(anchors)
}

export async function direct({observations,budget=8,seed=41,limit=128}) {
  const cameras=Object.values(observations)
  const level=Math.max(.000001,Math.min(1,budget/8))
  let state=seed>>>0
  const random=()=> ((state=(Math.imul(state,1664525)+1013904223)>>>0)/4294967296)
  let attempts=0, best=-Infinity, winner, final
  function tryPlan(weights) {
    const plan=compose(weights,budget,cameras)
    const score=judge(plan,cameras,level)
    attempts++
    if(score>best) { best=score; winner=weights; final=plan }
    return plan
  }
  // Start with the three sources, cloth, and a hush under the bell.
  const first=limit>=1 ? tryPlan([1,.88,0,1,.8,0,1,0,0]) : (final=[{},{},{}])
  const ensemble=[.9,.60,.65,.97,.71,.4,.86,.69,.68]
  if(limit>=2 && budget>0) tryPlan(ensemble)
  while(attempts<Math.floor(limit) && budget>0) {
    const radius=.30*(1-attempts/limit)+.025
    const base=attempts%8 ? winner : ensemble
    const pick=Math.floor(random()*base.length)
    tryPlan(base.map((v,i) => i===pick || random()<.25
      ? Math.min(1,Math.max(.10,v+(2*random()-1)*radius)) : v))
  }
  const notes=[
    'Lantern light catches all three awnings.',
    'The stalls fall quiet and the belfry takes the light.',
    'A softer glimmer runs along the lower river.'
  ]
  if(final[0].bridge) notes.push('The bridge borrows the market light, then loses it at the bell.')
  if(final[2]['water stair']) notes.push('The last reflection climbs the water stair.')
  return {first,final,attempts,notes:budget>0 && attempts?notes:['The town holds its original light.']}
}
