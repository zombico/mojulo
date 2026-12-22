import {decide} from './vajra.mjs'
import assert from 'node:assert/strict'
const a=decide(10,{room:0,travel:0}),b=decide(12,{room:0,travel:0})
assert.deepEqual(a.previous.violations,['Floor'])
assert(a.selected.margin.mm>22)
assert(!b.selected&&b.frames.length===0)
for(let room of [1,2]){
 const r=decide(12,{room,travel:0})
 let root=0,events=[]
 for(const {target:j,caseMM,gameplay:g,loaded,contacts} of r.frames){
 root+=g.delta
 assert(Math.abs(root-g.forward)<1e-8)
 events.push(...g.landed)
 if(loaded){
 assert(contacts.L&&contacts.R)
 for(let s of ['L','R'])for(let k of [1,2])assert(Math.abs(j['wrist'+s][k]-caseMM[k])<1e-6)
 }
 }
 assert.deepEqual(events,['L','R'])
 assert(Math.abs(root-.052*room)<1e-9)
}
console.log('Lift, refusal, clipped room, full advance and loaded grip passed')
