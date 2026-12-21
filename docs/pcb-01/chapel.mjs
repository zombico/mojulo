// Coordinator replication of Sky's example after freezing the submissions.
import {createWorld} from '../../control/lib/world/contracts.js'
import assert from 'node:assert/strict'
const open = () => createWorld({
  world:'chapel', epoch:'v1', resources:{scene:{hint:4,reveal:9,exit:1,sun:7}},
  validate:({scene:s})=>({ok:s.reveal-s.hint>=3 && s.exit===1 && s.sun===7})
})
const fork=(owner,field,value)=>owner.fork([{resource:'scene',field,value}])
const owner=open(), other=open()
const delayed=fork(owner,'hint',6),early=fork(owner,'reveal',8)
assert.equal(other.publish(fork(other,'reveal',8)).ok,true)
const before=owner.snapshot()
assert.equal(owner.publish(owner.compose([{view:delayed},{view:early}])).ok,false)
assert.deepEqual(owner.snapshot(),before)
assert.equal(owner.publish(delayed).ok,true)
assert.throws(()=>owner.publish(early),/STALE/)
for(const [key,value] of [['exit',0],['sun',8],['reveal',8]]){
  assert.equal(owner.publish(fork(owner,key,value)).ok,false)
}
assert.equal(owner.snapshot().revision,1)
console.log('Individual edits accepted. Combined change rejected. Revision preserved.')
