import assert from 'node:assert/strict'
import {coarseLayers,resolveMerit,fullLayers,adaptiveMerit} from '../../world/render/unified-merit.mjs'

for(const [w,h] of [[8,8],[32,16],[16,32],[512,288]]){
  const base=(x,y,p,k)=>{p[k]=182;p[k+1]=31;p[k+2]=82;p[k+3]=255}
  const empty=(x,y,p,k)=>p.fill(0,k,k+4)
  const still=[base,empty,empty]
  const plan=coarseLayers(w,h,still)
  for(const layer of plan.layers){
    assert.equal(layer.length,w*h*4)
    assert.ok(layer.every(Number.isFinite))
  }
  const result=resolveMerit(plan,still,64,'adaptive')
  assert.equal(result.spent,0)
  assert.deepEqual(result.rgb,fullLayers(w,h,still))
  const tip=(x,y,p,k)=>{
    empty(x,y,p,k)
    if(y>=h-2)p[k]=p[k+3]=255
  }
  const samplers=[base,empty,tip],edge=coarseLayers(w,h,samplers)
  const learn=adaptiveMerit()
  for(let t=0;t<4;t++){
    const checked=learn(edge,samplers,w*h)
    assert.ok(checked.gains.every(Number.isFinite))
    assert.equal(checked.counts[2],w/8)
    assert.deepEqual(checked.rgb,fullLayers(w,h,samplers))
  }
}
console.log('Layer dimensions, bottom row, empty demand and repeated feedback passed')
