import assert from 'node:assert/strict'
import {mkdtempSync,rmSync,readFileSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {createWorld,shrineWorld} from '../index.mjs'
import {checkpoint} from '../host.mjs'
import {createProjection,createMaterials,cpuFrame,retainedCPU} from './frame.mjs'
import {observations} from './observation.mjs'

const dir=mkdtempSync(join(tmpdir(),'observations-'))
const seed=shrineWorld(),project=createProjection(),cpu=retainedCPU()
const mat=createMaterials(process.argv[2]?readFileSync(process.argv[2]):new Uint8Array(1048576))
seed.shrine.cargo='unloading'
try{
  const world=createWorld(dir,seed)
  const view=(angle=0)=>project(world.current,{angle,pitch:-28})
  function check(frame){
    const image=cpu.draw(frame,mat,{coverage:true}),o=image.observation
    assert.ok(Buffer.from(image.rgb).equals(cpuFrame(frame,mat).rgb),'temporal mismatch')
    const counts=[0,0,0,0]
    for(const v of image.coverage)counts[v]++
    assert.equal(counts[1],o.history)
    assert.equal(counts[3],o.edgeTests)
    assert.equal(counts[1]+counts[2]+counts[3],o.samples)
    assert.equal(o.detailSolves+o.detailHits,o.samples)
    image.coverage.fill(255)
    return o
  }
  world.act({op:'move',x:0,y:-1})
  world.act({op:'reach',block:4})
  assert.equal(check(view()).history,0)
  assert.equal(check(view()).samples,0)
  world.act({op:'slide',block:4,direction:'east'})
  assert.ok(check(view()).newCells>0)
  world.act({op:'move',x:0,y:0})
  const saved=checkpoint(dir)
  const step=check(view())
  assert.ok(step.newCells>0&&step.history>0&&step.edgeTests>0)
  assert.ok(check(view(30)).history>0)
  view(-90) // skipped by the consumer
  const back=check(view())
  assert.equal(back.detailSolves,0)
  assert.equal(back.newCells,0)
  assert.equal(back.history+back.edgeTests,back.samples)
  const other={...view(),scope:'other'}
  assert.equal(check(other).history,0)
  mat.field.fill(122)
  assert.ok(check(other).detailSolves>0)
  cpu.invalidate()
  assert.equal(check(other).history,0)
  assert.deepEqual(checkpoint(dir),saved)
  console.log('PASS slide, step, turn, return, scope, material and viewer reset',step,back)
}finally{rmSync(dir,{recursive:true,force:true})}

// Small capacity forces eviction. Old and new cells cannot alias.
const begin=observations(2),face={address:'a',surface:'a',corners:[]}
const packet={faces:[face]}
const first=begin(packet,true).chart(face)
for(let i=0;i<5;i++)assert.equal(first(i,0),1)
const later=begin(packet,false)
later.chart(face)(4,0)
assert.equal(later.stats.history,1)
later.chart(face)(0,0)
assert.equal(later.stats.newCells,1)
