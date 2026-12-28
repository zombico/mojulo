import assert from 'node:assert/strict'
import {mkdtempSync,rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {createWorld,shrineWorld} from '../../world/index.mjs'
import {createProjection,createMaterials,cpuFrame} from '../../world/render/frame.mjs'
import {rememberView,moveView,auditView,selectChecks,difference} from '../../world/render/moving-witness.mjs'

const project=createProjection(),materials=createMaterials(new Uint8Array(512*512*4))
const dir=mkdtempSync(join(tmpdir(),'moving-'))
const fixed={angle:0,pitch:-24}
const capture=frame=>rememberView(frame,cpuFrame(frame,materials),1)
const budgets=[1,4,16,64,256,512]
function replay(name,history,frame){
  const view=moveView(history,frame,1)
  const {owner,color,candidates,w,h}=view
  const live=auditView(view,materials,512,'motion')
  const checks=selectChecks(view,512,'motion')
  assert.equal(live.spent,checks.length)
  assert.equal(new Set(checks).size,checks.length)
  // Freeze all sample sets and witness answers before the offline oracle.
  const trials=[]
  for(const policy of ['uniform','risk','motion']){
    for(const gas of budgets)for(let phase=0;phase<16;phase++){
      const picked=selectChecks(view,gas,policy,phase)
      const audit=auditView(view,materials,gas,policy,phase)
      assert.equal(audit.spent,Math.min(gas,candidates.length))
      assert.equal(new Set(picked).size,audit.spent)
      trials.push({policy,gas,picked,found:audit.failures.map(f=>f.k)})
    }
  }
  const ref=cpuFrame(frame,materials)
  const current=rememberView(frame,ref,1)
  const bad=new Uint8Array(w*h),tiles=new Set()
  const tile=k=>Math.floor(k%w/16)+Math.ceil(w/16)*Math.floor(k/w/16)
  let wrong=0,exact=0,visible=0
  for(const id of current.owner)if(id)visible++
  for(const k of candidates){
    const j=3*k+1+Math.floor(k/w)
    const rgb=(ref.rgb[j]<<16)|(ref.rgb[j+1]<<8)|ref.rgb[j+2]
    const error=difference(color[k],rgb)
    if(owner[k]!==current.owner[k])wrong++
    else if(!error)exact++
    if(owner[k]!==current.owner[k]||error>4){bad[k]=1;tiles.add(tile(k))}
  }
  assert.deepEqual(live.failures.map(f=>f.k),checks.filter(k=>bad[k]))
  const falseCount=bad.reduce((a,b)=>a+b,0)
  const result={name,inside:view.inside.length,visible,predicted:candidates.length,exact,good:candidates.length-falseCount,
    wrong,falseCount,rejected: view.rejected,tiles:tiles.size,live:live.failures.length}
  for(const policy of ['uniform','risk','motion']){
    const rates=[]
    for(const gas of budgets){
      let detected=0,hits=0,regions=0
      for(const trial of trials){
        if(trial.policy!==policy||trial.gas!==gas)continue
        const {picked,found}=trial
        assert.deepEqual(found,picked.filter(k=>bad[k]))
        if(found.length)detected++
        hits+=found.length
        regions+=new Set(found.map(tile)).size
      }
      rates.push(detected)
      if(gas===512)result[policy+'512']=[hits/16,regions/16]
    }
    result[policy]=rates
  }
  console.log(JSON.stringify(result))
  if(name==='still'){
    assert.equal(exact,visible)
    assert.equal(falseCount,0)
    assert.equal(moveView(history,frame,2).candidates.length,0)
    assert.equal(auditView(view,materials,0).spent,0)
    assert.throws(()=>selectChecks(view,-1))
    const reversed=structuredClone(frame)
    reversed.packet.faces.reverse()
    const reordered=moveView(history,reversed,1)
    assert.equal(reordered.candidates.length,candidates.length)
    for(const k of checks)assert.equal(reordered.owner[k],frame.packet.faces.length+1-owner[k])
  }
  if(name==='slide')assert.ok(view.rejected>0)
  if(name==='sun')assert.equal(candidates.length,0)
}
try{
  const world=createWorld(dir,shrineWorld())
  const first=project(world.current,fixed),history=capture(first)
  replay('still',history,first)
  for(const angle of [.05,2,20])replay('yaw '+angle,history,project(world.current,{...fixed,angle}))
  replay('sun',history,project(world.current,{...fixed,sun:'#699cff'}))
  world.act({op:'move',x:0,y:-1})
  replay('walk',history,project(world.current,fixed))
  const seed=shrineWorld()
  seed.shrine.cargo='unloading'
  const cargo=createWorld(join(dir,'cargo'),seed)
  cargo.act({op:'move',x:0,y:-1})
  cargo.act({op:'reach',block:4})
  const projectCargo=createProjection()
  const held=capture(projectCargo(cargo.current,fixed))
  cargo.act({op:'slide',block:4,direction:'east'})
  replay('slide',held,projectCargo(cargo.current,fixed))
  replay('slide+yaw',held,projectCargo(cargo.current,{...fixed,angle:2}))
  const plain=capture(projectCargo(cargo.current,fixed))
  replay('plain',plain,projectCargo(cargo.current,{...fixed,angle:2}))
  materials.field.forEach((_,i,a)=>a[i]=(i*73^(i>>8))&255)
  const textured=capture(projectCargo(cargo.current,fixed))
  replay('grain',textured,projectCargo(cargo.current,{...fixed,angle:2}))
}finally{rmSync(dir,{recursive:true,force:true})}
