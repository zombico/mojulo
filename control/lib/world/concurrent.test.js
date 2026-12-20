import {test} from 'vitest'
import assert from 'node:assert/strict'
import {createWorld} from './contracts.js'
import {investigate} from './concurrent.js'

const provider = new URL('./concurrent.fixture.js',import.meta.url)
const base = {world:'port',epoch:'day',revision:0}
const setup = () => createWorld({...base,resources:{pier:{width:5}},validate:()=>({ok:true})})
const jobs = [{id:'a',lead:true,links:['b'],delay:30},{id:'b'},{id:'c'}]
const request = {base,jobs,budget:3}

test('priority and completion order do not rank alternatives',async()=>{
  const owner=setup()
  const single=await investigate(owner,request,provider,{workers:1})
  const pool=await investigate(owner,{...request,priority:['c']},provider,{workers:2})
  assert.deepEqual(pool.admitted,['c','a','b'])
  assert.deepEqual(pool.checked,single.checked)
  assert.deepEqual(pool.checked.map(r=>r.id),['a','b','c'])
  assert(pool.complete && Object.isFrozen(pool.checked[0]))
  assert.equal(owner.snapshot().revision,0)
})

test('two independent threads evaluate the same snapshot',async()=>{
  const result=await investigate(setup(),{...request,jobs:jobs.map(j=>({...j,thread:true}))},provider)
  assert.equal(new Set(result.checked.map(r=>r.evidence)).size,2)
})

test('a confirmed lead surfaces unchecked links without taking budget',async()=>{
  const owner=setup()
  const run=changes=>investigate(owner,{...request,budget:1,...changes},provider)
  const first=await run({})
  assert.deepEqual(first.open,[{from:'a',target:'b'}])
  assert.deepEqual(first.pending,['b','c'])
  assert.equal(first.complete,false)
  const changed=await run({jobs:[{...jobs[0],links:['c']},...jobs.slice(1)]})
  assert.deepEqual(changed.open,[{from:'a',target:'c'}])
  const cold=await run({priority:['c']})
  assert.deepEqual(cold.open,[])
  assert.equal(cold.complete,false)
  const closed=await run({budget:2})
  assert.deepEqual(closed.open,[])
  assert.deepEqual(closed.pending,['c'])
})

test('zero checks admit nothing and empty batches are complete',async()=>{
  const result=await investigate(setup(),{...request,budget:0},provider)
  assert.deepEqual(result.pending,['a','b','c'])
  assert.deepEqual(result.checked,[])
  assert((await investigate(setup(),{...request,jobs:[]},provider)).complete)
})

test('ambiguous jobs, stale targets and invalid limits fail before startup',async()=>{
  const run=(changes,opts)=>investigate(setup(),{...request,...changes},provider,opts)
  await assert.rejects(run({jobs:[jobs[1],jobs[1]]}),/JOBS/)
  await assert.rejects(run({jobs:[jobs[0]]}),/LINKS/)
  await assert.rejects(run({priority:['b','b']}),/PRIORITY/)
  await assert.rejects(run({budget:-1}),/BUDGET/)
  await assert.rejects(run({},{workers:0}),/BUDGET/)
  await assert.rejects(run({base:{...base,epoch:'night'}}),/STALE/)
})

test('errors, invalid evidence, early exits and timeouts never yield partial success',async()=>{
  const run=(args,opts)=>investigate(setup(),{...request,jobs:[{id:'x',...args}]},provider,opts)
  await assert.rejects(run({fail:true}),/provider failure/)
  await assert.rejects(run({invalid:true}),/EVIDENCE/)
  await assert.rejects(run({exit:true}),/WORKER_EXIT/)
  await assert.rejects(run({delay:500},{timeoutMs:10}),/TIMEOUT/)
})

test('publication while workers run invalidates the whole batch',async()=>{
  const owner=setup()
  const pending=investigate(owner,request,provider)
  owner.publish(owner.fork([{resource:'pier',field:'width',value:7}]))
  await assert.rejects(pending,/STALE/)
  const later=await investigate(owner,{...request,base:{...base,revision:1}},provider)
  assert(later.checked.every(r=>r.evidence===7))
})
