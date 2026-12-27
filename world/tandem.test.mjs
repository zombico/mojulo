import assert from 'node:assert/strict'
import {writeFileSync,mkdtempSync,rmSync} from 'node:fs'
import {join} from 'node:path'
import {tmpdir} from 'node:os'
import {templateWorld,createWorld,openWorld,previewRecipe,bindRecipe} from './index.mjs'
import {checkpoint} from './host.mjs'
import {importWorld} from './restore.mjs'
const root=mkdtempSync(join(tmpdir(),'tandem-'))
const path=name=>join(root,name)
const care=w=>w.current.context.space.grounds[0]
const work=w=>w.current.context.cosmos.history
const wait={op:'wait'}
function advance(w,n){
  while(w.current.tick<n)w.act(wait)
}
function fresh(name,edit=()=>{}){
  const d=templateWorld('tandem')
  edit(d)
  return createWorld(path(name),d)
}
try{
  // Same initial stances, supplies, weather, job and command stream.
  const rows=['mass_kg,trust,on_watch,initial_gas,reserve,mode,installed_turn,remaining_gas,actions,reason_at_turn_4']
  const counts={joint:0,solo:0,none:0}
  for(const mass of [30,80,101])for(const trust of [-1,0,1])
  for(const duty of [false,true])for(const gas of [3,4,7]){
    const w=fresh([mass,trust,duty,gas].join('-'),d=>{
      d.cosmos.freight.Cedar.kg=mass-2
      d.agency.Ren.gas=gas
      d.agency.Ren.trust.Iva=trust
      if(duty)d.time.duties.Watch=['Ren']
    })
    advance(w,4)
    const reason=care(w).reason
    advance(w,10)
    const install=work(w).find(e=>e.trade.startsWith('install '))
    const mode=!install?'none':install.site.team?'joint':'solo'
    const expected=duty?'none':mass===30&&gas===7?'solo':
      mass<=80&&gas>=4&&trust>=0?'joint':'none'
    assert.equal(mode,expected,JSON.stringify({mass,trust,duty,gas}))
    rows.push([mass,trust,duty,gas,1,mode,install?.turn,care(w).remaining,
      work(w).map(e=>e.trade).join(' / '),reason].join(','))
    counts[mode]++
    if(!install)assert.equal(work(w).length,0)
    if(mode==='joint')assert.equal(install.turn,7)
    assert.ok(care(w).remaining>=1)
  }
  if(process.env.TANDEM_CSV)writeFileSync(process.env.TANDEM_CSV,rows.join('\n')+'\n')
  console.log('54 matched trials',counts)
  const w=fresh('lift')
  assert.throws(()=>w.act({op:'collect',lot:'Cedar#1'}),/exceeds/)
  advance(w,5)
  const [lot]=w.current.context.space.freight.goods
  assert.deepEqual(lot.parents,['Cedar#1','Peg#1'])
  assert.equal(lot.kg,80)
  assert.equal(lot.carrier,null)
  advance(w,6)
  const saved=checkpoint(path('lift'))
  const r=importWorld(path('resume'),saved)
  advance(r,7)
  const reopened=openWorld(path('resume'))
  assert.deepEqual(reopened.current.context.space.position,[0,-1,0])
  assert.deepEqual(reopened.current.context.recipe.environment.worker.feet,[-.65,-1,0])
  assert.equal(reopened.current.context.space.freight.goods.length,0)
  assert.equal(reopened.current.context.recipe.environment.history[1][1],0)
  assert.equal(care(reopened).remaining,4)
  const done=checkpoint(path('resume'))
  importWorld(path('done'),done)
  for(const [name,change] of Object.entries({
    motion:d=>d.motion.history[0].parts[0].end[0]+=.1,
    mass:d=>d.work[2].site.team.mass--,
    trust:d=>d.definition.agency.Ren.trust.Iva=-1,
    grip:d=>d.work[1].site.team.partner[0]+=1,
    brace:d=>d.work.splice(1,1)
  })){
    const bad=structuredClone(done)
    change(bad)
    assert.throws(()=>importWorld(path('bad-'+name),bad))
  }
  const revoked=w.constitution
  revoked.agency.Ren.trust.Iva=-1
  w.edit(revoked)
  advance(w,7)
  assert.match(care(w).reason,/relationship/)
  assert.equal(work(w).length,2)
  assert.deepEqual(w.current.context.space.position,[0,-2,0])
  const storm=fresh('duty',d=>{
    d.time.sun.every=6
    d.time.wake.Mei={clock:'Sun',during:['Storm']}
    d.time.duties.Watch=['Mei','Ren']
  })
  advance(storm,7)
  assert.equal(work(storm).at(-1).trade,'brace P5')
  assert.match(care(storm).reason,/duty/)
  advance(storm,14)
  assert.equal(work(storm).at(-1).trade,'install P5')
  assert.equal(work(storm).filter(e=>e.trade==='brace P5').length,2)
  const wall=fresh('wall')
  advance(wall,6)
  const {ref,manifest}=wall.constitution.recipes.Garden
  manifest.blocks.push({at:[0,-1.26,0],size:[.13,.13,1],tone:'wall',paint:'#cc6633'})
  const row={ref,manifest}
  bindRecipe(wall,'Garden',row,previewRecipe(wall.constitution,'Garden',row).pin.digest)
  advance(wall,7)
  assert.equal(work(wall).length,2)
  assert.match(care(wall).reason,/clear grip/)
  const injured=fresh('injured',d=>d.embodiment.initial.Iva='Injured')
  advance(injured,7)
  assert.match(care(injured).reason,/combined 75/)
  const hungry=fresh('hungry',d=>d.cosmos.households.Ren.start=2)
  advance(hungry,7)
  assert.match(care(hungry).reason,/need/)
  for(const trust of [0,1]){
    const marginal=fresh('marginal'+trust,d=>{
      d.cosmos.households.Ren.start=3
      d.agency.Ren.trust.Iva=trust
    })
    advance(marginal,7)
    assert.equal(work(marginal).length,trust?3:1)
    if(!trust)assert.match(care(marginal).reason,/need/)
  }
  console.log('PASS custody, joint displacement, checkpoint, duty interruption, trust reversal, wall, injury and scarcity')
}finally{rmSync(root,{recursive:true,force:true})}
