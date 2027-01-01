// No private assets required. The two copies have identical world time.
import assert from 'node:assert/strict'
import {mkdtempSync,rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {inherit} from '../../../control/lib/prime-world/inherit.mjs'
import {planRefresh} from '../../../control/lib/prime-world/refresh.mjs'
import {createWorld,openWorld} from '../../../world/index.mjs'
import {createProjection,createMaterials,cpuFrame,retainedCPU,packFrame,inspectPixel} from '../../../world/render/frame.mjs'
import {pickupKey} from '../../../world/render/pickups.mjs'
import {compare} from '../../../world/render/witness.mjs'

const dir=mkdtempSync(join(tmpdir(),'faculty-test-'))
try{
  const input={ref:'test',recipeRef:'beads',change:{required:2}}
  const pickups=[2,5,8].map(x=>({item:'gem',at:[x,1,0],radius:.5}))
  const row={ref:'beads',manifest:{kind:'stage',entities:[{pilotable:true,transform:{pos:[1,1,0]}}],
    game:{mechanics:[{kind:'collect',pickups},{kind:'reach-exit',at:[9,2,0]}]}}}
  const {definition}=await inherit(input,()=>row)
  const w=createWorld(dir,definition)
  w.act({op:'move',x:2,y:1})
  const state=w.current
  const project=createProjection(),cpu=retainedCPU()
  const materials=createMaterials(new Uint8Array(512*512*4))
  const key=pickupKey('beads',2)
  const draw=s=>{
    const frame=project(s,{pitch:-15})
    const packet=frame.packet
    packet.viewBox={width:480,height:248}
    const cold=cpuFrame(frame,materials),warm=cpu.draw(frame,materials)
    assert.deepEqual(cold.rgb,warm.rgb)
    assert.equal(packFrame(frame).vertices.length,packet.faces.length*54)
    assert.equal(new Set(packet.faces.map(f=>f.address)).size,packet.faces.length)
    assert(!packet.faces.some(f=>f.part===pickupKey('beads',1)))
    return {frame,...cold}
  }
  const first=draw(state)
  assert(first.frame.packet.faces.some(f=>f.part===key))
  const clean=structuredClone(state)
  delete clean.context.collection
  assert(!createProjection()(clean).packet.faces.some(f=>f.group==='pickup'))
  pickups[1].at[0]=4
  const plan=await planRefresh({ref:input.ref,tick:state.tick,state,revision:0,definition},row)
  w.edit(plan.definition)
  const now=openWorld(dir)
  const second=draw(now.current)
  assert.notDeepEqual(second.rgb,first.rgb)
  assert.equal(now.current.gas,state.gas)
  assert.equal(now.current.tick,state.tick)
  assert.deepEqual(now.current.context.collection.picked,[1])
  let hit
  for(let y=50;y<248&&!hit;y+=4)for(let x=100;x<400;x+=4){
    const i=3*(480*y+x)+y+1
    if(second.rgb[i]!==first.rgb[i]){
      const p=inspectPixel(second.frame,x,y,materials)
      if(p.part===key){hit=p;break}
    }
  }
  assert.equal(hit?.slot.pickup,2)
  assert.equal(hit?.slot.ref,'beads')
  now.act({op:'move',x:4,y:1})
  const last=draw(now.current)
  assert(!last.frame.packet.faces.some(f=>f.part===key))
  assert.deepEqual(now.current.context.collection.picked,[1,2])
  assert.throws(()=>compare({camera:{x:1}},{camera:{x:2}}),/camera changed/)
  console.log('PASS marker, pixel replay, unchanged gas and tick, cold vs retained, GPU packing, collection, camera rejection')
}finally{rmSync(dir,{recursive:true,force:true})}
