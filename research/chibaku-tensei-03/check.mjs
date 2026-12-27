import assert from 'node:assert/strict'
import {mkdtempSync,cpSync,rmSync} from 'node:fs'
import {join} from 'node:path'
import {tmpdir} from 'node:os'
import {createWorld,openWorld,templateWorld,previewRecipe,bindRecipe} from '../../world/index.mjs'
import {checkpoint} from '../../world/host.mjs'

const root=mkdtempSync(join(tmpdir(),'authority-'))
const dir=n=>join(root,n)
const wait=w=>w.act({op:'wait'})
const care=w=>w.current.context.space.grounds[0]
const trades=w=>w.current.context.cosmos.history.map(e=>e.trade)
function change(w,id){
  const d=w.constitution
  if(id==='A')return
  if(id==='B')d.time.duties.Watch=['Ren']
  if(id==='C')d.agency.Ren.trust.Iva=-1
  if(id==='E')d.capabilities.push('sing')
  if(id==='D'||id==='paint'){
    const {ref,manifest}=d.recipes.Garden
    if(id==='D')manifest.blocks.push({at:[0,-1.26,0],size:[.13,.13,1],tone:'wall',paint:'#cc6633'})
    else manifest.blocks[0].paint='#998879'
    const row={ref,manifest}
    return bindRecipe(w,'Garden',row,previewRecipe(d,'Garden',row).pin.digest)
  }
  w.edit(d)
}
try{
  const seed=createWorld(dir('seed'),templateWorld('tandem'))
  for(let i=0;i<6;i++)wait(seed)
  const saved=checkpoint(dir('seed'))
  assert.deepEqual(trades(seed),['prepare Cedar#1 Peg#1','brace P5'])
  for(const id of ['A','B','C','D','E','paint']){
    cpSync(dir('seed'),dir(id),{recursive:true})
    change(openWorld(dir(id)),id)
    const w=openWorld(dir(id))
    const prior=checkpoint(dir(id))
    assert.deepEqual(prior.work,saved.work)
    assert.equal(w.current.tick,6)
    assert.equal(w.revision,id==='A'?0:1)
    assert.deepEqual(w.constitution.agency.Ren.gas,seed.constitution.agency.Ren.gas)
    const job=care(w)
    assert.equal(job.remaining,5)
    assert.deepEqual(w.current.context.space.freight.goods,seed.current.context.space.freight.goods)
    const blocked={B:/Watch duty/,C:/relationship/,D:/clear grip/}[id]
    const paint=id==='paint'
    const planned=job.plan?.worker?.trade
    if(blocked){
      assert.match(job.reason,blocked)
      assert.equal(planned,undefined)
    }else assert.equal(planned,paint?'brace P5':'install P5')
    if(paint){
      assert.deepEqual(job.plan.worker.route.points,care(seed).plan.worker.route.points)
      assert.notEqual(job.plan.worker.site.digest, saved.work[1].site.digest)
      assert.deepEqual(job.plan.worker.route.team,care(seed).plan.worker.route.team)
    }
    function restore(v){
      if(id==='D'||paint){
        const {ref,manifest}=seed.constitution.recipes.Garden
        const row={ref,manifest}
        bindRecipe(v,'Garden',row,previewRecipe(v.constitution,'Garden',row).pin.digest)
      }else v.edit(seed.constitution)
    }
    if(blocked||paint){
      const fast=dir('undo-'+id)
      cpSync(dir(id),fast,{recursive:true})
      restore(openWorld(fast))
      const v=openWorld(fast)
      assert.equal(v.current.tick,6)
      assert.equal(v.revision,2)
      wait(v)
      assert.deepEqual(trades(v),[...trades(seed),'install P5'])
    }
    wait(w)
    const again=openWorld(dir(id))
    if(!blocked)assert.equal(checkpoint(dir(id)).work.at(-1).site.witness,!paint)
    assert.equal(again.current.tick,7)
    assert.deepEqual(trades(again),blocked?trades(seed):[...trades(seed),planned])
    assert.deepEqual(checkpoint(dir(id)).work.slice(0,2),saved.work)
    assert.equal(care(again).remaining,blocked?5:4)
    assert.equal(again.current.context.space.freight.goods.length,blocked||paint?1:0)
    console.log(id,job.reason??planned,care(again).remaining)
    if(blocked){
      restore(again)
      const later=openWorld(dir(id))
      wait(later)
      wait(later)
      assert.deepEqual(trades(openWorld(dir(id))),[...trades(seed),'brace P5','install P5'])
      assert.equal(later.current.tick,9)
      assert.equal(care(later).remaining,3)
      console.log('  restored after wait: installed at 9')
    }
    if(paint){
      wait(again)
      assert.deepEqual(trades(openWorld(dir(id))),[...trades(seed),'brace P5','install P5'])
      assert.equal(again.current.tick,8)
      assert.equal(care(again).remaining,3)
      console.log('  repainted: installed at 8')
    }
  }
}finally{rmSync(root,{recursive:true,force:true})}
