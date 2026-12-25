import assert from 'node:assert/strict'
import {mkdtempSync,rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {createWorld,openWorld,harbourWorld,bindRecipe,previewRecipe} from './index.mjs'
import {checkpoint} from './host.mjs'
import {importWorld} from './restore.mjs'
import harbour from './harbour-recipe.json' with {type:'json'}

const root=mkdtempSync(join(tmpdir(),'spatial-'))
const save=join(root,'quay')
const walk=to=>({op:'walk',to})
const move=(x,y)=>({op:'move',x,y})
const learn={op:'learn',from:'Ren',skill:'signals'}
const apply=(w,manifest)=>{
  const row={ref:'local',manifest}
  return bindRecipe(w,'Quay',row,previewRecipe(w.constitution,'Quay',row).pin.digest)
}
const path=w=>w.current.context.space.paths[0]
try{
  const w=createWorld(save,harbourWorld())
  assert.throws(()=>w.act(move(0,0)),/floor/)
  apply(w,harbour)
  assert.throws(()=>w.act(walk('Tower')),/Requires signals/)
  w.act(learn)
  w.act(walk('Tower'))
  w.act(walk('Quay'))
  const before=checkpoint(save)
  const revised=structuredClone(harbour)
  revised.blocks[7].at=[0,0,0]
  apply(w,revised)
  const after=checkpoint(save)
  assert.deepEqual(after,{...before,definition:after.definition,authorRevision:2})
  assert.equal(path(w).previous,2)
  assert.equal(path(w).block,8)
  assert.ok(path(w).stop[1]<-.8)
  assert.match((await w.render()).world.exits[0].blocked,/Crate/)
  for(const action of [walk('Tower'),move(0,1.4),move(0,0)]){
    assert.throws(()=>w.act(action),/Crate/)
    assert.deepEqual(checkpoint(save),after)
  }
  const past=importWorld(join(root,'before'),before)
  assert.equal(past.act(walk('Tower')).at,'Tower')
  apply(past,revised)
  assert.throws(()=>past.act(walk('Quay')),/Crate/)
  apply(past,harbour)
  assert.equal(past.act(walk('Quay')).at,'Quay')
  const stale=openWorld(save)
  w.act(move(0,-1))
  assert.throws(()=>stale.act(move(1,-2)),/Stale/)
  const resumed=openWorld(save)
  assert.deepEqual(resumed.current.context.space.position,[0,-1,0])
  assert.ok(resumed.current.context.space.objects.find(o=>o.label==='Crate').reachable)
  const held=checkpoint(save)
  const overlap=structuredClone(revised)
  overlap.blocks[7].at=[0,-1,0]
  assert.throws(()=>apply(resumed,overlap),/clear floor/)
  assert.deepEqual(checkpoint(save),held)
  for(const motion of [{...held.motion,position:[0,1,0]},{history:held.motion.history},{history:[null]}])
    assert.throws(()=>importWorld(join(root,'bad'),{...held,motion}),/spatial/)
  for(const action of [move(1,-1),move(1,0),move(1,1),walk('Tower')])resumed.act(action)
  assert.equal(resumed.current.at,'Tower')
  assert.equal(resumed.current.tick,8)

  const lab=createWorld(join(root,'lab'),harbourWorld())
  const deck={at:[0,0,-1],size:[8,8,1],tone:'floor'}
  const wall={at:[0,1,0],size:[4,.01,2],tone:'wall',turn:30}
  const prop={at:[0,2.5,0],size:[.2,.2,1],tone:'prop'}
  const test=(...blocks)=>apply(lab,{kind:'greybox',blocks})
  test(deck,wall,prop)
  const d=lab.constitution
  d.recipes.Quay.layout={origin:[0,-2,0],gates:{Tower:[0,3,0]}}
  lab.edit(d)
  lab.act(learn)
  assert.equal(path(lab).block,2)
  assert.equal(lab.current.context.space.objects[1].visible,false)
  assert.throws(()=>lab.act(move(0,3)),/block 2/)
  test(deck,{...wall,at:[0,1,1.75]},prop)
  assert.ok(lab.current.context.space.objects[1].visible)
  assert.equal(path(lab).block,3)
  test(deck,{...wall,at:[0,1,1.75]})
  assert.equal(path(lab).blocked,null)
  test({...deck,at:[0,-2,-1],size:[8,3.99,1]},{...deck,at:[0,2,-1],size:[8,4,1]})
  assert.match(path(lab).blocked,/Gap/)
  assert.throws(()=>lab.act(move(0,3)),/Gap/)
  test(deck,{...prop,at:[.39,1,0]})
  assert.equal(path(lab).block,2)
  test(deck,{...prop,at:[.41,1,0]})
  assert.equal(path(lab).blocked,null)
  assert.throws(()=>lab.act(move('0',1)),/finite/)
  assert.throws(()=>lab.act(move(0,NaN)),/finite/)
  const small=harbourWorld()
  small.embodiment={bodies:{Tall:{scale:1.1,hands:2},Short:{scale:.9,hands:0}},
    initial:{Iva:'Tall',Ren:'Tall',Bea:'Tall'},controls:[]}
  const person=createWorld(join(root,'scale'),small)
  apply(person,{kind:'greybox',blocks:[deck,{...wall,at:[0,1,1.7],turn:0}]})
  person.act(learn)
  assert.equal(path(person).block,2)
  person.act({op:'fit',who:'Iva',body:'Short'})
  assert.equal(path(person).blocked,null)
  assert.equal(person.act(walk('Tower')).at,'Tower')
  console.log('PASS crossings, edits, reverse entry, detour, persistence, support, sweep, sight and reach')
}finally{rmSync(root,{recursive:true,force:true})}
