import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {compose} from '../../1228a/gauntlet/resonance.mjs'
import {instruments,record,requests} from './instruments.mjs'
import {orders,generate,pool,csv,worlds} from './replay.mjs'
import {navigate,testSeeds,ordered,gas} from './navigate.mjs'
import {sides} from './sides.mjs'
import {trial} from './live.mjs'

const read=name=>readFileSync(new URL(name,import.meta.url),'utf8')
const decks=Array.from(instruments())
assert.deepEqual(decks.map(record),worlds)
const {compact,wide}=orders()
assert.equal(new Set(compact.map(x=>x.join(''))).size,126*8)
assert.equal(new Set(wide.map(x=>x.join(''))).size,18)
for(const d of worlds){
  for(const [j,want] of requests[d.kind].entries()){
    for(const order of compact){
      const native=compose({want},order,i=>({invariant:true,runs:d.evidence[i].map(outcome=>({outcome}))}))
      const matches=order.filter(k=>d.matches[j].includes(k))
      assert.deepEqual(native.decisions.filter(o=>o.viable).map(o=>o.proposal),matches)
      assert.equal(native.status,!matches.length?'unmet':matches.length===1?'selected':'ambiguous')
      assert.equal(native.seed,matches.length===1?matches[0]:null)
    }
  }
}

// Replay receipts without the lookup table. Verify every charged side and
// re-evaluate the whole slate independently with the original paired API.
const receipts=JSON.parse(read('trials.json'))
for(const t of receipts){
  const d=decks.find(d=>d.name===t.name)
  const j=requests[d.kind].findIndex(w=>w.join()===t.want.join())
  const actual=await trial(t.name,j,t.rule,t.order)
  assert.deepEqual(actual,t)
  const indices=Array.from(t.order,Number)
  const full=compose({want:t.want},indices.map(i=>d.seeds[i]),d.pair)
  if(t.status!=='unfinished'){
    assert.equal(t.status,full.status)
    assert.deepEqual(t.seed,full.seed)
  }else assert.equal(t.seed,null)
  assert.equal(new Set(t.history.map(h=>[h.option.id,h.side].join())).size,t.cost)
  assert.ok(t.cost<=gas)
  for(const h of t.history)
    assert.equal(h.outcome,full.decisions[h.option.id].observations.runs[h.side].outcome)
  for(const i of t.matches)assert.ok(full.decisions[i].viable)
}
assert.deepEqual(receipts.map(r=>r.status),['ambiguous','selected','selected','unfinished','unmet','unfinished'])
const fake={kind:'crossing',want:['safe','safe'],fields:worlds[0].fields.slice(0,4)}
const partial=navigate({...fake,choose:ordered,budget:1,read:()=>'safe'})
assert.equal(partial.status,'unfinished')
assert.deepEqual(partial.matches,[])
assert.throws(()=>navigate({...fake,choose:()=>[0,0],read:()=>'safe'}),/Invalid measurement/)
assert.throws(()=>navigate({...fake,budget:7}),/budget/)
assert.throws(()=>testSeeds({...decks[0],read:()=>({invariant:false})},[0,1,2,3],fake.want,ordered),/invariant/)
assert.equal(navigate({...fake,choose:ordered,read:()=>'blocked'}).status,'unmet')

const diagnostic=sides()
assert.equal(csv(diagnostic),read('sides.csv'))
const rows=generate()
assert.equal(csv(rows),read('rows.csv'))
const summary=pool(rows)
assert.equal(csv(summary),read('summary.csv'))
const both=summary.filter(r=>r.kind==='both')
const early=both.find(r=>r.mode==='early'),live=both.filter(r=>r.mode==='live')
assert.equal(early.settled,diagnostic.reduce((n,r)=>n+r.left,0))
assert.equal(early.affordable,diagnostic.reduce((n,r)=>n+r.affordable,0))
assert.equal(live.length,8)
assert.ok(live.every(r=>r.found===r.solvable&&r.found>early.found&&r.settled>early.settled))
assert.equal(live.filter(r=>r.settled===r.affordable).length,4)
console.log('PASS Steel Thread, 54 native pairs, six live replays, 8 rules, 432 discovery and 24,192 certification cases per method')
