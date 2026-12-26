import assert from 'node:assert/strict'
import {mkdtempSync,rmSync} from 'node:fs'
import {join} from 'node:path'
import {tmpdir} from 'node:os'
import {templateWorld,createWorld,openWorld} from './index.mjs'
import {checkpoint} from './host.mjs'
import {importWorld} from './restore.mjs'
import {createProjection,validateFrame} from './render/frame.mjs'
const root=mkdtempSync(join(tmpdir(),'keeper-'))
const wait={op:'wait'},cross={op:'walk',to:'Teahouse'},back={op:'walk',to:'Garden'}
const learn={op:'learn',from:'Ren',skill:'greeting'}
const work=block=>({op:'maintain',at:'Garden',block})
const path=w=>w.current.context.space.paths[0].blocked
const plan=w=>w.current.context.space.grounds[0]
try{
  const dir=join(root,'keeper'),w=createWorld(dir,templateWorld('keeper'))
  w.act(learn)
  w.act(wait)
  assert.match(path(w),/Wet footing/)
  assert.throws(()=>w.act(cross),/Wet footing/)
  assert.throws(()=>w.act({op:'move',x:0,y:4}),/Wet footing/)
  assert.throws(()=>w.act(work(1)),/No maintenance/)
  assert.equal(openWorld(dir).current.tick,2)
  w.act({op:'move',x:0,y:-1})
  assert.equal(plan(w).plan.kind,'drain')
  w.act(wait)
  assert.equal(plan(w).remaining,2)
  w.act(wait)
  assert.equal(plan(w).remaining,1)
  assert.equal(path(w),null)
  const saved=checkpoint(dir)
  const restored=importWorld(join(root,'return'),saved)
  assert.equal(plan(restored).remaining,1)
  saved.upkeep[1].tick=saved.upkeep[0].tick
  assert.throws(()=>importWorld(join(root,'broken'),saved),/upkeep/)
  restored.act(cross)
  while(restored.current.tick<12)restored.act(wait)
  assert.equal(plan(restored).remaining,1)
  assert.match(plan(restored).reason,/reserve/)
  assert.throws(()=>restored.act(back),/Weak timber/)
  restored.act(work(2))
  assert.match(path(restored),/Overgrown/)
  restored.act(work(5))
  restored.act(work(23))
  assert.equal(path(restored),null)
  restored.act(back)
  assert.equal(restored.current.at,'Garden')
  const careful=createWorld(join(root,'careful'),templateWorld('keeper'))
  careful.act({op:'move',x:0,y:-1})
  careful.act({op:'move',x:0,y:0})
  assert.match(path(careful),/Wet footing/)
  for(const y of [1,2,3])careful.act({op:'move',x:0,y})
  assert.deepEqual(careful.current.context.space.position,[0,3,0])
  const d=templateWorld('keeper')
  d.time.duties.Watch=['Ren']
  const duty=createWorld(join(root,'duty'),d)
  for(let i=0;i<12;i++)duty.act(wait)
  assert.equal(plan(duty).remaining,3)
  assert.match(plan(duty).reason,/duty/)
  const frame=validateFrame(createProjection()(duty.current))
  assert.ok(frame.faces.length<=4096)
  assert.equal(new Set(frame.faces.map(f=>f.address)).size,frame.faces.length)
  console.log('PASS wet footing, timber, growth, reserve, duty, manual recovery, checkpoints',frame.faces.length)
}finally{rmSync(root,{recursive:true,force:true})}
