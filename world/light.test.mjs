import assert from 'node:assert/strict'
import {mkdtempSync,rmSync} from 'node:fs'
import {join} from 'node:path'
import {tmpdir} from 'node:os'
import {createWorld,openWorld,harbourWorld,shrineWorld,passWorld,constitute,
  crossing,bakeLight,compileLight,bindLight,permitClip,qualifyLight,materialLight,clipCandidate} from './index.mjs'
import {createProjection,inspectPixel,cpuFrame,createMaterials} from './render/frame.mjs'

const cycle=bindLight(compileLight('a',{input:['form','form'],form:['lamp'],lamp:['form','finish']}))
assert.deepEqual(cycle.route(['input','input']).jobs,['input','form','lamp','finish'])
assert.equal(cycle.route(['missing']).full,true)
assert.ok(cycle.causes('finish').includes('input'))
assert.deepEqual(cycle.route([]).jobs,[])
const plan=materialLight('example',[{material:3,alpha:'MASK'},{material:0,alpha:'OPAQUE'},{material:3}])
assert.deepEqual(plan.solid,[false,true,false])
assert.deepEqual(bindLight(plan.gem).route(['material/3']).jobs,['material/3','draw/0','draw/2','display'])
const guard='if s.eye.w < 0. && v.y < .2 {discard;}'
assert.equal(clipCandidate('a '+guard+' b').fast,'a  b')
for(const source of [guard+guard,'// '+guard,'unknown'])assert.equal(clipCandidate(source).fast,null)
for(const x of [NaN,undefined,null,-1,Infinity])assert.equal(permitClip(true,x),false)
assert.equal(permitClip(true,0),true)
const example={binding:'test',pixels:64,mismatches:0,repeatMismatches:0,recordsEqual:true,referenceMs:2,candidateMs:1}
assert.ok(qualifyLight('test',[example]))
for(const delta of [{binding:'other'},{pixels:0},{mismatches:1},{recordsEqual:false},{repeatMismatches:1},{candidateMs:2}])
  assert.ok(!qualifyLight('test',[example,{...example,...delta}]))
const root=mkdtempSync(join(tmpdir(),'light-'))
try{
  const d=harbourWorld(),dir=join(root,'crossing')
  d.presentation={crossing:{at:'Quay',span:11.875,shift:0,until:'signals'}}
  for(const bad of [{shift:4},{span:0},{until:'unknown'},{at:'Desk'}]){
    assert.throws(()=>constitute({...d,presentation:{crossing:{...d.presentation.crossing,...bad}}}),/crossing/)
  }
  const w=createWorld(dir,d),[gem]=bakeLight(w.constitution),core=crossing(structuredClone(gem))
  assert.throws(()=>crossing({...gem,edges:[]}),/Stale/)
  const init=w.current.context.crossing
  let scene=core.manifest(init.span,init.shift)
  scene.mute=init.mute
  const point=scene.plan.lights[scene.plan.middle*2]
  const lamp=()=>core.witness(scene,point).lamps.find(x=>x.slot===scene.plan.middle*2)
  assert.equal(lamp().active,false)
  assert.equal(core.witness(scene,[0,0,-500]),null)
  assert.equal(core.witness(scene,[NaN,0,0]),null)
  w.act({op:'learn',from:'Ren',skill:'signals'})
  const lit=core.bifrost(scene,openWorld(dir).current.context.crossing)
  assert.equal(lit.s.mode,'uniform')
  assert.equal(lit.s.bytes,0)
  assert.ok(lamp().active)
  assert.equal(w.current.gas,23)
  for(const [span,shift,mode] of [[11.875,1,'patch'],[11.875,1,'hold'],[8,-1,'rebuild'],[8,1,'patch'],[16,-1,'rebuild']]){
    const edit=w.constitution
    Object.assign(edit.presentation.crossing,{span,shift})
    w.edit(edit)
    const next=core.bifrost(scene,openWorld(dir).current.context.crossing)
    scene=next.w
    assert.equal(next.s.mode,mode)
    const fresh=core.manifest(span,shift)
    for(const key of ['field','lamp','vertices'])assert.ok(Buffer.from(scene[key].buffer).equals(Buffer.from(fresh[key].buffer)))
    assert.deepEqual(scene.plan.normal,fresh.plan.normal)
    assert.equal(w.current.tick,1)
  }
  const materials=createMaterials(new Uint8Array(512*512*4))
  for(const [name,seed] of [['quay',shrineWorld()],['pass',passWorld()]]){
    const game=createWorld(join(root,name),seed),state=game.current,gems=bakeLight(game.constitution)
    const project=createProjection(gems),first=project(state,{pitch:-24})
    assert.equal(first.light.baked,true)
    assert.equal(first.light.mode,'initiate')
    first.packet.faces[0].fill='#ff00ff'
    const same=project(state,{pitch:-24}),cold=createProjection()(state,{pitch:-24})
    assert.equal(same.light.mode,'preserve')
    assert.deepEqual(same.packet,cold.packet)
    const moved=project(state,{pitch:-24,angle:22})
    assert.equal(moved.light.mode,'view')
    assert.deepEqual(moved.packet,createProjection()(state,{pitch:-24,angle:22}).packet)
    assert.equal(moved.illumination.tested,0)
    const relit=project(state,{pitch:-24,angle:22,sun:'#ff2222'})
    assert.deepEqual(relit.packet,createProjection()(state,{pitch:-24,angle:22,sun:'#ff2222'}).packet)
    assert.ok(relit.light.jobs.includes('reconstruction'))
    gems[0].edges=[]
    assert.equal(createProjection(gems)(state).light.baked,false)
    const out=cpuFrame(same,materials)
    let seen=0
    for(const [x,y] of [[0,0],[600,310],[632,411],[550,450],[1150,613]]){
      const trace=inspectPixel(same,x,y,materials)
      const at=y*(out.w*3+1)+x*3+1
      assert.equal(trace.rgb,Buffer.from(out.rgb).readUIntBE(at,3))
      if(trace.part){
        seen++
        assert.equal(trace.part,trace.slot.key)
        assert.equal(same.packet.faces[trace.vertexByteOffset/216].address,trace.address)
      }
    }
    assert.ok(seen)
    assert.throws(()=>inspectPixel(same,-1,0,materials),/outside/)
    const view=await game.render({format:'view'})
    const again=await game.render({format:'view'})
    assert.equal(again.frame.light.mode,'preserve')
    assert.deepEqual(view.record,again.record)
  }
  console.log('PASS shared routing, exact defaults, actual saved skill, CCA edit/reopen, baked and stale gems, camera, relight, pixel to part')
}finally{rmSync(root,{recursive:true,force:true})}
