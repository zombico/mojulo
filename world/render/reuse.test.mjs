import assert from 'node:assert/strict'
import {surfaceWork} from './manifestation.mjs'
import {reuseSummary,harbourTrace,compareImage,runCrossover} from './crossover.mjs'
import {cpuFrame,createMaterials,retainedCPU} from './frame.mjs'

await assert.rejects(runCrossover({reuse:true}),/surface work/)
const timing=ms=>({motionMs:ms,totalMs:ms})
const rows=[0,4,16,64].map(taps=>({bays:0,workload:'combined',valid:true,taps,
  samples:Array.from({length:6},()=>({full:timing(100),scheduled:timing(110),
    cached:timing(50),limited:timing(taps?70:110)}))}))
const summary=reuseSummary(rows,'combined')
assert.equal(summary.cacheOnly.settled.firstTaps,4)
assert.equal(summary.cacheOnly.payback.settled.firstTaps,4)
assert.equal(summary.cacheUnderBudget.payback.settled.firstTaps,4)
assert.equal(summary.scheduleAfterCache.payback.settled,null)
rows[3].valid=false
assert.equal(reuseSummary(rows,'combined').cacheOnly.settled,null)
const field=Uint8Array.from({length:512*512*4},(_,i)=>(i*71)^(i>>7))
const materials=createMaterials(field)
const trace=harbourTrace(0),last=trace.at(-1)
for(const gas of [Infinity,512]){
  const baseline=retainedCPU(),cached=retainedCPU()
  const direct={...materials,work:surfaceWork('combined',16,false)}
  materials.work=surfaceWork('combined',16)
  let solves=0,hits=0,image
  function compare(frame){
    const ref=baseline.draw(frame,direct,{gas})
    image=cached.draw(frame,materials,{gas,cacheAware:false})
    assert.equal(compareImage(ref,image).changed,0)
    assert.deepEqual(image.merit,ref.merit)
    const o=image.observation
    assert.equal(o.integralBytes,4194304)
    assert.equal((o.surfaceSamples??0)+(o.surfaceHits??0),ref.observation.surfaceSamples??0)
    solves+=o.surfaceSamples??0
    hits+=o.surfaceHits??0
  }
  for(const frame of trace)compare(frame)
  for(let i=0;i<20&&image.merit?.deferred;i++)compare(last)
  assert.equal(compareImage(image,cpuFrame(last,materials)).changed,0)
  assert.ok(solves<=524288&&hits>solves)
  console.log('trace',gas,{solves,hits})
  if(gas===Infinity){
    // Return to an earlier viewpoint after the crate and its shadows moved.
    compare(trace[0])
    assert.equal(image.observation.surfaceSamples??0,0)
    assert.ok(image.observation.surfaceHits>0)
    for(const reason of ['field','profile','scope','explicit']){
      let frame=trace[0]
      if(reason==='field')field.fill(127)
      if(reason==='profile')materials.work=surfaceWork('illumination',4)
      if(reason==='scope')frame={...frame,scope:'new'}
      if(reason==='explicit')cached.invalidate()
      const fresh=cached.draw(frame,materials)
      assert.ok(fresh.observation.surfaceSamples>0,reason)
      assert.equal(compareImage(fresh,cpuFrame(frame,materials)).changed,0)
    }
  }
}
console.log('PASS exact local reuse through motion, refinement and invalidation')
