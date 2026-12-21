import test from 'node:test'
import assert from 'node:assert/strict'
import {pose} from './pose.mjs'
import requests from './requests.json' with {type:'json'}
import summary from './summary.json' with {type:'json'}
import check from './holdout.json' with {type:'json'}
import truth from './truth.json' with {type:'json'}
import forecast from './forecast.json' with {type:'json'}

test('camera converts degrees and one-based beats and excludes caller rendering options',()=>{
 const q=pose({at:[0,1],heading:90,pitch:-45,beat:5,mode:'draft',render:false})
 assert.equal(q.heading,Math.PI/2)
 assert.equal(q.pitch,-Math.PI/4)
 assert.equal(q.beat,4)
 assert.equal(q.mode,undefined)
 assert.equal(q.render,undefined)
})
test('invalid poses fail before rendering',()=>{
 const q={beat:2,at:[1,2],look:[0,0,0]}
 for(const patch of [{beat:0},{beat:6},{at:[0]},{pos:[1,2,3]},{look:[0]},{vfov:0}]){
   assert.throws(()=>pose({...q,...patch}))
 }
})
test('paired receipts and fourth viewpoint',()=>{
 assert.equal(requests.length,summary.pairs)
 assert.ok(requests.length<12)
 const total={bytes:0,triangles:0,calls:0}
 for(const p of requests){
   pose(p.query)
   assert.deepEqual(p.A.eye,p.B.eye)
   assert.notDeepEqual(p.A.eye,check.pos)
   for(const k in total)total[k]+=p.A[k]+p.B[k]
 }
 assert.deepEqual(total,summary.totals)
 assert.equal(new Set(requests.map(p=>p.A.eye.join())).size,summary.eyes)
})
test('recompute comparisons from off-bridge counts',()=>{
 for(const [i,r] of truth.entries()){
   const diff=r.A.others.length-r.B.others.length
   assert.equal(r.more,diff>0?'A':diff<0?'B':'=')
   for(const k of ['A','B','more']){
     assert.equal(summary.scores[k][i],forecast[k][i]===(k==='more'?r.more:r[k].bridge))
   }
 }
})
