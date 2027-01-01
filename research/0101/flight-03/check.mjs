import {compare,fleet,policies,pilots,weather,modes,landingField,flightCard,rehearseFlight,approach,fitLanding} from './trial.mjs'
import assert from 'node:assert/strict'
import {writeFileSync,readFileSync,existsSync} from 'node:fs'
const out=process.argv[2]
const data={},rows=['wind,start_s,pilot,craft,mode,outcome,seconds,along_m,offset_m,sink_mps,drift_mps,nose_deg,bank_deg,speed_mps,missed']
const base=[],gusts=[]
function test(wind,start=0){
 const fields=fleet.map(k=>landingField(k,{...weather[wind],start}))
 const cases=policies.map((p,i)=>{
  const flights=compare(fields,p)
  for(const [j,f] of fields.entries()){
   const tests=flights[j]
   if(j===0){assert.deepEqual(tests.fit,tests.raw);assert.deepEqual(tests.tape,tests.fit)}
   assert.deepEqual(tests.tape.inputs,flights[0].fit.inputs.slice(0,tests.tape.tick))
   if(wind==='north'||wind==='south')assert(Math.abs(tests.calm.y-(wind==='north'?-6:6)*tests.calm.seconds)<1e-5)
   for(const mode of modes){
    const {inputs,...r}=tests[mode]
    const sim=approach.open(f)
    for(const pad of inputs)sim.step(pad)
    assert.deepEqual(sim.result,r)
    if(i===2&&mode!=='calm'){
     const trial={craft:f.craft,wind:{...weather[wind],start}}
     if(mode==='tape')trial.replay=0
     if(mode==='raw')trial.fit=false
     if(mode==='power'||mode==='descent')trial.fit=mode
     if(mode==='low')trial.technique='wing-low'
     const api=rehearseFlight({flight:{realm:'earth',landing:true},trials:[{wind:trial.wind},trial]}).trials[1]
     for(const [a,b] of [['along','x'],['offset','y'],['sink','sink'],['sideways','vy'],['nose','nose']])
      assert.equal(api[a],+r[b].toFixed(3))
     assert.equal(api.outcome,r.outcome)
    }
    const {seconds,x,y,sink,vy,nose,roll,speed}=r
    rows.push([wind,start,pilots[i],f.craft,mode,r.outcome,...[seconds,x,y,sink,vy,nose,roll,speed].map(v=>v.toFixed(3)),r.missed.join('|')].join(','))
    if(j&&wind!=='gust')base.push({...r,mode})
    if(wind==='gust')gusts.push({...r,mode,craft:f.craft,author:pilots[i]})
   }
  }
  return flights
 })
 if(!start)data[wind]={fields}
}
for(const w of Object.keys(weather))test(w)
for(let i=1;i<24;i++)test('gust',i)
for(const mode of modes){
 const b=base.filter(r=>r.mode===mode)
 console.log(mode,'non-trainer stable',b.length,b.filter(r=>r.landed).length,b.filter(r=>r.precision).length)
 for(const craft of fleet){
  const g=gusts.filter(r=>r.mode===mode&&r.craft===craft)
  console.log(craft,g.filter(r=>r.landed).length,g.filter(r=>r.precision).length)
 }
}
const {play}=flightCard().fleet
const snapshot=structuredClone(play)
const t=rehearseFlight(play)
assert.deepEqual(t,rehearseFlight(play));assert.deepEqual(snapshot,play)
for(const invalid of [{craft:null},{craft:'shuttle'},{craft:'jet',cruise:40},{fit:false,cruise:35},{fit:'no'},{replay:0,fit:false},{craft:'transport',cruise:90}]){
 assert.throws(()=>rehearseFlight({...play,trials:[{},invalid]}))
}
const csv=rows.join('\n')+'\n',fixture=new URL('results.csv',import.meta.url)
if(existsSync(fixture))assert.equal(csv,readFileSync(fixture,'utf8'))
writeFileSync(out+'/results.csv',csv)
writeFileSync(out+'/data.json',JSON.stringify(data))
console.log(rows.length-1,'cases verified')
