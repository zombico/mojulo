import {performance08} from './performance.mjs'
import {g12} from './ground.mjs'
import {cases14} from './cases.mjs'
import {writeFileSync} from 'node:fs'
import assert from 'node:assert/strict'
const report={samples:0,maxLengthError:0,maxToeDrift:0,maxHeelDrift:0,minSole:0,maxSupportSlip:0,maxFootDifference:0,maxLockOffset:0,maxMirrorDifference:0,maxAngleChange:0,airSamples:0}
const D=g12.dist
for(const actor of ['Ren','Anika','Erik'])for(const [clip,preset] of Object.entries(cases14)){
 for(const options of [preset,{...preset,shift14:1.15,clear14:104,toe:16},{...preset,shift14:.45,clear14:32,toe:0},{stride:540,outward:150,clear14:104,shift14:1.15,yield14:1.5,toe:12}]){
 const mirrorPath=[]
 for(const mirror of [false,true]){
  const cfg={actor,clip,mirror,toe:6,hips:0,ribs:0,breath:1,...options}
  const i=+mirror,j=1-i
  const sample=(t,version)=>performance08({...cfg,t,version}).body
  const rest=sample(0,'14').ground.legs,end=sample(4.4,'14').ground.legs
  let prev
  for(let n=0;n<=220;n++){
   const t=n/50,poses=['14','centre'].map(v=>sample(t,v))
   const ref=poses[0].ground
   for(const [k,m] of poses.entries()){
    const G=m.ground,w=m.walk,a=G.legs[i],b=G.legs[j]
    for(const [l,q] of G.legs.entries()){
     report.maxLengthError=Math.max(report.maxLengthError,Math.abs(D(q.hip,q.knee)-G.L),Math.abs(D(q.knee,q.ankle)-G.S))
     report.minSole=Math.min(report.minSole,...q.path.map(pt=>pt[2]-G.base))
     report.maxFootDifference=Math.max(report.maxFootDifference,D(q.ankle,ref.legs[l].ankle))
     if(prev)report.maxAngleChange=Math.max(report.maxAngleChange,Math.abs(q.bend-prev[k].ground.legs[l].bend))
    }
    if(k)report.maxLockOffset=Math.max(report.maxLockOffset,Math.abs(w.mid[0]))
    if(!mirror)mirrorPath.push(w.mid)
    else{const [x,y,z]=mirrorPath[2*n+k];report.maxMirrorDifference=Math.max(report.maxMirrorDifference,D([-x,y,z],w.mid))}
    // Independent contacts in world space, checked against first or last frame.
    report.maxSupportSlip=Math.max(report.maxSupportSlip,D(b.toe,rest[j].toe))
    if(t<=w.off)report.maxToeDrift=Math.max(report.maxToeDrift,D(a.toe,rest[i].toe))
    if(t>=w.hit)report.maxHeelDrift=Math.max(report.maxHeelDrift,D(a.heel,end[i].heel))
    assert(b.foot.contact&&a.foot.contact===!w.air)
    if(w.air){report.airSamples++;assert(Math.min(...a.path.map(v=>v[2]))>G.base)}
    report.samples++
   }
   prev=poses
  }
 }
 }
}
console.log(report)
for(const k of ['maxLengthError','maxToeDrift','maxHeelDrift','maxSupportSlip','maxFootDifference','maxLockOffset','maxMirrorDifference','minSole'])assert(Math.abs(report[k])<1e-5,k)
writeFileSync('sweep.json',JSON.stringify(report,null,2))
