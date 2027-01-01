// Public regression test. Node 24, no install or archived player required.
import assert from 'node:assert/strict'
import {mkdtempSync,rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {inherit} from '../../../control/lib/prime-world/inherit.mjs'
import {planRefresh} from '../../../control/lib/prime-world/refresh.mjs'
import {createWorld,openWorld} from '../../../world/index.mjs'
import {createProjection,createMaterials,retainedCPU,cpuFrame,inspectPixel} from '../../../world/render/frame.mjs'
import {changes} from '../../../world/render/changes.mjs'
import {stageForms} from '../../../world/shrine.mjs'
import {stageGem,stageView} from '../../../world/render/stage.mjs'

const dir=mkdtempSync(join(tmpdir(),'shape-'))
try{
  const input={ref:'test',recipeRef:'beads',change:{required:2}}
  const pickups=[2,5,8].map(x=>({item:'gem',at:[x,1,0],radius:.5}))
  const row={ref:'beads',manifest:{kind:'stage',entities:[{pilotable:true,transform:{pos:[1,1,0]}}],
    game:{mechanics:[{kind:'collect',pickups},{kind:'reach-exit',at:[9,2,0]}]}}}
  const {definition}=await inherit(input,()=>row)
  const w=createWorld(dir,definition)
  w.act({op:'move',x:2,y:1})
  const state=w.current,source={ref:input.ref,tick:state.tick,state,revision:0,definition}
  const project=createProjection(),mats=createMaterials(new Uint8Array(512*512*4))
  const frame=(s,pitch=-22)=>{
    const f=project(s,{pitch})
    f.packet.viewBox={width:240,height:124}
    return f
  }
  const first=frame(state)
  assert(first.packet.trail)
  const floor=first.packet.trail.floor
  assert.equal(inspectPixel(first,20,114,mats).owner?.id,floor)
  pickups.reverse()
  await assert.rejects(planRefresh(source,row),/Ambiguous/)
  pickups.reverse()
  pickups[1].at[0]=4
  const plan=await planRefresh(source,row)
  w.edit(plan.definition)
  const reopened=openWorld(dir).current,second=frame(reopened)
  assert.deepEqual([reopened.tick,reopened.gas],[state.tick,state.gas])
  assert.equal(second.packet.slots[0].key,floor)
  assert.notEqual(second.packet.trail.revision,first.packet.trail.revision)
  assert.deepEqual(changes(first,second).parts.map(p=>p.part),['pickup/beads/2'])
  const cpu=retainedCPU()
  let count=0
  function test(f){
    const result=cpu.draw(f,mats)
    assert(Buffer.from(result.rgb).equals(cpuFrame(f,mats).rgb))
    count++
    return result.changes
  }
  test(first)
  assert(test(second).reuse>0)
  for(const change of [p=>delete p.trail,p=>p.trail.ref='other',p=>p.slots.pop(),
    p=>p.trail.slots[0][1]++,p=>p.trail.visible.reverse(),p=>p.trail.source='']){
    const bad=structuredClone(second)
    change(bad.packet)
    assert.equal(changes(first,bad).reason,'ownership')
    assert.equal(changes(first,bad,null,true).reuse,0)
  }
  for(const change of [r=>r.blocks[0].paint='#97351d',r=>r.blocks[0].size[1]*=.6]){
    const copy=structuredClone(reopened)
    change(copy.context.recipe)
    const f=frame(copy)
    assert.equal(f.packet.trail.floor,floor)
    assert(test(f).redraw>0)
    assert(!Buffer.from(cpuFrame(f,mats).rgb).equals(cpuFrame(second,mats).rgb))
    test(second)
  }
  assert.equal(test(frame(reopened,-45)).reason,'camera')
  // Force partial near-plane intersections, reversed edits and offscreen faces.
  // No floor or identity change is involved in this independent geometry test.
  const f=structuredClone(second)
  const p=f.packet
  delete p.trail
  p.slots=[]
  p.cameras[0].worldFraming={cameraPosition:[0,0,0],lookAt:[0,1,0],horizontalFov:90}
  p.faces=[{address:'probe',part:'probe',normal:[0,-1,0],fill:'#00ffff',corners:[]}]
  let prior,partial=0,hidden=0
  for(let i=-20;i<=30;i++){
    const y=i/100,x=.05*Math.cos(i)
    p.faces[0].corners=[[x-.04,y-.04,-.03],[x+.04,y+.04,-.03],[x+.04,y+.04,.03],[x-.04,y-.04,.03]]
    const result=test(f)
    if(prior&&changes(prior,f,null,true).reason==='near plane'){
      if(result.redraw&&result.reuse)partial++
      if(!result.redraw)hidden++
    }
    prior=structuredClone(f)
  }
  assert(partial>0&&hidden>0)
  console.log('PASS',count,'cold comparisons,',partial,'partial and',hidden,'hidden near-plane pairs')
}finally{rmSync(dir,{recursive:true,force:true})}

const props=[{id:'oak',room:'workshop',finish:'oak',kind:'workbench'}]
const forms=stageForms(props,[{id:'oak',min:[0,0,0],max:[1,1,1]}],
  {status:'built',lowers:'lib/graph/era/stage.js'},{timber:{label:'Oak timber'}})
const state={at:'Quay',tick:1,gas:23,context:{resident:'Iva',nearby:[],lessons:[],exits:[],skills:[],
  kind:'place',recipe:{digest:'a',kind:'stage',ref:'test',props},requirements:{}}}
const asset={id:'a',groups:['stage:prop:oak'],props,forms,gem:stageGem('a',true),
  camera:{pos:[1,1,1],target:[2,2,2],vfov:64},matter:{sha:'room',index:0}}
const cache={},show=a=>stageView(state,1,{},a,cache)
assert.equal(show(asset).frame.light.mode,'initiate')
assert.equal(show(asset).frame.light.mode,'preserve')
for(const bad of [{props:[]},{forms:[]},{groups:[]},{forms:[{...forms[0],id:'steel'}]},{gem:{...asset.gem,edges:[]}}])
  assert.throws(()=>show({...asset,...bad}),/Stale stage/)
state.context.recipe.digest='b'
assert.throws(()=>show(asset),/changed/)
const b={...asset,id:'b',gem:stageGem('b',true),matter:{sha:'room',index:1}}
assert.equal(show(b).frame.light.mode,'relight')
state.context.recipe.ref='other'
assert.equal(show(b).frame.light.mode,'rebuild')
console.log('PASS stage form, binding, owner and retained body')
