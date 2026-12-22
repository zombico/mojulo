import assert from 'node:assert/strict'
import fs from 'node:fs'
import {plant,rehearse,articulateCase} from './sense.mjs'
import work from './work.json' with {type:'json'}
const distance=(a,b)=>Math.hypot(...a.map((x,i)=>x-b[i]))
const results=[],records=[]
let bone=0,grip=0,drift=0,estimateError=0,samples=0
for(let rightOnly of [false,true])for(let kg=2;kg<=12;kg+=.5){
 const a=rehearse(work,plant(kg),{rightOnly})
 const b=rehearse(work,plant(kg),{rightOnly,feedback:false})
 const success=a.frames.at(-1).height>.319999
 const replay=success?rehearse(work,plant(kg),{rightOnly,prior:a.estimate}):null
 if(replay){assert(replay.frames.at(-1).height>.319999);assert.equal(replay.events.filter(e=>e.state==='Pull').length,1)}
 if(!rightOnly)records.push(a)
 for(const t of [a,b,...(replay?[replay]:[])]){
 const initial=articulateCase(t.frames[0]).j
 for(const f of t.frames){
 samples++
 assert(f.bound<=kg+1e-8&&f.height>=0&&f.height<.321)
 if(f.estimate!==null)estimateError=Math.max(estimateError,Math.abs(f.estimate-kg))
 const {gf,j}=articulateCase(f)
 assert(gf.contacts.L&&gf.contacts.R&&gf.gameplay.forward===0)
 for(let s of ['L','R']){
 for(let k of ['ankle','toe','knee','hip'])drift=Math.max(drift,distance(j[k+s],initial[k+s]))
 for(let [x,y] of [['shoulder','elbow'],['elbow','wrist']])bone=Math.max(bone,Math.abs(distance(j[x+s],j[y+s])-distance(initial[x+s],initial[y+s])))
 if(f.F>0&&(s==='R'||f.grip===2)){
 assert(f.grip===1||f.grip===2)
 grip=Math.max(grip,distance(j['wrist'+s],[f.grip===1?0:s==='R'?.138:-.138,.42,1.04+f.height]))
 }
 }
 }
 }
 assert.deepEqual(a.frames.slice(0,180),b.frames.slice(0,180))
 if(kg===2)assert.deepEqual(a.frames.map(f=>f.height),b.frames.map(f=>f.height))
 else assert.equal(b.frames.at(-1).height,0)
 results.push({kg,rightOnly,success,originalHeight:b.frames.at(-1).height,estimated:a.estimate,bound:a.bound,pulls:a.events.filter(e=>e.state==='Pull').length,learnedPulls:replay?1:null,events:a.events})
}
assert.deepEqual(records.at(-1),records.at(-5))
const summary={samples,bone,grip,drift,estimateError,grid:results.length}
console.log(summary)
assert(bone<1e-8&&grip<1e-8&&drift===0&&estimateError<1e-8)
fs.writeFileSync('results.json',JSON.stringify({summary,results},null,2))
