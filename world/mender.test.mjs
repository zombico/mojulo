import assert from 'node:assert/strict'
import {mkdtempSync,rmSync} from 'node:fs'
import {join} from 'node:path'
import {tmpdir} from 'node:os'
import {templateWorld,createWorld,openWorld} from './index.mjs'
import {checkpoint} from './host.mjs'
import {importWorld} from './restore.mjs'
import {createProjection,validateFrame} from './render/frame.mjs'
const root=mkdtempSync(join(tmpdir(),'apprentice-'))
const wait={op:'wait'},repair={op:'maintain',at:'Garden',block:2}
const observe={op:'observe',who:'Iva',question:'Joinery'}
const learn={op:'learn',from:'Ren',skill:'Mend'}
const waitFor=(w,n)=>{while(w.current.tick<n)w.act(wait)}
const fit=body=>({op:'fit',who:'Iva',body})
const stock=w=>w.current.context.cosmos.inventory.map(l=>l.id)
const age=w=>w.current.context.recipe.environment.history[1][1]
try{
  const path=join(root,'start'),d=templateWorld('mender')
  const w=createWorld(path,d)
  assert.throws(()=>w.act(observe),/Unavailable/)
  waitFor(w,4)
  assert.throws(()=>w.act(learn),/Requires/)
  assert.throws(()=>w.act(repair),/requires Mend/)
  waitFor(w,6)
  assert.deepEqual(stock(w),['Cedar#2','Peg#2','P6'])
  const r=importWorld(join(root,'resume'),checkpoint(path))
  r.act(wait)
  assert.equal(age(r),0)
  assert.deepEqual(stock(r),['Cedar#2','Peg#2'])
  assert.equal(r.current.context.space.grounds[0].remaining,1)
  assert.throws(()=>r.act(learn),/Requires/)
  r.act(observe)
  r.act(learn)
  assert.throws(()=>r.act(repair),/move closer/)
  r.act({op:'move',x:0,y:-1})
  r.act(fit('Injured'))
  assert.throws(()=>r.act(repair),/two hands/)
  r.act(fit('Builder'))
  r.act(repair)
  assert.deepEqual(stock(r),['P13'])
  const after=openWorld(join(root,'resume'))
  after.act(repair)
  assert.deepEqual(stock(after),[])
  assert.equal(age(after),0)
  assert.ok(after.current.context.skills.includes('Mend'))
  assert.throws(()=>after.act({op:'split',lot:'P13'}),/Unavailable/)
  const frame=validateFrame(createProjection()(after.current))
  assert.ok(frame.faces.length<=4096)
  const save=checkpoint(join(root,'resume'))
  assert.equal(save.work.filter(e=>e.trade.startsWith('install ')).length,2)
  const duplicate=structuredClone(save)
  duplicate.work.at(-1).trade='install P6'
  assert.throws(()=>importWorld(join(root,'bad'),duplicate),/inventory/)
  save.work.find(e=>e.site?.witness).site.witness=false
  assert.throws(()=>importWorld(join(root,'unseen'),save),/demonstration/)
  const missed=createWorld(join(root,'miss'),d)
  missed.act({op:'move',x:2.6,y:-2.5})
  waitFor(missed,7)
  assert.equal(age(missed),0)
  assert.throws(()=>missed.act(observe),/Unavailable/)
  const short=templateWorld('mender')
  short.cosmos.materials.Peg.strength=1
  const weak=createWorld(join(root,'weak'),short)
  waitFor(weak,7)
  assert.ok(age(weak)>0)
  assert.match(weak.current.context.space.grounds[0].reason,/suitable/)
  console.log('PASS approach, material strength, SATI, body swaps, repair and resumed inventory')
}finally{rmSync(root,{recursive:true,force:true})}
