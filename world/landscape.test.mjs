import assert from 'node:assert/strict'
import {mkdtempSync,rmSync} from 'node:fs'
import {join} from 'node:path'
import {tmpdir} from 'node:os'
import {templateWorld,createWorld,openWorld,previewRecipe,bindRecipe} from './index.mjs'
import {checkpoint} from './host.mjs'
import {importWorld} from './restore.mjs'
import {createProjection,retainedCPU,createMaterials,cpuFrame,validateFrame} from './render/frame.mjs'
const root=mkdtempSync(join(tmpdir(),'rain-'))
const history=w=>w.current.context.recipe.environment.history
const levels=w=>history(w).filter((_,i)=>i===96||i===101).map(a=>a[0])
function modify(w,fn){
  const row={ref:'local:Garden',manifest:w.constitution.recipes.Garden.manifest}
  fn(row.manifest.blocks)
  const {pin}=previewRecipe(w.constitution,'Garden',row)
  bindRecipe(w,'Garden',row,pin.digest)
}
try{
  const dir=join(root,'garden'),d=templateWorld('rain')
  const w=createWorld(dir,d),wait={op:'wait'}
  const project=createProjection(),cpu=retainedCPU(),m=createMaterials(new Uint8Array(512*512*4).fill(128))
  const dry=project(w.current)
  cpu.draw(dry,m)
  assert.deepEqual(levels(w),[0,0])
  w.preview([wait,wait])
  w.look()
  assert.equal(w.current.tick,0)
  assert.throws(()=>w.act({op:'walk',to:'Teahouse'}))
  assert.deepEqual(levels(openWorld(dir)),[0,0])
  w.act(wait)
  assert.deepEqual(w.propagation.landscape.rebuilt,['Garden'])
  assert.deepEqual(levels(w),[2,2])
  w.act({op:'learn',skill:'greeting',from:'Ren'})
  assert.deepEqual(w.propagation.landscape.reused,['Garden'])
  w.act({op:'walk',to:'Teahouse'})
  w.act({op:'walk',to:'Garden'})
  assert.deepEqual(levels(w),[5,5])
  assert.equal(history(w)[1][3],2)
  assert.equal(history(w)[1][1],3)
  assert.equal(history(w)[4][2],3)
  const after=project(w.current)
  assert.ok(validateFrame(after).faces.length<=4096)
  assert.deepEqual(cpu.draw(after,m).rgb,cpuFrame(after,m).rgb)
  const saved=checkpoint(dir)
  const back=importWorld(join(root,'back'),saved)
  assert.deepEqual(history(back),history(w))
  saved.land[0][1]=99
  assert.throws(()=>importWorld(join(root,'invalid'),saved),/landscape/)
  const before=history(back)
  modify(back,blocks=>blocks[97].at[0]-=3)
  assert.deepEqual(history(back),before)
  back.act(wait)
  assert.deepEqual(levels(back),[0,4])
  const shade=createWorld(join(root,'roof'),d)
  modify(shade,blocks=>blocks.push({tone:'edge',at:[-1.04,1.55,3],size:[1,1.5,.1],paint:'#444444'}))
  shade.act(wait)
  assert.deepEqual(levels(shade),[0,2])
  modify(shade,b=>b.at(-1).at[0]=1.04)
  shade.act(wait)
  assert.deepEqual(levels(shade),[2,1])
  const spread=templateWorld('rain')
  spread.environments.Garden.surfaces['#559933']='bank'
  const bank=createWorld(join(root,'bank'),spread)
  modify(bank,b=>b.push({tone:'edge',paint:'#559933',at:[-7,-5,.1],size:[2,2,.1]}))
  bank.act(wait)
  bank.act(wait)
  assert.equal(history(bank).at(-1)[2],0)
  bank.act(wait)
  assert.equal(history(bank).at(-1)[2],1)
  for(let t=0;t<6;t++)bank.act(wait)
  assert.deepEqual(levels(bank),[0,0])
  const local=templateWorld('rain')
  local.time.moons.Mist={parent:'Sun',during:['Clear'],phases:['Wet'],every:1}
  local.environments.Garden.weather={clock:'Mist',rain:['Wet']}
  const moon=createWorld(join(root,'local'),local)
  for(let i=0;i<5;i++)moon.act(wait)
  assert.deepEqual(levels(moon),[0,0])
  moon.act(wait)
  assert.deepEqual(levels(moon),[2,2])
  console.log('PASS exposure, clocks, travel, weather, wear, edits, rollback, CPU and checkpoint')
}finally{rmSync(root,{recursive:true,force:true})}
