import assert from 'node:assert/strict'
import {harbourTrace,compareImage} from './crossover.mjs'
import {createMaterials,retainedCPU,cpuFrame} from './frame.mjs'
import {surfaceWork} from './manifestation.mjs'

const m=createMaterials(Uint8Array.from({length:1048576},(_,i)=>i^(i>>7)))
const frames=harbourTrace(0)
for(const [work,gas] of [[undefined,512],[surfaceWork('combined',16),512],[surfaceWork('combined',64),'adaptive']]){
  const a=retainedCPU(),b=retainedCPU()
  m.work=work
  let draws=0,old=0
  function compare(f,cap=gas){
    const opt={gas:cap,coverage:true}
    const prior=a.draw(f,m,{...opt,fused:false}),now=b.draw(f,m,opt)
    assert.equal(compareImage(prior,now).changed,0)
    assert.deepEqual(now.merit,prior.merit)
    assert.deepEqual(now.meritMap,prior.meritMap)
    assert.equal(now.observation.prepasses,0)
    assert.ok(now.observation.geometryPasses<=1)
    assert.equal(now.observation.surfaceSamples,prior.observation.surfaceSamples)
    draws+=now.observation.geometryPasses
    old+=prior.observation.geometryPasses
    return now
  }
  let image
  for(const f of frames)image=compare(f)
  while(image.merit?.deferred){
    const before=image.merit.deferred
    image=compare(frames.at(-1))
    assert.ok((image.merit?.deferred??0)<before)
    if(gas===512)assert.equal(image.observation.geometryPasses,0)
  }
  assert.equal(compareImage(image,cpuFrame(frames.at(-1),m)).changed,0)
  assert.equal(draws,4)
  assert.ok(old>draws)
  assert.equal(compare(frames.at(-1)).observation.geometryPasses,0)
  compare(frames[0],0)
  m.field.fill(83)
  compare(frames[0],0)
  compare(frames[0],512)
  compare({...frames[0],scope:'new'},0)
  compare(frames[1],Infinity)
  console.log('PASS visible winners, grants, moving pixels, still refinement and invalidation',gas)
}
