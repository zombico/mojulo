import {createWorld} from '../source/control/lib/world/contracts.js'
import {createClocks} from '../source/control/lib/world/clocks.js'
import assert from 'node:assert/strict'

// Synthetic beat numbers and route rules. No actual audiovisual recognition.
const initial={chapel:{note:4,screen:9,exit:1,sun:7,caption:6,reflection:5}}
const owner=createWorld({world:'chapel',epoch:'trial',resources:initial,
 validate:({chapel:c})=>({ok:c.screen-c.note>=3 && c.exit===1 && c.sun===7})})
const clocks=createClocks({owner,spacing:0,initial:{front:[],side:[]},
 step(s,t,{chapel:c}){
  if(t===c.note)s.front.push(['hint',t])
  if(t===c.caption)s.side.push(['hint',t])
  if(t===c.reflection)s.side.push(['identity',t])
  if(t===c.screen)for(const view of Object.values(s))view.push(['identity',t])
  return s
 }})
const fork=(field,value)=>owner.fork([{resource:'chapel',field,value}])
const delay=fork('note',6),early=fork('screen',8),shade=fork('reflection',10)
const combine=(...views)=>owner.compose(views.map(view=>({view})))
const combo=combine(delay,early),protectedTake=combine(delay,shade)
const audio=owner.read(delay,'chapel',['note','screen'])
const side=owner.read(delay,'chapel',['caption','reflection','screen'])
assert(owner.matches(protectedTake,audio))
assert(!owner.matches(protectedTake,side))
clocks.open()
function rehearse(view){
 const h=clocks.branch(view)
 const {state}=clocks.forecast(h,11)
 const gaps=Object.values(state).map(events=>events.find(e=>e[0]==='identity')[1]-events.find(e=>e[0]==='hint')[1])
 console.log(JSON.stringify({gaps,state}))
 return {h,gaps}
}
const a=rehearse(delay),b=rehearse(protectedTake),c=rehearse(combo)
assert.deepEqual(a.gaps,[3,-1])
assert.deepEqual(b.gaps,[3,3])
assert.deepEqual(c.gaps,[2,-1])
assert.equal(clocks.status().world,0)
assert.equal(clocks.status().speculative,33)
assert.equal(clocks.commit(c.h).receipt.ok,false)
assert.equal(owner.snapshot().revision,0)
assert.equal(clocks.commit(a.h).receipt.ok,true)
assert.equal(clocks.status().revision,1)
assert.equal(clocks.status().world,0)
assert.deepEqual(clocks.read().state,{front:[],side:[]})
assert.throws(()=>owner.publish(protectedTake),{code:'STALE'})
assert(!owner.matches(owner.fork(),audio))
clocks.open()
const fresh=rehearse(fork('reflection',10))
clocks.advance(1)
assert.throws(()=>clocks.commit(fresh.h),{code:'STALE_MOMENT'})
assert.equal(owner.snapshot().revision,1)
console.log('One live tick invalidated review with head still at 1.')
