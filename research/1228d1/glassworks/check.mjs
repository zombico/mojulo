import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {SPACE_BLAST,spaceBlastScript} from '../../../control/lib/graph/scene/channels/controllable/space-blast.js'
import {compileEvent,sample,atZ} from './scatter.mjs'
const near=(a,b)=>assert.ok(Math.abs(a-b)<1e-8,[a,b].join(' vs '))
const distance=(a,b)=>Math.hypot(...a.map((v,i)=>v-b[i]))
for(const material of ['glass','brass','stone','timber']){
 const plan=compileEvent(material)
 assert.deepEqual(plan,compileEvent(material))
 assert.notDeepEqual(plan.pieces[0].start,compileEvent(material,322).pieces[0].start)
 assert.equal(plan.pieces.length,160)
 assert.equal(new Set(plan.pieces.map(f=>f.id)).size,160)
 assert.ok(plan.last<plan.duration)
 assert.equal(plan.trigger.hit.q[0].toFixed(2),'5.16')
 assert.equal(plan.second<plan.firstWater,material==='glass')
 assert.ok(plan.contacts.every((h,i)=>i===0||h.end>=plan.contacts[i-1].end))
 for(const f of plan.pieces){
  assert.ok(f.mass>0&&Number.isFinite(f.mass))
  assert.ok(f.points.length>=3&&f.legs.length>0)
  assert.equal(sample(f,0).state,'attached')
  assert.equal(sample(f,plan.duration).state,'settled')
  assert.deepEqual(sample(f,plan.duration),sample(f,plan.duration+50))
  for(const leg of f.legs){
   assert.ok(leg.end>leg.t)
   assert.ok(leg.arrival.reduce((s,x,i)=>s+x*leg.hit.n[i],0)<0)
   near(distance(atZ(leg.p,leg.v,9.81,leg.end-leg.t),leg.hit.q),0)
   near(distance(sample(f,leg.end).p,leg.hit.q),0)
   assert.ok(distance(sample(f,leg.end-1e-7).p,leg.hit.q)<.00001)
  }
 }
 console.log(material,JSON.stringify({contacts:plan.contacts.length,screen:plan.second,id:plan.trigger.id,water:plan.firstWater,last:plan.last}))
}
for(const name of ['inkLook','celLook','consoleLook','modernLook','filmLook']){
 const s=readFileSync(new URL('looks/'+name+'.glsl',import.meta.url),'utf8')
 assert.ok(Buffer.byteLength(s)<=3300)
 assert.doesNotMatch(s.replace(/\/\/[^\n]*/g,''),/\b(for|while|uniform|texture\w*|dFdx|dFdy|fwidth)\b/)
}
const src=spaceBlastScript().split('function __spaceBlastAge()')[1]
for(const hz of [30,60,120]){
 const sprite=()=>({position:{set(x,y,z){this.xyz=[x,y,z]}},scale:{setScalar(){}},material:{rotation:0,color:{copy(){}}}})
 const p={kind:'lobe',fire:sprite(),smoke:sprite(),spin:1,delay:.05,fireAngle:.16,smokeAngle:.21,d:[1,0,0],pace:1,grow:1,life:2,slife:3},w={time:0}
 const tick=Function('THREE','__sbs','__world','__SB','__sbHeat','return function age()'+src)({Color:class{}},[{born:0,size:1,at:[0,0,0],end:5,parts:[p]}],w,SPACE_BLAST,()=>{})
 for(let i=1;i<=hz;i++){w.time=i/hz;tick()}
 for(const time of [1,1,.37,.01,1]){
  w.time=time
  tick()
  near(p.fire.material.rotation,.16+Math.max(0,time-.05))
  near(p.smoke.material.rotation,.21-.5*Math.max(0,time-.05))
 }
}
console.log('Glassworks passed. Legacy space blast rotation agrees at 30, 60 and 120 ticks/s, paused and rewound.')

import {plume,atmosphere,gateAt,hood,parcels,rate,seconds} from './medium.mjs'
const sealed=plume(0),eastOnly=plume(1)
const receipts=[]
for(const mode of [0,1,2,3]){
 const plan=mode===0?sealed:mode===1?eastOnly:plume(mode)
 let through=0
 for(let k=0;k<plan.frames.length;k++){
  const time=k/rate,frame=plan.frames[k]
  if(time<=plan.delay)assert.deepEqual(frame,sealed.frames[k])
  for(let j=0;j<parcels;j++){
   const i=j*3,x=frame[i],y=frame[i+1],z=frame[i+2]
   assert.ok(Math.abs(x)<hood.side&&Math.abs(y)<=hood.rail&&z>0&&z<=hood.top+.00001)
   if(z>=hood.z){
    assert.ok(gateAt(mode,time,plan.delay)&(x>0?1:2))
    assert.ok(Math.abs(Math.abs(x)-hood.x)<hood.half&&Math.abs(y)<hood.depth)
   }
  }
  if(k%5)continue
  const {waiting,hall,duct,east,west,upper,transmission}=atmosphere(plan,time)
  assert.equal(waiting+hall+duct+east+west,parcels)
  assert.ok(east+west>=through&&transmission>=0&&transmission<=1)
  through=east+west
  if(!(mode&1))assert.equal(east,0)
  if(!(mode&2))assert.equal(west,0)
  if(time===3.5||time===4.5||time===6.5||time===9)receipts.push({mode,time,hall,upper,duct,east,west,transmission})
 }
 if(mode)assert.ok(through>parcels*.9)
 else assert.equal(through,0)
}
const tx=(plan,time)=>atmosphere(plan,time).transmission
assert.ok(tx(eastOnly,4.5)<tx(sealed,4.5))
assert.ok(tx(eastOnly,6.5)>tx(sealed,6.5))
assert.deepEqual(atmosphere(plume(1),6.5),atmosphere(eastOnly,6.5))
const late=plume(3,.12,6.3)
assert.deepEqual(atmosphere(late,6.25),atmosphere(sealed,6.25))
assert.equal(atmosphere(late,seconds).waiting,0)
console.log(JSON.stringify(receipts))
console.log('Vault passed. Four damper schedules, unchanged prefix, accounted smoke, outlet bounds, delayed opening and deterministic replay.')
