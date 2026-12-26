import assert from 'node:assert/strict'
import {mkdtempSync,rmSync,readFileSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {createWorld,shrineWorld} from '../index.mjs'
import {checkpoint} from '../host.mjs'
import {createProjection,createMaterials,cpuFrame,retainedCPU} from './frame.mjs'
const dir=mkdtempSync(join(tmpdir(),'merit-'))
const seed=shrineWorld(),project=createProjection(),cpu=retainedCPU()
const materials=createMaterials(process.argv[2]?readFileSync(process.argv[2]):new Uint8Array(1048576))
seed.shrine.cargo='unloading'
try{
  const w=createWorld(dir,seed)
  const view=(angle=0)=>project(w.current,{angle,pitch:-28})
  function draw(frame,gas){
    const image=cpu.draw(frame,materials,{gas,coverage:true}),m=image.merit
    assert.ok(m.spent<=gas)
    assert.equal(m.remaining+m.spent,gas)
    assert.equal(m.awards.reduce((n,[,v])=>n+v,0),m.spent)
    assert.equal(image.meritMap.filter(x=>x===3).length,m.deferredSamples)
    if(!m.deferred)assert.ok(Buffer.from(image.rgb).equals(cpuFrame(frame,materials).rgb))
    return image
  }
  w.act({op:'learn',from:'Ren',skill:'signals'})
  w.act({op:'move',x:0,y:-1})
  w.act({op:'reach',block:4})
  const held=view()
  for(const gas of [-1,NaN,.5])assert.throws(()=>draw(held,gas),/budget/)
  const bare=draw(held,0)
  assert.equal(bare.observation.detailSolves,0)
  assert.ok(bare.observation.edgeTests>0&&bare.merit.deferred>0)
  assert.equal(draw(held,0).changes.redraw,0)
  const first=draw(held,512)
  assert.ok(first.merit.deferred>0)
  assert.ok(first.changes.reuse>0)
  assert.ok(!Buffer.from(first.rgb).equals(bare.rgb))
  const replay=retainedCPU().draw(held,materials,{gas:512})
  assert.deepEqual(first.merit,replay.merit)
  assert.ok(Buffer.from(first.rgb).equals(replay.rgb))
  w.act({op:'slide',block:4,direction:'east'})
  const slide=draw(view(),512)
  assert.ok(slide.merit.awards.some(([part])=>part==='harbour-v1/cargo'))
  w.act({op:'move',x:0,y:0})
  const saved=checkpoint(dir),step=view()
  const start=draw(step,512)
  assert.ok(start.merit.retained>0&&start.merit.deferred>0)
  const turn=draw(view(30),512)
  assert.notEqual(start.merit.awards[0][0],turn.merit.awards[0][0])
  let image=draw(step,512)
  while(image.merit.deferred){
    const before=image.merit.deferred
    image=draw(step,512)
    assert.equal(image.merit.deferred,before-image.merit.spent)
  }
  assert.equal(draw(step,512).changes.redraw,0)
  assert.equal(draw({...step,scope:'new'},0).merit.retained,0)
  assert.ok(Buffer.from(cpu.draw(step,materials).rgb).equals(cpuFrame(step,materials).rgb))
  draw(step,100000)
  materials.field.fill(128)
  assert.equal(draw(step,0).merit.retained,0)
  assert.deepEqual(checkpoint(dir),saved)
  console.log('PASS allocation, idle refinement, active motion, cold parity, mode and material resets')
}finally{rmSync(dir,{recursive:true,force:true})}
