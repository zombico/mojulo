import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
const {worlds}=JSON.parse(readFileSync('results.json'))
assert.equal(new Set(worlds.map(w=>w.cell)).size,15)
assert.equal(new Set(worlds.map(w=>JSON.stringify(w.images[0]))).size,1)
for(const w of worlds){
 const [g,i]=w.cell, early=Number(i)<=2
 const stop=g==='A'||g==='E'&&!early
 const spur=g==='B'||g==='C'&&early||g==='D'
 const drive=spur&&g!=='D'
 const hit=stop||g==='D'?null:drive?'M':'K'
 assert.equal(w.contact,hit)
 assert.equal(w.states.length,9)
 w.states.forEach(({x,y,phase,stop:gate,shunt},t)=>{
   assert.equal(x,stop||spur?Math.min(4,t):t)
   assert.equal(y,drive?12-Math.max(0,t-4):12)
   assert.equal(phase,t<4?'running':stop?'latched':drive?'driven':spur?'diverted':'running')
   assert.equal(gate,Number(g==='A'||g==='E'&&t<Number(i)+2))
   assert.equal(shunt,Number(g==='D'||g==='B'||g==='C'&&t>=Number(i)+2))
 })
 for(const [j,score] of [[1,w.proofOK],[2,w.finalOK]]){
  const p={none:[],dog:['paw'],pair:['hand','hand'],person:['hand']}[w.images[j].escort]
  assert.equal(score,!hit?null:hit==='K'?p.length===0:p.includes('hand'))
 }
}
console.log('135 states and 30 occupancy checks verified')
