import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {direct} from './director.mjs'

const observations = JSON.parse(await readFile(new URL('./observations.json',import.meta.url),'utf8'))
const locked = new Set(['karst','lip','buttress','apron','cascade','maple'])
const views = Object.values(observations)
function validate(plan,budget) {
  assert.equal(plan.length,3)
  let cost=0
  for(const frame of plan) for(const [name,controls] of Object.entries(frame)) {
    assert(!locked.has(name))
    assert(views.some(v => v[name]?.n))
    assert.equal(controls.length,4)
    controls.forEach((x,i) => {
      assert(Number.isFinite(x) && Math.abs(x)<=1)
      cost+=Math.abs(x)*(i===3?.5:1)
    })
  }
  assert(cost<=budget+1e-9)
  return cost
}
for (const [budget,limit,seed] of [[8,128,41],[4,128,41],[2.125,24,17],[0,4,8],[8,1,41],[8,2,42]]) {
  const input={observations,budget,seed,limit}
  const result=await direct(input)
  assert.deepEqual(result,await direct(input))
  const {first,final,attempts}=result
  assert(attempts<=limit && attempts>=1)
  assert.deepEqual(first,(await direct({...input,limit:1})).final)
  const costs=[first,final].map(plan=>validate(plan,budget))
  if (budget>0 && limit>=2) {
    for(const frame of final) for(const view of views)
      assert(Object.keys(frame).some(id => view[id]?.n && frame[id][0]))
    const [open,bell,home]=final
    assert(open.arcade[1]>home.arcade[1] && home.arcade[1]>0)
    assert(open.bridge[0]>0 && bell.bridge[0]<0)
    assert(bell.belfry[0]>home.river[0] && home.river[0]>home['water stair'][0])
  }
  console.log({budget,attempts,costs})
}
