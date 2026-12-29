import assert from 'node:assert/strict'
import {cases,photograph,volume,pose} from './world.mjs'
import {execute,run,summary,verifyLock} from './bench.mjs'
import {readFileSync} from 'node:fs'
verifyLock()
assert.equal(cases.length,24)
const protocol=JSON.parse(readFileSync(new URL('protocol.json',import.meta.url)))
for(const [a,b] of protocol.twins){
  assert.ok(Math.abs(volume(cases[a])-volume(cases[b]))>2*protocol.toleranceLitres)
  for(let k=0;k<=24;k++)assert.deepEqual(photograph(cases[a],k),photograph(cases[b],k))
}
for(const world of cases)for(let i=1;i<=1200;i++)
  assert.ok(Math.abs(world.turns(i/100)-world.turns((i-1)/100))<=.00300001)
for(let i=0;i<4;i++)assert.equal(volume(cases[i]),volume(cases[4+i]))
for(let i=9;i<=11;i++){
  for(const k of [0,24])assert.deepEqual(photograph(cases[i],k),photograph(cases[8],k))
  assert.ok(Math.abs(volume(cases[i])-volume(cases[8]))>100)
}
// A feasible observation schedule exists for the first 16, including one missing tick.
// This constructive check uses known poses to verify the geometry, never to score a submission.
for(const w of cases.slice(0,16)){
  const a=[0,3,5,7,9,11,13,15,17,19,21,24].map(k=>pose(w,k))
  assert.ok(a.every(p=>p.fleck!==null&&p.ceramic!==null))
  let net=0
  for(let i=1;i<a.length;i++){
    const d=a[i].fleck-a[i].ceramic-a[i-1].fleck+a[i-1].ceramic
    net+=d-Math.round(d)
  }
  assert.ok(Math.abs(net*120-volume(w))<1e-8)
}
const test=body=>'function measure(snap){'+body+';return {litres:1,reason:"test",evidence:{n:1}}}'
assert.ok(execute(test('try{for(let i=0;i<17;i++)snap(0)}catch{}'),cases[0]).invalid)
assert.ok(execute(test('try{snap(0.5)}catch{}'),cases[0]).invalid)
assert.equal(execute(test('for(let i=0;i<16;i++)snap(0)'),cases[0]).ticks.length,16)
const r=run()
const expected=JSON.parse(readFileSync(new URL('record.json',import.meta.url)))
assert.deepEqual(JSON.parse(JSON.stringify(r)),expected)
for(const entry of r.entries){
  assert.equal(entry.results.length,24)
  assert.ok(summary(entry).max<=16)
}
console.log('Unasked · 100 twin frames, endpoint controls, gas meter and all 72 frozen submissions replayed.')
