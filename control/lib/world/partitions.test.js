import {test} from 'vitest'
import assert from 'node:assert/strict'
import {partitions} from './partitions.js'
import {createWorld} from './contracts.js'
import {dispatch} from './workgroups.js'

const stage = {name:'size',fields:['width'],compute:({width}) => ({width})}
test('only declared fields enter a calculation and its key', () => {
  const {read,report} = partitions([{...stage,compute:input => {
    assert.deepEqual(Object.keys(input),['width'])
    assert(Object.isFrozen(input))
    return [input.width]
  }}],3)
  const a = read('size',{width:2,finish:'rust'})
  assert(Object.isFrozen(a))
  assert.equal(read('size',{width:2,finish:'ochre'}),a)
  assert.deepEqual(read('size',{width:'2'}),['2'])
  assert.deepEqual(report().size,{computed:2,reused:1,evicted:0,fields:['width']})
})

test('separate stages, cached nulls, false values and cold controls', () => {
  for (const capacity of [0,2]) {
    const {read,report} = partitions([{...stage,compute:()=>null},
      {...stage,name:'open',compute:()=>false}],capacity)
    for (let i=0;i<2;i++) {
      assert.equal(read('size',{width:0}),null)
      assert.equal(read('open',{width:0}),false)
    }
    assert.equal(report().open.reused,capacity?1:0)
    assert.equal(report().size.computed,capacity?1:2)
  }
})

test('least recently used eviction preserves results and old reports', () => {
  const {read,report} = partitions([stage],2)
  const before = report()
  for (const width of [1,2,1,3,1,2]) assert.deepEqual(read('size',{width}),{width})
  assert.equal(before.size.computed,0)
  assert.deepEqual(report().size,{fields:['width'],computed:4,reused:2,evicted:2})
})

test('invalid declarations and ambiguous inputs fail closed', () => {
  for (const n of [-1,0.5,undefined]) assert.throws(()=>partitions([stage],n),/CACHE_BUDGET/)
  assert.throws(()=>partitions([stage,stage],1),/STAGE/)
  for (const fields of [[],['a','a'],['']])
    assert.throws(()=>partitions([{...stage,fields}],1),/DEPENDENCIES/)
  const {read} = partitions([stage],1)
  assert.throws(()=>read('other',{}),/UNKNOWN_STAGE/)
  assert.throws(()=>read('size',{}),/MISSING_DEPENDENCY/)
  for (const width of [-0,Infinity,undefined,{},NaN])
    assert.throws(()=>read('size',{width}),/INVALID_DEPENDENCY/)
})

test('a failed computation leaves no reusable entry', () => {
  let calls = 0
  const {read,report} = partitions([{...stage,compute:()=>++calls===1?Promise.resolve(2):2}],1)
  assert.throws(()=>read('size',{width:1}),/INVALID_DATA/)
  assert.equal(read('size',{width:1}),2)
  assert.equal(report().size.reused,0)
})

test('reuse crosses workgroups but never crosses instructions or revisions', () => {
  const owner = createWorld({world:'w',epoch:'e',resources:{wall:{width:0}},validate:()=>({ok:true})})
  let offset = 0
  const kernel = {op:'fit',binding:{revision:'a',units:'m'},
    stages:[{...stage,compute:({width})=>width+offset}],
    prepare:(_,resources,read)=>({count:4,
      expand:i=>[{resource:'wall',field:'width',value:i%2}],
      evaluate:({wall})=>read('size',wall),verify:()=>true})}
  for (let i=0;i<3;i++) {
    offset = i
    const {world,epoch,revision} = owner.snapshot()
    const {view,receipt} = dispatch(owner,{version:1,op:'fit',reduce:'min',base:{world,epoch,revision},
      binding:kernel.binding,writes:[['wall','width']],
      budget:{lanes:4,width:1,finalists:1,entriesPerStage:2}},kernel)
    assert.equal(receipt.stages.size.computed,2)
    assert.equal(receipt.stages.size.reused,2)
    assert.equal(receipt.attempts[0].score,i)
    if (i===1) assert(owner.publish(view).ok)
  }
})
