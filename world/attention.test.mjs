import assert from 'node:assert/strict'
import {mkdtempSync,rmSync} from 'node:fs'
import {join} from 'node:path'
import {tmpdir} from 'node:os'
import {createWorld,openWorld,ferryWorld,constitute,wharfWorld} from './index.mjs'
import {attentionSummary} from './attention.mjs'
import {checkpoint} from './host.mjs'
import {importWorld} from './restore.mjs'
const root=mkdtempSync(join(tmpdir(),'attention-'))
let i=0
function sample(change=()=>{}){
  const d=ferryWorld()
  change(d,d.attention.Iva)
  return createWorld(join(root,String(++i)),d)
}
const plan=w=>w.perspective('Iva')
const attend={op:'attend',who:'Iva'}
const river=(w,op)=>w.act({op:'river',cmd:{op,to:'W',rev:w.current.local.rev}})
try{
  const w=sample(),dir=join(root,'1')
  assert.match(attentionSummary(plan(w)),/Observation budget · 0\/\d+ turns/)
  const stale=openWorld(dir)
  assert.equal(plan(w).question,'Flow')
  assert.equal(w.perspective('Ren').question,'Keeper')
  assert.equal(plan(w).candidates[1].reason,'No dependent route')
  assert.equal(plan(w).candidates[0].net,4.6)
  assert.deepEqual(plan(w).candidates[0].gravity,['East','West'])
  assert.throws(()=>w.act({...attend,question:'Keeper'}))
  w.act(attend)
  assert.throws(()=>stale.act(attend),/Stale/)
  assert.equal(plan(w).now.to,'East')
  assert.equal(plan(w).kar.records[0].actual,3)
  assert.equal(plan(w).candidates[0].reason,'Recent evidence')
  const snap=checkpoint(dir)
  assert.equal(w.act(attend).tick,1)
  assert.deepEqual(checkpoint(dir),snap)
  river(w,'turn')
  river(w,'offer')
  assert.equal(plan(w).question,'Flow')
  w.act(attend)
  assert.equal(plan(w).now.to,'West')
  assert.equal(plan(w).kar.accuracy.rate,.5)
  assert.equal(plan(w).kar.remaining,0)
  assert.equal(plan(w).kar.redundancy.rate,0)
  assert.throws(()=>w.act({op:'observe',who:'Iva',question:'Keeper'}),/budget/)
  assert.deepEqual(plan(openWorld(dir)),plan(w))
  const forged=checkpoint(dir)
  forged.memory[0].kar.cost=0
  assert.throws(()=>importWorld(join(root,'bad'),forged))
  w.act({op:'walk',to:'West'})
  assert.equal(w.perspective('Ren').decision,'stop')

  const a=sample(),b=sample()
  river(a,'turn')
  river(b,'offer')
  assert.notEqual(a.current.local.water,b.current.local.water)
  assert.deepEqual(plan(a),plan(b))
  for(const x of [a,b])x.act(attend)
  assert.equal(plan(a).now.to,'West')
  assert.equal(plan(b).now.to,'East')
  assert.deepEqual(a.perspective('Ren'),b.perspective('Ren'))
  b.act({op:'observe',who:'Iva',question:'Flow'})
  assert.equal(plan(b).kar.redundancy.rate,.5)
  assert.equal(plan(b).kar.coverage.rate,.5)
  // Both inquiries matter. Changing only the value of the Loft reverses priority.
  const competing=sample((d,c)=>{
    d.laws[2].requires='believes:Iva:Keeper:W'
    c.uses.push({to:'Loft',value:16,deadline:8})
  })
  assert.equal(plan(competing).question,'Keeper')
  const changed=competing.constitution
  changed.attention.Iva.uses.at(-1).value=9
  competing.edit(changed)
  assert.equal(plan(competing).question,'Flow')
  assert.equal(plan(competing).kar.spent,0)
  const taught=sample()
  taught.act({op:'observe',who:'Ren',question:'Flow'})
  taught.act({op:'teach',from:'Ren',to:'Iva',question:'Flow'})
  assert.equal(plan(taught).decision,'act')
  assert.equal(plan(taught).kar.spent,0)
  assert.equal(plan(taught).knowledge[0].witness,'Ren')
  const expensive=sample((d,c)=>c.price=6)
  assert.equal(plan(expensive).candidates[0].reason,'Not worth the gas')
  assert.equal(expensive.act(attend).tick,0)
  const repriced=expensive.constitution
  repriced.attention.Iva.price=1
  expensive.edit(repriced)
  assert.equal(plan(expensive).question,'Flow')
  const urgent=sample((d,c)=>c.uses.forEach(u=>u.deadline=1))
  assert.equal(plan(urgent).decision,'act')
  assert.equal(urgent.act(attend).tick,0)
  const clock=()=>({sun:{phases:['Dawn','Day'],every:1},moons:{},wake:{},duties:{}})
  const timed=sample(d=>{
    d.time=clock()
    for(const at of ['East','West'])d.laws.push({at,on:'enter',requires:'phase:Sun:Dawn'})
  })
  assert.equal(timed.act(attend).tick,0)
  timed.act({op:'wait'})
  assert.equal(plan(timed).question,'Flow')
  const scoped=sample(d=>{d.time=clock();d.inquiries.Flow.scope='Sun'})
  assert.equal(scoped.act(attend).tick,0)
  const sleepy=sample(d=>{d.time=clock();d.time.wake.Iva={clock:'Sun',during:['Day']}})
  assert.equal(sleepy.act(attend).tick,0)
  const late=sample((d,c)=>{d.time=clock();c.uses.forEach(u=>u.deadline=24)})
  for(let t=0;t<23;t++)late.act({op:'wait'})
  assert.equal(plan(late).candidates[0].reason,'Reserve one turn to act')
  assert.equal(late.act(attend).tick,23)
  late.act({op:'wait'})
  assert.equal(late.act(attend).tick,24)
  const short=sample(d=>{
    d.embodiment={bodies:wharfWorld().embodiment.bodies,initial:{Iva:'OneHand',Ren:'Full'},
      controls:[{at:'Desk',op:'observe',distance:.55,hands:2,skill:null}]}
  })
  assert.equal(short.act(attend).tick,0)
  short.act({op:'fit',who:'Iva',body:'Full'})
  assert.equal(short.act(attend).tick,2)
  for(const invalid of [{budget:-1},{price:Infinity},{priors:{Flow:{E:.2,W:.5}}},{priors:{Mystery:{E:1}}}]){
    const d=ferryWorld()
    Object.assign(d.attention.Iva,invalid)
    assert.throws(()=>constitute(d))
  }
  console.log('PASS bounded inquiries, Gravity, budget, KAR, time, embodiment, persistence and hidden readings')
}finally{rmSync(root,{recursive:true,force:true})}
