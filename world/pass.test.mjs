import assert from 'node:assert/strict'
import {mkdtempSync,rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {execFileSync} from 'node:child_process'
import {templateWorld,manifestShrine,createWorld,openWorld,previewRecipe,bindRecipe} from './index.mjs'
import {inspectPass,createMaterials,retainedCPU,cpuFrame,packFrame,createProjection,explainViews,validateFrame} from './render/frame.mjs'
import {layoutFor} from './render/resident-merit.mjs'
import {validateRecipes} from './recipes.mjs'
import {documentHTML} from '../control/app/prime-world/ui.mjs'
import {shrineEditor} from '../control/lib/world/shrine-editor.mjs'
const root=mkdtempSync(join(tmpdir(),'ember-'))
try{
  assert.match(documentHTML,/Ember Pass/)
  const fields={},el=id=>fields[id]??={}
  const sync=shrineEditor(el)
  for(const span of ['short','high'])for(const season of ['snow','autumn'])
    for(const offering of ['none','side','crossing']){
      const d=templateWorld('pass')
      Object.assign(d.shrine,{span,season,offering})
      const recipe=manifestShrine(d)
      const {pin}=previewRecipe(d,'Pass',recipe)
      validateRecipes({...d,recipes:{Pass:pin}})
      assert.deepEqual(manifestShrine(structuredClone(d)),recipe)
      const w=createWorld(join(root,span+season+offering),d)
      assert.equal(!!w.current.context.space.paths[0].blocked,offering==='crossing')
    }
  const studio=input=>{
    const data=JSON.parse(execFileSync(process.execPath,['world/studio.mjs',root],{
      input:JSON.stringify({ref:'ember',...input}),maxBuffer:8388608}))
    assert.ok(!data.error,data.error)
    return data
  }
  const garden=templateWorld('willow')
  for(const bad of [{seed:-1},{season:'fall'},{density:'max'},{surfaces:{'#003344':'bogus'}}]){
    const invalid=structuredClone(garden)
    Object.assign(invalid.environments.Garden,bad)
    assert.throws(()=>createWorld(join(root,'invalid'+Object.keys(bad)[0]),invalid),/environment/)
  }
  const tea=createWorld(join(root,'garden'),garden)
  const draw=createProjection(),spring=validateFrame(draw(tea.current))
  assert.deepEqual(validateFrame(draw(tea.current)).faces,spring.faces)
  assert.ok(spring.faces.length>3000&&spring.faces.length<=4096)
  assert.equal(new Set(spring.faces.map(f=>f.address)).size,spring.faces.length)
  assert.ok(layoutFor(spring.faces).total<4194304)
  tea.act({op:'learn',skill:'greeting',from:'Ren'})
  tea.act({op:'walk',to:'Teahouse'})
  tea.act({op:'walk',to:'Garden'})
  const revision=tea.constitution
  revision.environments.Garden.season='autumn'
  tea.edit(revision)
  const returned=openWorld(join(root,'garden'))
  assert.ok(returned.current.context.skills.includes('greeting'))
  const fall=validateFrame(draw(returned.current))
  assert.deepEqual(fall.slots,spring.slots)
  assert.ok(fall.faces.some((f,i)=>f.fill!==spring.faces[i]?.fill))
  const other=templateWorld('reciprocal')
  const paint=other.recipes.Quay.manifest.blocks.find(b=>b.paint).paint.toLowerCase()
  other.environments={Quay:{...garden.environments.Garden,surfaces:{[paint]:'water'}}}
  const quay=createWorld(join(root,'quay'),other)
  assert.ok(validateFrame(createProjection()(quay.current)).faces.some(f=>f.ember===10))
  const start=studio({op:'create',template:'pass'})
  const eyes=studio({op:'eyes',tick:0,revision:start.revision})
  assert.equal(eyes.parts[3],'pass-v1/offering')
  const dir=join(root,'ember'),w=openWorld(dir),project=createProjection()
  const packet=(angle=0)=>validateFrame(project(w.current,{angle}))
  const initial=packet()
  assert.ok(layoutFor(initial.faces).total<4194304)
  assert.ok(initial.faces.length>3000&&initial.faces.length<=4096)
  assert.equal(new Set(initial.faces.map(f=>f.address)).size,initial.faces.length)
  const materials=createMaterials(new Uint8Array(512*512*4).fill(128))
  assert.equal(inspectPass(initial,initial,materials).views,0)
  const cpu=retainedCPU(),first=project(w.current)
  const full=cpu.draw(first,materials)
  assert.equal(cpu.draw(first,materials).changes.redraw,0)
  const limited=retainedCPU()
  let trial=limited.draw(first,materials,{gas:512})
  for(let i=0;i<30&&trial.merit.deferred;i++)trial=limited.draw(first,materials,{gas:512})
  assert.equal(trial.merit.deferred,0)
  assert.ok(Buffer.from(full.rgb).equals(trial.rgb))
  assert.equal(explainViews(initial,initial).decision,'unchanged')
  assert.equal(explainViews(initial,packet(24)).decision,'viewpoint')
  w.act({op:'learn',skill:'signal',from:'Ren'})
  assert.throws(()=>w.act({op:'reach',block:4}),/reach/)
  for(const y of [-1,0])w.act({op:'move',x:0,y})
  const close=packet()
  w.act({op:'reach',block:4})
  const held=project(w.current,{pitch:-28})
  cpu.draw(held,materials)
  w.act({op:'slide',block:4,direction:'east'})
  const shifted=project(w.current,{pitch:-28})
  assert.ok(packFrame(shifted).vertices.every(Number.isFinite))
  const repaired=cpu.draw(shifted,materials)
  assert.ok(repaired.changes.reuse>0&&repaired.changes.redraw>0)
  assert.ok(Buffer.from(repaired.rgb).equals(cpuFrame(shifted,materials).rgb))
  const observation=inspectPass(held.packet,shifted.packet,materials)
  assert.equal(observation.decision,'structure')
  assert.ok(observation.checks.every(c=>c.winner==='structure'))
  assert.equal(observation.views,8)
  assert.ok(observation.best.floor>=observation.runner.floor&&observation.best.floor<=observation.best.least)
  assert.equal(w.current.context.space.paths[0].blocked,null)
  const moved=packet()
  assert.equal(explainViews(close,moved).decision,'structure')
  const progress=w.current.tick
  w.act({op:'walk',to:'Sanctuary'})
  assert.equal(w.current.at,'Sanctuary')
  w.act({op:'walk',to:'Pass'})
  const before=packet()
  const seed=w.constitution
  delete seed.recipes
  el('draft').value=JSON.stringify(seed)
  sync()
  el('shore-season').value='autumn'
  el('shore-season').onchange()
  w.edit(JSON.parse(el('draft').value))
  const saved=openWorld(dir)
  assert.ok(saved.current.tick>=progress)
  assert.ok(saved.current.context.skills.includes('signal'))
  assert.ok(saved.current.context.space.paths[0].blocked)
  assert.equal(saved.constitution.shrine.season,'autumn')
  const autumn=packet()
  const recolour=structuredClone(initial)
  recolour.bg='#000000'
  for(const face of recolour.faces)if(face.ember===9)face.fill=recolour.bg
  assert.equal(explainViews(initial,recolour).decision,'colour')
  const row={ref:'local:Pass',manifest:saved.constitution.recipes.Pass.manifest}
  row.manifest.blocks[3].at[0]=-.85
  const {pin}=previewRecipe(saved.constitution,'Pass',row)
  bindRecipe(saved,'Pass',row,pin.digest)
  assert.equal(saved.current.context.space.paths[0].blocked,null)
  assert.equal(saved.constitution.shrine,undefined)
  console.log(JSON.stringify({blocks:eyes.parts.length,faces:initial.faces.length,
    slide:explainViews(close,moved),seasonAndReset:explainViews(before,autumn),progress}))
}finally{rmSync(root,{recursive:true,force:true})}
