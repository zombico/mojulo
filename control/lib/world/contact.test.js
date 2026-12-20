import {test} from 'vitest'
import assert from 'node:assert/strict'
import {createWorld} from './contracts.js'
import {createClocks} from './clocks.js'
import {createContactRouter} from './contact.js'

function setup(spacing=1) {
  const owner=createWorld({world:'canal',epoch:'a',resources:{gate:{open:false}},validate:()=>({ok:true})})
  const clock=createClocks({owner,initial:0,step:n=>n+1,spacing})
  const change=()=>owner.publish(owner.fork([{resource:'gate',field:'open',value:true}]))
  return {clock,change}
}
const route={name:'rain',fields:['wet']}
const dry={wet:false}, wet={wet:true}

test('local evidence and unrelated observations do not open a moment',()=>{
  const {clock}=setup()
  const router=createContactRouter({clock,routes:[{...route,local:x=>x.wet?undefined:false}]})
  assert.equal(router.poll(dry).sources.rain,'local')
  assert.equal(router.poll({...dry,wind:9}).sources.rain,'reuse')
  assert.equal(clock.status().moments,0)
  const answer=router.poll(wet,requests=>{
    assert.deepEqual(requests,[{name:'rain',input:wet}])
    clock.think(2)
    return [true]
  })
  assert.equal(answer.moment.work,3)
  assert.equal(router.poll(dry).answers.rain,false)
  assert.equal(clock.status().moments,1)
})

test('batch misses into one moment and recompute only changed dependencies',()=>{
  const {clock}=setup()
  const router=createContactRouter({clock,routes:[route,{name:'view',fields:['camera']}]})
  const first=router.poll({...dry,camera:0},()=>[1,2])
  assert.deepEqual(first.answers,{rain:1,view:2})
  assert.equal(clock.status().moments,1)
  clock.advance(1)
  const next=router.poll({...dry,camera:1},requests=>{
    assert.deepEqual(requests.map(x=>x.name),['view'])
    return [3]
  })
  assert.deepEqual(next.answers,{rain:1,view:3})
})

test('a transient contact can disappear before eligibility and is not replayed',()=>{
  const {clock}=setup(3)
  const router=createContactRouter({clock,routes:[route]})
  router.poll(dry,()=>[0])
  clock.advance(1)
  assert.equal(router.poll(wet).status,'deferred')
  clock.advance(1)
  const recovered=router.poll(dry)
  assert.equal(recovered.since,1)
  assert.equal(recovered.answers.rain,0)
  clock.advance(1)
  assert.equal(router.poll(dry).since,null)
  assert.equal(clock.status().moments,1)
})

test('a pending request receives only the latest facts after spacing',()=>{
  const {clock}=setup(4)
  const router=createContactRouter({clock,routes:[route]})
  router.poll({wet:0},()=>[0])
  for(let i=1;i<=3;i++) {
    clock.advance(1)
    assert.equal(router.poll({wet:i}).since,1)
  }
  clock.advance(1)
  const last=router.poll({wet:4},([r])=>[r.input.wet])
  assert.equal(last.answers.rain,4)
  assert.equal(last.since,1)
  assert.equal(clock.status().moments,2)
})

test('revision scope defaults to conservative invalidation',()=>{
  const {clock,change}=setup()
  const router=createContactRouter({clock,routes:[route,{...route,name:'stable',revisionIndependent:true}]})
  router.poll(dry,()=>[0,1])
  change()
  clock.advance(1)
  assert.deepEqual(router.poll(dry,()=>[2]).sources,{rain:'review',stable:'reuse'})
})

test('misses after eviction, typed keys and a disabled cache',()=>{
  const {clock}=setup(0)
  const router=createContactRouter({clock,routes:[route],capacity:1})
  for(const value of [1,'1',1]) assert.equal(router.poll({wet:value},()=>[value]).sources.rain,'review')
  const off=createContactRouter({clock,routes:[route],capacity:0})
  for(let i=0;i<2;i++) assert.equal(off.poll(dry,()=>[0]).sources.rain,'review')
})

test('failed or stale review installs no evidence and releases the moment',()=>{
  const {clock,change}=setup(0)
  const router=createContactRouter({clock,routes:[{...route,revisionIndependent:true}]})
  assert.throws(()=>router.poll(wet,()=>{clock.advance(1);return [1]}),/STALE_CONTACT/)
  assert.throws(()=>router.poll(wet,()=>{change();return [1]}),/STALE_CONTACT/)
  assert.throws(()=>router.poll(wet,()=>router.poll(wet)),/BUSY/)
  assert.throws(()=>router.poll(wet,()=>[]),/INVALID_ANSWERS/)
  assert.throws(()=>router.poll(wet,()=>[NaN]),/INVALID_OBSERVATION/)
  assert.equal(clock.status().active,null)
  assert.equal(router.poll(wet,()=>[0]).sources.rain,'review')
})

test('missing and ambiguous dependencies fail before waking',()=>{
  const {clock}=setup()
  assert.throws(()=>createContactRouter({clock,routes:[route,route]}),/INVALID_ROUTE/)
  const router=createContactRouter({clock,routes:[route]})
  assert.throws(()=>router.poll({}),/MISSING_FACT/)
  assert.throws(()=>router.poll({wet:{}}),/INVALID_OBSERVATION/)
  assert.equal(clock.status().moments,0)
})

test('partial evidence cannot leak from a malformed batch',()=>{
  const {clock}=setup(0)
  const router=createContactRouter({clock,routes:[route,{name:'second',fields:['wet']}]})
  assert.throws(()=>router.poll(wet,()=>[true,{}]),/INVALID_OBSERVATION/)
  const result=router.poll(wet,requests=>requests.map(()=>false))
  assert.deepEqual(result.sources,{rain:'review',second:'review'})
})

test('a delayed review never overwrites Prime or a newer moment',()=>{
  const {clock}=setup(0)
  const router=createContactRouter({clock,routes:[route]})
  assert.throws(()=>router.poll(wet,()=>{
    clock.close()
    clock.open()
    return [true]
  }),/MOMENT_CHANGED/)
  assert.equal(clock.status().active.id,2)
  assert.equal(clock.status().revision,0)
})
