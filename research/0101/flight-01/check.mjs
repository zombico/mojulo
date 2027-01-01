import {exercise,worlds,run,rehearsal} from './trial.mjs'
import assert from 'node:assert/strict'
import {readFileSync,writeFileSync} from 'node:fs'
const out=process.argv[2]||'/tmp/fl01'
const series={},summary=['realm,pilot,course,vehicle,mode,gates,met,seconds,bank_deg,pitch_deg,arrival_mps,peak_g,stall_s,engine_pip_s']
const round=n=>+n.toFixed(3)
for(const realm of Object.keys(worlds)){
 const pilots=[]
 for(const author of ['tide','cirrus','ember']){
  const load=async tag=>(await import('./'+author+'-'+tag+'.mjs')).default[realm]
  const first=await load('first'),p=await load('final')
  assert.equal(first.craft,p.craft)
  const ref=run(realm,p)
  const flights=[]
  for(const alt of [false,true]){
   const vehicles=[]
   for(let i=0;i<3;i++){
    const spec=exercise(realm,i,alt),modes={}
    const entries={adaptive:run(realm,p,i,alt),fixed:run(realm,p,i,alt,ref.inputs),first:run(realm,first,i,alt)}
    if(realm==='space')entries.even=run(realm,{...p,play:o=>({...p.play(o),power:null})},i,alt)
    for(const [mode,r] of Object.entries(entries)){
     const {inputs,success,...expected}=r
     assert.equal(!!(r.finish&&first.goal(r)),success)
     const sim=rehearsal.open(spec)
     for(const input of inputs)sim.step(input)
     assert.deepEqual(sim.r,expected)
     if(mode==='fixed')assert.deepEqual(inputs.slice(0,ref.inputs.length),ref.inputs.slice(0,inputs.length))
     if(mode==='fixed'&&!alt&&i===p.craft)assert.deepEqual(r,ref)
     const {time,maxBank,maxPitch,endSpeed,peakG,stalled,engineTime}=r
     summary.push([realm,author,alt?'divert':'original',spec.craft.name,mode,r.gates,+success,
      ...[time,maxBank*180/Math.PI,maxPitch*180/Math.PI,endSpeed,peakG,stalled,engineTime].map(round)].join(','))
     modes[mode]=r
    }
    vehicles.push({spec,modes})
   }
   flights.push(vehicles)
  }
  pilots.push({author,title:p.title,intent:p.intent,reference:p.craft,flights})
 }
 series[realm]=pilots
}
writeFileSync(out+'/data.json',JSON.stringify(series))
const table=summary.join('\n')+'\n'
assert.equal(table,readFileSync(new URL('./results.csv',import.meta.url),'utf8'))
writeFileSync(out+'/results.csv',table)
console.log(summary.length-1,'native flights matched')
