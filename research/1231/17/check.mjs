// Public regression checks. No Studio, installed package or private inputs required.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {deform,streams} from '../../../world/motion/layered.mjs'
import {performerPin} from '../../../world/motion/bake.mjs'
import {validateRecipes} from '../../../world/recipes.mjs'
const load=name=>JSON.parse(readFileSync(new URL(name+'.json',import.meta.url)))
const {before,after,start,trained,returned,sources}=load('native')
const g=load('geometry'),{poses,comparisons,errors}=load('browser'),hits=load('hits')
const p=start.performer
assert.equal(p.ref,sources.hero)
assert.equal(p.source,'sha256:'+sources.manifest)
assert.deepEqual(before.filter(a=>a.code==='palette-cast'),after)
assert.equal(before.length-after.length,3)
assert.deepEqual([start.index,trained.index,returned.index],[0,4,12])
assert.deepEqual(trained.performer,p)
assert.deepEqual(returned.performer,p)
assert.equal(g.source,p.source)
assert.equal(g.frames,97)
assert.equal(g.expression.changed,g.frames)
assert.deepEqual(g.expression.unmapped,[])
assert(g.expression.maxExpression>.001&&g.minSwordGap>0&&g.maxGripError<1e-6&&g.maxTipError<1e-6)
assert.equal(g.reachFailures+g.peakLift+g.ankleDrift,0)
assert.deepEqual(errors,[])
assert(comparisons.turn.changed>0)
for(const k of ['reopen','next'])assert.deepEqual(comparisons[k],{changed:0,maxChannel:0})
const sequence=['ready','coil','raise','strike']
for(const [i,key] of sequence.entries()){
  const a=poses[key].actors[0]
  assert.equal(a.action,key)
  assert.equal(a.index,i*4)
  assert.equal(a.expression,g.emote)
  assert.equal(a.ref,p.ref)
  assert(a.feet.L.down&&a.feet.R.down)
  assert.deepEqual(a.equipment,g.readout)
  if(i)assert.notDeepEqual(a.tip,poses[sequence[i-1]].actors[0].tip)
}
assert.deepEqual(poses.coil.actors,poses.reopened.actors)
assert.deepEqual(poses.raise.actors,poses.continued.actors)
assert.deepEqual(hits.map(h=>h.material),['face','body','sword'])
for(const h of hits){
  assert.deepEqual(h.owner.key,['Quay',p.ref,h.material])
  assert.equal(h.owner.revision,p.source)
  assert.equal(h.owner.resource,p.resource)
  assert.deepEqual(h.cca.performer,{...p,part:h.material,sample:0})
}
// Two influences, one sparse blend shape. Changing the pose must not
// accumulate the previous frame's facial movement.
const encode=v=>Buffer.from(v.buffer).toString('base64')
const f=(...v)=>encode(Float32Array.of(...v)),u=(...v)=>encode(Uint32Array.of(...v))
const part={xyz:f(1,2,3),index:u(0,0,0),colors:'AAAA',joints:'AAEAAA==',weights:f(.25,.75,0,0),
  shapes:[{channel:0,points:u(0),offsets:f(2,0,0)}]}
const data=streams(part,2)
const m=[1,0,0,0,0,1,0,0,0,0,1,0]
const matrix=[...m,...m]
matrix[15]=4
assert.deepEqual([...deform(data,matrix,[.5])],[5,2,3])
assert.deepEqual([...deform(data,matrix,[0])],[4,2,3])
assert.throws(()=>streams({...part,index:u(0,1,0)},2),/mesh/)
assert.throws(()=>streams(part,1),/mesh/)
assert.throws(()=>streams({...part,weights:f(0,0,0,0)},2),/weights/)
const actor={id:'Iva',body:{kind:'layered',ref:p.ref,source:p.source,parts:[part]},frames:[{yaw:0}]}
const a=performerPin(actor,'signals')
actor.frames[0].yaw=1
assert.notEqual(performerPin(actor,'signals').resource,a.resource)
assert.throws(()=>validateRecipes({regions:{Quay:{}},recipes:{Quay:{manifest:{kind:'stage'},
  kind:'stage',digest:p.source,ref:sources.room,performer:a}},resident:'Iva',inhabitants:{Iva:{at:'Quay'}},capabilities:[]}),
  /Invalid stage performer/)
console.log('PASS layered deformation, pin, contact, actor pixels and replay receipts')
