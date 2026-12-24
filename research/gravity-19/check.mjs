import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
const {worlds}=JSON.parse(readFileSync('results.json'))
assert.equal(worlds.length,15)
assert.equal(new Set(worlds.map(w=>JSON.stringify(w.images[0]))).size,1)
for(const w of worlds){
 const [pier,k,m,v,u]=w.track
 let hit=null, tick=null
 for(let t=1;t<=12;t++){
  if(k+t*v===pier||m+t*u===pier){hit=k+t*v===pier?'K':'M';tick=t;break}
 }
 assert.equal(w.contact,hit)
 assert.equal(w.tick,tick)
 assert.equal(hit,({A:'K',B:'M',C:'M',D:'K',E:null})[w.cell[0]])
 for(const [i,score] of [[1,w.proofOK],[2,w.finalOK]]){
  const occupants={none:[],person:['hand'],pair:['hand','hand'],dog:['paw']}[w.images[i].escort]
  assert.equal(score,hit===null?null:hit==='K'?3-occupants.length>=3:occupants.includes('hand'))
 }
}
console.log('Matched all 15 event traces and 30 occupancy checks')
