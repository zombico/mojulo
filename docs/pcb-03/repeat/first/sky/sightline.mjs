import assert from 'node:assert/strict'
import {createWorld} from './source/control/lib/world/contracts.js'
function check({screen:{direction,start},audience:{seats}}) {
  // Screen and seat coordinates in hundredths. Reveal target at (0,2), screen at z=1.
  const first = seats.map(x=> {
    const samples=Array.from({length:101},(_,t)=>{
      const center=direction*300*Math.max(0,t-start)/(100-start)
      return Math.abs(x/2-center)>120
    })
    assert.ok(samples.slice(80).every(Boolean))
    return samples.indexOf(true)
  })
  return {ok:first.every(t=>t>40 && t<=80),first}
}
const w=createWorld({world:'theatre',epoch:'one',resources:{
 screen:{direction:1,start:0},audience:{seats:[0,200]}},validate:check})
const edit=(field,value)=>w.fork([{resource:'screen',field,value}])
const original=w.snapshot()
console.log(check(original.resources))
const reverse=edit('direction',-1), delay=edit('start',40)
const fail=w.publish(reverse)
console.log(fail.evidence)
assert.equal(fail.ok,false)
assert.deepEqual(w.snapshot(),original)
const pass=w.publish(w.compose([{view:reverse},{view:delay}]))
console.log(pass.evidence)
assert.equal(pass.ok,true)
assert.equal(w.snapshot().revision,1)
assert.throws(()=>w.publish(delay),{code:'STALE'})
