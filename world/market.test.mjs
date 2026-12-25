import assert from 'node:assert/strict'
import {mkdtempSync,rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {marketWorld,createWorld,openWorld,constitute} from './index.mjs'
import {checkpoint} from './host.mjs'
import {importWorld} from './restore.mjs'

const root=mkdtempSync(join(tmpdir(),'market-'))
let index=0
function sample(change=()=>{}){
  const d=marketWorld()
  change(d,d.cosmos)
  return createWorld(join(root,String(++index)),d)
}
const run=(w,limit=24)=>w.act({op:'spin',limit}).context.cosmos
const market=w=>w.current.context.cosmos
try{
  const w=sample(),dir=join(root,'1')
  const reversed=sample((d,c)=>c.materials.Water.relieves='Fatigue')
  assert.deepEqual(market(w),market(reversed))
  assert.deepEqual(w.perspective('Iva'),reversed.perspective('Iva'))
  assert.equal(market(w).relationships.length,0)
  assert.equal(market(w).discoveries.length,0)
  const miss=run(w,1)
  assert.equal(miss.history[0].units,0)
  assert.deepEqual(miss.stock,{Iva:5,Ren:0,Bea:3})
  assert.equal(miss.relationships.length,0)
  assert.equal(run(reversed,1).relationships[0].who,'Iva')
  const linked=run(w,1)
  assert.equal(linked.relationships[0].who,'Bea')
  assert.equal(linked.strain.Bea.at(-1),'Thirst')
  assert.equal(run(w,1).history[2].units,2)
  const snap=checkpoint(dir)
  for(const patch of [{units:1},{symptom:'Thirst'},{to:'Iva'},{trade:'Stone'}]){
    const forged=structuredClone(snap)
    Object.assign(forged.work[0],patch)
    assert.throws(()=>importWorld(join(root,'invalid'),forged))
  }
  const restored=importWorld(join(root,'resume'),snap)
  const end=run(openWorld(dir))
  assert.deepEqual(run(restored),end)
  assert.deepEqual(run(sample()),end)
  assert.equal(end.history.length,23)
  assert.equal(end.relationships.length,6)
  assert.equal(end.history.filter(e=>!e.units).length,5)
  assert.ok(end.relationships.some(r=>r.who==='Iva'&&r.to==='Bea'&&r.trade==='Water'))
  assert.equal(end.history.filter(e=>e.to==='Ren'&&e.trade==='Water'&&e.symptom==='Fatigue').length,1)
  assert.deepEqual(run(restored),end)
  const edit=restored.constitution
  edit.cosmos.materials.Bread.cost='Cold'
  assert.throws(()=>restored.edit(edit))
  const noMatch=sample((d,c)=>{c.materials.Bread.relieves='Cold'})
  assert.equal(run(noMatch).relationships.length,0)
  assert.ok(noMatch.current.gas>0)
  // Introduce a new material after rest, without naming a recipient.
  const expanded=noMatch.constitution
  expanded.capabilities.push('Fruit')
  expanded.inhabitants.Iva.has.push('Fruit')
  expanded.cosmos.materials.Fruit={cost:'Thirst',relieves:'Fatigue'}
  noMatch.edit(expanded)
  assert.equal(run(noMatch,1).relationships[0].trade,'Fruit')
  const full=sample((d,c)=>{for(const h of Object.values(c.households))h.start=h.capacity})
  assert.equal(run(full).history.length,0)
  const away=sample()
  away.act({op:'walk',to:'Lane'})
  assert.equal(run(away).history.length,0)
  const bad=marketWorld()
  bad.cosmos.trades={}
  assert.throws(()=>constitute(bad))
  console.log('PASS hidden material effects, failed trials, changing needs, new ties, replay, rest and return')
}finally{rmSync(root,{recursive:true,force:true})}
