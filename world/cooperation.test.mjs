import assert from 'node:assert/strict'
import {mkdtempSync,rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {createWorld,openWorld,harbourWorld,bindRecipe,previewRecipe} from './index.mjs'
import {checkpoint} from './host.mjs'
import {importWorld} from './restore.mjs'
import detailed from './detailed-harbour.json' with {type:'json'}
import {assembleGreyboxScene} from '../control/lib/graph/level/greybox-scene.js'

const root=mkdtempSync(join(tmpdir(),'effort-'))
const walk=to=>({op:'walk',to}),move={op:'move',x:0,y:-1}
const reach={op:'reach',block:8},slide={op:'slide',block:8,direction:'east'}
const ask={op:'recruit',block:8,who:'Ren'},learn={op:'learn',from:'Ren',skill:'signals'}
const space=w=>w.current.context.space
const crate=w=>w.current.context.recipe.blocks[7]
const path=name=>join(root,name)
function make(name,massKg=80,configure=()=>{}){
  const d=harbourWorld(),manifest=structuredClone(detailed)
  Object.assign(manifest.blocks[7],{at:[0,0,0],massKg})
  configure(d,manifest)
  const row={ref:'cargo',manifest}
  const w=createWorld(path(name),d)
  bindRecipe(w,'Quay',row,previewRecipe(w.constitution,'Quay',row).pin.digest)
  return w
}
const attempt=w=>{for(const c of [move,reach,slide])w.act(c)}
try{
  const w=make('main')
  const manifest=w.constitution.recipes.Quay.manifest
  assert.ok(assembleGreyboxScene(manifest).faces.length)
  assert.throws(()=>assembleGreyboxScene({...manifest,blocks:[{...manifest.blocks[7],massKg:-1}]}),/massKg/)
  w.act(learn)
  w.act(move)
  w.act(reach)
  assert.equal(space(w).effort,undefined)
  assert.throws(()=>w.act(ask),/eligible/)
  const before=(await w.render()).svg
  w.act(slide)
  assert.equal(w.current.tick,4)
  assert.equal(space(w).effort.kind,'strain')
  assert.equal(space(w).effort.solo,50)
  assert.deepEqual(crate(w).at,[0,0,0])
  assert.equal(space(w).paths[0].block,8)
  assert.equal((await w.render()).svg,before)
  assert.throws(()=>w.act(slide),/Too heavy alone/)
  for(const who of ['Iva','Bea','Unknown'])assert.throws(()=>w.act({...ask,who}),/eligible/)
  const again=openWorld(path('main'))
  again.act(ask)
  assert.throws(()=>w.act(ask),/Stale/)
  assert.equal(space(again).effort.total,100)
  assert.equal(space(again).assist.who,'Ren')
  assert.notDeepEqual(space(again).assist.feet,space(again).position)
  assert.notEqual((await again.render()).svg,before)
  assert.throws(()=>again.act({...slide,direction:'west'}))
  const joined=checkpoint(path('main'))
  const team=importWorld(path('team'),joined)
  team.act(slide)
  assert.equal(space(team).paths[0].blocked,null)
  assert.equal(space(team).assist,undefined)
  assert.deepEqual(crate(team).at,[.85,0,0])
  assert.deepEqual(team.constitution,w.constitution)
  const saved=checkpoint(path('team'))
  for(const [n,corrupt] of [
    h=>h.at(-1).effort.partner.feet[0]+=1,
    h=>h.at(-1).effort.partner=null,
    h=>h.at(-2).effort.partner.who='Bea',
    h=>h.at(-3).direction='east',
    h=>delete h.at(-1).effort
  ].entries()){
    const forged=structuredClone(saved)
    corrupt(forged.motion.handling)
    assert.throws(()=>importWorld(path('bad'+n),forged),/spatial/)
  }
  team.act(walk('Tower'))
  team.act(walk('Quay'))
  assert.equal(space(team).effort.who,'Ren')
  assert.equal(space(team).paths[0].blocked,null)

  const light=make('light',50)
  attempt(light)
  assert.equal(space(light).effort.kind,'moved')
  const huge=make('huge',101)
  attempt(huge)
  assert.throws(()=>huge.act(ask),/Too heavy together/)
  const away=make('away',80,d=>{d.inhabitants.Ren.at='Tower'})
  attempt(away)
  assert.throws(()=>away.act(ask),/eligible/)
  const hands=make('hands',80,d=>{
    d.embodiment={bodies:{Full:{scale:1,hands:2},None:{scale:1,hands:0},One:{scale:1,hands:1}},
      initial:{Iva:'Full',Ren:'None',Bea:'Full'},controls:[]}
  })
  attempt(hands)
  assert.throws(()=>hands.act(ask),/hand/)
  hands.act({op:'fit',who:'Ren',body:'One'})
  hands.act(reach)
  assert.throws(()=>hands.act(ask),/Too heavy together/)
  hands.act({op:'fit',who:'Ren',body:'Full'})
  hands.act(reach)
  hands.act(ask)
  hands.act(slide)
  assert.equal(space(hands).paths[0].blocked,null)
  const night=make('night',80,d=>{
    d.time={sun:{phases:['Day','Night'],every:4},moons:{},wake:{Ren:{clock:'Sun',during:['Day']}},duties:{}}
  })
  attempt(night)
  night.act(ask)
  assert.equal(space(night).assist,undefined)
  assert.throws(()=>night.act(slide),/unavailable/)
  assert.deepEqual(crate(night).at,[0,0,0])
  const blocked=make('blocked',80,(_,m)=>{
    for(const x of [-.78,.78])m.blocks.push({tone:'wall',at:[x,-1.2,0],size:[.45,.64,1.3]})
  })
  attempt(blocked)
  assert.throws(()=>blocked.act(ask),/working position/)
  const law=make('law',80,d=>d.laws.push({at:'Quay',on:'recruit',requires:'signals'}))
  attempt(law)
  assert.throws(()=>law.act(ask),/Requires signals/)
  law.act(learn)
  assert.throws(()=>law.act(ask),/eligible/)
  law.act(reach)
  law.act(ask)
  law.act(slide)
  assert.equal(space(law).paths[0].blocked,null)
  console.log('PASS effort, recruitment, body changes, sleep, laws, replay, stale commands and team crossing')
}finally{rmSync(root,{recursive:true,force:true})}
