import {run} from './encounter.mjs'
import assert from 'node:assert/strict'
const bool=[false,true]
let count=0
for(let human of bool)for(let animal of bool)for(let fold of bool)for(let window of bool)for(let rememberH of bool)for(let rememberR of bool)for(let delay=0;delay<=6;delay++){
 let c={human,animal,fold,window,rememberH,rememberR,delay},data=run(c)
 assert.deepEqual(data,run(c))
 for(let log of data.nights){
 assert.equal(log.at(-1).h.id,'end')
 for(let {w,h,r,obs} of log){
 assert(w.locked);assert.equal(w.food,w.owner==='rim');assert.equal(w.reward,w.owner==='raccoon')
 if(h.id==='clean')assert(obs.h.snag&&!obs.h.see)
 if(r.id==='pull')assert(obs.r.food)
 if(h.id==='check')assert(obs.h.heard||obs.h.alert)
 }
 }
 count++
}
for(let x=0;x<=6;x++)console.log(x,run({delay:x}).nights.map(l=>[l.at(-1).w.owner,l.findIndex(t=>t.h.id==='check'),l.filter(t=>t.r.id==='test').length]))
console.log(count,'configurations checked')
