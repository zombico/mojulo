import {test} from 'vitest'
import assert from 'node:assert/strict'
import {DatabaseSync} from 'node:sqlite'
import {mkdtempSync,rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {openSessionMemory,memoryRule} from './session-memory.js'
import {createContactRouter} from './contact.js'
import {createWorld} from './contracts.js'
import {createClocks} from './clocks.js'

const key={project:'test',concept:'limit',scope:'water',revision:'0',code:'3'}
const event={key,source:'trial-1',kind:'match',answer:0,detail:'branch/01'}
function exercise(fn) {
  const db=new DatabaseSync(':memory:')
  try { fn(openSessionMemory(db,{capacity:1})) } finally { db.close() }
}

test('trial identity is idempotent and divergent retries roll back',()=>exercise(m=>{
  assert.equal(m.record([event,event]),1)
  assert.throws(()=>m.record([{...event,source:'new'},{...event,answer:1}]),/SOURCE_CONFLICT/)
  assert.equal(m.evidence(key).length,1)
  assert.equal(m.votes(key)[0].matches,1)
}))

test('misses retain lineage and do not create a vote',()=>exercise(m=>{
  m.record([{...event,kind:'miss'}])
  assert.equal(m.recall(key).status,'missing')
  assert.equal(m.evidence(key)[0].detail,'branch/01')
  assert.throws(()=>m.evidence(key,65),/INVALID_LIMIT/)
}))

test('old revisions and unrelated projects cannot inherit an answer',()=>exercise(m=>{
  m.record([{...event,kind:'verified'}])
  for(const field of Object.keys(key)) assert.equal(m.recall({...key,[field]:'other'}).status,'missing')
  assert.equal(m.size(),1)
  assert.equal(m.recall(key).answer,0)
  assert.throws(()=>m.votes(key)[0].matches=20,TypeError)
}))

test('verified conflicts abstain even if votes are unequal',()=>exercise(m=>{
  const e={...event,kind:'verified'}
  m.record([e,{...e,source:'2'},{...e,source:'3',answer:1}])
  assert.equal(m.recall(key).status,'conflict')
  assert.equal(memoryRule(m,()=>key)({}),undefined)
}))

test('weak matches require independent evidence or a fresh moment',()=>exercise(m=>{
  m.record([event])
  assert.equal(m.recall(key).status,'unconfirmed')
  assert.equal(memoryRule(m,()=>key,(_,rows)=>rows.length===1?false:undefined)({}),false)
  const owner=createWorld({world:'w',epoch:'a',resources:{},validate:()=>({ok:true})})
  const clock=createClocks({owner,initial:0,step:s=>s,spacing:0})
  const router=createContactRouter({clock,capacity:0,routes:[
    {name:'limit',fields:['code'],local:memoryRule(m,()=>key)}]})
  assert.equal(router.poll({code:'3'},()=>[1]).sources.limit,'review')
  m.record([{...event,source:'proof',answer:1,kind:'verified'}])
  assert.equal(router.poll({code:'3'}).answers.limit,1)
  assert.equal(clock.status().moments,1)
}))

test('a second connection refreshes cached answers and cannot write in read-only mode',()=>{
  const dir=mkdtempSync(join(tmpdir(),'seeds-'))
  const path=join(dir,'test.sqlite')
  const db=new DatabaseSync(path)
  const writer=openSessionMemory(db)
  const ro=new DatabaseSync(path,{readOnly:true})
  try {
    const reader=openSessionMemory(ro,{readOnly:true})
    assert.equal(reader.recall(key).status,'missing')
    writer.record([{...event,kind:'verified'}])
    assert.equal(reader.recall(key).answer,0)
    assert.throws(()=>reader.record([event]),/READ_ONLY/)
  } finally {ro.close();db.close();rmSync(dir,{recursive:true,force:true})}
})
