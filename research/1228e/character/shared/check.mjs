// Node 24. No viewer, DOM, renderer or network. Use trusted recovered head data.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {resident,practiceSamples} from './cast.mjs'
import {bindBody} from './body.mjs'
import {decodeHead} from './head.mjs'
import {replay04,voyage04} from '../origin/passage.mjs'
import {mountBeacon,shellTube04} from './mount.mjs'
import {tube04} from './tube.mjs'
import {onShell,afterCrossing} from '../origin/carry.mjs'
import {illustrated} from './xeno.mjs'
const heads=JSON.parse(readFileSync(process.argv[2]||new URL('heads.json',import.meta.url),'utf8'))
const samples=practiceSamples()
const route=replay04([...voyage04,{who:0,job:3,n:0}],samples)
const beacon=route.at(-1),start=structuredClone(beacon)
assert.equal(beacon.runs,36)
const summary={poses:0,wardrobeFits:0,mounts:0,shellMounts:0,staleChecks:0,maxOrthoError:0,bodyMutations:0}
function check(mesh){
 assert.ok(mesh.v.length>0&&mesh.v.length%10===0&&mesh.v.every(Number.isFinite))
 assert.ok(mesh.f.length>0&&mesh.f.length%3===0&&mesh.f.every(j=>j<mesh.v.length/10))
}
const clips=[['wait03',3.5],['pair15',1.86],['pair15',5.7],['squat',2.2],['reach',2.2],['brace',2.2],['spiral',3.1]]
for(let i=0;i<3;i++){
 const data=heads[[0,2,1][i]],head=await decodeHead(data),p=resident(i)
 const rig=bindBody(p,head,data.marks)
 let last
 for(const fast of [true,false])for(const [clip,t] of clips){
  const frame=rig.pose({clip,t,fast,art:{},repair:true,balance:1})
  if(last){
   assert.throws(()=>last.fit(),/latest/)
   assert.throws(()=>last.surface(0,140),/latest/)
   summary.staleChecks+=2
  }
  last=frame
  check(frame.mesh);check(frame.carrier)
  if(i===1){check(frame.fins);check(illustrated(frame.fins))}
  assert.ok(frame.body.ground.legs.every(l=>Number.isFinite(l.bend)))
  const copy=frame.carrier.v.slice()
  for(let fit=0;fit<3;fit++){
   check(frame.fit({fit,cape:(fit+1)%3}))
   summary.wardrobeFits++
  }
  const mounted=mountBeacon(frame,beacon,{side:fast?-1:1})
  check(mounted)
  const {axis,up,at}=mounted.address
  assert.ok([...axis,...up,...at].every(Number.isFinite))
  const error=Math.max(Math.abs(axis.reduce((v,x,k)=>v+x*up[k],0)),Math.abs(1-Math.hypot(...axis)),Math.abs(1-Math.hypot(...up)))
  summary.maxOrthoError=Math.max(summary.maxOrthoError,error)
  assert.ok(error<1e-6)
  summary.mounts++
  if(!copy.every((n,j)=>n===frame.carrier.v[j]))summary.bodyMutations++
  summary.poses++
 }
 assert.throws(()=>rig.pose({clip:'unknown'}))
 assert.throws(()=>last.surface(0,210))
 assert.throws(()=>last.fit({fit:4}))
 // Reuse one carrier across a density change. Same time and build must return an identical body.
 const options={fast:true,clip:'wait03',t:3.5,art:{},repair:true,balance:1}
 const first=rig.pose(options).carrier.v.slice()
 rig.pose({clip:'brace',t:2.2})
 const repeat=rig.pose(options).carrier.v
 assert.ok(first.every((n,k)=>n===repeat[k]))
}
for(const n of [2,3,4,5]){
 const pose=onShell(afterCrossing(null,samples[0]),3.7,n)
 check(shellTube04(tube04(route.at(-2),0,.5),pose))
 assert.equal(pose.legs.length,2*n)
 summary.shellMounts++
}
assert.equal(summary.bodyMutations,0)
assert.deepEqual(start,beacon)
console.log(JSON.stringify(summary,null,2))
