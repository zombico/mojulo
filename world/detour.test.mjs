import assert from 'node:assert/strict'
import {mkdtempSync,rmSync} from 'node:fs'
import {join} from 'node:path'
import {tmpdir} from 'node:os'
import {templateWorld,createWorld,bindRecipe,previewRecipe} from './index.mjs'
import {checkpoint} from './host.mjs'
import {importWorld} from './restore.mjs'
const root=mkdtempSync(join(tmpdir(),'detour-'))
const grounds=w=>w.current.context.space.grounds[0]
const worker=w=>grounds(w).jobs.find(j=>j.kind==='repair')?.worker
const advance=(w,n)=>{while(w.current.tick<n)w.act({op:'wait'})}
function fresh(name,gas=17){
  const d=templateWorld('detour')
  d.agency.Ren.gas=gas
  return createWorld(join(root,name),d)
}
function moveWall(w,y,length=2.3){
  const {ref,manifest}=w.constitution.recipes.Garden
  const wall=manifest.blocks.at(-1)
  wall.at[1]=y
  wall.size[1]=length
  const row={ref,manifest}
  bindRecipe(w,'Garden',row,previewRecipe(w.constitution,'Garden',row).pin.digest)
}
try{
  const w=fresh('open')
  advance(w,4)
  assert.equal(worker(w).route.cost,12)
  advance(w,14)
  assert.equal(w.current.context.recipe.environment.history[1][1],0)
  assert.equal(grounds(w).remaining,7)
  advance(w,20)
  assert.match(grounds(w).reason,/6 actions.*4 turns/)
  advance(w,24)
  assert.equal(grounds(w).remaining,7)
  const low=fresh('low',12)
  advance(low,5)
  assert.match(grounds(low).reason,/11 spendable/)
  assert.equal(grounds(low).remaining,12)
  const moving=fresh('moving')
  advance(moving,4)
  const start=worker(moving).feet
  advance(moving,5)
  const {feet,site}=worker(moving)
  moveWall(moving,-2.35)
  assert.deepEqual(worker(moving).feet,feet)
  assert.notDeepEqual(worker(moving).site.feet,site.feet)
  const saved=importWorld(join(root,'resume'),checkpoint(join(root,'moving')))
  assert.deepEqual(worker(saved),worker(moving))
  advance(saved,16)
  assert.equal(saved.current.context.recipe.environment.history[1][1],0)
  const history=saved.current.context.cosmos.history
  const steps=history.filter(e=>e.trade==='approach')
  assert.equal(steps.length,8)
  assert.ok(history.at(-1).trade.startsWith('install '))
  for(const [i,e] of steps.entries()){
    const a=steps[i-1]?.site.feet??start
    assert.ok(Math.hypot(...a.map((v,j)=>v-e.site.feet[j]))<=1+1e-8)
  }
  const closed=fresh('closed')
  advance(closed,5)
  moveWall(closed,-2,5)
  assert.match(grounds(closed).reason,/no safe route/)
  advance(closed,6)
  assert.equal(grounds(closed).remaining,16)
  console.log('PASS detour, reserve, deadline, live rerouting, checkpoint, sealed passage')
}finally{rmSync(root,{recursive:true,force:true})}
