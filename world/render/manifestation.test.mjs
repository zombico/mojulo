import assert from 'node:assert/strict'
import {stepsFor,taps,surfaceWork,workloads} from './manifestation.mjs'
import {payback,runCrossover,threshold,harbourTrace,compareImage} from './crossover.mjs'
import {cpuFrame,retainedCPU,createMaterials} from './frame.mjs'

assert.throws(()=>surfaceWork('geometry',4))
assert.throws(()=>surfaceWork('material',-1))
await assert.rejects(runCrossover({workload:'other'}),/workload/)
const rows=taps.map(n=>({taps:n,workload:'combined',bays:0,valid:true,total:{pass:n>=16}}))
assert.deepEqual(threshold(rows,'total','combined'),{aboveTaps:4,firstTaps:16})
assert.equal(threshold(rows,'total','material'),null)
for(const r of rows)r.samples=Array.from({length:6},()=>({
  full:{totalMs:100},limited:{totalMs:r.taps>=16?94:110}
}))
assert.deepEqual(payback(rows,'combined'),{aboveTaps:4,firstTaps:16})
rows[3].samples[0].limited.totalMs=112
rows[3].samples[1].limited.totalMs=112
assert.equal(payback(rows,'combined'),null)
rows[2].total.pass=false
assert.equal(threshold(rows,'total','combined'),null)
rows[2].total.pass=true
rows[0].valid=false
assert.equal(threshold(rows,'total','combined'),null)

const field=Uint8Array.from({length:512*512*4},(_,i)=>(i*71)^(i>>7))
const materials=createMaterials(field)
const last=harbourTrace(0).at(-1),viewer=retainedCPU()
const base=viewer.draw(last,materials)
for(const kind of workloads.slice(1)){
  assert.equal(surfaceWork(kind,0),undefined)
  let previous=base
  for(const n of stepsFor(kind).slice(1)){
    materials.work=surfaceWork(kind,n)
    const frame=viewer.draw(last,materials)
    if(kind==='extended'&&n===64){
      // Same work as the final combined level. Reuse the previous image.
      assert.equal(frame.observation.surfaceSamples,undefined)
    }else assert.ok(frame.observation.surfaceSamples>0,kind+' at '+n)
    assert.ok(compareImage(frame,previous).changed>0,kind+' at '+n)
    assert.equal(compareImage(frame,cpuFrame(last,materials)).changed,0)
    previous=frame
  }
}
viewer.invalidate()
let limited=viewer.draw(last,materials,{gas:512})
assert.ok(limited.merit.deferred>0)
for(let i=0;limited.merit.deferred&&i<32;i++)limited=viewer.draw(last,materials,{gas:512})
assert.equal(limited.merit.deferred,0)
assert.equal(compareImage(limited,cpuFrame(last,materials)).changed,0)
delete materials.work
assert.equal(compareImage(viewer.draw(last,materials),base).changed,0)
console.log('PASS surface sweeps, work invalidation, convergence and confirmation')
