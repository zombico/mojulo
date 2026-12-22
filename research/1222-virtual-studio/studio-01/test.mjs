import {initial,reduce,project,role,packet,scene} from './studio.mjs'
import assert from 'node:assert/strict'
let s=initial(),count=0
function run(op,value,error=false,extra={}){
 const old=JSON.stringify(s),r=reduce(s,{parent:s.rev,actor:role.id,op,value,...extra})
 assert.equal(JSON.stringify(s),old)
 assert.equal(!!r.error,error,op)
 if(error)assert.equal(r.state,s)
 s=r.state;count++;return r.changed
}
const hold=JSON.stringify(scene)
run('geometry',42,true);run('take','pine',true);run('law',true,true,{parent:9});run('guide',true,true,{actor:'other'})
assert(!run('law',true).includes('Plate'))
assert.deepEqual(run('guide',true),['Gameplay · advisory','Review'])
assert(!JSON.stringify(packet(s).nextLocation).includes('gold'))
run('approve',null,true);run('approve',null,false,{note:'The rail keeps the climb legible.',checked:true})
const original=project(s)
assert.deepEqual(run('take','ash'),['Depiction','Plate'])
assert.equal(s.accepted.take,'reed')
run('commission','adventure');assert(!s.law&&!s.guide);run('restore')
assert.deepEqual(original,project(s));assert.equal(hold,JSON.stringify(scene))
let p=initial()
for(const e of s.history)p=reduce(p,e).state
assert.deepEqual(p,s)
console.log(count+' transitions verified, including rejected writes, rollback and replay')
