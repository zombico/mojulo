import {take,states} from './breath.mjs'
import {take as previous} from './tension.mjs'
import assert from 'node:assert/strict'
import fs from 'node:fs'
const distance=(a,b)=>Math.hypot(...a.map((v,i)=>v-b[i]))
let bone=0,refine=0,drift=0,grip=0,checks=0,baseline=0,rows=[]
const initial=previous(states.Relaxed).sample(0).target
for(let mass of [4,6,8])for(let at of [1,1.5,2,2.5,3])for(let [mode,amplitude,gain] of [['both',1,.75],['pose',1,0],['force',0,.75],['none',0,0],['reverse',1,-.75],['attached',1,.75]]){
 const peaks=[]
 for(let phase of [Math.PI,0]){
 const opts={mass,at,phase,gain,amplitude,release:mode!=='attached'}
 const t=take(states.Relaxed,opts)
 const fine=at===2?take(states.Relaxed,{...opts,hz:1920}):null
 const old=mode==='none'?previous(states.Relaxed,{mass,at,seconds:5}):null
 peaks.push(t.peak.rise)
 for(let [i,q] of t.samples.entries()){
 if(fine)refine=Math.max(refine,Math.abs(q.rise-fine.samples[i*2].rise))
 if(old)baseline=Math.max(baseline,Math.abs(q.rise-old.samples[i].rise))
 if(i%8)continue
 const j=t.sample(q.t).target
 for(const s of ['L','R']){
 if(q.t<=at||!opts.release)grip=Math.max(grip,distance(j['wrist'+s],initial['wrist'+s]))
 for(const k of ['hip','knee','ankle','toe'])drift=Math.max(drift,distance(j[k+s],initial[k+s]))
 for(const [a,b] of [['shoulder'+s,'elbow'+s],['elbow'+s,'wrist'+s],['pelvisHub','neckHub'],['neckHub','headTop']])bone=Math.max(bone,Math.abs(distance(j[a],j[b])-distance(initial[a],initial[b])))
 }
 checks++
 }
 }
 rows.push({mass,at,mode,inPhasePeak:peaks[0],oppositePeak:peaks[1],gap:Math.abs(peaks[0]-peaks[1])})
}
const result={checks,bone,drift,refine,grip,baseline,rows}
console.log({checks,bone,drift,refine,grip,baseline})
console.table(rows.filter(r=>r.mass===6&&r.at===2))
assert(bone<1e-8&&drift===0&&refine<2&&grip<1e-8&&baseline<1e-8)
fs.writeFileSync('results.json',JSON.stringify(result,null,2))
