import {readFileSync as read,writeFileSync} from 'node:fs'
import assert from 'node:assert/strict'
import {solveBus} from '../../../../../lib/graph/product/electrical.js'
import {rcStep} from '../../../../../lib/graph/product/transient.js'
const dir='out/grip/'
const runs=JSON.parse(read(dir+'contact.json'))
function rail(current){
  return solveBus({openV:24,internalOhm:.02,maxA:4.2},[
    {id:'compute',outputW:40,loopOhm:.06,minV:19,maxV:54,maxA:4.2},
    {id:'fans',outputW:2.16,loopOhm:.15,minV:22,maxV:26.4,maxA:1},
    ...['L','R'].map(id=>({id,outputW:24*current,loopOhm:.08,minV:21.6,maxV:26.4,maxA:1.2}))
  ])
}
const rated=rail(.4),peak=rail(1)
function screen(row){
  const data=read(dir+row.name+'.bin')
  let bus=48.1,sourceJ=0,peakA=0,residual=0
  const flags=new Set()
  const trace=[]
  for(let i=0;i<data.length/96;i++){
    const t=i*row.dt
    // Reserve simultaneous peak current during closing and release windows.
    const aux=(t>=.85&&t<=1.55)||(t>=3.9&&t<=4.85)?peak:rated
    let drive=0
    for(let j=0;j<6;j++){
      const torque=data.readDoubleLE(i*96+8*j),speed=data.readDoubleLE(i*96+48+8*j)
      const wrist=j%3===2
      drive+=(wrist?2:3)+Math.max(0,torque*speed)/(wrist?.75:.82)+(wrist?.6:.025)*torque**2
    }
    const s=rcStep({openV:48.1,internalOhm:.12,maxA:20},[
      {id:'pitch',outputW:drive,loopOhm:.045,minV:24,maxV:60,maxA:15},
      {id:'RSD',outputW:aux.sourceW,efficiency:.91,loopOhm:.06,minV:33.6,maxV:62.4,maxA:4}
    ],bus,.0047,row.dt)
    assert(s.status!=='unresolved')
    for(const f of [...aux.flags,...s.flags])flags.add(f)
    sourceJ+=s.sourceJ;bus=s.endV;residual+=Math.abs(s.residualJ)
    peakA=Math.max(peakA,s.peakA)
    if(i%20===0)trace.push(+s.avgA.toFixed(3))
  }
  assert(residual<1e-6 && trace.length===row.frames.length)
  return {sourceWh:sourceJ/3600,avgW:sourceJ/6,peakA,flags:[...flags],trace}
}
const trials=runs.filter(r=>r.dt===.001)
for(const r of trials){
  const fine=runs.find(v=>v.dt<r.dt&&v.name===r.name)
  r.power=screen(r)
  r.converged=r.success===fine.success && Math.abs(r.travelMm-fine.travelMm)<1
  r.wristPeak=Math.max(...[r,fine].flatMap(v=>[v.peakNm[2],v.peakNm[5]]))
  r.torqueOk=[r,fine].every(v=>v.peakNm.every((p,j)=>p<=(j%3===2?5.5:120)&&v.rmsNm[j]<=(j%3===2?1.6:40)))
  r.review=r.kg>6||!r.converged||!r.torqueOk||!r.success||r.power.flags.length>0
  console.log(r.name,r.success,r.review,r.wristPeak,r.power.avgW,r.power.peakA)
}
console.log('Rail A',rated.sourceA,peak.sourceA)
writeFileSync(dir+'results.json',JSON.stringify({trials,rated,peak}))
