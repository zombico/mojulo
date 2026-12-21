import assert from 'node:assert/strict'
import {createWorld} from '../source/control/lib/world/contracts.js'
import {createClocks} from '../source/control/lib/world/clocks.js'
// The test author supplies both motor and rule. Units are hundredths.
function run(lag) {
 const owner=createWorld({world:'stage',epoch:'one',resources:{screen:{direction:1,start:0}},
   validate:({screen:s})=>({ok:s.direction===-1&&s.start===40})})
 const view=owner.fork(['direction','start'].map((field,i)=>({resource:'screen',field,value:[-1,40][i]})))
 function step({first,lag},i,{screen:s}) {
   const t=i+1
   const x=s.direction*300*Math.min(100-s.start,Math.max(0,t-s.start-lag))/(100-s.start)
   return {first:first.map((v,j)=>v??(Math.abs(100*j-x)>120?t:null)),lag,x}
 }
 const clock=createClocks({owner,initial:{lag,first:[null,null],x:0},step,spacing:0})
 clock.open()
 const h=clock.branch(view)
 const result=clock.forecast(h,120)
 assert.equal(clock.read().world,0)
 const receipt=clock.commit(h).receipt
 assert.equal(receipt.ok,true)
 const atCommit=clock.read()
 assert.deepEqual([atCommit.world,atCommit.revision,atCommit.state.x],[0,1,0])
 clock.advance(120)
 assert.deepEqual(clock.read().state,result.state)
 console.log({lag,first:result.state.first,endpoint:result.state.x,accepted:receipt.ok})
 return result.state
}
const a=run(0), b=run(20)
assert.deepEqual(a.first,[65,45])
assert.deepEqual(b.first,[85,65])
assert.equal(a.x,b.x)
