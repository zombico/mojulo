import assert from 'node:assert/strict'
import {createWorld} from './source/control/lib/world/contracts.js'
import {createClocks} from './source/control/lib/world/clocks.js'
// Toy assumptions. A strip of writing on the folded bird is exposed from
// a high enough angle until the wing is tucked. No optics or human model.
const initial = {score:{open:5,end:7}, A:{high:10,tuck:0}, B:{high:10,tuck:0}}
function sample(r,town,tick){
  const {high,tuck}=r[town]
  return tick>=r.score.open || high-tuck>20
}
function run(r,town){
  return Array.from({length:r.score.end},(_,i)=>Number(sample(r,town,i+1))).join('')
}
const owner=createWorld({world:'Home',epoch:'tour',resources:initial,
  validate:r=>({ok:['A','B'].every(t=>run(r,t)==='0000111'),A:run(r,'A'),B:run(r,'B')})})
const clocks=createClocks({owner,initial:'',spacing:0,step:(s,i,r)=>s+Number(sample(r,'B',i+1))})
const change=(field,value)=>owner.fork([{resource:'B',field,value}])
const venue=change('high',30), fold=change('tuck',15)
assert.throws(()=>owner.compose([{view:fold},{view:change('tuck',10)}]),{code:'CONFLICT'})
clocks.open()
const h=clocks.branch(venue)
assert.equal(clocks.forecast(h,7).state,'1111111')
assert.equal(clocks.read().world,0)
const reject=clocks.commit(h).receipt
assert.equal(reject.ok,false)
assert.deepEqual(owner.snapshot().resources,initial)
const combined=owner.compose([{view:venue},{view:fold}])
const k=clocks.branch(combined)
const predicted=clocks.forecast(k,7).state
const accept=clocks.commit(k).receipt
assert.equal(accept.ok,true)
assert.equal(clocks.read().world,0)
assert.equal(clocks.read().state,'')
assert.equal(owner.snapshot().revision,1)
assert.deepEqual(owner.snapshot().resources.A,initial.A)
assert.throws(()=>owner.publish(fold),{code:'STALE'})
clocks.advance(7)
assert.equal(clocks.read().state,predicted)
assert.equal(predicted,'0000111')
const saved=JSON.parse(JSON.stringify({initial,changes:accept.changes}))
for(const {resource,field,value} of saved.changes) saved.initial[resource][field]=value
assert.deepEqual(saved.initial,owner.snapshot().resources)
console.log({reject:reject.evidence,accept:accept.evidence,clocks:clocks.status()})
