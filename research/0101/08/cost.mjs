// Pair the same 18 starts on one CPU in one process. Include representation
// selection, graph assembly, outcome evaluation and field discrimination.
// Exclude data imports, CLI startup and the independent correctness audit.
import assert from 'node:assert/strict'
import {causeway,projected,map,bound} from './worlds.mjs'
import {compact} from './cca.mjs'
import {budget} from '../07/recover.mjs'

const kinds=['full','projected','screened']
function batch(kind){
  let states=0,wins=0,turns=0
  for(let at=0;at<=map.end;at++){
    if(kind==='screened'&&bound('all',at).minimum>budget)continue
    const world=kind==='full'?causeway('all',at):projected(at)
    const {stats}=compact(world)
    states+=stats.states
    wins+=Number(stats.winnable)
    turns+=stats.example?.length||0
  }
  return {states,wins,turns}
}
const rows=Object.fromEntries(kinds.map(k=>[k,{ms:[]}]))
for(let i=-6;i<21;i++){
  for(let j=0;j<3;j++){
    const kind=kinds[(i+6+j)%3]
    const start=performance.now()
    const {states,wins,turns}=batch(kind)
    const elapsed=performance.now()-start
    assert.equal(wins,16)
    assert(turns>0)
    Object.assign(rows[kind],{states,wins})
    if(i>=0)rows[kind].ms.push(+elapsed.toFixed(3))
  }
}
for(const row of Object.values(rows))row.medianMs=row.ms.toSorted((a,b)=>a-b)[10]
console.log(JSON.stringify({node:process.version,rows},null,2))
