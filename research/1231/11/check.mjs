// Public smoke test, independent of the private archive and persisted receipts.
import assert from 'node:assert/strict'
import {mkdtempSync,rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {fileURLToPath} from 'node:url'
import {inherit,digest} from '../../../control/lib/prime-world/inherit.mjs'
import {planRefresh,refreshStudio} from '../../../control/lib/prime-world/refresh.mjs'
import {derive} from '../../../control/lib/prime-world/manual.mjs'
import {remember} from '../../../control/lib/prime-world/evidence.mjs'
import * as api from '../../../world/participation.mjs'
import {createWorld,openWorld} from '../../../world/index.mjs'

const input={ref:'path',recipeRef:'beads',change:{required:2}}
const pickups=[2,5,8].map(x=>({item:'gem',at:[x,1,0],radius:0.5}))
const row={ref:'beads',manifest:{kind:'stage',entities:[{pilotable:true,transform:{pos:[1,1,0]}}],
  game:{mechanics:[{kind:'collect',pickups},{kind:'reach-exit',at:[9,2,0]}]}}}
const root=fileURLToPath(new URL('../../../',import.meta.url))
const dir=mkdtempSync(join(tmpdir(),'pcb-11-'))
try{
  const {definition}=await inherit(input,()=>row)
  const path=join(dir,'save')
  const w=createWorld(path,definition)
  w.act({op:'move',x:2,y:1})
  w.act({op:'move',x:3,y:1})
  const state=w.current
  assert.deepEqual(state.context.collection.picked,[1])
  const snapshot={ref:input.ref,tick:state.tick,revision:w.revision,state,definition}
  const check=async mode=>{
    const got=await remember(row,input,api,root,derive,join(dir,'journal'))
    const full=await derive(row,input,api)
    assert.equal(got.manual.memory.mode,mode)
    if(mode==='exact')assert.equal(got.manual.compilations,0)
    if(mode==='selective')assert(got.manual.compilations<full.manual.compilations)
    for(const obj of [got,full]){
      delete obj.manual.memory
      delete obj.manual.compilations
    }
    assert.deepEqual(got,full)
  }
  await check('cold')
  await check('exact')
  pickups[1].at[0]=3
  await check('selective')
  const request={op:'refresh',ref:input.ref,recipeRef:row.ref,tick:state.tick,revision:w.revision,digest:digest(row.manifest)}
  const apply=extra=>refreshStudio({...request,...extra},()=>row,raw=>{
    assert.equal(JSON.parse(raw).op,'inspect')
    return snapshot
  })
  await assert.rejects(apply({tick:0}),/Stale world/)
  await assert.rejects(apply({revision:1}),/Stale world/)
  await assert.rejects(apply({digest:'old'}),/Stale source/)
  const planned=await planRefresh(snapshot,row)
  pickups[2].radius=0.75
  await assert.rejects(planRefresh(snapshot,row),/Ambiguous pickup/)
  w.edit(planned.definition)
  const again=openWorld(path)
  assert.deepEqual(again.current.context.collection.picked,[1])
  assert.equal(again.current.gas,state.gas)
  assert.equal(again.current.tick,state.tick)
  again.act({op:'move',x:3.1,y:1})
  assert.deepEqual(again.current.context.collection.picked,[1,2])
  assert.equal(again.current.context.collection.unlocked,true)
  console.log('PASS exact and selective manuals, stale clocks and source, ambiguous edit, reopen, prospective pickup')
}finally{rmSync(dir,{recursive:true,force:true})}
