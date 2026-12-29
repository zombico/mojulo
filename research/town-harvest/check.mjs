import {constructionBudget} from '../../world/render/construction-budget.mjs'
import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
const {costs,cases}=JSON.parse(readFileSync('probes.json'))
let count=0
for(const {losses} of Object.values(cases)){
 const parts=Object.entries(costs).map(([id,cost],i)=>({id,cost,loss:losses[i]}))
 for(const protect of [false,true])for(const triangles of [336,3420,6604,15978])for(const pages of [0,3,5,10])for(const penalty of [0,6]){
  parts[2].min=protect?1:0
  const history=new Map(parts.slice().reverse().map(({id},i)=>[id,i%3]))
  let min=Infinity
  for(let x=0;x<243;x++){
   const modes=parts.map((_,i)=>Math.floor(x/3**i)%3)
   if(modes[2]<parts[2].min)continue
   if(modes.reduce((s,k,i)=>s+parts[i].cost[k],0)>triangles||modes.reduce((s,v)=>s+v,0)>pages)continue
   const err=modes.reduce((s,k,i)=>Math.fround(Math.fround(s+Math.fround(parts[i].loss[k]))+(history.get(parts[i].id)===k?0:penalty)),0)
   min=Math.min(min,err)
  }
  if(min===Infinity){assert.throws(()=>constructionBudget(parts,{triangles,pages,penalty,history}));count++;continue}
  const got=constructionBudget(parts,{triangles,pages,penalty,history})
  assert(got.modes[2]>=parts[2].min&&got.triangles<=triangles&&got.spent<=pages)
  assert.equal(got.triangles,parts.reduce((t,p,i)=>t+p.cost[got.modes[i]],0))
  assert.equal(got.loss,min)
  count++
 }
}
const a={id:'a',cost:[2,3,4],loss:[1,0,0]},c={pages:2,triangles:3}
assert.throws(()=>constructionBudget([a,a],c))
assert.throws(()=>constructionBudget([a],{...c,triangles:1}))
assert.throws(()=>constructionBudget([{...a,cost:[2,-1,0]}],c))
assert.throws(()=>constructionBudget([{...a,loss:[NaN,1,2]}],c))
assert.equal(constructionBudget([a],c).spent,1)
console.log('PASS',count,'exhaustive cap and history checks, plus invalid inputs and slack')
