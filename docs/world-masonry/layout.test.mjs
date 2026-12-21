import {make,compile,validate,moveJoint,svg} from './layout.mjs'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
for(const kind of ['field','ashlar','running']){
 const specimen=JSON.parse(readFileSync(new URL('layouts/'+kind+'.json',import.meta.url)))
 assert.deepEqual(make(kind),specimen)
 for(let seed=0;seed<48;seed++){
  const wall=make(kind,seed,8+seed%19)
  const stones=compile(wall)
  assert.equal(stones.length,new Set(stones.map(s=>s.id)).size)
  assert.equal(stones.filter(s=>s.kind==='arch').length,18)
  for(const {points} of stones){
   assert(points.length>=3)
   for(const [x,y] of points){
    assert(x>=0&&x<=6000&&y>=0&&y<=4350)
    if(y>1730&&y<2970)assert(Math.abs(x-3570)>=1255)
   }
  }
  const image=svg(wall)
  assert.deepEqual(JSON.parse(image.split('<metadata id="earth">')[1].split('</metadata>')[0]),wall)
  for(const s of stones)assert(image.includes('points="'+s.points.join(' ')+'"'))
 }
}
const state=make()
const previous=compile(state)
moveJoint(state,8,2,1387)
const next=compile(state)
assert.deepEqual(next.filter((s,i)=>JSON.stringify(s)!==JSON.stringify(previous[i])).map(s=>s.id),['r9s2','r9s3'])
state.rows[0].joints[2]=1
assert.throws(()=>validate(state))
console.log('144 layouts, shared joint, invalid input and embedded SVG data verified')
