// Archive-level checks, separate from the live two-person CLI.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {DatabaseSync} from 'node:sqlite'
import {machine,full} from '../../docs/pcb-04/engine.mjs'
import {openSessionMemory} from '../../control/lib/world/session-memory.js'
const rows=i=>JSON.parse(readFileSync(new URL('./archive/0'+i+'.json',import.meta.url)))
let ticks=0, hits=0
const gates={
 water:r=>r('east')?(r('west')?'both':'E'):(r('west')?'W':'dry'),
 legal:r=>['E','W'].includes(r('water'))||r('water')===r('buffer')&&r('last')!==r('water'),
 cover:r=>r('keeper')==='W'||r('t')<=r('expiry'),
 met:r=>r('water')===r('order')
}
for(const row of rows(1)){
 const k=row.case
 let trace,gas=0,pending=false,answers
 let f={east:true,west:false,last:'E',keeper:'E',buffer:k==='B'?'dry':k==='G'?'both':'none',expiry:'ACF'.includes(k)?4:9,order:'AD'.includes(k)?'E':'W'}
 for(let t=1;t<=8;t++){
  const action=t>6?'host':row.ops[t-1]??'WAIT'
  if(!['host','WAIT'].includes(action))gas++
  if(action==='INVITE')pending=true
  if(action==='SEAL'){assert(pending);pending=false;f.keeper='W'}
  if(action==='E')f.east=!f.east
  if(action==='W')f.west=!f.west
  if(action==='LINK'){assert('CD'.includes(k));[f.east,f.west]=[f.west,f.east]}
  f.t=t
  const result=machine(gates,trace)(f)
  trace=JSON.parse(JSON.stringify(result.trace));answers=result.answers
  assert.deepEqual(answers,full(gates,f))
  assert(answers.cover&&answers.legal&&gas<=6)
  assert.deepEqual([t,action,f.keeper,answers.water,gas,!answers.legal],row.trace[t-1])
  f.last=answers.water;ticks++;hits+=trace.filter(x=>!x.ran).length
 }
 assert.equal(answers.met,row.delivered==='yes')
}
const db=new DatabaseSync(':memory:')
const memory=openSessionMemory(db)
let surveys=0,known=0,unknown=0
for(const [i,r] of rows(2).entries()){
 const key={project:'River02',concept:'receipt',scope:String(i),revision:'1',code:'1'}
 if(r.explicit)memory.record([{key,source:'desk',answer:JSON.stringify(r.original),kind:'verified',detail:r.note}])
 const result=memory.recall({...key,revision:r.changed?'2':'1'})
 const inspect=result.status==='missing'
 assert.equal(inspect,r.survey)
 if(!inspect)assert.deepEqual(JSON.parse(result.answer),r.current)
 surveys+=Number(inspect)
}
for(const [i,r] of rows(3).entries()){
 const keys=r.ids.map(scope=>({project:'River03',concept:'goal',scope,revision:String(i),code:'1'}))
 const events=r.shown.map((j,t)=>({key:keys[j],source:r.ids[j],answer:r.vals[j],kind:'match',detail:r.reports[t]}))
 if(events.length)memory.record(events)
 const recovered=keys.map(k=>memory.evidence(k,1)[0]?.answer??'?')
 assert.deepEqual(recovered,r.guess)
 assert.equal(recovered.includes('?'),r.survey)
 for(const v of recovered) v==='?'?unknown++:known++
}
db.close()
assert.deepEqual([ticks,surveys,known,unknown],[288,31,54,90])
console.log({ticks,hits,surveys,known,unknown})
