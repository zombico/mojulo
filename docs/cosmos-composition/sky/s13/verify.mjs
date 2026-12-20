import {createHash} from 'node:crypto'
const frozen={
  "Intact": "d6529cb1c965c68819b2e3d6055920f65bcca6c1d654f05e6b505853d960d088",
  "Removed": "6e9f591bf1f54c8ef258ffe2d828122869ae2f281accb80d6ef739566462b7b3",
  "Restored": "5589d7930b286e8b2acd9e6b6ccd34d3cbf008e76d6bb955aa1d32dc33eb30b3",
  "Moved": "e15f4178a9c99c4029070d144a8954ee5edb96a40ad859daa9ad25d60a2bfe46",
  "Replaced": "7d7cd45aefc3af98666d286574f90b98a57ad25755fd28b9de3ef5d6f00620b4"
}
import {states,scenario,compareToIntact,admissible} from './physical.mjs'
import assert from 'node:assert/strict'
import fs from 'node:fs'
const result={}
for(let k of states){
 const {model,trace}=scenario(k)
 assert.equal(createHash('sha256').update(JSON.stringify(model)).digest('hex'),frozen[k])
 const d=trace.diff
 assert.equal(d.dormant.length,model.panels==='removed'?12:0)
 assert.equal(d.translated.length,k==='Moved'?6:0)
 assert.equal(d.created.length,k==='Replaced'?6:0)
 assert.equal(d.retired.length,d.created.length)
 assert.equal(d.samples.length,k==='Replaced'?0:1)
 if(d.samples.length)assert.deepEqual(d.samples[0].point,trace.point)
 result[k]=trace
}
let a=scenario('Moved').model
a.patches.find(p=>p.id===result.Moved.object+'/top').stateKey+='-broken'
assert.equal(compareToIntact(a).samples.length,0)
const base=scenario('Removed').model
let allowed=0,blocked=0
for(let i=0;i<80;i++)for(let j=0;j<60;j++){
 let x=109.05+i/10,z=78.05+j/10
 if(admissible(base,[x,3.412,z]))blocked++
 else{allowed++;assert(x+.35<=112.000001||x-.35>=113.999999)}
}
assert.throws(()=>scenario('Moved',[111.2,3.412,79.5],[111.2,79.5]),/walker/)
assert.throws(()=>scenario('Moved',[113,3.412,79.5]),/passage/)
assert.throws(()=>scenario('Moved',[109.9,3.412,79.5]),/rack/)
assert.throws(()=>scenario('Replaced',[109,3.412,80]),/wall/)
for(let x of [111.33,114.92]){
 const a=scenario('Moved',[x,3.412,81]),b=scenario('Replaced',[x,3.412,81])
 assert.deepEqual(a.model.patches.map(p=>p.corners),b.model.patches.map(p=>p.corners))
 assert.deepEqual(a.trace.keys,result.Intact.keys)
 assert(b.trace.keys.every(k=>!a.trace.keys.includes(k)))
 assert.equal(a.trace.freeShelf+a.trace.freeFloor,result.Intact.freeShelf+result.Intact.freeFloor)
}
fs.writeFileSync('Sky-S13-Audit.json',JSON.stringify({result,allowed,blocked},null,2))
console.log({allowed,blocked})
