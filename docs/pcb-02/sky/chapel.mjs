import {createWorld} from '../source/control/lib/world/contracts.js'
import assert from 'node:assert/strict'
function open() {
  return createWorld({world:'chapel',epoch:'matins',resources:{choir:{note:4,reveal:9,exit:1,sun:7}},
    validate:({choir:c})=>({ok:c.reveal-c.note>=3&&c.exit===1&&c.sun===7})})
}
const w=open()
const fork=(field,value,owner=w)=>owner.fork([{resource:'choir',field,value}])
const a=fork('note',6),b=fork('reveal',8)
const start=w.snapshot()
assert.equal(w.publish(w.compose([{view:a},{view:b}])).ok,false)
assert.deepEqual(start,w.snapshot())
assert.equal(w.publish(a).nextRevision,1)
assert.throws(()=>w.publish(b),/STALE/)
assert.equal(w.publish(fork('reveal',8)).ok,false)
assert.equal(w.publish(fork('exit',0)).ok,false)
const other=open()
assert.equal(other.publish(fork('reveal',8,other)).nextRevision,1)
console.log(w.snapshot(),other.snapshot())
