import assert from 'node:assert/strict'
import {mkdtempSync,rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {commonsWorld,createWorld,openWorld,wharfWorld,constitute} from './index.mjs'
import {checkpoint} from './host.mjs'
import {importWorld} from './restore.mjs'

const root=mkdtempSync(join(tmpdir(),'cosmos-'))
let index=0
function sample(change=()=>{}){
  const d=commonsWorld()
  change(d,d.cosmos.households)
  return createWorld(join(root,String(++index)),d)
}
const run=(w,limit=24)=>w.act({op:'spin',limit})
const view=w=>w.current.context.cosmos
try{
  const w=sample(),dir=join(root,'1'),other=openWorld(dir)
  assert.equal(view(w).next.question,'Flow')
  assert.deepEqual(w.constitution.attention.Iva.uses,[])
  assert.equal(w.perspective('Iva').candidates[0].net,9)
  assert.equal(w.perspective('Ren').decision,'stop')
  for(const limit of [0,25,1.5,'2'])assert.throws(()=>run(w,limit))
  assert.throws(()=>w.act({op:'work',who:'Iva',trade:'EastPump',to:'Ren',units:7}))
  assert.throws(()=>w.act({op:'spin',limit:2,who:'Iva'}))
  run(w,2)
  assert.throws(()=>run(other),/Stale/)
  assert.equal(w.perspective('Iva').kar.spent,1)
  assert.equal(w.perspective('Ren').now.to,'MillGrain → Bea')
  assert.deepEqual(view(w).stock,{Iva:3,Ren:1,Bea:0})
  const cold=openWorld(dir)
  run(cold,3)
  const midway=checkpoint(dir)
  assert.equal(midway.work[2].units,2)
  assert.equal(midway.memory.length,1)
  const restored=importWorld(join(root,'returned'),midway)
  const result=run(restored)
  assert.equal(result.tick,13)
  assert.equal(result.gas,11)
  assert.deepEqual(view(restored).stock,{Iva:4,Ren:5,Bea:4})
  assert.equal(view(restored).history.length,12)
  assert.match(view(restored).reason,/No room/)
  assert.deepEqual(run(sample()),result)
  const manual=sample()
  for(let i=0;i<13;i++)run(manual,1)
  assert.deepEqual(manual.current,result)
  const snap=checkpoint(join(root,'returned'))
  assert.deepEqual(run(restored),result)
  assert.deepEqual(checkpoint(join(root,'returned')),snap)
  const more=restored.constitution
  more.cosmos.households.Iva.capacity=7
  restored.edit(more)
  assert.equal(view(restored).next.who,'Bea')
  assert.ok(run(restored).tick>13)
  const bad=restored.constitution
  bad.cosmos.households.Iva.start=2
  assert.throws(()=>restored.edit(bad))
  for(const patch of [{turn:1},{units:2},{to:'Bea'},{who:'Ren'}]){
    const forged=structuredClone(midway)
    Object.assign(forged.work[0],patch)
    assert.throws(()=>importWorld(join(root,'invalid'),forged))
  }

  // No demand, no working capital, no feasible skills, or no affordable probe.
  for(const change of [
    (d,h)=>{for(const p of Object.values(h))p.start=p.capacity},
    (d,h)=>h.Iva.start=0,
    d=>d.inhabitants.Iva.has=[],
    d=>d.attention.Iva.price=20,
    d=>d.attention.Iva.budget=0
  ])assert.equal(run(sample(change)).tick,0)
  const broken=sample(d=>d.inhabitants.Ren.has=[])
  assert.ok(run(broken).tick<6)
  assert.equal(view(broken).stock.Bea,0)
  const west=sample()
  west.act({op:'river',cmd:{op:'turn',to:'W',rev:0}})
  assert.equal(view(west).next.question,'Flow')
  assert.equal(run(west,2).context.cosmos.history[0].trade,'WestPump')
  // Same worker, trades and priorities. Serving Ren shifts Iva's next
  // contribution to Bea without changing the constitution.
  const flexible=sample((d,h)=>{
    d.inhabitants.Iva.has.push('grind')
    d.inhabitants.Ren.has=[]
    d.inhabitants.Bea.has=[]
    h.Bea.start=1
  })
  const first=run(flexible,4)
  assert.deepEqual(first.context.cosmos.history.map(j=>j.to),['Ren','Ren','Bea'])
  assert.equal(flexible.revision,0)
  const choice=sample((d,h)=>{
    d.inhabitants.Iva.has.push('grind')
    h.Ren.start=5
    delete d.attention
    delete d.inquiries
    delete d.cosmos.trades.EastPump
    delete d.cosmos.trades.WestPump
  })
  assert.equal(choice.perspective('Iva').now.to,'MillGrain → Bea')
  assert.equal(run(choice,1).context.cosmos.history[0].to,'Bea')
  const clock=sample(d=>{
    d.time={sun:{phases:['Day','Night'],every:2},moons:{},wake:{Ren:{clock:'Sun',during:['Day']}},duties:{}}
  })
  assert.equal(run(clock).tick,2)
  clock.act({op:'wait'})
  clock.act({op:'wait'})
  assert.equal(run(clock,1).tick,5)
  const body=sample(d=>{
    d.embodiment={bodies:wharfWorld().embodiment.bodies,initial:{Iva:'OneHand',Ren:'Full',Bea:'Full'},
      controls:[{at:'Mill',op:'work',distance:.55,hands:2,skill:null}]}
  })
  assert.equal(run(body).tick,0)
  body.act({op:'fit',who:'Iva',body:'Full'})
  assert.equal(run(body,2).tick,3)
  const large=sample((d,h)=>{for(const p of Object.values(h))p.capacity=24})
  assert.equal(run(large).gas,0)
  assert.equal(run(large).tick,24)
  for(const change of [c=>c.households.Ren.capacity=0,c=>c.trades.Bake.skill='magic',
    c=>c.trades.Bake.when='Flow:N',c=>c.households.Iva.start=7]){
    const d=commonsWorld()
    change(d.cosmos)
    assert.throws(()=>constitute(d))
  }
  console.log('PASS commons priorities, local opportunities, autonomous turns, interruption, controls and rest')
}finally{rmSync(root,{recursive:true,force:true})}
