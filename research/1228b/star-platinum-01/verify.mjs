import assert from 'node:assert/strict'
import {readFileSync,mkdtempSync,rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {spawnSync} from 'node:child_process'
import {fileURLToPath} from 'node:url'
import {arms,pilots,home,csv,flights} from './replay.mjs'
import {play,validate,measure,opening} from './world.mjs'
import {laminate,verdict} from './map.mjs'
import {sets,names,mask,frontier,score,table,budget,assess} from './frontier.mjs'
import {nodes,duties} from './concepts.mjs'
import {guide} from './guide.mjs'
import {report,plans} from './planning.mjs'
const read=name=>readFileSync(new URL(name,import.meta.url),'utf8')
assert.deepEqual(home,opening())
const frozen=structuredClone(home)
assert.equal(home.state.run.phase,4)
assert.equal(home.state.run.age,0)
assert.equal(verdict(measure(home.state.run)).meets,false)
assert.equal(laminate(measure(home.state.run),0).filter(s=>s.target!==null).length,1)
for(const rows of [[[0,1135,0,0,0,0]],[[0,1,0,0,2,0]],[[10,10,0,0,0,1]],
  [[0,2,NaN,0,0,0]],Array(17).fill([0,1,0,0,0,0])])assert.throws(()=>validate(rows))
for(const arm of arms)assert.equal(pilots.filter(p=>p.arm===arm).length,3)
assert.equal(new Set(pilots.map(p=>p.id)).size,12)
for(const p of pilots){
  assert.equal(p.attempts.length,3)
  for(const {rows,actual,events} of p.attempts){
    const run=play(home,rows)
    assert.deepEqual(run.events,events)
    for(const [key,v] of Object.entries(run.actual)){
      if(typeof v==='number')assert.ok(Math.abs(v-actual[key])<1e-8)
      else assert.equal(v,actual[key])
    }
    assert.equal(run.mark,135)
    assert.equal(run.impact,299)
  }
}
assert.deepEqual(home,frozen)
assert.equal(csv(),read('results.csv'))
assert.equal(flights.filter(f=>f.summary.missed==='-').length,9)
assert.deepEqual(flights.filter(f=>f.summary.armour).map(f=>f.id),['aspen'])
const temp=mkdtempSync(join(tmpdir(),'star-01-'))
try{
  const run=(id,...args)=>spawnSync(process.execPath,[fileURLToPath(new URL('launch.mjs',import.meta.url)),join(temp,id),...args])
  for(const id of ['C','D']){
    assert.equal(run(id,'init',id).status,0)
    for(const {rows} of pilots[6].attempts)assert.equal(run(id,JSON.stringify(rows)).status,0)
    assert.notEqual(run(id,'[]').status,0)
  }
  for(const name of ['0.json','1.json','2.json','3.json'])
    assert.equal(readFileSync(join(temp,'C',name),'utf8'),readFileSync(join(temp,'D',name),'utf8'))
}finally{rmSync(temp,{recursive:true,force:true})}
console.log('PASS 36 flights, frozen Visit, command limits, isolation, changed worlds and image-independent physics')

assert.equal(sets[6].length,924)
assert.equal(sets.flat().length,4096)
assert.deepEqual(budget(0),[0,0,0])
assert.deepEqual(budget(12),[6,6,6])
assert.deepEqual(budget(6),[3.25,4.96875,5.65625])
assert.throws(()=>assess('P','AABCDF'))
assert.throws(()=>assess('V','ABCDEZ'))
for(const node of nodes){
  assert.equal(plans[node].length,2)
  for(const path of plans[node])assess(node,path)
  for(let i=0;i<12;i++)assert.ok(frontier(node,i).top<=frontier(node,i+1).top)
}
// Independent cross-check via lower and upper completions of each positive rule.
for(const d of Object.keys(duties)){
  const t=table(d)
  assert.equal(t[0],0)
  assert.equal(t[4095],63)
  for(const plan of ['ABCDEF','BDFHJL','DEFGHJ',...plans[d]]){
    const m=mask(plan)
    let sum=0
    for(let w=0;w<4096;w++)sum+=6-names(t[w&m]^t[w|(4095^m)]).length
    assert.equal(score(d,m),sum/4096)
  }
}
assert.deepEqual([0,1,2,3].map(p=>guide('RVPS',6,p).value),[5.65625,4.328125,3.625,3.25])
assert.equal(guide().ask,'RV')
assert.equal(guide('RVPS',6,3).ask,undefined)
assert.equal(guide('RVPS',0,1).value,0)
assert.throws(()=>guide('RR',6,1))
assert.equal(report(),read('planning.txt'))
console.log('PASS 4,096 worlds, all probe sets, information prices and independent plan replay')
