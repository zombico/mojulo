import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
import {instance,materials,offer} from './kit.mjs'
import {constructionBudget} from '../../world/render/construction-budget.mjs'
const read=name=>JSON.parse(readFileSync(new URL(name,import.meta.url)))
const library=read('parts.json'),{costs,cases}=read('probes.json'),{cap,plans}=read('results.json')
for(const part of Object.keys(costs))for(const t of [0,1,2]){
 const m=instance(library,part,t,{at:[9,10,4],scale:[1.2,1,1],yaw:.4})
 assert.equal(m.indices.length,3*costs[part][t])
 assert(m.positions.every(Number.isFinite)&&m.material.every(x=>x<materials.length))
 assert(m.indices.every(j=>3*j<m.positions.length))
}
for(const [key,view] of Object.entries(cases)){
 const offers=Object.keys(costs).map((part,i)=>offer(library,{id:'hall/'+part,part,loss:view.losses[i]}))
 const selected=constructionBudget(offers,cap)
 assert.equal(selected.modes.join(''),plans[key].order)
 if(key==='01'){
  const protectedParts=offers.map(o=>o.id==='hall/post'?{...o,min:1}:o)
  const guarded=constructionBudget(protectedParts,cap)
  console.log('Night',selected.modes.join(''),selected.triangles,'Protected postbox',guarded.modes.join(''),guarded.triangles)
  assert(guarded.modes[2]>=1)
 }
}
console.log('Passed all 15 mesh variants and 12 decisions')
