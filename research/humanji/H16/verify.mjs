import {series,sequence,empty,predict,learn} from './practice.mjs'
import {articulateCase} from './sense.mjs'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import work from './work.json' with {type:'json'}
const rows=[],summary=[]
let samples=0,drift=0,bone=0,grip=0,err=0,reset=0
const dist=(a,b)=>Math.hypot(...a.map((v,i)=>v-b[i]))
for(let mode of ['shell','colour','mixed'])for(let exception of mode==='mixed'?[true]:[true,false]){
 const items=sequence(mode,exception)
 for(let policy of ['fresh','practice','global','strong']){
 const rr=series(work,items,policy)
 const total=k=>rr.reduce((v,r)=>v+r[k],0)
 summary.push({mode,exception,policy,pulls:total('pulls'),ready:total('ready'),jumps:rr.filter(r=>r.peak>5).length,ok:rr.filter(r=>r.ok).length})
 for(let {take,...r} of rr){
 assert(r.ok);err=Math.max(err,Math.abs(r.estimate-r.kg))
 rows.push({mode,exception,policy,...r})
 const ref=articulateCase(take.frames[0]).j
 for(let [i,f] of take.frames.entries()){
 samples++
 const {j,gf}=articulateCase(f)
 assert(gf.contacts.L&&gf.contacts.R)
 if(f.state==='Lift'&&take.frames[i-1].state!=='Lift')reset=Math.max(reset,f.height)
 for(let s of ['L','R']){
 for(let k of ['ankle','toe','hip','knee'])drift=Math.max(drift,dist(j[k+s],ref[k+s]))
 for(let [a,b] of [['shoulder','elbow'],['elbow','wrist']])bone=Math.max(bone,Math.abs(dist(j[a+s],j[b+s])-dist(ref[a+s],ref[b+s])))
 if(f.F>0&&(s==='R'||f.grip===2))grip=Math.max(grip,dist(j['wrist'+s],[f.grip===1?0:s==='R'?.138:-.138,.42,1.04+f.height]))
 }
 }
 }
 }
}
const main=series(work,sequence()),alt=series(work,sequence('shell',false))
assert.deepEqual(main.slice(0,11),alt.slice(0,11))
assert.deepEqual(main[11].prediction,alt[11].prediction)
assert.equal(main[11].take.events[1].force,alt[11].take.events[1].force)
assert.equal(main[12].pulls,3);assert.equal(alt[12].pulls,1)
assert.equal(main[8].prediction.key,'shell');assert.equal(series(work,sequence('colour'))[8].prediction.key,'colour')
assert.equal(main[17].pulls,1)
assert(bone<1e-8&&grip<1e-8&&err<1e-8&&drift===0&&reset===0)
const checks={samples,drift,bone,grip,err,reset}
console.table(summary.filter(q=>q.exception));console.log(checks)
fs.writeFileSync('results.json',JSON.stringify({checks,summary,rows},null,2))
