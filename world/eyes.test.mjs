import assert from 'node:assert/strict'
import {mkdtempSync,rmSync} from 'node:fs'
import {join} from 'node:path'
import {tmpdir} from 'node:os'
import {createWorld,openWorld,harbourWorld,bindRecipe,previewRecipe} from './index.mjs'
import {assembleGreyboxScene} from '../control/lib/graph/level/greybox-scene.js'
import {residentScene,perspective} from './eyes.mjs'
import detailed from './detailed-harbour.json' with {type:'json'}

const dir=mkdtempSync(join(tmpdir(),'eyes-'))
try{
  const def=harbourWorld()
  def.embodiment={bodies:{Tall:{scale:1.1,hands:2},Short:{scale:.9,hands:0}},
    initial:{Iva:'Tall',Ren:'Tall',Bea:'Tall'},controls:[]}
  const w=createWorld(dir,def)
  assert.equal((await w.render()).view.camera,undefined)
  const row={ref:'evening',manifest:structuredClone(detailed)}
  const accept=()=>bindRecipe(w,'Quay',row,previewRecipe(w.constitution,'Quay',row).pin.digest)
  accept()
  const state=w.current
  const {view,svg}=await w.render()
  assert.deepEqual(view.camera.cameraPosition,[0,-2,1.7*1.1*.91])
  const studio=assembleGreyboxScene(detailed)
  const scene=residentScene(detailed.blocks,view.camera,detailed.background)
  assert.deepEqual(scene.faces,studio.faces)
  assert.equal(scene.bg,studio.bg)
  assert.equal(scene.walk,false)
  assert.throws(()=>assembleGreyboxScene({...detailed,background:'<script>'}),/background/)
  assert.throws(()=>assembleGreyboxScene({kind:'greybox',blocks:[{...detailed.blocks[0],paint:123}]}),/paint/)
  assert.equal((await w.render({mode:'map'})).view.camera,undefined)
  assert.notEqual((await w.render({angle:90})).svg,svg)
  assert.notEqual((await w.render({pitch:30})).svg,svg)
  await assert.rejects(async()=>w.render({pitch:90}),/pitch/)
  assert.deepEqual(w.current,state)
  row.manifest.blocks[7].at=[0,0,0]
  row.manifest.blocks[7].id='crate'
  assert.equal((await w.render()).svg,svg)
  accept()
  const moved=await w.render()
  assert.notEqual(moved.svg,svg)
  assert.equal(moved.world.space.paths[0].block,8)
  assert.equal((await openWorld(dir).render()).svg,moved.svg)
  w.act({op:'fit',who:'Iva',body:'Short'})
  const low=await w.render()
  assert.deepEqual(low.view.camera.cameraPosition,[0,-2,1.7*.9*.91])
  assert.notEqual(low.svg,moved.svg)
  w.act({op:'move',x:0,y:-1})
  assert.deepEqual((await openWorld(dir).render()).view.camera.cameraPosition,[0,-1,1.7*.9*.91])

  // Near red wall hides a green marker. A taller eye clears it.
  const wall={at:[0,1,0],size:[2,.2,1.5],paint:'#ff0000'}
  const target={at:[0,3,0],size:[2,.2,3],paint:'#00ff00'}
  function centre(z,blocks){
    const mesh=residentScene(blocks,{cameraPosition:[0,0,z],lookAt:[0,1,z],horizontalFov:90})
    const {rgb,w,h}=perspective(mesh),i=(3*w+1)*h/2+1+3*w/2
    return [...rgb.slice(i,i+3)]
  }
  for(const blocks of [[wall,target],[target,wall]]){
    assert.ok(centre(1.4,blocks)[0]>0)
    assert.ok(centre(1.6,blocks)[1]>0)
  }
  console.log('PASS 3.3 face parity, pinned edits, camera, body, occlusion, movement and reopen')
}finally{rmSync(dir,{recursive:true,force:true})}
