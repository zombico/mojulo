import test from 'node:test'
import assert from 'node:assert/strict'
import {admit, empty, settle} from './cessation.mjs'
const request = {id:'first', demand:['v1/a','v1/a','v1/b','v1/c'], budget:2}
test('one grant, finite work, no renewal by delivery or completion', () => {
  let {state, work} = admit(empty(), request)
  assert.equal(work.length, 2)
  assert.deepEqual(state.events[0].deferred, ['v1/c'])
  assert.deepEqual(admit(state, request).work, [])
  state = settle(state, work[0], {ok:true,value:false})
  state = settle(state, work[1], {ok:false})
  assert.deepEqual(state.events[0].failed, ['v1/b'])
  assert.deepEqual(state.events[0].pending, [])
  assert.equal(settle(state, work[1], {ok:true,value:9}), state)
  assert.deepEqual(admit(structuredClone(state), {...request,budget:99}).work, [])
  const next = admit(state, {...request,id:'next'})
  assert.deepEqual(next.work.map(w=>w.key), ['v1/b','v1/c'])
})
test('unchanged evidence survives succession, revision separates old results', () => {
  const {state,work} = admit(empty(), {id:'old',demand:['x/A'],budget:1})
  const next = admit(state, {id:'move',demand:['x/B'],budget:1})
  assert.equal(next.work.length, 1)
  const late = settle(next.state, work[0], {ok:true,value:1})
  assert.deepEqual(late.events[1].pending, ['x/B'])
  const final = settle(late, next.work[0], {ok:true,value:2})
  assert.deepEqual(admit(final,{id:'return',demand:['x/A'],budget:1}).work, [])
  for (let i=0;i<10000;i++) assert.equal(admit(final,requestForMove()).work.length,0)
  function requestForMove(){return {id:'move',demand:['x/B'],budget:1}}
})
test('zero budget defers without dispatch and missing evidence cannot certify', () => {
  const a = admit(empty(), {...request,budget:0})
  assert.deepEqual(a.work, [])
  assert.equal(a.state.events[0].deferred.length, 3)
  const b = admit(empty(), request)
  assert.equal(settle(b.state, b.work[0], {ok:true}).receipts.length,0)
  assert.throws(()=>admit(empty(), {...request,budget:Infinity}))
})
import {checkGraph} from './cessation.mjs'
test('reject loops and unknown dependencies before running a resolver', () => {
  assert.throws(()=>checkGraph([['a',['a']]]),/Cyclic/)
  assert.throws(()=>checkGraph([['a',['b']],['b',['a']]]),/Cyclic/)
  assert.throws(()=>checkGraph([['a',['b']]]),/Unknown/)
  assert.deepEqual(checkGraph([['a',['b','c']],['c',['b']],['b',[]]]), ['b','c','a'])
})
