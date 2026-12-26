import {execFileSync} from 'node:child_process'
import {fileURLToPath} from 'node:url'
import {writeFileSync} from 'node:fs'
import {exportHTML} from './standalone.mjs'
import assert from 'node:assert/strict'
import {mkdtempSync,rmSync} from 'node:fs'
import {join} from 'node:path'
import {tmpdir} from 'node:os'
import {shrineWorld,createWorld,openWorld,manifestHarbour,bindRecipe,previewRecipe} from './index.mjs'
import {checkpoint} from './host.mjs'
import {importWorld} from './restore.mjs'
import {createProjection} from './render/frame.mjs'
import {portableDigest} from './recipes.mjs'

const root=mkdtempSync(join(tmpdir(),'shrine-'))
try{
  const seed=shrineWorld(),save=join(root,'quay')
  assert.ok(!seed.recipes&&!JSON.stringify(seed).includes('blocks'))
  const w=createWorld(save,seed)
  assert.equal(seed.recipes,undefined)
  const pin=w.constitution.recipes.Quay
  assert.deepEqual(pin.manifest,manifestHarbour(seed).manifest)
  assert.equal(pin.digest,await portableDigest(pin.manifest))
  assert.deepEqual(w.current.context.recipe.blocks,pin.manifest.blocks)
  assert.equal(w.current.tick,0)
  assert.ok(createProjection()(w.current).packet.faces.length)
  assert.deepEqual(openWorld(save).current,w.current)
  const free=shrineWorld()
  free.laws=free.laws.filter(l=>l.at!=='Tower')
  const station=row=>row.manifest.blocks.find(b=>b.tone==='wall').size[2]
  assert.ok(station(manifestHarbour(free))<station(pin))
  writeFileSync(join(root,'shrine.html'),exportHTML(save))
  execFileSync(process.execPath,['--experimental-vm-modules','--experimental-webstorage',
    '--localstorage-file='+join(root,'storage'),fileURLToPath(new URL('./browser/standalone.test.mjs',import.meta.url)),
    root,'shrine'],{stdio:'inherit'})
  const walk=to=>({op:'walk',to})
  assert.throws(()=>w.act(walk('Tower')),/Requires signals/)
  w.act({op:'learn',from:'Ren',skill:'signals'})
  w.act(walk('Tower'))
  w.act(walk('Quay'))
  const edit=w.constitution
  edit.shrine.cargo='unloading'
  w.edit(edit)
  assert.equal(w.current.tick,3)
  assert.equal(w.current.context.space.paths[0].previous,2)
  assert.throws(()=>w.act(walk('Tower')),/Blocked/)
  w.act({op:'move',x:0,y:-1})
  w.act({op:'reach',block:4})
  w.act({op:'slide',block:4,direction:'east'})
  assert.equal(openWorld(save).current.context.recipe.blocks[3].at[0],.85)
  const data=checkpoint(save)
  const resumed=importWorld(join(root,'resume'),data)
  assert.deepEqual(resumed.current,w.current)
  resumed.act(walk('Tower'))
  const forged=structuredClone(data)
  const bad=forged.definition.recipes.Quay
  bad.manifest.blocks.pop()
  bad.digest=await portableDigest(bad.manifest)
  assert.throws(()=>importWorld(join(root,'bad'),forged),/Shrine snapshot/)
  for(const water of ['inlet','channel'])for(const material of ['stone','cedar']){
    const d=shrineWorld()
    Object.assign(d.shrine,{water,material})
    for(let i=0;i<8;i++)d.inhabitants['Crew'+i]={at:i%2?'Tower':'Quay',has:[]}
    const v=createWorld(join(root,water+material),d)
    const blocks=v.current.context.recipe.blocks
    assert.ok(blocks[0].size[0]>pin.manifest.blocks[0].size[0])
    assert.equal(blocks[1].size[1],water==='inlet'?5:9)
    v.act({op:'learn',from:'Ren',skill:'signals'})
    v.act(walk('Tower'))
  }
  const old=w.constitution
  for(const patch of [{at:'Desk'},{water:'lake'},{blocks:[]},{to:'Quay'}]){
    assert.throws(()=>w.edit({...seed,shrine:{...seed.shrine,...patch}}),/Shrine/)
    assert.deepEqual(w.constitution,old)
  }
  const row={ref:'local:Quay',manifest:pin.manifest}
  bindRecipe(w,'Quay',row,previewRecipe(w.constitution,'Quay',row).pin.digest)
  assert.equal(w.constitution.shrine,undefined)
  assert.equal(w.constitution.recipes.Quay.ref,row.ref)
  console.log('PASS Shrine creation, varied shores, route, cargo, persistence, rejection and explicit handoff')
}finally{rmSync(root,{recursive:true,force:true})}
