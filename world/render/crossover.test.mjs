import assert from 'node:assert/strict'
import {summarizeAudit,shadowVerdict,adapterType,compareImage,comparison,threshold,levels,harbourTrace,runCrossover} from './crossover.mjs'
import {layoutFor} from './resident-merit.mjs'
import {validateFrame,createProjection} from './frame.mjs'
import {createWorld,shrineWorld} from '../index.mjs'
import {mkdtempSync,rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'

import {maintenanceEnabled,shadowDrift} from './shadow-knowledge.mjs'
for(const gas of ['auto','adaptive',512,Infinity]){
  assert.equal(maintenanceEnabled(gas,32*1048576),true)
  assert.equal(maintenanceEnabled(gas,16*1048576),false)
}
assert.equal(maintenanceEnabled(0,32*1048576),false)
const arm=(ms,action,learned)=>({totalMs:ms,motionMs:ms,draws:[{shadow:{action,learned}}]})
const fixture={samples:Array(6).fill({adaptive:arm(10,'retain',false),learned:arm(7,'release',true)}),
  valid:true,device:'hardware'}
assert.equal(summarizeAudit(fixture).verdict,'settled threshold met')
assert.equal(summarizeAudit({...fixture,device:'software'}).verdict,'unverified adapter')
fixture.samples[0].learned.draws[0].shadow.action='retain'
assert.equal(summarizeAudit(fixture).verdict,'no changed decisions')
const observe=shadowDrift(),baseline={ms:10,tolerance:3.5}
for(const ms of [10,12,11,50,10,10,10,NaN,0,1,20,1,20,1,20])
  assert.equal(observe('full.build',baseline,ms),false)
for(const ms of [5,5,5,10,5])assert.equal(observe('512.build',baseline,ms),false)
assert.equal(observe('512.build',baseline,5),true)
assert.equal(observe('full.retain',baseline,30),false)

const evidence=times=>shadowVerdict(times.map(ms=>({build:{ms},direct:{ms:10}})),'build','direct')
assert.equal(evidence([4,4,4,4,4]).factor,1)
assert.equal(evidence([4,4,4,4,4,50]).factor,1.6)
assert.equal(evidence([4,4,4,4,15,15]).factor,1)
assert.equal(evidence([4,4,4,4,4,NaN]).factor,1)
assert.equal(evidence([9.9,9.9,9.9,9.9,9.9,9.9]).factor,1)
assert.equal(evidence([20,20,20,20,20,20]).factor,0)
const series=ratios=>comparison(ratios.map(r=>({limited:{totalMs:r*100},full:{totalMs:100}})))
assert.equal(series([.6,.6,.7,.7,.7,1.3]).pass,true)
assert.equal(series([.5,.6,.6,.6,1,1.2]).pass,false)
assert.equal(series([.8,.8,.8,.8,.8,.8]).pass,false)
assert.equal(series([.2,.2]).pass,false)
assert.throws(()=>series([NaN]),/timing/)
const rows=levels.map((bays,i)=>({bays,boxes:68+5*bays,valid:true,total:{pass:i>=2}}))
assert.deepEqual(threshold(rows),{aboveBoxes:108,firstBoxes:168})
rows[3].valid=false
assert.equal(threshold(rows),null)
rows[3].valid=true
rows[3].total.pass=false
assert.equal(threshold(rows),null)
assert.equal(threshold(rows.slice(0,3)),null)
assert.equal(adapterType({isFallbackAdapter:true,vendor:'test'}),'software')
assert.equal(adapterType({isFallbackAdapter:false,description:'SwiftShader'}),'software')
assert.equal(adapterType({isFallbackAdapter:false,vendor:'test'}),'hardware')
assert.equal(adapterType({}),'unverified')
const a={w:1,h:1,rgb:Uint8Array.of(0,255,0,0)}
assert.equal(compareImage(a,a).changed,0)
assert.equal(compareImage(a,{...a,rgb:Uint8Array.of(0,254,0,0)}).changed,1)
assert.throws(()=>compareImage(a,{...a,h:3}),/dimensions/)
await assert.rejects(runCrossover({pairs:7}),/even/)
await assert.rejects(runCrossover({backend:'cpu',signal:AbortSignal.abort()}),/abort/i)
assert.throws(()=>harbourTrace(65),/size/)
// Replaying a fixture must preserve Iva's actual geometry, lighting and lens.
const save=mkdtempSync(join(tmpdir(),'crossover-'))
try{
  const seed=shrineWorld()
  seed.shrine.cargo='unloading'
  const w=createWorld(save,seed),project=createProjection()
  w.act({op:'learn',from:'Ren',skill:'signals'})
  w.act({op:'move',x:0,y:-1})
  w.act({op:'reach',block:4})
  for(const [i,frame] of harbourTrace(0).entries()){
    if(i===1)w.act({op:'slide',block:4,direction:'east'})
    if(i===2)w.act({op:'move',x:0,y:0})
    const actual=project(w.current,{pitch:-28,angle:i===3?30:0})
    for(const slot of actual.packet.slots)delete slot.slide
    assert.deepEqual(frame.packet,actual.packet)
  }
}finally{rmSync(save,{recursive:true,force:true})}
for(const bays of levels){
  const frames=harbourTrace(bays)
  const [held,slide,step,turn]=frames
  for(const f of frames){
    const packet=validateFrame(f)
    assert.equal(packet.faces.length,5*(68+bays*5))
    assert.ok(layoutFor(packet.faces).total<4194304)
  }
  assert.equal(held.packet.slots[3].pose[0][0],0)
  assert.equal(slide.packet.slots[3].pose[0][0],.85)
  assert.equal(step.packet.cameras[0].worldFraming.cameraPosition[1],0)
  assert.notDeepEqual(step.packet.cameras,turn.packet.cameras)
}
console.log('PASS five nested harbours, motion, thresholds, identity, adapter classification and cancellation')
