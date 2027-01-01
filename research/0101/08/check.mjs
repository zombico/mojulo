import assert from 'node:assert/strict'
import {readFileSync,readdirSync} from 'node:fs'
import {join} from 'node:path'
import {execFileSync} from 'node:child_process'
import {index} from './select.mjs'
import {bind,bound,screen,model,causeway,projected,map} from './worlds.mjs'
import {compact} from './cca.mjs'
import {release,local,compare} from './reference.mjs'
import jobs from './briefs.json' with {type:'json'}
import catalogue from '../07/inventory.json' with {type:'json'}
import {budget} from '../07/recover.mjs'

const [root,dir]=process.argv.slice(2)
const cards=index(root),api=await release(root)
assert.deepEqual(api.ids,catalogue.mechanics)
assert.deepEqual(readdirSync(dir).sort(),jobs.map((_,i)=>(i+1)+'.json'))
// Check the study's release inputs against the actual Git object.
for(const path of ['game/mechanics.js','worlds/event-bus.js',...api.ids.map(id=>'game/mechanic-cards/'+id+'.md')]){
  const file='lib/graph/'+path
  assert.deepEqual(readFileSync(join(root,file)),execFileSync('git',['show',catalogue.revision+':control/'+file]))
}
const answers=[],sweep=[]
const summary=t=>({states:t.stats.states,continuations:t.stats.continuations,
  fields:t.stats.futures?.fields??[],moves:t.stats.firstMoves,bytes:t.stats.bytes})
const expected=['crossing','glass','exit','all','all','all']
for(const [i,job] of jobs.entries()){
  const log=JSON.parse(readFileSync(join(dir,(i+1)+'.json')))
  const b=bind(job,cards),where=screen(b)
  assert.equal(b.mission,expected[i])
  const t=where?.possible===false?null:compact(model(b,where))
  assert.deepEqual(log,{call:i+1,gas:budget,cards:cards.size,...b,where,stats:t?.stats??null})
  const ref=job.seed==='causeway'?api.line(b.mission,where.start):local(job.seed,job.goal)
  const comparison=compare(ref,t??compact(causeway(b.mission,where.start)))
  if(where)assert.equal(comparison.minimum,where.possible?where.minimum:null)
  answers.push({...log,comparison})
}
assert.equal(answers[0].stats.cellsWithDifferentMoves,29)
assert.equal(answers[1].stats.cellsWithDifferentMoves,36)
assert.equal(answers[2].stats.firstMoves,'LR')
assert.equal(answers[3].stats.firstMoves,'L')
assert.equal(answers[4].stats,null)
assert.equal(answers[5].where.start,7)
assert.deepEqual(answers[3].stats,answers[5].stats)

for(let at=0;at<=map.end;at++){
  const full=compact(causeway('all',at)),small=compact(projected(at))
  const ref=api.line('all',at)
  const left=compare(ref,full),right=compare(ref,small)
  const lower=bound('all',at)
  assert.equal(right.minimum,lower.minimum>budget?null:lower.minimum)
  assert.equal(left.minimum,right.minimum)
  assert.equal(full.stats.continuations,small.stats.continuations)
  assert.deepEqual(full.stats.futures.fields,small.stats.futures.fields)
  sweep.push({at,minimum:lower.minimum,full:summary(full),projected:summary(small),edges:right.edges})
}
const feasible=sweep.filter(x=>x.minimum<=budget)
const best=Math.min(...feasible.map(x=>Math.abs(x.at-8)))
assert.deepEqual(answers[5].where.ties,feasible.filter(x=>Math.abs(x.at-8)===best).map(x=>x.at))
assert.equal(best,answers[5].where.edit)
assert.deepEqual(sweep[10].projected.fields,['coin17'])

// On a shorter line both orders can win. Retain both directions.
const short={end:10,coins:[0,3,6,10]}
const double=compact(projected(5,short))
const both=compare(api.line('all',5,short),double)
assert.equal(double.stats.firstMoves,'LR')
assert.equal(both.minimum,15)

// Changing the question to the current score breaks the projection.
// Two paths return to the same time and place with different rewards.
const paths=['LLLR','LRLL']
function follow(w,path){
  return [...path].reduce((s,a)=>w.next(s,a==='R'),w.initial)
}
const score=paths.map(path=>{
  const s=follow(api.line('all',7),path)
  return {path,tick:s.tick,x:s.x,score:s.state.vars.coins}
})
assert.deepEqual(score.map(s=>s.score),[1,0])
assert.deepEqual(...paths.map(path=>follow(projected(7),path)))

// A deliberately pooled state (ignoring all coins) must fail the oracle.
const bad=compact(projected(8))
assert.throws(()=>compare(api.line('all',7),bad),assert.AssertionError)
assert.throws(()=>bind({...jobs[3],asks:['Grab pickups','Win on a counter']},cards),/No tested/)
assert.throws(()=>bind({...jobs[3],asks:['Win on a counter']},cards),/No tested/)
assert.throws(()=>bind({...jobs[1],inherit:undefined},cards),/No tested/)
assert.throws(()=>bind({...jobs[2],start:-1},cards),/outside/)
assert.throws(()=>bind({...jobs[3],asks:['make it great']},cards),/Clarify/)

const phrases=['Stay out of sight','get to the end','victory threshold','rings and gems to grab',
  'Cross the bridge','hide from the sentry','collect every coin','fire four layers']
const language=phrases.map(ask=>{
  try{return cards.select(ask)}catch(e){assert.match(e.message,/Clarify/);return {ask,clarify:true}}
})
console.log(JSON.stringify({revision:catalogue.revision,answers,sweep,both,score,language},null,2))
