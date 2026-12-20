import {test} from 'vitest'
import assert from 'node:assert/strict'
import {mount, step, vertical} from './surface-retention.js'

function patch(id,x,y,width,role='occluder') {
  return {id,stateKey:id,role,origin:[x,y,0],u:[0,0,1],v:[width,0,0],areaM2:width,
    outward:[0,1,0],corners:[[x,y,0],[x,y,1],[x+width,y,1],[x+width,y,0]]}
}
const deck=patch('deck',0,0,2,'receiver')
const roof=patch('roof',0,2,1)
const water = field => field.store.report().retained[0].volume

test('moving the cover updates direct rain without contaminating previous held water',()=>{
  const a=mount([roof,deck])
  const b=mount([deck,patch('roof',1,2,1)])
  const left=a.get('deck'), right=b.get('deck')
  assert.equal(left.access.length,3200)
  assert.equal(left.access.reduce((sum,v)=>sum+v,0),1600)
  assert.ok(left.access.every((v,i)=>v+right.access[i]===1))
  step(a)
  assert.equal(water(right),0)
  assert.ok(Math.abs(water(left)-.001)<1e-12)
  step(b)
  assert.equal(water(left),water(right))
})

test('vertical pruning retains low obstructions and excludes buried or distant patches',()=>{
  const low=patch('low',0,.12,1)
  const patches=[deck,low,patch('below',0,-1,1),patch('far',4,1,1)]
  assert.deepEqual(vertical(patches),[deck,low])
  assert.deepEqual(mount(patches).get('deck').access,mount([deck,roof]).get('deck').access)
})

test('triangular cover blocks one half including the diagonal and ties use stable IDs',()=>{
  const p=patch('triangle',0,1,1)
  p.corners.splice(2,1)
  const square=patch('square',0,0,1,'receiver')
  const field=mount([square,p]).get('square')
  assert.equal(field.access.reduce((sum,v)=>sum+v,0),780)
  const tie=patch('a',0,0,1)
  assert.ok(mount([square,tie]).get('square').access.every(v=>v===0))
  assert.throws(()=>mount([square,square]),/receiver key/)
})
