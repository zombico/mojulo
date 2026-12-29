// Run with the trusted head table and the original 1228e Harbour export.
import assert from 'node:assert/strict'
import {readFileSync,writeFileSync,existsSync} from 'node:fs'
import {bindBody} from '../shared/body.mjs'
import {decodeHead} from '../shared/head.mjs'
import {materializeCharacter} from '../identity/character.mjs'
import {exampleProject,readProject} from '../identity/project.mjs'
import {controlPost,takePost,scout,readAction} from './embody.mjs'
import {trustedRuntime} from './native.mjs'
const local=new URL('../named.mjs',import.meta.url)
const {checkVersion}=await import(existsSync(local)?local:new URL('../../../../control/lib/world/named.mjs',import.meta.url))
const [headfile,game,out]=process.argv.slice(2)
const read=f=>JSON.parse(readFileSync(f,'utf8'))
const heads=read(headfile)
const runtime=await trustedRuntime(game)
const start=exampleProject(read(new URL('../identity/worlds.json',import.meta.url)),read(new URL('../fixtures/Homecoming.json',import.meta.url)))
const clone=o=>JSON.parse(JSON.stringify(o))
const dist=(a,b)=>Math.hypot(...a.map((x,i)=>x-b[i]))
const report={peakWristTravel:{brace:0,reach:0},endpoints:[],native:[],samples:0,ankleShift:0,maxSegmentError:0,minGloveGap:1e6}
const session=async p=>(await runtime.openFile({id:'check-'+crypto.randomUUID().replaceAll('-',''),checkpoint:scout(p).checkpoint})).world
for(const original of start.characters){
 const project=takePost(start,original.ref)
 const {person,kit,art,headSlot}=materializeCharacter(original)
 const data=heads[headSlot]
 const head=await decodeHead(data)
 let rig=bindBody(person,head,data.marks)
 const solve=(clip,t,fast=true,actionArms=true)=>rig.pose({clip,t,fast,actionArms,repair:true,balance:1,art:art||{}})
 const pose=(r,clip,t)=>{assert.equal(r.ref,original.ref);return solve(clip,t)}
 for(const clip of ['reach','brace'])for(const fast of [true,false]){
  const oldFrame=solve(clip,2.2,fast,false)
  const old=readAction(oldFrame),ankles=oldFrame.body.ground.legs.map(l=>l.ankle)
  const frame=solve(clip,2.2,fast)
  const m=readAction(frame)
  assert.ok(clip==='reach'?m.signal:m.held)
  assert.ok(frame.fit(kit).v.every(Number.isFinite))
  const spans=q=>dist(q.arms[0].root,q.arms[1].root)
  if(original.body.actor==='Erik')assert.ok(spans(m)<spans(old))
  for(const [i,leg] of frame.body.ground.legs.entries()){
   report.ankleShift=Math.max(report.ankleShift,dist(leg.ankle,ankles[i]))
  }
  if(clip==='brace'){
   const tips=frame.carrier.handFrames.map(h=>h.wrist.map((v,k)=>v+h.palm[k]*165*h.glove))
   report.minGloveGap=Math.min(report.minGloveGap,dist(...tips))
  }
  report.endpoints.push({ref:original.ref,clip,fast,oldSpan:Math.round(spans(old)),newSpan:Math.round(spans(m)),
   original:Math.round(clip==='reach'?old.across:old.guard),result:Math.round(clip==='reach'?m.across:m.guard)})
 }
 if(original.body.actor==='Erik'){
  for(const clip of ['reach','brace']){
   let previous
   for(let j=0;j<=44;j++){
    const frame=solve(clip,j*.1),hands=frame.carrier.handFrames
    assert.ok(hands&&frame.carrier.v.every(Number.isFinite))
    for(const [i,h] of hands.entries()){
     report.maxSegmentError=Math.max(report.maxSegmentError,Math.abs(dist(h.root,h.elbow)-181),Math.abs(dist(h.elbow,h.wrist)-251))
     if(previous){
      report.peakWristTravel[clip]=Math.max(report.peakWristTravel[clip],dist(previous[i].wrist,h.wrist))
      assert.ok(dist(previous[i].wrist,h.wrist)<130)
      assert.ok(dist(previous[i].width,h.width)<.8)
     }
    }
    previous=hands
    report.samples++
   }
  }
 }
 for(const clip of ['wait03','pair15']){
  const baseline=solve(clip,2.2,true,false).carrier.v.slice()
  assert.deepEqual(solve(clip,2.2).carrier.v,baseline)
 }
 const world=await session(project)
 const clocks={tick:world.current.tick,revision:world.revision}
 checkVersion(world,clocks)
 assert.throws(()=>checkVersion(world,{...clocks,revision:clocks.revision+1}),/Stale revision/)
 const stale=clone(project)
 scout(stale).checkpoint.authorRevision++
 assert.throws(()=>controlPost(stale,world,pose),/Stale revision/)
 const game=controlPost(project,world,pose)
 await assert.rejects(game.perform('walk'),/trail/)
 const blocked=controlPost(project,world,(r,clip,t)=>{
  const f=pose(r,clip,t)
  if(t===2.2){
   const {fork,step,v}=f.carrier,n=32/step
   for(const s of [1,2])for(let i=0;i<n;i++){
    const id=(fork.base-s*108/step*n+(76/step-1)*n+i)*10
    v[id]=0;v[id+2]=-800
   }
  }
  return f
 })
 await assert.rejects(blocked.perform('reach'),/wrist/)
 await assert.rejects(blocked.perform('guard'),/wrists/)
 assert.equal(world.current.tick,0)
 const one=game.perform('reach',()=>false)
 await assert.rejects(game.perform('reach'),/progress/)
 assert.ok((await one).cancelled)
 assert.deepEqual(game.save(),project)
 await game.perform('reach')
 assert.equal(world.current.tick,1)
 assert.throws(()=>checkVersion(world,clocks),/Stale tick/)
 assert.throws(()=>controlPost(project,world,pose),/Stale tick/)
 await assert.rejects(game.perform('walk'),/Raise/)
 await game.perform('guard')
 const before=game.save()
 assert.ok((await game.perform('walk',(f,m)=>m.t<3)).cancelled)
 assert.deepEqual(before,game.save())
 assert.equal(game.ready,false)
 await game.perform('guard')
 const result=await game.perform('walk')
 assert.equal(result.received,2)
 const arrived=readProject(clone(game.save()))
 assert.equal(scout(arrived).checkpoint.at,'Fort')
 assert.equal(scout(arrived).checkpoint.tick,2)
 assert.deepEqual(arrived.worlds[0],start.worlds[0])
 const traveler=scout(arrived).actor
 assert.deepEqual(traveler.practice.slice(0,-1),original.practice)
 assert.deepEqual(traveler.equipment,original.equipment)
 assert.deepEqual(traveler.appearance,original.appearance)
 assert.deepEqual(arrived.characters.filter(r=>r.ref!==original.ref),start.characters.filter(r=>r.ref!==original.ref))
 if(out&&person.actor==='Erik')writeFileSync(out,JSON.stringify(arrived,null,2)+'\n',{flag:'wx'})
 const after=materializeCharacter(traveler)
 assert.notDeepEqual(after.person.memory,person.memory)
 rig=bindBody(after.person,head,data.marks)
 const restart=controlPost(arrived,await session(arrived),pose)
 await assert.rejects(restart.perform('walk'),/Raise/)
 await restart.perform('guard')
 await restart.perform('walk')
 const home=scout(restart.save())
 assert.equal(home.checkpoint.tick,3)
 assert.equal(home.checkpoint.at,'Pass')
 assert.equal(home.actor.practice.length,original.practice.length+2)
 report.native.push({ref:home.actor.ref,route:['Pass','Fort',home.checkpoint.at],tick:home.checkpoint.tick,practice:home.actor.practice.length,elbow:home.actor.practice.at(-1).bend})
}
assert.ok(report.ankleShift<1e-6)
assert.ok(report.maxSegmentError<1e-6)
assert.ok(report.minGloveGap>55)
console.log(JSON.stringify(report,null,2))
