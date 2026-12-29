import assert from 'node:assert/strict'
import {createInputClock} from '../../1228b/src/input.mjs'
const clock=createInputClock(),ms=t=>5000+t*1000/60
function trace(frames){
  clock.reset(ms(0))
  const out=[]
  // Different sources, shuffled arrival, an exact boundary and a sub-tick tap.
  for(const [t,p] of [[1.5,{x:0}],[.5,{x:1}],[1,{boost:true}],[2.1,{fire:true}],[2.8,{fire:false}],[3,{boost:false}]])
    clock.record(ms(t),p)
  for(const t of frames)clock.advance(ms(t),(dt,h)=>{
    assert.equal(dt,1/60)
    out.push([h.x||0,!!h.boost,!!h.fire])
  })
  return out
}
const expected=[[0,false,false],[1,true,false],[0,true,false],[0,false,false]]
assert.deepEqual(trace([4]),expected)
assert.deepEqual(trace([.01,.53,1.75,1.93,2,3.99,4]),expected)
clock.record(ms(3),{x:-1})
clock.advance(ms(5),(_,h)=>assert.equal(h.x,-1))
clock.record(ms(2),{x:1})
clock.advance(ms(6),(_,h)=>assert.equal(h.x,-1))
assert.equal(clock.status().late,2)
clock.record(ms(7),{fire:true})
clock.reset(ms(100))
clock.record(ms(99),{x:1})
const empty=(_,h)=>assert.deepEqual(Object.keys(h),[])
clock.advance(ms(120),empty)
assert.equal(clock.status().backlog,11)
clock.advance(ms(120),empty)
clock.advance(ms(120),empty)
assert.equal(clock.status().tick,20)
assert.equal(clock.status().backlog,0)
assert.equal(clock.status().pending,0)
console.log('PASS fixed ticks, independent inputs, late delivery, debt and reset')
