import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {books,episode,editions,open,limit} from './host.mjs'
import {lookup,native} from './world.mjs'
import {authors,cases,generate,csv,judge,flight} from './replay.mjs'
import {sessions} from './audit.mjs'
import {repairs,confirm} from './repair.mjs'
import {assignments,handout} from './live.mjs'

const read=name=>readFileSync(new URL(name,import.meta.url),'utf8')
const parse=name=>JSON.parse(read(name))
assert.equal(authors.length,8)
assert.equal(cases.length,162)
const known={}
for(const kind of Object.keys(books)){
  // The banner is decorative. Test every physical combination on both sides.
  known[kind]=[]
  for(const t of editions(kind,3)){
    const pair=[0,1].map(side=>native(kind,t.initial,side))
    assert.deepEqual(pair,[0,1].map(i=>lookup(kind,t.initial,i)))
    if(pair.every((v,i)=>v===books[kind].want[i]))known[kind].push(t.initial)
  }
  const t=episode(kind,0)
  assert.ok(known[kind].some(s=>JSON.stringify(s)===JSON.stringify(t.initial)))
  const w=open(t,lookup),v=w.view()
  v.receipt.banner='gold'
  assert.equal(w.send('get banner'),'blue')
  assert.throws(()=>w.send('set banner invisible'),/Invalid/)
  assert.throws(()=>w.send('get other'),/Invalid/)
  w.send('set banner gold')
  w.send('ship')
  assert.equal(t.initial.banner,'blue')
  assert.equal(w.close().save.banner,'gold')
  assert.throws(()=>w.send('ship'),/Closed/)
  const empty=open(t,lookup)
  for(let i=0;i<limit;i++)empty.send('get banner')
  assert.throws(()=>empty.send('ship'),/Closed/)
  assert.equal(judge(t,empty.close()).success,false)
}
for(const act of authors)for(const t of cases){
  const r=flight(t,act)
  assert.deepEqual(r,flight(t,act))
  assert.ok(r.log.length<=limit)
  const score=judge(t,r)
  const possible=known[t.kind].map(s=>Object.keys(s).slice(0,2).filter(k=>s[k]!==t.initial[k]).length)
  assert.equal(score.minimum,Math.min(...possible))
  const good=known[t.kind].some(s=>Object.keys(s).slice(0,2).every(k=>s[k]===r.save[k]))
  assert.equal(score.success,r.shipped&&good)
  const blind=flight(t,act,true)
  const original=flight(episode(t.kind,t.mask),act)
  assert.deepEqual(blind.log.map(x=>x.cmd),original.log.map(x=>x.cmd))
}
const {rows,tests}=generate()
assert.equal(csv(rows),read('scores.csv'))
assert.deepEqual(tests,parse('twins.json'))
assert.equal(tests.filter(r=>r.strict).length,4)
assert.ok(tests.every(r=>r.street.strict&&r.yard.content&&r.yard.direct))
const example=repairs()
assert.ok(example.every(r=>r.score.optimal))
const checked=confirm()
assert.equal(checked.length,9)
assert.ok(checked.every(r=>r.excess===8&&r.score.gas===6&&r.score.optimal&&r.score.changes===1))
assert.equal(csv(sessions()),read('visits.csv'))
const live=parse('visits.json')
assert.deepEqual(live.map(x=>x.id),Object.keys(assignments))
for(const [a,b] of [[701,705],[702,706]]){
  assert.equal(handout(assignments[a]),handout(assignments[b]))
}
for(const {id,...r} of live){
  const t=assignments[id],w=open(t,native)
  for(const {cmd,result} of r.log)assert.equal(w.send(cmd),result)
  assert.equal(w.active(),false)
  assert.deepEqual(r,w.close())
  const paired=[0,1].map(side=>native(t.kind,r.save,side))
  assert.equal(judge(t,r).success,r.shipped&&paired.every((v,i)=>v===books[t.kind].want[i]))
}
console.log('PASS Unnamed Navigator, 8 rules × 162 inherited editions, twin audits, controls, 64 native outcomes and 8 live sessions')
