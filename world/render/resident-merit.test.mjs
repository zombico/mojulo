import assert from 'node:assert/strict'
import {assess,layoutFor} from './resident-merit.mjs'
import {createMaterials,retainedCPU,cpuFrame,studioProjection} from './frame.mjs'

// Synthetic timestamps, not device measurements. At least 20% headroom.
assert.deepEqual(assess([0n,2n,4n,10n,11n,31n]),{decision:4,render:6,full:20,saved:14,keep:true})
assert.equal(assess([0,3,5,16,16,36]).keep,false)
assert.equal(assess([0,0,1,2,3,100]).keep,false)
assert.equal(assess([0,1,2,3,2,40]).keep,false)
assert.equal(assess([0,1,2,3,4,NaN]).keep,false)

const face={surface:'a',address:'a',corners:[[0,0,0],[2,0,0],[2,1,0],[0,1,0]]}
const model=layoutFor([face,{...face,surface:null},{...face,address:'b'}])
assert.equal(model.total,256)
assert.deepEqual(model.rows.map(r=>r.base),[0,128,128])
assert.throws(()=>layoutFor([{...face,corners:face.corners.map(p=>p.map(n=>n*1000))}]),/oversized/)
const frame=studioProjection()({scope:'A',tick:1,region:'Quay',digest:'automatic',
  camera:{cameraPosition:[0,-3,2],lookAt:[0,-2.2,1.4],horizontalFov:64},
  blocks:[{at:[0,0,-1],size:[4,4,1],tone:'floor'}]})
const materials=createMaterials(new Uint8Array(1048576)),cpu=retainedCPU()
const image=cpu.draw(frame,materials,{gas:'auto'})
assert.equal(image.control.policy,'bypass')
assert.equal(image.merit,undefined)
assert.ok(Buffer.from(image.rgb).equals(cpuFrame(frame,materials).rgb))
assert.equal(cpu.draw(frame,materials,{gas:'auto'}).changes.redraw,0)
console.log('PASS measured policy thresholds, chart layout, capacity and CPU bypass')
