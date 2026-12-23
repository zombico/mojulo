import {take,states,actHold} from './tension.mjs'
import assert from 'node:assert/strict'
import fs from 'node:fs'
const distance=(a,b)=>Math.hypot(...a.map((v,i)=>v-b[i]))
let bone=0,refine=0,drift=0,checks=0,rows=[],lowest=Infinity,highest=-999
const initial=take(states.Relaxed).sample(0).target
for(let mass of [4,6,8]){
 const peaks=new Set()
 for(let [name,p] of Object.entries(states)){
 const t=actHold({tracks:{'head.pitch':[{t:0,v:0},{t:1,v:8}],elbowR:[{t:0,v:15}]}},p,{mass})
 assert.deepEqual(t.suppressed,['elbowR']);assert.equal(t.clip(.5/t.seconds).channels['head.pitch'],4)
 assert.equal(t.clip.keys,97);assert(t.clip.once)
 const fixed=take(p,{mass,release:false}),fine=take(p,{mass,hz:1920})
 assert(fixed.samples.every(f=>f.u===0&&f.v===0&&f.x===0&&f.y===0))
 assert.deepEqual(t.sample(.6).target,initial)
 assert(t.samples.filter(f=>f.t<=.6).every(f=>f.x===0&&f.y===0))
 peaks.add(Math.round(t.peak.rise))
 for(let [i,q] of t.samples.entries()){
 const j=t.sample(q.t).target
 refine=Math.max(refine,Math.abs(q.rise-fine.samples[i*2].rise))
 for(const s of ['L','R']){
 for(const k of ['hip','knee','ankle','toe','shoulder'])drift=Math.max(drift,distance(j[k+s],initial[k+s]))
 for(const [a,b] of [['shoulder','elbow'],['elbow','wrist']])bone=Math.max(bone,Math.abs(distance(j[a+s],j[b+s])-distance(initial[a+s],initial[b+s])))
 highest=Math.max(highest,j['wrist'+s][2]);lowest=Math.min(lowest,j['wrist'+s][2])
 }
 checks++
 }
 rows.push({mass,name,rise_mm:t.peak.rise,peak_ms:(t.peak.t-.6)*1000,settled_s:t.settle,min_mm:Math.min(...t.samples.map(q=>q.rise))})
 }
 assert.equal(peaks.size,4)
}
const late=take(states.Relaxed,{at:1.1}),early=take(states.Relaxed);for(let i=0;i<2300;i++)assert(Math.abs(late.samples[i+480].rise-early.samples[i].rise)<1e-8)
const result={checks,bone,drift,refine,lowest,highest,rows}
console.log({checks,bone,drift,refine,lowest,highest})
assert(bone<1e-8&&drift===0&&refine<2)
fs.writeFileSync('results.json',JSON.stringify(result,null,2))
