import assert from 'node:assert/strict'
import {createWorld} from '../source/control/lib/world/contracts.js'
import {createClocks} from '../source/control/lib/world/clocks.js'
import {createContactRouter} from '../source/control/lib/world/contact.js'
const log={A:[10],B:[10]}
const owner=createWorld({world:'Home',epoch:'tour',resources:{A:{tuck:0},B:{tuck:0}},
 validate:r=>({ok:log.B.at(-1)!==null && log.B.at(-1)-r.B.tuck<=20})})
const clock=createClocks({owner,initial:0,step:s=>s,spacing:0})
// Toy last accepted measurement, separate from the editable tuck.
// null means no usable reading. The threshold is from the study.
const router=fields=>createContactRouter({clock,routes:[{
 name:'hidden',fields,local:({town})=>{
  const high=log[town].at(-1)
  return high===null?undefined:high-owner.snapshot().resources[town].tuck<=20
 }
}]})
const old=router(['town']), revised=router(['town','survey'])
function read(r,town='B'){
 const result=r.poll({town,survey:log[town].length},()=>[null])
 return [result.answers.hidden,result.sources.hidden]
}
for(const r of [old,revised]) assert.deepEqual(read(r),[true,'local'])
assert.deepEqual(read(revised,'A'),[true,'local'])
log.B.push(30)
const tryTuck=value=>owner.publish(owner.fork([{resource:'B',field:'tuck',value}]))
assert.equal(tryTuck(5).ok,false)
assert.equal(owner.snapshot().revision,0)
assert.equal(log.B.at(-1),30)
assert.deepEqual(read(old),[true,'reuse'])
assert.deepEqual(read(revised),[false,'local'])
assert.deepEqual(read(router(['town'])),[false,'local'])
assert.deepEqual(read(revised,'A'),[true,'reuse'])
assert.equal(tryTuck(15).ok,true)
assert.deepEqual(read(revised),[true,'local'])
assert.deepEqual(read(revised,'A'),[true,'local'])
log.B.push(null)
assert.deepEqual(read(revised),[null,'review'])
assert.equal(tryTuck(16).ok,false)
console.log('Survey change caught after rejection. A reused until publication. Missing B reading unresolved.')
