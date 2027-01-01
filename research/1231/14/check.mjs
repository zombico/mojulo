import assert from 'node:assert/strict'
import {harbourWorld,previewRecipe} from '../../../world/index.mjs'
import {stageEligible,stageStats} from '../../../world/stage-node.mjs'
import {assessRoom} from '../../../world/stage-checks.mjs'
import {archive,cases,camera,bad} from './cases.mjs'
const def=harbourWorld(),ref='sk_9jqmxmp62e'
const original=structuredClone({def,archive,cases})
const preview=(manifest,camera)=>previewRecipe(def,'Quay',{ref,manifest},{camera})
const codes=r=>r.findings.map(f=>f.code)
for(const [k,m] of Object.entries(archive)){
  const r=preview(m).review
  assert.equal(r.status,'reviewed')
  assert.equal(r.resident,k==='cli6')
  assert.equal(stageEligible(m),r.resident)
  assert(codes(r).includes('wall'))
  assert(r.objects.every(o=>o.finish===null))
}
const previous=preview(archive.cli6).review.objects[1]
assert.deepEqual([previous.outerMm,previous.wallMm],[25,-225])
const large=preview(archive.mcp6).review.objects[1]
assert.deepEqual([large.wallMm,large.ceilingMm],[-530,-100])
for(const code of ['wall','ceiling','bounds-overlap'])assert(codes(preview(bad).review).includes(code))
const expected={control:[],wall:['wall'],blocked:['sightline','sightline'],
  kit:Array(3).fill('finish-unassigned'),palette:['palette-cast'],
  reach:Array(3).fill('no-direct-reach'),excess:['live-capacity']}
for(const [k,m] of Object.entries(cases)){
  const a=preview(m,camera),b=preview(m)
  assert.deepEqual(codes(a.review),expected[k])
  assert.deepEqual(a.pin,b.pin)
  assert(!('review' in a.pin))
  assert.deepEqual(a.review,preview(m,camera).review)
}
assert.deepEqual(codes(preview(cases.control).review),[])
assert.equal(preview(cases.control).review.objects[1].wallMm,175)
assert.deepEqual(preview(cases.excess,camera).review.resources.outside,[2,0])
assert.equal(preview(cases.blocked,camera).review.objects[0].sample.hit,'steel')
assert.equal(preview(cases.control,{...camera,target:camera.pos}).review.status,'unknown')
assert.equal(assessRoom(cases.control,{},()=>{throw Error('offline')}).status,'unknown')
assert.equal(assessRoom({...cases.control,rooms:[]},{}).status,'unknown')
for(const radius of [0,undefined]){
  const m=structuredClone(cases.reach)
  m.lights[0].radius=radius
  const r=preview(m).review
  assert(r.objects.every(o=>o.candidates===null))
  assert(!codes(r).includes('no-direct-reach'))
}
assert.deepEqual({def,archive,cases},original)
assert.equal(stageStats().compiled,0)
console.log('14 · workshop history, contrasts, uncertainty, pin identity, zero compiles passed')
