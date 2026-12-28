// Reuse the browser's solver, campaign poses, body lengths and mission elevations.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import * as T from '../../control/public/vendor/three/three.core.min.js'
import {actors} from './src/prepare.mjs'
import {createStance} from './src/footing.mjs'
import {createMission} from './src/mission.mjs'

const field=n=>new Int16Array(Uint8Array.from(readFileSync(new URL('data/'+n+'.bin',import.meta.url))).buffer)
const {site,ground}=createMission(T,field('height'),field('relief'),{})
const rigs=JSON.parse(gunzipSync(actors()))
const solve=createStance(T,ground)
const V=(...v)=>new T.Vector3(...v)
function reset(data,scale,clip='idle',key=0){
 const pose=data.clips[clip].b
 const by=Object.fromEntries(data.bones.map(({id,head},i)=>{
   const n=7*(key*data.bones.length+i)
   return [id,{e:{name:id,position:V().fromArray(pose,n+4),quaternion:new T.Quaternion().fromArray(pose,n).normalize()},rest:V(...head)}]
 }))
 const uniforms={anchor:{value:V()},jets:{},dirt:{},warning:{}}
 return {by,scale,leg:data.leg,state:{soles:[]},style:{uniforms}}
}
// Nine locations on a rectangular sole, using the full transform of each foot.
// The signed gap is vertical. Penetration and clearance both count as error.
function samples(rig,v,yaw){
 const out=[]
 for(const side of ['L','R']){
  const foot=rig.by['foot'+side].e
  for(const x of [-.56,0,.56])for(const y of [-.58,.36,1.43]){
    const pt=V(x,y,-rig.leg.ankle[2]).applyQuaternion(foot.quaternion).add(foot.position).multiplyScalar(rig.scale)
    const w=V(pt.x,pt.z,-pt.y).applyAxisAngle(V(0,1,0),yaw).add(v)
    out.push(Math.abs(w.y-ground(w.x,w.z)))
  }
 }
 return out
}
function checkLengths(m){
 for(const id of ['R','L']){
   const at=k=>m.by[k+id].e.position
   for(const [k,a,b] of [['L1','thigh','shin'],['L2','shin','foot']]){
     const length=at(a).distanceTo(at(b))
     assert.ok(Math.abs(length-m.leg[k])<1e-6,k+' changed by '+(length-m.leg[k]))
     const bone=m.by[a+id],delta=m.by[b+id].rest.clone().sub(bone.rest).applyQuaternion(bone.e.quaternion)
     assert.ok(delta.add(at(a)).distanceTo(at(b))<.0002,'Disconnected '+a)
   }
 }
}
const prior=[],now=[]
const stats=x=>{
 const sorted=x.slice().sort((a,b)=>a-b)
 return {count:x.length,mean_mm:Math.round(1000*x.reduce((a,b)=>a+b,0)/x.length),
    p95_mm:Math.round(1000*sorted[Math.floor(x.length*.95)]),max_mm:Math.round(1000*sorted.at(-1))}
}
for(const [name,data] of Object.entries(rigs)){
 const scale=name==='rhino'?1.29:1
 for(let j=0;j<12;j++)for(let k=0;k<8;k++){
  const x=-52.5+k*15,z=-114+j*35
  const pos=site(x,z,name==='rhino'?0:.14)
  const angle=(j*8+k)*2.399963
  const rig=reset(data,scale)
  prior.push(...samples(rig,pos,angle))
  solve(rig,pos,angle,'idle',0,0,{})
  now.push(...samples(rig,pos,angle))
  checkLengths(rig)
 }
 for(const [clip,{k}] of Object.entries(data.clips)){
  for(let i=0;i<k;i++){
   const rig=reset(data,scale,clip,i)
   solve(rig,site(4,93,clip==='hover'?4:.12),.39,clip,i,0,{})
   checkLengths(rig)
   if(clip==='hover')assert.equal(rig.state.load,0)
  }
 }
}
console.log('Resting sole gaps in the survey corridor', {campaign:stats(prior),terrain:stats(now)})
assert.ok(stats(now).mean_mm<stats(prior).mean_mm)
let locked
for(const angle of [2.87,3.14,3.38]){
 const rig=reset(rigs.rhino,1.29,'land',2)
 solve(rig,site(1,-144),angle,'land',2,0,{lock:Math.PI,brace:1,kick:angle<3?0:.9})
 checkLengths(rig)
 const feet=rig.state.soles.flatMap(p=>[p.x,p.z])
 if(locked)assert.ok(locked.every((v,i)=>Math.abs(v-feet[i])<1e-5))
 locked=feet
}
console.log('PASS connected leg segments, no airborne pressure, pinned feet during Rhino recoil and aim')
