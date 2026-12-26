// Untimed control. Count distinct requests within a draw independently of
// the retained implementation. Compare against a fresh cache on every draw.
import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
import {createMaterials,retainedCPU} from './frame.mjs'
import {harbourTrace,compareImage} from './crossover.mjs'
import {surfaceWork} from './manifestation.mjs'

const materials=createMaterials(readFileSync(process.argv[2]))
const trace=harbourTrace(0)
const results=[]
for(const gas of [Infinity,512]){
  const runner=retainedCPU(),cached=retainedCPU(),seen=new Set(),draws=[]
  const work=surfaceWork('combined',4,false)
  // Every requested texel is recorded on the ordinary uncached path.
  const current=new Set()
  const observed={...materials,work:{...work,sample(field,k,stone){
    current.add(k+(stone?0:2))
    return work.sample(field,k,stone)
  }}}
  const retained={...materials,work:surfaceWork('combined',4)}
  function draw(f,view){
    current.clear()
    const cold=runner.draw(f,observed,{gas}),warm=cached.draw(f,retained,{gas,cacheAware:false})
    assert.equal(compareImage(cold,warm).changed,0)
    assert.deepEqual(cold.merit,warm.merit)
    const requests=cold.observation.surfaceSamples??0
    const before=seen.size
    for(const key of current)seen.add(key)
    const newKeys=seen.size-before
    assert.equal(warm.observation.surfaceSamples??0,newKeys)
    assert.equal(warm.observation.surfaceHits??0,requests-newKeys)
    draws.push({view,requests,distinct:current.size,withinDraw:requests-current.size,
      previouslySeen:current.size-newKeys,newKeys})
    return warm.merit?.deferred
  }
  let waiting
  for(const [i,f] of trace.entries())waiting=draw(f,['hold','slide','step','turn'][i])
  while(waiting){
    const remaining=draw(trace.at(-1),'refine')
    assert.ok(remaining<waiting)
    waiting=remaining
  }
  results.push({gas:gas===Infinity?'unlimited':gas,draws})
}
console.log(JSON.stringify(results,null,2))
