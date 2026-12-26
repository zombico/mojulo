import assert from 'node:assert/strict'
import {adaptiveGas} from './merit.mjs'
import {harbourTrace,compareImage,runAdaptive} from './crossover.mjs'
import {createMaterials,retainedCPU,cpuFrame} from './frame.mjs'
import {surfaceWork} from './manifestation.mjs'

const m=createMaterials(Uint8Array.from({length:1048576},(_,i)=>i^(i>>8)))
const [hold,slide,step,turn]=harbourTrace(0)
m.work=surfaceWork('combined',16)
const v=retainedCPU()
const same=(image,frame)=>assert.equal(compareImage(image,cpuFrame(frame,m)).changed,0)
const cold=v.draw(hold,m,{gas:0})
assert.equal(cold.observation.surfaceSamples??0,0)
assert.ok(cold.merit.missSamples>0&&!cold.merit.hitSamples)
same(v.draw(hold,m),hold)
const moved=v.draw(turn,m,{gas:0,coverage:true})
assert.ok(moved.merit.hitSamples>0&&moved.merit.missSamples>0)
assert.equal(moved.observation.surfaceSamples??0,0)
assert.equal(moved.merit.spent,0)
const back=v.draw(hold,m,{gas:0})
assert.equal(back.merit.missSamples,0)
assert.equal(back.merit.spent,0)
assert.equal(back.merit.deferred,0)
same(back,hold)
const paid=v.draw(step,m,{gas:100000})
same(paid,step)
// A patch grant is not a promise that all its future texels are known.
const shifted=v.draw(turn,m,{gas:0})
assert.ok(shifted.merit.missSamples>0)
assert.equal(shifted.observation.surfaceSamples??0,0)
let image=shifted
while(image.merit.deferred){
  const debt=image.merit.deferred
  image=v.draw(turn,m,{gas:512})
  assert.ok(image.merit.spent<=512&&image.merit.deferred<debt)
}
same(image,turn)
m.field.fill(0)
const flushed=v.draw(turn,m,{gas:0})
assert.equal(flushed.merit.hitSamples,0)
assert.ok(flushed.merit.deferred>0)
assert.equal(v.draw(slide,m,{gas:'adaptive'}).control.policy,'bypass')
m.work=surfaceWork('combined',64)
const pressure={cacheAware:true,missSamples:950,hitSamples:50,deferredSamples:500}
assert.equal(adaptiveGas(m.work,{reason:'camera'},false,pressure,1000),512)
assert.equal(adaptiveGas(m.work,{reason:'camera'},false,{...pressure,hitSamples:1000},1000),Infinity)
const camera=hold.packet.cameras[0].worldFraming
assert.equal(adaptiveGas(m.work,{reason:'camera'},false,{camera},1000,camera),Infinity)
assert.equal(adaptiveGas(m.work,{reason:'camera'},false,{camera},1000,
  {...camera,cameraPosition:[0,3,1],lookAt:[0,4,1]}),512)
assert.equal(adaptiveGas(m.work,{reason:'unchanged'},false,pressure,1000),Infinity)
assert.equal(v.draw(hold,m,{gas:'adaptive'}).control.policy,'misses')
const finish=v.draw(hold,m,{gas:'adaptive'})
assert.equal(finish.control.policy,'bypass')
same(finish,hold)
await assert.rejects(runAdaptive({pairs:3}),/Invalid/)
console.log('PASS cold, mixed, revisited, changed, forced and adaptive observations')
