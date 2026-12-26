import assert from 'node:assert/strict'
import {mkdtempSync,rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {createWorld,openWorld,reciprocalWorld,harbourWorld,previewRecipe,constitute} from './index.mjs'
import {checkpoint} from './host.mjs'
import {importWorld} from './restore.mjs'
import harbour from './harbour-recipe.json' with {type:'json'}

const root=mkdtempSync(join(tmpdir(),'agency-'))
const dir=name=>join(root,name)
const move={op:'move',x:0,y:-1},reach={op:'reach',block:8}
const slide={op:'slide',block:8,direction:'east'},ask={op:'recruit',block:8,who:'Ren'}
const space=w=>w.current.context.space
const answer=w=>space(w).reply
const cycle=every=>({sun:{phases:['Dawn','Day'],every},moons:{},wake:{Bea:{clock:'Sun',during:['Day']}},duties:{Watch:['Bea','Ren']}})
function make(name,{stock=3,gas=6,trust=0,time,donor='Iva'}={}){
  const d=harbourWorld(),manifest=structuredClone(harbour)
  Object.assign(manifest.blocks[7],{massKg:80,at:[0,0,0]})
  d.recipes={Quay:previewRecipe(d,'Quay',{ref:'dock',manifest}).pin}
  d.agency={Ren:{gas,reserve:1,trust:{Iva:trust}}}
  if(time)d.time=time
  d.capabilities.push('draw')
  d.inhabitants[donor].has.push('draw')
  d.inhabitants[donor].at='Quay'
  d.cosmos={at:'Quay',households:{[donor]:{need:'Bread',start:3,capacity:3},Ren:{need:'Water',start:stock,capacity:3}},
    trades:{DrawWater:{skill:'draw',makes:'Water',when:null}}}
  const w=createWorld(dir(name),d)
  for(const a of [move,reach,slide])w.act(a)
  return w
}
try{
  const starter=createWorld(dir('starter'),reciprocalWorld())
  for(const action of [{op:'learn',from:'Ren',skill:'signals'},move,reach,slide,ask,ask,
    {op:'spin',limit:1},reach,ask,slide,{op:'walk',to:'Tower'},{op:'walk',to:'Quay'}])starter.act(action)
  assert.deepEqual(space(starter).replies.map(r=>r.decision),['duty','need','accept'])
  assert.equal(space(starter).paths[0].blocked,null)
  for(const [name,config,outcome] of [
    ['ready',{},'accept'],['low',{gas:2,trust:3},'gas'],['exact',{gas:3},'accept'],
    ['empty',{stock:0,trust:3},'need'],['scarce',{stock:1},'need'],
    ['friend',{stock:1,trust:1},'accept'],['wary',{trust:-1},'relationship'],
    ['watch',{time:cycle(4),trust:3},'duty']
  ]){
    const w=make(name,config)
    const before=checkpoint(dir(name))
    assert.throws(()=>w.act({...ask,accepted:true}))
    assert.deepEqual(checkpoint(dir(name)),before)
    w.act(ask)
    assert.equal(answer(w).decision,outcome,name)
    assert.equal(w.current.tick,4)
    assert.equal(!!space(w).assist,outcome==='accept')
    if(outcome!=='accept'){
      assert.throws(()=>w.act(slide),/Too heavy alone/)
      assert.equal(answer(w).remaining,config.gas??6)
      assert.equal(space(w).paths[0].block,8)
    }
  }
  const duty=openWorld(dir('watch'))
  duty.act(ask)
  assert.equal(answer(duty).decision,'accept')
  const interruption=make('interruption',{time:{...cycle(4),wake:{Bea:{clock:'Sun',during:['Dawn']}}}})
  interruption.act(ask)
  assert.equal(answer(interruption).accepted,true)
  assert.equal(space(interruption).assist,undefined)
  assert.throws(()=>interruption.act(slide),/on duty/)
  const tide=cycle(4)
  tide.sun.phases.push('Dusk')
  tide.wake.Bea.during.push('Dusk')
  const water=make('water',{stock:0,time:tide,gas:4})
  water.act(ask)
  water.act(ask)
  assert.deepEqual(space(water).replies.map(r=>r.decision),['duty','need'])
  const fork=openWorld(dir('water'))
  water.act({op:'spin',limit:1})
  assert.throws(()=>fork.act(ask),/Stale/)
  water.act(reach)
  water.act(ask)
  const joined=checkpoint(dir('water'))
  const resumed=importWorld(dir('resume'),joined)
  assert.equal(answer(resumed).received,1)
  assert.equal(answer(resumed).stock,1)
  assert.equal(answer(resumed).remaining,3)
  resumed.act(slide)
  assert.equal(space(resumed).paths[0].blocked,null)
  assert.equal(answer(resumed).remaining,2)
  const result=checkpoint(dir('resume'))
  for(const [i,change] of [
    r=>r.received=0,r=>r.budget=9,r=>r.decision='need',r=>r.stock=3,r=>r.who='Bea'
  ].entries()){
    const wrong=structuredClone(result)
    change(wrong.motion.handling.findLast(e=>e.reply).reply)
    assert.throws(()=>importWorld(dir('bad'+i),wrong),/agency|reply|spatial/)
  }
  // The same stock supplied by somebody else does not create a debt to Iva.
  const other=make('other',{stock:0,donor:'Bea'})
  other.act({op:'spin',limit:1})
  other.act(reach)
  other.act(ask)
  assert.equal(answer(other).stock,1)
  assert.equal(answer(other).received,0)
  assert.equal(answer(other).decision,'need')
  // A fresh load on the same deck resets geometry, not the relationship.
  function nextLoad(w){
    const d=w.constitution
    const manifest=d.recipes.Quay.manifest
    manifest.title='Second cargo'
    d.recipes.Quay=previewRecipe(d,'Quay',{manifest,ref:'next'}).pin
    w.edit(d)
    w.act(reach)
    w.act(slide)
    w.act(ask)
  }
  const again=openWorld(dir('ready'))
  again.act(slide)
  nextLoad(again)
  assert.equal(answer(again).given,1)
  assert.equal(answer(again).decision,'relationship')
  const exhausted=openWorld(dir('exact'))
  exhausted.act(slide)
  nextLoad(exhausted)
  assert.equal(answer(exhausted).decision,'gas')
  assert.equal(answer(exhausted).remaining,1)
  const invalid=again.constitution
  invalid.agency.Ren.reserve=7
  assert.throws(()=>constitute(invalid),/agency/)
  console.log('PASS personal gas, duties, refusal, specific reciprocity, re-evaluation, replay and tamper checks')
}finally{rmSync(root,{recursive:true,force:true})}
