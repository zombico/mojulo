import assert from 'node:assert/strict'
import {mkdtempSync,rmSync,readFileSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {createWorld,openWorld,shrineWorld,harbourWorld,previewRecipe,bindRecipe} from '../index.mjs'
import {checkpoint} from '../host.mjs'
import {importWorld} from '../restore.mjs'
import detailed from '../detailed-harbour.json' with {type:'json'}
import {createMaterials,createProjection,cpuFrame,retainedCPU} from './frame.mjs'

const root=mkdtempSync(join(tmpdir(),'prime-retention-'))
const materials=createMaterials(process.argv[2]?readFileSync(process.argv[2]):new Uint8Array(512*512*4))
const cpu=retainedCPU(),project=createProjection(),lens={angle:0,pitch:-24}
const addresses=(f,role)=>f.packet.faces.filter(x=>x.part==='harbour-v1/'+role).map(x=>x.address)
function check(frame,why){
  const result=cpu.draw(frame,materials)
  assert.ok(Buffer.from(result.rgb).equals(cpuFrame(frame,materials).rgb),'cold mismatch '+why)
  if(why)assert.equal(result.changes.reason,why)
  assert.equal(result.changes.redraw+result.changes.reuse,744000)
  result.rgb.fill(0) // returned bytes cannot poison the cache
  return result.changes
}
try{
  const seed=shrineWorld()
  seed.shrine.cargo='unloading'
  const dir=join(root,'quay'),w=createWorld(dir,seed)
  w.act({op:'move',x:0,y:-1})
  w.act({op:'reach',block:4})
  const held=project(w.current,lens)
  const cargo=addresses(held,'cargo')
  assert.equal(new Set(cargo).size,5)
  check(held,'cold')
  w.act({op:'slide',block:4,direction:'east'})
  const data=checkpoint(dir),slide=project(w.current,lens)
  assert.deepEqual(addresses(slide,'cargo'),cargo)
  assert.deepEqual(slide.ran,['shape','frame'])
  assert.deepEqual(slide.changes.parts,[{part:'harbour-v1/cargo',reasons:['pose'],
    slide:{block:4,tick:3,direction:'east',actor:'Iva',helper:null}}])
  assert.deepEqual(slide.packet,createProjection()(w.current,lens).packet)
  assert.equal(slide.illumination.tested,402)
  assert.equal(slide.illumination.reused,13266)
  assert.equal(slide.illumination.lightSolves,0)
  const change=check(slide,'surfaces')
  assert.deepEqual(change,slide.changes)
  assert.equal(change.redraw,328785)
  const same=project(openWorld(dir).current,lens)
  assert.deepEqual(same.packet,slide.packet)
  assert.equal(check(same,'unchanged').redraw,0)
  assert.deepEqual(project(importWorld(join(root,'copy'),data).current,lens).packet,same.packet)
  assert.deepEqual(checkpoint(dir),data)
  // Skipped production frames do not describe what the display last saw.
  project(w.current,{...lens,angle:30})
  check(project(w.current,lens),'unchanged')
  check(project(w.current,{...lens,angle:30}),'camera')
  check(project(w.current,lens),'camera')
  check(project(w.current,{...lens,sun:'#d36723'}))
  check(slide)
  materials.field.fill(27)
  check(slide,'materials')
  materials.rill.pour(.4)
  check(slide,'materials')
  const bg=structuredClone(slide)
  bg.packet.bg='#101010'
  check(bg,'background')
  check({...bg,scope:'other'},'scope')
  cpu.invalidate('lost')
  check(slide,'lost')
  const other=structuredClone(slide)
  other.packet.faces.reverse()
  check(other,'topology')
  // Removing a box shifts array indices. Semantic station identity survives.
  seed.shrine.cargo='clear'
  seed.shrine.material='stone'
  w.edit(seed)
  const rebuilt=project(w.current,lens)
  assert.deepEqual(addresses(rebuilt,'station'),addresses(held,'station'))
  assert.equal(addresses(rebuilt,'cargo').length,0)
  assert.ok(rebuilt.changes.parts.some(x=>x.part==='harbour-v1/cargo'&&x.reasons.includes('removed')))
  check(rebuilt,'topology')
  // A failed solo effort must not move cargo. A helper enters and leaves.
  const crew=createWorld(join(root,'crew'),harbourWorld())
  const row={ref:'heavy',manifest:structuredClone(detailed)}
  Object.assign(row.manifest.blocks[7],{at:[0,0,0],massKg:80})
  bindRecipe(crew,'Quay',row,previewRecipe(crew.constitution,'Quay',row).pin.digest)
  crew.act({op:'move',x:0,y:-1})
  crew.act({op:'reach',block:8})
  const push={op:'slide',block:8,direction:'east'}
  cpu.invalidate('scope')
  check(project(crew.current,lens),'scope')
  crew.act(push)
  check(project(crew.current,lens),'unchanged')
  crew.act({op:'recruit',who:'Ren',block:8})
  const joined=project(crew.current,lens)
  assert.ok(joined.packet.faces.some(f=>f.part.startsWith('helper/Ren/')))
  check(joined,'topology')
  crew.act(push)
  const moved=check(project(crew.current,lens),'topology')
  assert.equal(moved.parts.find(p=>p.slide).slide.helper,'Ren')
  console.log('PASS same crate, slide, skipped frames, lens, light, materials, scope, loss, edits and cooperation',change.redraw,change.reuse)
}finally{rmSync(root,{recursive:true,force:true})}
