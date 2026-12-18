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
