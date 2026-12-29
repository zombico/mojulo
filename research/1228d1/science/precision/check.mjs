import assert from 'node:assert/strict'
import {catalog} from '../rulers/studies.mjs'
import {collect,learn,results,frame,observe,render,inspect,quote,invoice,endpointBound,matched,grade} from './experiment.mjs'
import {plan} from './protocol.mjs'
const studies=catalog(),data=collect(studies)
assert.equal(studies.length,8)
assert.equal(new Set([...plan.withheld,...plan.pilot]).size,40)
assert.deepEqual(data.locked,learn(data.prior,data.pilot,8,1))
const primary=results(data)
assert.deepEqual(Object.values(primary).map(r=>r.hits),[248,248,224,256,256])
assert.deepEqual(primary.local.modes,[2,0,1,1,2,2,0,0])
for(const m of plan.multipliers)for(let pages=0;pages<=16;pages++){
  const r=results(data,pages,m)
  for(const p of Object.values(r)){
    assert.equal(p.modes.reduce((a,b)=>a+b),pages)
    assert.ok(p.hits<=r.ceiling.hits)
  }
}
const swapped=results({...data,test:data.prior})
for(const key in data.locked)assert.deepEqual(swapped[key].modes,primary[key].modes)
const star=studies.find(t=>t.id==='star')
const flat=observe(star,2,[0])
assert.equal(flat.reference.value,null)
assert.ok(flat.offers.every(t=>t[0].error===null))
assert.deepEqual(quote([flat]).unsupported,['star'])
const hydro=studies.find(t=>t.id==='hydro'),s=hydro.runs[1]
const normal=inspect(s,render(s,frame(hydro),2,0))
const drift=inspect(s,render(s,frame(hydro),2,0,8))
assert.equal(normal.value,drift.value)
assert.ok(normal.calibrated&&!drift.calibrated)
assert.equal(inspect(s,render(s,frame(hydro),0,0,48)).value,null)
assert.deepEqual(endpointBound(-1200,11),[1,10])
assert.equal(invoice(data.pilot,8,1,95).affordable,false)
assert.equal(invoice(data.pilot,8,1,96).affordable,true)
assert.equal(invoice(data.pilot,8,.25,192).total,null)
assert.throws(()=>results(data,17))
assert.throws(()=>results(data,8,NaN))
if(process.argv.includes('--full')){
  const all=studies.map(t=>observe(t,1,Array.from({length:257},(_,i)=>(i+.5)/257-.5)))
  const q=quote(data.pilot)
  assert.equal(grade(all,q.modes,1).hits,2045)
  const comparison=matched(studies,data.pilot)
  assert.equal(comparison.total,comparison.cap)
  assert.equal(comparison.total,3072)
  assert.equal(comparison.guarded.hits,1536)
  assert.equal(comparison.uniform.hits,1484)
  assert.ok(comparison.guarded.rms>comparison.uniform.rms)
  for(const [i,bounds] of comparison.bounds.entries())for(const [j,bound] of bounds.entries())
    if(bound!==null)assert.ok(all[i].offers[j].every(x=>x.error<=bound+1e-9))
  console.log('Dense sweep and 192-render follow-up passed.')
}
console.log('Precision · 85 budget and tolerance combinations, held-out isolation, abstention and cost checks passed.')
