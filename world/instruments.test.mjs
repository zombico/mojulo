import assert from 'node:assert/strict'
import {measure,instrumentList,replayObservation,compareObservations} from './instruments.mjs'
import {results} from '../research/1228d1/robotics/01/score.mjs'
import {investigate} from '../research/1228d1/science/investigate.mjs'
import {support} from '../research/1228d1/science/bridge.mjs'

const copy=v=>JSON.parse(JSON.stringify(v))
const list=instrumentList()
assert.equal(list.length,9)
for(const {name,request} of list){
  const m=measure(name)
  assert.deepEqual(measure(name,request),m)
  assert.deepEqual(replayObservation(copy(m)),m)
  assert.deepEqual(replayObservation(copy(m.pair)),m)
  for(const change of [v=>v.revision='old',v=>v.pair.units={},v=>v.pair.frame='elsewhere',
    v=>v.pair.assumptions=[],v=>v.changed=[],v=>v.pair.trial.result={}]){
    const edited=copy(m)
    change(edited)
    assert.throws(()=>replayObservation(edited))
  }
}
const h=measure('hydro')
const widget={version:'hydro-split/1',base:[60,100,20,80],trial:[60,100,40,80]}
assert.deepEqual(replayObservation(widget),h)
assert.equal(h.pair.trial.result.delta_m3,-1200)
assert.equal(h.pair.trial.result.MW,2*h.pair.reference.result.MW)
const alternate=measure('hydro',{base:h.pair.reference.input,change:{spill:60,turbine:40}})
assert.deepEqual(compareObservations(h,alternate).changed,['spill'])
assert.equal(compareObservations(h,measure('hydro',{base:h.pair.reference.input,change:{spill:40}})).scope,'joint change')
assert.throws(()=>compareObservations(h,measure('hydro',{base:h.pair.trial.input,change:{turbine:35}})),/reference/)
assert.throws(()=>compareObservations(h,measure('bridge')),/instruments/)
assert.throws(()=>measure('hydro',{base:{...h.pair.reference.input,flow:0},change:{head:55}}),/fields/)
assert.throws(()=>measure('hydro',{base:h.pair.reference.input,change:{turbine:540}}),/storage/)
assert.throws(()=>measure('step',{base:list[2].request.base,change:{transfer:true,time:1.8}}),/Hold/)
const mismatch=investigate(support,{mass:200,plan:'lock',x:0},{plan:'shore',mass:201})
assert.throws(()=>replayObservation(mismatch),/Hold/)
const {reference:a,trial:b}=measure('bridge').pair
assert.equal(a.result.eastReserve,-69)
assert.equal(b.result.mode,'hold')
const l=measure('lever').pair
assert.equal(l.reference.result.workIn,l.trial.result.workIn)
assert.equal(l.reference.result.effort,2*l.trial.result.effort)
assert.throws(()=>measure('lever',{base:l.reference.input,change:{effortArm:-1}}))
assert.ok(measure('arm').pair.trial.result.maxError<1e-8)
assert.throws(()=>measure('arm',{base:{pickup:-99,binX:40},change:{binX:-98}}))
const step=measure('step').pair
assert.deepEqual(step.reference.result.feet,step.trial.result.feet)
assert.notDeepEqual(step.reference.result.pelvis,step.trial.result.pelvis)
let runs=0
for(const phase of ['before','after'])for(const {id,pairs} of results(phase))for(const {pair} of pairs){
  const m=replayObservation(copy(pair))
  assert.equal(m.machine.body.id,phase+'/'+id)
  for(const side of ['reference','trial']){
    const samples=m.machine.samples[side],result=m.pair[side].result
    assert.equal(samples.length,result.ticks)
    assert.ok(samples.every((s,i)=>s.tick===i+1))
    assert.deepEqual(result,copy(pair[side].result))
    runs++
  }
}
const original=measure('grove')
const body=measure('grove',{body:'after/a',controller:'before/a'})
const next=measure('grove',{body:'after/a',controller:'after/a'})
assert.equal(original.pair.trial.result.pass,false)
assert.equal(body.pair.trial.result.pass,true)
assert.deepEqual(compareObservations(original,body).changed,['body'])
assert.deepEqual(compareObservations(body,next).changed,['controller'])
assert.equal(compareObservations(original,next).scope,'joint change')
assert.throws(()=>measure('grove',{body:'../a',controller:'before/a'}),/bundled/)
assert.throws(()=>measure('grove',{body:'before/a',controller:'before/a',script:'anything'}),/fields/)
const forged=copy(next)
forged.machine.samples.trial[0].code='target'
assert.throws(()=>replayObservation(forged),/evidence/)
assert.throws(()=>compareObservations(original,measure('leaves')),/instruments/)
console.log('PASS nine instruments, source and input guards, paired comparisons and',runs,'archived Willowmere runs')
