// The saved record is the approved actor. Coverage is replaceable independently.
import {canonical} from './recipes.mjs'
import {actingTracks} from '../control/lib/graph/animation2d/acting.js'
import {rigTracks,rigRegister,rigsAt} from '../control/lib/graph/animation2d/rig-track.js'
import {coverage} from '../control/lib/graph/animation2d/coverage.js'
import {trackAt} from '../control/lib/graph/actor/interpolate.js'
import {timeline,clocksAt} from '../control/lib/graph/shoot/time.js'
import {readCharacter,materializeCharacter} from '../research/1228e/character/identity/character.mjs'
import {limits,poseConfig} from '../research/1228e/character/shared/config.mjs'
import {performance08,pattern06,fitFrame07,pose06} from '../research/1228e/character/shared/anatomy.mjs'
import {readAction} from '../research/1228e/character/action/measure.mjs'

const id=s=>typeof s==='string'&&/^[a-zA-Z][a-zA-Z0-9_-]{0,47}$/.test(s)
function check(ok,message='Invalid performance'){if(!ok)throw Error(message)}
function shape(o,required,optional=[]){
  check(o&&typeof o==='object'&&!Array.isArray(o)&&required.every(k=>Object.hasOwn(o,k))&&
    Object.keys(o).every(k=>required.includes(k)||optional.includes(k)),'Invalid performance fields')
}
function list(items,min,max){
  check(Array.isArray(items)&&items.length>=min&&items.length<=max,'Invalid performance track length')
}

// Version 1 is the existing Animation Studio order and bible. The resident rig
// is resolved by the world, with no library or network lookup during playback.
export function order2D(take){
  shape(take,['id','record','fps','clips','acting','cues','shots'])
  const {id:name,record:r,fps,clips,acting,cues,shots}=take
  check(id(name)&&Number.isInteger(fps)&&fps>=1&&fps<=60,'Invalid take ID or frame rate')
  list(clips,1,32)
  list(acting,0,256)
  list(cues,0,128)
  list(shots,1,128)
  let frames=0
  const who='resident'
  const rigs=clips.map(c=>{
    shape(c,['clip','frames'],['step'])
    check(typeof c.clip==='string'&&Object.hasOwn(limits,c.clip)&&Number.isInteger(c.frames)&&
      c.frames>=2&&c.frames<=fps*30&&[1,2,3].includes(c.step??1),'Invalid clip or timing')
    const start=frames
    frames+=c.frames
    return {who,clip:c.clip,start,end:frames,step:c.step??1}
  })
  check(frames<=fps*120,'Take exceeds two minutes')
  for(const a of acting){
    shape(a,['frame'],['blink','mouth','brow','target'])
    if(a.target!==undefined)check(Array.isArray(a.target)&&a.target.every(v=>Math.abs(v)<=45),'Invalid gaze')
  }
  const checked=[]
  for(const c of cues){
    shape(c,['kind','ref','start','end'])
    check(['voice','sound'].includes(c.kind)&&typeof c.ref==='string'&&/^[a-zA-Z0-9_.:-]{1,128}$/.test(c.ref)&&
      Number.isInteger(c.start)&&Number.isInteger(c.end)&&c.start>=0&&c.start<c.end&&c.end<=frames,'Invalid sound cue')
    check(!checked.some(prev=>prev.ref===c.ref&&prev.start<c.end&&c.start<prev.end),'Overlapping uses of one sound')
    checked.push(c)
  }
  for(const s of shots){
    shape(s,['start','camera','rigRegister','yaw'],['to'])
    check(['wide','portrait'].includes(s.camera)&&[s.yaw,s.to===undefined?s.yaw:s.to].every(v=>Number.isFinite(v)&&Math.abs(v)<=180),'Invalid camera')
    rigRegister(s.rigRegister)
  }
  const event={id:name,notes:r.name,frames,rigs,shots,cues,
    ...(acting.length?{acting:{[who]:acting}}:{})}
  const model={identity:r.ref,revision:'r'+r.revision,rig:{ref:r.ref}}
  return {version:1,order:{title:name,fps,events:[event]},bible:{cast:{[who]:model},places:{},inventory:{},finish:'resident'}}
}

export function activeCues(cues,frame){
  return cues.filter(c=>frame>=c.start&&frame<c.end).map(c=>({...c,offset:frame-c.start}))
}

export function compileTake(take){
  const {order,bible}=order2D(take)
  const event=order.events[0]
  event.rigs=rigTracks(event,bible)
  actingTracks(event)
  const shots=coverage(event)
  const spans=event.rigs.map(r=>{
    const span=[0,limits[r.clip]]
    const clock=timeline({span,speed:span[1]*take.fps/(r.end-r.start-1)},take.fps)
    return {span,clock}
  })
  return frame=>{
    check(Number.isInteger(frame)&&frame>=0&&frame<event.frames,'Frame outside take')
    const index=shots.findLastIndex(s=>s.start<=frame)
    const {start,end}=shots[index],shot=take.shots[index]
    const [rig]=rigsAt(event,shot,frame)
    const {span,clock}=spans[event.rigs.findIndex(r=>r.start===rig.start)]
    const {t}=clocksAt(clock,span,rig.sample/take.fps)
    const yaw=trackAt([{t:start,v:shot.yaw},{t:end-1,v:shot.to??shot.yaw}],frame)
    return {frame,frames:event.frames,fps:take.fps,ref:rig.ref,revision:take.record.revision,
      clip:rig.clip,t,sourceFrame:rig.start+rig.sample,acting:structuredClone(rig.acting),
      cues:activeCues(take.cues,frame),
      view:{index,camera:shot.camera,yaw,register:rig.register}}
  }
}

export function validateTakes(character){
  const {takes,record}=character
  list(takes,1,16)
  check(new TextEncoder().encode(JSON.stringify(takes)).length<=384*1024,'Performance archive exceeds 384 KiB')
  const ids=new Set()
  const revisions=new Map([[record.revision,canonical(record)]])
  for(const take of takes){
    const r=readCharacter(take?.record)
    check(r.ref===record.ref&&r.appearance.ref===record.appearance.ref&&r.revision<=record.revision&&
      r.appearance.revision<=record.appearance.revision,'Wrong take identity or revision')
    const prior=revisions.get(r.revision),pinned=canonical(r)
    check(!prior||prior===pinned,'Conflicting character revision')
    revisions.set(r.revision,pinned)
    check(r.practice.length<=record.practice.length&&
      canonical(r.practice)===canonical(record.practice.slice(0,r.practice.length)),'Divergent practice history')
    check(!ids.has(take.id),'Take already approved')
    ids.add(take.id)
    compileTake(take)
  }
}
export function findTake(character,name){
  const take=character?.takes?.find(t=>t.id===name)
  check(take,'Unknown take')
  return take
}
export function editTakes(character,change){
  const {op,ref,revision}=change
  check(character&&character.record.ref===ref,'Unknown character')
  check(character.record.revision===revision,'Stale character revision')
  if(op==='approve'){
    shape(change,['op','ref','revision','take'])
    shape(change.take,['id','fps','clips','shots'],['acting','cues'])
    const take={acting:[],cues:[],...structuredClone(change.take),record:readCharacter(character.record)}
    character.takes=[...(character.takes??[]),take]
  }else{
    shape(change,['op','ref','revision','id','shots'])
    findTake(character,change.id).shots=structuredClone(change.shots)
  }
}

export function performancePlayer(take){
  take=structuredClone(take)
  const sample=compileTake(take)
  const {person,art,headSlot}=materializeCharacter(take.record)
  let carrier
  return (frame,geometry=true)=>{
    const cue=sample(frame)
    const cfg=poseConfig(person,{clip:cue.clip,t:cue.t,fast:true,art:art||{},balance:1,repair:true,actionArms:true})
    const {body,h}=performance08(cfg)
    if(cue.acting){
      const {target,blink,mouth,brow}=cue.acting
      if(target)h.gaze=target.slice()
      Object.assign(h.state,{AU45:blink,AU25:mouth,AU4:Math.max(brow,0),AU1:Math.max(-brow,0)})
    }
    const pose={head:h.head,gaze:h.gaze,face:h.state}
    if(geometry){
      carrier??=fitFrame07(pattern06(2),headSlot)
      pose06(carrier,body,h,cfg)
      const {arms,feet}=readAction({carrier,body,cfg})
      Object.assign(pose,{arms,feet,legs:body.ground.legs.map(({hip,knee,ankle,toe})=>({hip,knee,ankle,toe}))})
    }
    return {...cue,pose}
  }
}
