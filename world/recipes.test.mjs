import assert from 'node:assert/strict'
import {mkdtempSync,rmSync,existsSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {previewRecipe,bindRecipe,createWorld,openWorld,harbourWorld} from './index.mjs'
import {checkpoint} from './host.mjs'
import {importWorld} from './restore.mjs'
import {verifyPortable} from './recipes.mjs'
import harbour from './harbour-recipe.json' with {type:'json'}

const root=mkdtempSync(join(tmpdir(),'harbour-pin-'))
try{
  const path=join(root,'harbour')
  const d=harbourWorld()
  d.inquiries={Flow:{at:'Desk',read:'water'}}
  const w=createWorld(path,d)
  const row={ref:'watch',manifest:{...harbour,extra:{future:[1,'⚓']}}}
  const preview=()=>previewRecipe(w.constitution,'Quay',row)
  assert.throws(()=>previewRecipe(d,'Missing',row),/region/)
  assert.throws(()=>previewRecipe(d,'Quay',null),/Missing/)
  assert.throws(()=>previewRecipe(d,'Quay',{...row,manifest:{...harbour,blocks:[{}]}}),/greybox/)
  assert.throws(()=>previewRecipe(d,'Quay',{...row,manifest:{x:'a'.repeat(33000)}}),/KiB/)
  const first=preview()
  assert.equal(first.status,'unbound')
  assert.equal(previewRecipe(d,'Quay',{...row,manifest:Object.fromEntries(Object.entries(row.manifest).reverse())}).pin.digest,first.pin.digest)
  const accept=digest=>bindRecipe(w,'Quay',row,digest)
  accept(first.pin.digest)
  accept(first.pin.digest)
  assert.equal(w.revision,1)
  assert.equal(preview().status,'current')
  const picture=async world=>(await world.render()).svg.match(/base64,([^"]+)/)[1]
  const original=await picture(w)
  for(const action of [{op:'learn',from:'Ren',skill:'signals'},{op:'walk',to:'Tower'},
    {op:'learn',from:'Bea',skill:'dispatch'},{op:'walk',to:'Desk'},
    {op:'observe',who:'Iva',question:'Flow'},{op:'river',cmd:{op:'turn',to:'W',rev:0}},
    {op:'walk',to:'Tower'},{op:'walk',to:'Quay'}])w.act(action)
  const before=checkpoint(path)
  assert.ok(before.memory.length)
  const stale=openWorld(path)
  row.manifest.blocks.find(b=>b.id==='lamp').at[0]=-1
  const edited=JSON.stringify(row)
  assert.equal(preview().status,'changed')
  assert.throws(()=>accept(first.pin.digest),/Stale recipe/)
  assert.deepEqual(checkpoint(path),before)
  const next=preview().pin
  accept(next.digest)
  assert.throws(()=>bindRecipe(stale,'Quay',row,next.digest),/Stale/)
  const resumed=openWorld(path),after=checkpoint(path)
  assert.deepEqual(after,{...before,authorRevision:2,definition:{...before.definition,recipes:{Quay:next}}})
  assert.equal(after.who,'Iva')
  assert.equal(after.at,'Quay')
  assert.equal(JSON.stringify(row),edited)
  assert.notEqual(await picture(resumed),original)
  const prior=importWorld(join(root,'prior'),before)
  assert.deepEqual(prior.constitution.recipes.Quay,first.pin)
  assert.equal(await picture(prior),original)
  await verifyPortable(after.definition)
  const broken=structuredClone(after)
  broken.definition.recipes.Quay.manifest.extra.future.pop()
  await assert.rejects(verifyPortable(broken.definition),/digest mismatch/)
  assert.throws(()=>importWorld(join(root,'bad'),broken),/digest mismatch/)
  assert.equal(existsSync(join(root,'bad')),false)
  assert.throws(()=>resumed.edit(broken.definition),/digest mismatch/)
  assert.deepEqual(checkpoint(path),after)
  console.log('PASS pinned Quay, lamp relocation, old pixels, turn, evidence, skills and RIVER history')
}finally{rmSync(root,{recursive:true,force:true})}
