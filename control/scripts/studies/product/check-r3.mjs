import {test} from 'node:test'
import assert from 'node:assert/strict'
import {cavityLitres,r3,seating} from './r3-fit.mjs'
test('R3 nominal and competing contacts',()=>{
  assert.equal(seating().margin,1)
  assert.equal(seating().status,'Nominal seat')
  assert.equal(seating(-4).lift,1.5)
  assert.equal(seating(-4).status,'Pot suspended')
  assert.equal(seating(-2.5).status,'Tolerance review')
  assert.equal(seating(2).status,'Tolerance review')
  assert.equal(seating(4).head,-1)
  assert.equal(seating(4).status,'Lid interference')
  assert.equal(seating(0,{...r3,opening:90}).status,'Radial interference')
  assert.throws(()=>seating(NaN))
})
test('gross volume uses the inner profile in mm',()=>{
  assert.ok(Math.abs(cavityLitres([[100,0],[100,100]])-Math.PI)<1e-9)
  assert.ok(cavityLitres()>2 && cavityLitres()<2.6)
})

import {model,cycle,areaMm2,ventDrop} from './r3-thermal.mjs'
import {bed,waterHeight} from './r3-bed.mjs'
import {vayoEnvelope,vayoPoints} from '../../../lib/graph/rupa/vayo.js'
test('R3 conserves mass and energy through heat, boiling and hold',()=>{
  const a=cycle()
  assert.ok(a.boiledAt>0 && a.boiledAt<a.warmAt && a.warmAt<model.minutes*60)
  let steam=0
  for(const s of a.samples){
    steam+=s.steam
    assert.ok(Math.abs(s.balance)<1e-5)
    assert.ok(Math.abs(s.absorbed+s.escaped+s.free-model.waterKg)<1e-10)
    assert.ok(Math.abs(steam-s.escaped)<1e-10)
    assert.ok(s.free>=0&&s.steam>=0&&s.pa>=0&&s.absorbed>=0)
  }
  const b=cycle({dt:.125})
  assert.ok(Math.abs(a.boiledAt-b.boiledAt)<1)
  assert.ok(Math.abs(a.warmAt-b.warmAt)<1)
  assert.ok(Math.abs(a.samples.at(-1).wh-b.samples.at(-1).wh)<.1)
  const coast=cycle({keepWarm:false})
  assert.ok(coast.samples.at(-1).bulk<a.samples.at(-1).bulk)
  assert.equal(coast.samples[900].bulk,a.samples[900].bulk)
})
test('R3 vent pressure drop follows area and is unavailable outside model',()=>{
  const a=cycle(),b=cycle({open:.5})
  assert.ok(Math.abs(areaMm2-84.867)<.01)
  const t=900
  assert.ok(a.samples[t].pa>0)
  assert.equal(a.samples[t].pa*4,b.samples[t].pa)
  assert.equal(ventDrop(.0001,0).pa,null)
  assert.equal(ventDrop(.002).pa,null)
  assert.throws(()=>cycle({open:0}))
  assert.throws(()=>cycle({offset:4}))
  assert.throws(()=>cycle({dt:0}))
})
test('lost plate contact reaches the hypothetical guard before boiling',()=>{
  const a=cycle({offset:-4})
  assert.ok(a.stopAt>0 && a.boiledAt===null)
  assert.equal(a.samples.at(-1).escaped,0)
  assert.equal(a.samples.at(-1).phase,'Stop')
})
test('Earth redistributes a fixed bed volume, Vayo yields reproducible tracers',()=>{
  const a=bed(0),b=bed(1)
  assert.ok(a.moved>0&&b.moved>0&&a.bulk<b.bulk)
  for(const f of [a,b]){
    assert.ok(Math.abs(f.volumeError)<1e-12)
    assert.equal(waterHeight(f,0),0)
    assert.ok(waterHeight(f,.23)>waterHeight(f,.12))
  }
  const env=vayoEnvelope([0,0,0]),spray={count:8,life:2,size:1,flow:'smoke'}
  const plume=vayoPoints(spray,env,1,true)
  assert.deepEqual(plume,vayoPoints(spray,env,1,true))
  assert.ok(plume.every(p=>p.p[2]>0))
})
