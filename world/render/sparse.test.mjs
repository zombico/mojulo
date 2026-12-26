import assert from 'node:assert/strict'
import {harbourTrace,compareImage} from './crossover.mjs'
import {createMaterials,retainedCPU,cpuFrame} from './frame.mjs'
import {surfaceWork} from './manifestation.mjs'

const m=createMaterials(Uint8Array.from({length:1048576},(_,i)=>i^(i>>7)))
const frames=harbourTrace(0),last=frames.at(-1)
for(const work of [undefined,surfaceWork('combined',16)]){
  const dense=retainedCPU(),sparse=retainedCPU()
  m.work=work
  function compare(f,gas,coverage=false){
    const prior=dense.draw(f,m,{gas,coverage,sparse:false})
    const now=sparse.draw(f,m,{gas,coverage})
    assert.equal(compareImage(prior,now).changed,0)
    assert.deepEqual(now.merit,prior.merit)
    assert.deepEqual(now.meritMap,prior.meritMap)
    const stats=now.observation
    assert.equal(stats.pendingBytes,Math.ceil(stats.pendingSamples/2048)*81920)
    assert.equal(stats.pendingSamples,now.merit?.deferredSamples??0)
    assert.equal(stats.shadedSamples,prior.observation.shadedSamples)
    assert.equal(stats.surfaceSamples,prior.observation.surfaceSamples)
    return now
  }
  let image
  for(const f of frames)image=compare(f,512)
  assert.ok(image.merit.deferred>0)
  while(image.merit.deferred){
    const before=image.observation
    image=compare(last,512,true)
    assert.equal(image.observation.geometryPasses,0)
    assert.equal(image.observation.resolveVisits,before.pendingSamples)
    assert.ok(image.observation.pendingSamples<before.pendingSamples)
  }
  assert.equal(image.observation.pendingBytes,0)
  assert.equal(compareImage(image,cpuFrame(last,m)).changed,0)
  assert.equal(compare(last,0).observation.resolveVisits,0)
  m.field.fill(91)
  compare(last,0)
  compare(last,0,true)
  compare(last,1)
  compare({...frames[1],scope:'new'},0)
  compare(frames[0],Infinity)
  sparse.invalidate()
  dense.invalidate()
  compare(frames[0],100000)
}
console.log('PASS sparse pending samples, exact grants, retained memory and resets')
