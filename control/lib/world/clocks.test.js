import {test} from 'vitest'
import assert from 'node:assert/strict'
import {createWorld} from './contracts.js'
import {createClocks} from './clocks.js'

function setup(options={}) {
  const owner=createWorld({world:'canal',epoch:'storm',resources:{gate:{flow:1}},
    validate:next=>({ok:next.gate.flow>=0})})
  const view=flow=>owner.fork([{resource:'gate',field:'flow',value:flow}])
  const clock=createClocks({owner,initial:{volume:0},spacing:4,maxPause:2,
    step:(s,t,r)=>({volume:s.volume+r.gate.flow}),...options})
  return {owner,view,clock}
}

test('quiet ticks do not spend attention or create revisions',()=>{
  const {clock}=setup()
  clock.advance(100)
  assert.equal(clock.status().moments,0)
  clock.open()
  clock.think(6)
  assert.equal(clock.close().work,7)
  assert.equal(clock.advance(3),3)
  assert.throws(()=>clock.open(),/SPACING/)
  clock.advance(1)
  assert(clock.status().eligible)
  assert.equal(clock.status().revision,0)
  assert.equal(clock.read().state.volume,104)
  assert.equal(clock.status().cognitive,7)
})

test('two branches have independent cursors and cannot publish future water',()=>{
  const {clock,view}=setup()
  clock.advance(2)
  clock.open()
  const a=clock.branch(view(2)), b=clock.branch(view(3))
  const result=clock.forecast(a,5)
  assert.equal(result.tick,7)
  result.state.volume=100
  assert.equal(clock.forecast(b,1).state.volume,5)
  assert.equal(clock.forecast(a,1).state.volume,14)
  assert.equal(clock.status().speculative,7)
  const {receipt,moment}=clock.commit(b)
  assert(receipt.ok)
  assert.equal(moment.branches,2)
  assert.equal(clock.status().world,2)
  assert.equal(clock.read().state.volume,2)
  clock.advance(4)
  assert.equal(clock.read().state.volume,14)
  clock.open()
  assert.throws(()=>clock.forecast(a,1),/FOREIGN_BRANCH/)
})

test('a pause consumes a bounded number of pulses with no catch-up',()=>{
  const {clock,view}=setup()
  assert.throws(()=>clock.open({pause:3}),/PAUSE_LIMIT/)
  clock.open({pause:2})
  const b=clock.branch(view(2))
  assert.equal(clock.advance(1),0)
  clock.think(2)
  clock.forecast(b,20)
  assert.equal(clock.status().active.pauseLeft,1)
  assert.equal(clock.advance(3),2)
  assert.equal(clock.status().paused,2)
  assert.equal(clock.read().state.volume,2)
  assert.throws(()=>clock.commit(b),/STALE_MOMENT/)
  assert.throws(()=>clock.branch(view(1)),/STALE_MOMENT/)
  clock.close()
  assert(!clock.status().eligible)
})

test('publication ends a pause early and cannot bypass the quiet interval',()=>{
  const {clock,view}=setup()
  clock.open({pause:2})
  clock.advance(1)
  assert(clock.commit(clock.branch(view(4))).receipt.ok)
  assert.equal(clock.advance(1),1)
  assert.equal(clock.read().state.volume,4)
  assert.equal(clock.status().paused,1)
  assert.throws(()=>clock.open(),/SPACING/)
})

test('a rejected candidate leaves the moment open for alternatives',()=>{
  const {clock,owner,view}=setup()
  clock.open()
  const bad=clock.branch(view(-1)), good=clock.branch(view(3))
  assert.equal(clock.forecast(bad,1).state.volume,-1)
  assert.equal(clock.commit(bad).receipt.ok,false)
  assert.equal(owner.snapshot().revision,0)
  assert(clock.commit(good).receipt.ok)
  assert.equal(owner.snapshot().revision,1)
  assert.throws(()=>clock.commit(bad),/NO_MOMENT/)
})

test('foreign views, forged handles and changed revisions cannot commit',()=>{
  const {clock,view,owner}=setup()
  clock.open()
  assert.throws(()=>clock.branch(setup().view(2)),/FOREIGN_VIEW/)
  const a=clock.branch(view(2))
  assert.throws(()=>clock.commit({...a}),/FOREIGN_BRANCH/)
  owner.publish(view(4))
  assert.throws(()=>clock.commit(a),/STALE_MOMENT/)
  assert.equal(clock.status().world,0)
  assert.equal(owner.snapshot().resources.gate.flow,4)
})

test('invalid counts and failed step batches do not partially advance clocks',()=>{
  const {clock,view}=setup({step:(s,t)=>{
    s.volume++
    if(t===1) throw Error('interrupted')
    return s
  }})
  for(const count of [-1,.1,Infinity,NaN,Number.MAX_SAFE_INTEGER+1])
    assert.throws(()=>clock.advance(count),/INVALID_COUNT/)
  clock.open({pause:1})
  const a=clock.branch(view(2))
  const start=clock.read()
  assert.throws(()=>clock.advance(3),/interrupted/)
  assert.throws(()=>clock.forecast(a,2),/interrupted/)
  assert.deepEqual(clock.read(),start)
  assert.equal(clock.forecast(a,1).state.volume,1)
  assert.equal(clock.advance(1),0)
})

test('a host cannot reenter a step and reads are detached',()=>{
  const {clock}=setup({step:s=>{clock.close();return s}})
  clock.open()
  clock.read().state.volume=10
  assert.throws(()=>clock.advance(1),/BUSY/)
  assert.equal(clock.read().state.volume,0)
  assert.equal(clock.status().moments,1)
})
