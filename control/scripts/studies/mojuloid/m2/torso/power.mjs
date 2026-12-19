// Feed M2 shaft telemetry to the D4 electrical primitives. No negative load credit.
import {readFileSync,writeFileSync} from 'node:fs'
import {pathToFileURL} from 'node:url'
import assert from 'node:assert/strict'
import {rcStep} from '../../../../../lib/graph/product/transient.js'
import {solveBus} from '../../../../../lib/graph/product/electrical.js'
import {thermalStep} from '../../../../../lib/graph/product/thermal.js'
const dir='out/torso/'
const load=file=>JSON.parse(readFileSync(dir+file+'.json'))
// 25 W module setting plus 15 W carrier, storage and interfaces. Output loops assumed.
const rail=solveBus({openV:24,internalOhm:.02,maxA:4.2},[
  {id:'J4012',outputW:40,loopOhm:.06,minV:19,maxV:54,maxA:4.2},
  {id:'fans',outputW:2.16,loopOhm:.15,minV:22,maxV:26.4,maxA:1}
])
assert.equal(rail.flags.length,0)
const aux=24*rail.sourceA
export function run({axes,data,dt},openV,push,loss=.025,armDrives=false){
  let armJ=0
  const source={openV,internalOhm:.12,maxA:20}
  let bus=openV,minV=bus,minRsd=bus,peakA=0,over20S=0,brakeJ=0,sourceJ=0,residualJ=0
  let temp=25,maxHeatW=0,peakBrakeW=0
  const flags=new Set(),trace=[]
  for(const [i,[force,speed]] of data.entries()){
    const watts={L:0,R:0,arms:armDrives?0:30}
    let brake=0
    axes.forEach((name,j)=>{
      const shaft=force[j]*speed[j],positive=Math.max(0,shaft)
      brake+=Math.max(0,-shaft)
      if(/^(hip|ankle|knee)/.test(name))watts[name.at(-1)]+=3+positive/.82+loss*force[j]**2
      else watts.arms+=armDrives?(3+positive/.82+loss*force[j]**2):positive/.75
    })
    armJ+=watts.arms*dt
    brakeJ+=brake*dt
    peakBrakeW=Math.max(peakBrakeW,brake)
    const step=rcStep(source,[
      ...Object.entries(watts).map(([id,outputW])=>({id,outputW,loopOhm:.045,minV:24,maxV:60,maxA:15})),
      {id:'RSD',outputW:aux,efficiency:.91,loopOhm:.06,minV:33.6,maxV:62.4,maxA:4}
    ],bus,.0047,dt)
    if(step.status==='unresolved')throw Error(step.reason)
    step.flags.forEach(f=>flags.add(f))
    bus=step.endV
    minV=Math.min(minV,bus)
    minRsd=Math.min(minRsd,step.readings.at(-1).volts)
    peakA=Math.max(peakA,step.peakA)
    if(step.peakA>20)over20S+=dt
    if(step.peakA>30)flags.add('pack:pulse limit')
    if(bus<35.1)flags.add('bus:below pack floor')
    sourceJ+=step.sourceJ
    residualJ+=Math.abs(step.residualJ)
    const heat=aux/.91+step.readings.reduce((v,b)=>v+b.wireW,0)
    maxHeatW=Math.max(maxHeatW,heat)
    temp=thermalStep(temp,25,heat,550,1.2*1005*2*8.9*.4/3600,dt)
    if(i%10===0)trace.push([i*dt,bus,step.avgA,watts.L,watts.R,watts.arms,brake].map(v=>+v.toFixed(3)))
  }
  assert(residualJ<1e-6 && minV>0 && peakA>0)
  return {armJ,openV,push,loss,seconds:data.length*dt,minV,minRsd,peakA,over20S,brakeJ,peakBrakeW,
    sourceWh:sourceJ/3600,residualJ,temp,maxHeatW,flags:[...flags],trace:openV===48.1&&loss===.025?trace:undefined}
}
if(process.argv[1] && import.meta.url===pathToFileURL(process.argv[1]).href){
  const cases=[]
  for(const push of [0,100,125]){
    const input=load('high-'+push)
    for(const v of [54.6,48.1,36,35.1])cases.push(run(input,v,push))
    cases.push(run(input,48.1,push,.05))
  }
  assert(cases[3].flags.includes('bus:below pack floor'))
  assert(cases[1].flags.length===0)
  writeFileSync(dir+'power.json',JSON.stringify({rail,cases}))
  console.table(cases.map(({push,openV,peakA,minV,sourceWh,brakeJ,flags})=>({push,openV,peakA,minV,sourceWh,brakeJ,flags})))
}
