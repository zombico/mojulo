import assert from 'node:assert/strict'
import {mkdtempSync,rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {createWorld,openWorld,harbourWorld,bindRecipe,previewRecipe} from './index.mjs'
import {checkpoint} from './host.mjs'
import {importWorld} from './restore.mjs'
import starter from './harbour-recipe.json' with {type:'json'}
import detailed from './detailed-harbour.json' with {type:'json'}

const root=mkdtempSync(join(tmpdir(),'handling-'))
const save=join(root,'quay')
const row={ref:'sunset',manifest:structuredClone(detailed)}
const accept=w=>bindRecipe(w,'Quay',row,previewRecipe(w.constitution,'Quay',row).pin.digest)
const learn={op:'learn',skill:'signals',from:'Ren'}
const walk=to=>({op:'walk',to})
const approach={op:'move',x:0,y:-1}
const reach={op:'reach',block:8}
const east={op:'slide',block:8,direction:'east'}
const space=w=>w.current.context.space
try{
  // A phase 19 snapshot has no explicit movable flag.
  delete row.manifest.blocks[7].movable
  const w=createWorld(save,harbourWorld())
  accept(w)
  for(const action of [learn,walk('Tower'),walk('Quay')])w.act(action)
  row.manifest.blocks[7].at=[0,0,0]
  accept(w)
  const original=checkpoint(save)
  assert.equal(space(w).paths[0].previous,2)
  assert.throws(()=>w.act(reach),/Out of reach/)
  assert.throws(()=>w.act({...reach,block:4}),/movable/)
  assert.throws(()=>w.act(east),/Reach/)
  assert.deepEqual(checkpoint(save),original)
  w.act(approach)
  const before=(await w.render()).svg
  w.act(reach)
  const grip=checkpoint(save)
  assert.equal(space(w).holding,'Crate')
  assert.throws(()=>w.act({...east,direction:'south'}),/Stand clear/)
  assert.throws(()=>w.act({...east,direction:'north'}),/Out of reach/)
  assert.throws(()=>w.act({...east,direction:'toString'}),/Reach/)
  assert.deepEqual(checkpoint(save),grip)
  const release=importWorld(join(root,'release'),grip)
  release.act({op:'move',x:0,y:-2})
  assert.throws(()=>release.act(east),/Reach/)
  const resumed=openWorld(save)
  resumed.act(east)
  assert.throws(()=>w.act(east),/Stale/)
  assert.notEqual((await resumed.render()).svg,before)
  const after=checkpoint(save)
  assert.deepEqual(after.definition,original.definition)
  assert.equal(after.authorRevision,original.authorRevision)
  assert.equal(after.tick,original.tick+3)
  assert.deepEqual(after.motion.history.slice(0,2),original.motion.history)
  assert.equal(space(resumed).paths[0].blocked,null)
  assert.equal(space(resumed).holding,null)
  const bad=structuredClone(after)
  bad.motion.handling[1].direction='south'
  assert.throws(()=>importWorld(join(root,'bad'),bad),/spatial/)
  const back=importWorld(join(root,'returned'),after)
  back.act(walk('Tower'))
  back.act(walk('Quay'))
  assert.deepEqual(back.current.context.recipe.blocks[7].at,[.85,0,0])
  assert.equal(space(back).paths[0].blocked,null)
  row.manifest.blocks[7].at=[-2.5,-2,0]
  accept(back)
  assert.deepEqual(back.current.context.recipe.blocks[7].at,[-2.5,-2,0])

  const simple=createWorld(join(root,'starter'),harbourWorld())
  const originalRecipe=row.manifest
  row.manifest=structuredClone(starter)
  row.manifest.blocks[7].at=[0,0,0]
  accept(simple)
  for(const c of [approach,reach,east])simple.act(c)
  assert.equal(space(simple).paths[0].blocked,null)
  row.manifest=originalRecipe
  const def=harbourWorld()
  def.embodiment={bodies:{None:{scale:1,hands:0},One:{scale:1,hands:1}},
    initial:{Iva:'None',Ren:'One',Bea:'One'},controls:[]}
  const lab=createWorld(join(root,'body'),def)
  row.manifest.blocks[7].at=[0,0,0]
  row.manifest.blocks.push({at:[.79,0,0],size:[.02,1,1],tone:'wall',turn:12})
  accept(lab)
  lab.act(approach)
  assert.throws(()=>lab.act(reach),/hand/)
  lab.act({op:'fit',who:'Iva',body:'One'})
  lab.act(reach)
  assert.throws(()=>lab.act(east),/Blocked/)
  lab.act({...east,direction:'west'})
  assert.throws(()=>lab.act(walk('Tower')),/signals/)
  row.manifest.blocks[7].movable=false
  accept(lab)
  assert.throws(()=>lab.act(reach),/movable/)
  const drop=createWorld(join(root,'drop'),harbourWorld())
  row.manifest={kind:'greybox',blocks:[
    {at:[0,-1,-.3],size:[1.4,4,.3],tone:'floor'},
    {at:[0,0,0],size:[1,1,1],tone:'prop',movable:true}]}
  accept(drop)
  drop.act({op:'reach',block:2})
  assert.throws(()=>drop.act({...east,block:2}),/deck/)
  assert.equal(openWorld(join(root,'drop')).current.context.space.holding,'prop block 2')
  console.log('PASS legacy crate, approach, grip, body, collision, slide, pin isolation, return and law')
}finally{rmSync(root,{recursive:true,force:true})}
