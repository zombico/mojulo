import {readFileSync as read,writeFileSync} from 'node:fs'
import assert from 'node:assert/strict'
import {rail as makeRail} from '../grip/rail.mjs'
import {rcStep} from '../../../../../lib/graph/product/transient.js'
const sensed=process.argv.includes('--sensors')
const dir=sensed?'out/perception/':'out/transfer/'
const sensorW=sensed?2*.96+2:0
const peak=makeRail(1,sensorW),rated=makeRail(.4,sensorW)
function replay(r,buf,openV,scale){
  const {dt,axes}=r,n=axes.length
  let bus=openV,minV=bus,peakA=0,sourceJ=0,residual=0,brakeJ=0
  const flags=new Set(),trace=[]
  const count=buf.length/(16*n)
  assert(Number.isInteger(count))
  for(let i=0;i<count;i++){
    const t=i*dt
    const rail=(t>=1&&t<=(sensed?2.45:1.7))||(t>=12.4&&t<=13.9)?peak:rated
    const watts={L:0,R:0,arms:0}
    axes.forEach((axis,j)=>{
      const torque=buf.readDoubleLE((2*n*i+j)*8)
      const speed=buf.readDoubleLE((2*n*i+j+n)*8)
      const wrist=axis.startsWith('wrist'),shaft=torque*speed
      const branch=/^(hip|knee|ankle)/.test(axis)?axis.at(-1):'arms'
      watts[branch]+=(wrist?2:3)+Math.max(0,shaft)/(wrist?.75:.82)+scale*(wrist?.6:.025)*torque**2
      brakeJ+=Math.max(0,-shaft)*dt
    })
    const s=rcStep({openV,internalOhm:.12,maxA:20},[
      ...Object.entries(watts).map(([id,outputW])=>({id,outputW,loopOhm:.045,minV:24,maxV:60,maxA:15})),
      {id:'RSD',outputW:rail.sourceW,efficiency:.91,loopOhm:.06,minV:33.6,maxV:62.4,maxA:4}
    ],bus,.0047,dt)
    assert(s.status!=='unresolved')
    bus=s.endV
    for(const f of [...rail.flags,...s.flags])flags.add(f)
    if(bus<35.1)flags.add('bus below pack floor')
    peakA=Math.max(peakA,s.peakA);minV=Math.min(minV,bus)
    residual+=Math.abs(s.residualJ);sourceJ+=s.sourceJ
    if(i%Math.round(.02/dt)===0)trace.push([s.avgA,bus,rail.sourceA].map(v=>+v.toFixed(3)))
  }
  assert(residual<1e-6 && trace.length===r.frames.length)
  return {avgW:sourceJ/(count*dt),wh:sourceJ/3600,minV,peakA,brakeJ,flags:[...flags],
    trace:openV===48.1&&scale===1?trace:undefined}
}
const trials=[]
for(const name of (sensed?['standard','corrected','fixed','marginal','limit','dropout']:['base','shared','slick','boost'])){
  const [main,fine]=['','-fine'].map(ext=>{
    const r=JSON.parse(read(dir+name+ext+'.json'))
    const b=read(dir+r.name+'.bin')
    r.nominal=replay(r,b,48.1,1)
    r.highLoss=replay(r,b,48.1,2)
    r.low=replay(r,b,36,1)
    r.success=r.placed&&!r.reason&&r.steps==='RLRLRL'&&!r.unexpected.length&&Math.max(...r.clipped)===0&&
      r.minGripN>5&&r.clearanceMm>50&&r.finalSupportN>9*r.kg&&r.finalGripN<1&&
      Math.abs(r.travelMm-750)<5&&r.finalSpeed<.03&&!r.nominal.flags.length&&
      r.rmsNm.every((v,j)=>v<=(r.axes[j].startsWith('wrist')?1.6:40))
    if(sensed){r.destinationErrorMm=r.travelMm-750;r.travelMm-=r.offsetMm}
    console.log(r.name,r.success,r.steps,r.reason,r.nominal.avgW,r.nominal.peakA,r.nominal.minV,r.highLoss.peakA,r.low.minV)
    return r
  })
  delete fine.frames;delete fine.observations;delete fine.nominal.trace
  main.fine=fine
  trials.push(main)
}
writeFileSync(dir+'results.json',JSON.stringify({trials,peak}))
