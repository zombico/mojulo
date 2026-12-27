import assert from 'node:assert/strict'
import {mkdtempSync,rmSync} from 'node:fs'
import {join} from 'node:path'
import {tmpdir} from 'node:os'
import {templateWorld,createWorld,openWorld,bindRecipe,previewRecipe} from './index.mjs'
import {checkpoint} from './host.mjs'
import {importWorld} from './restore.mjs'
import {createProjection,validateFrame} from './render/frame.mjs'
const root=mkdtempSync(join(tmpdir(),'portage-'))
const loads=w=>w.current.context.space.freight
const lot=(w,id)=>loads(w).goods.find(a=>a.id===id)
const wait={op:'wait'},repair={op:'maintain',at:'Garden',block:2}
const collect=lot=>({op:'collect',lot}),move=(x,y)=>({op:'move',x,y})
const fit=body=>({op:'fit',who:'Iva',body})
const plank='Cedar#2',peg='Peg#2'
const fresh=(name,d=templateWorld('portage'))=>createWorld(join(root,name),d)
const advance=(w,n)=>{while(w.current.tick<n)w.act(wait)}
try{
  const w=fresh('garden')
  assert.throws(()=>w.act(collect(plank)),/reach/)
  advance(w,7)
  assert.equal(lot(w,'Cedar#1').carrier,'Ren')
  assert.equal(lot(w,'Peg#1').carrier,'Ren')
  const before=w.current.context.recipe.environment.worker.feet
  assert.throws(()=>w.act(collect('Cedar#1')),/Unavailable/)
  w.act(wait)
  assert.notDeepEqual(w.current.context.recipe.environment.worker.feet,before)
  advance(w,10)
  assert.equal(loads(w).goods.length,2)
  assert.equal(w.current.context.space.grounds[0].remaining,1)
  w.act({op:'observe',who:'Iva',question:'Joinery'})
  w.act({op:'learn',from:'Ren',skill:'Mend'})
  assert.throws(()=>w.act(repair),/pick up/)
  w.act(move(1,-2))
  w.act(collect(plank))
  w.act(collect(peg))
  assert.equal(loads(w).load.kg,30)
  assert.throws(()=>w.act(fit('Injured')),/hand|exceeds/)
  assert.throws(()=>w.act(repair),/closer/)
  assert.throws(()=>w.act({op:'walk',to:'Teahouse'}),/Put down|Weak/)
  const data=checkpoint(join(root,'garden'))
  const r=importWorld(join(root,'back'),data)
  assert.deepEqual(loads(r),loads(w))
  r.act(move(1,-1))
  r.act(repair)
  assert.deepEqual(lot(r,'P17').parents,[plank,peg])
  assert.equal(loads(r).load.kg,30)
  assert.equal(loads(r).load.count,1)
  r.act(repair)
  assert.deepEqual(loads(r).goods,[])
  assert.equal(r.current.context.recipe.environment.history[1][1],0)
  const forged=structuredClone(data)
  forged.work.at(-1).site.feet[0]+=.02
  assert.throws(()=>importWorld(join(root,'forged'),forged),/away from resident/)
  data.work.at(-1).trade='collect '+plank
  assert.throws(()=>importWorld(join(root,'invalid'),data),/inventory/)
  const d=fresh('drop')
  d.act(move(1,-2));d.act(collect(plank));d.act(move(1,-1))
  d.act({op:'drop',lot:plank})
  const saved=openWorld(join(root,'drop'))
  assert.deepEqual(lot(saved,plank).point,[1,-1,0])
  saved.act(fit('Injured'))
  assert.throws(()=>saved.act(collect(plank)),/exceeds/)
  saved.act(fit('Builder'));saved.act(collect(plank))
  const blocked=fresh('obstacle')
  const row={ref:'local:Garden',manifest:blocked.constitution.recipes.Garden.manifest}
  row.manifest.blocks.push({tone:'wall',at:[1.13,-1.9,0],size:[.045,.5,1],paint:'#884411'})
  const {pin}=previewRecipe(blocked.constitution,'Garden',row)
  bindRecipe(blocked,'Garden',row,pin.digest)
  blocked.act(move(.8,-2))
  assert.throws(()=>blocked.act(collect(plank)),/obstructed/)
  const heavy=templateWorld('portage')
  heavy.cosmos.freight.Cedar.kg=49
  const h=fresh('heavy',heavy)
  advance(h,6)
  assert.equal(h.current.context.space.grounds[0].remaining,7)
  assert.match(h.current.context.space.grounds[0].reason,/exceeds/)
  const frame=validateFrame(createProjection()(h.current))
  assert.ok(frame.faces.some(f=>f.part==='supply/Cedar#1'))
  assert.equal(frame.faces.length,new Set(frame.faces.map(f=>f.address)).size)
  console.log('PASS spatial custody, blocked reach, capacity, drop, installation, checkpoint and frame')
}finally{rmSync(root,{recursive:true,force:true})}
