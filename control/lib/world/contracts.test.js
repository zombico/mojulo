import {test} from 'vitest'
import assert from 'node:assert/strict'
import {createWorld, surfaceAddress} from './contracts.js'

const open = (validate = () => ({ok:true})) => createWorld({
  world:'harbour', epoch:'day-1', resources:{pier:{span:2, tint:{rgb:[1,2,3]}}, bridge:{span:3}}, validate
})
const edit = (value, resource = 'pier', field = 'span') => ({resource, field, value})

test('fork values, snapshots and reads cannot mutate sibling worlds', () => {
  const owner = open()
  const value = {rgb:[4,5,6]}
  const branch = owner.fork([edit(value,'pier','tint')])
  value.rgb[1] = 7
  const read = owner.read(branch,'pier',['tint'])
  assert.equal(read.value.tint.rgb[1],5)
  assert.throws(() => { read.value.tint.rgb[1] = 42 }, TypeError)
  assert.throws(() => { owner.snapshot().resources.bridge.span = 8 }, TypeError)
  assert.equal(owner.read(owner.fork(),'pier',['tint']).value.tint.rgb[1],2)
})

test('explicit picks retain origins and overlapping writes require agreement', () => {
  const owner = open()
  const a = owner.fork([edit(4),edit(7,'bridge')])
  const b = owner.fork([edit(5),edit(7,'bridge')])
  assert.throws(() => owner.compose([{view:a},{view:b}]), /CONFLICT/)
  const row = owner.compose([{view:a,pick:[['pier','span']]},{view:b,pick:[['bridge','span']]}])
  assert.deepEqual(row.changes.map(c => c.source), [a.id,b.id])
  assert.equal(owner.compose([{view:a},{view:a}]).changes.length,2)
  assert.throws(() => owner.compose([{view:b,pick:[['pier','tint']]}]), /MISSING_EDIT/)
  assert.equal(owner.snapshot().revision,0)
})

test('two individually acceptable changes can fail together without a partial write', () => {
  const owner = open(next => ({ok:next.pier.span + next.bridge.span <= 7}))
  const a = owner.fork([edit(4)]), b = owner.fork([edit(5,'bridge')])
  const start = owner.snapshot()
  assert.equal(owner.publish(owner.compose([{view:a},{view:b}])).ok,false)
  assert.deepEqual(owner.snapshot(),start)
  const receipt = owner.publish(a)
  assert.equal(receipt.nextRevision,1)
  assert.equal(owner.snapshot().resources.bridge,start.resources.bridge)
  assert.throws(() => owner.publish(b), /STALE/)
  assert.throws(() => owner.fork([edit(7)],start), /STALE/)
  assert.throws(() => owner.compose([{view:a}]), /STALE/)
})

test('observations depend on the exact fields, owner and revision', () => {
  const owner = open(), sibling = open(), base = owner.fork()
  const mark = owner.read(base,'pier',['span'])
  assert.ok(owner.matches(owner.fork([edit(null,'pier','tint')]),mark))
  assert.ok(!owner.matches(owner.fork([edit(3)]),mark))
  assert.ok(!sibling.matches(sibling.fork(),mark))
  assert.throws(() => sibling.publish(base), /FOREIGN_VIEW/)
  assert.throws(() => owner.publish({...base}), /FOREIGN_VIEW/)
  owner.publish(owner.fork([edit(2)]))
  assert.equal(owner.snapshot().revision,1)
  assert.ok(!owner.matches(owner.fork(),mark))
  assert.throws(() => owner.read(base,'pier',['span']), /STALE/)
})

test('unknown, duplicated and non-JSON fields fail closed', () => {
  const owner = open()
  assert.throws(() => owner.read(owner.fork(),'pier',['span','missing']), /UNKNOWN_FIELD/)
  assert.throws(() => owner.read(owner.fork(),'pier',['span','span']), /INVALID_FIELDS/)
  assert.throws(() => owner.fork([edit(1,'constructor')]), /UNKNOWN_FIELD/)
  assert.throws(() => owner.fork([edit(1),edit(2)]), /DUPLICATE/)
  const cycle = {}
  cycle.self = cycle
  for (const x of [cycle,undefined,Infinity,NaN,1n,new Map()]) {
    assert.throws(() => owner.fork([edit(x)]), /INVALID_DATA/)
  }
  assert.throws(() => owner.publish(owner.fork()), /EMPTY/)
  assert.equal(owner.snapshot().revision,0)
})

test('failed, malformed and reentrant validation leaves Prime untouched', () => {
  for (const validate of [() => { throw Error('offline') }, () => ({ok:1}),
    () => Promise.resolve({ok:true}), () => ({ok:true,score:NaN})]) {
    const owner = open(validate)
    assert.throws(() => owner.publish(owner.fork([edit(3)])))
    assert.equal(owner.snapshot().revision,0)
  }
  const owner = open(() => owner.publish(owner.fork([edit(4)])))
  assert.throws(() => owner.publish(owner.fork([edit(3)])), /REENTRANT/)
  assert.equal(owner.snapshot().revision,0)
})

test('reused surface keys cannot cross physical exports', () => {
  const stateKey = 'bellwater/market/1@19'
  const market = surfaceAddress({physicalRevision:'bellwater/19-vertical',stateKey})
  const revised = surfaceAddress({physicalRevision:'bellwater/19-edited',stateKey})
  const owner = createWorld({world:'bellwater',epoch:'first',resources:{[market]:{access:0}},
    validate:() => ({ok:true})})
  assert.equal(owner.read(owner.fork(),market,['access']).value.access,0)
  assert.throws(() => owner.read(owner.fork(),revised,['access']), /UNKNOWN_FIELD/)
  assert.throws(() => surfaceAddress({stateKey}), /INVALID_KEY/)
})
