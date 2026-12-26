import assert from 'node:assert/strict'
import {studioProjection,createMaterials,retainedCPU,cpuFrame,validateFrame} from './frame.mjs'
import {bounds} from './changes.mjs'
import {occluded} from '../../research/rendering-24a/harbour.mjs'
const project=studioProjection(),cpu=retainedCPU(),materials=createMaterials(new Uint8Array(512*512*4))
const camera={cameraPosition:[0,-.1,10],lookAt:[0,-.09,10-Math.sqrt(.9999)],horizontalFov:30}
const scene=(x,extra=[])=>({region:'quay',scope:'A',digest:'demo',camera,tick:1,
  blocks:[{at:[0,0,-1],size:[12,12,1],tone:'floor'},
    {at:[x,-2.8,0],size:[.8,.8,4],tone:'prop',turn:21},...extra]})
function check(view){
  const frame=project(view)
  assert.deepEqual(frame.packet,studioProjection()(view).packet)
  const result=cpu.draw(frame,materials)
  assert.ok(Buffer.from(result.rgb).equals(cpuFrame(frame,materials).rgb))
  return {...frame,result}
}
const held=check(scene(-3.4))
const shaded=f=>occluded(f.packet.faces[0].shadows??[],4.4,6)
assert.ok(shaded(held))
for(const f of held.packet.faces.slice(5))assert.ok(bounds(held.packet,f)[2]<=0)
const again=check(scene(-3.4))
assert.equal(again.illumination.tested,0)
assert.equal(again.illumination.lightSolves,0)
assert.equal(again.result.changes.redraw,0)
project(scene(-4)) // the consumer misses this intermediate position
const gone=check(scene(-6))
assert.ok(!shaded(gone))
assert.ok(gone.result.changes.redraw>0&&gone.result.changes.reuse>0)
assert.ok(!Buffer.from(gone.result.rgb).equals(held.result.rgb))
assert.ok(shaded(check(scene(-3.4))))
const second=scene(-3.4).blocks[1]
check(scene(-3.4,[second]))
assert.ok(shaded(check(scene(-6,[second]))))
assert.ok(!shaded(check(scene(-6))))
const sun=check({...scene(-6),sun:'#ffd090'})
assert.ok(sun.illumination.lightSolves>0)
assert.equal(sun.illumination.tested,0)
assert.equal(check({...scene(-6),scope:'B'}).illumination.reused,0)
held.packet.faces[0].shadows[0].edges[0]=NaN
assert.throws(()=>validateFrame(held),/shadow/)
console.log('PASS offscreen shadow-only damage, skipped motion, rotated overlap, removal, relight and scope')
