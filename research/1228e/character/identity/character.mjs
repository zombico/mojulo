// 1228c CLOSE 03. Plain data in, detached data out. No world, view or renderer handles.
import {resident,practiceSamples} from '../shared/cast.mjs'
import {dyes05} from '../shared/attachments.mjs'
import {history03} from '../origin/memory.mjs'
import {family} from '../origin/inherit.mjs'
import {advance04,fresh04,valid04} from '../origin/passage.mjs'

const format='mojulo.character.1'
const bases=['Anika','Ren','Erik']
const traces=practiceSamples()
const own=(x,k)=>Object.hasOwn(x,k)
function requireData(ok,msg='Invalid character data'){if(!ok)throw Error(msg)}
function integer(n,max=Number.MAX_SAFE_INTEGER){return Number.isSafeInteger(n)&&n>=0&&n<=max}
function range(n,min,max){return Number.isFinite(n)&&n>=min&&n<=max}
function vector(v,len,a,b){return Array.isArray(v)&&v.length===len&&Array.from(v).every(x=>range(x,a,b))}
function shape(value,keys){
 const fields=keys.split(' ')
 requireData(value&&Object.prototype.toString.call(value)==='[object Object]'&&Object.keys(value).length===fields.length&&fields.every(k=>own(value,k)),'Invalid record fields')
}
export function validRef(ref){
 return typeof ref==='string'&&/^[a-zA-Z][a-zA-Z0-9._-]{0,95}$/.test(ref)
}
function observation(v){
 shape(v,Object.keys(traces[0]).join(' '))
 requireData(Object.values(v).every(n=>range(n,-180,180))&&range(v.swing,0,2)&&range(v.bend,0,165)&&range(v.yieldMm,0,110)&&range(v.range,0,135),'Invalid practice')
}
function fitData(i){
 requireData(integer(i,2),'Unknown garment')
 return {fit:i,cape:i,clad:true,adorn:true,ease05:1,profile05:Array(8).fill(0),fabric:structuredClone(dyes05[i])}
}
function checkLook(v){
 shape(v,'ref revision kit art')
 requireData(validRef(v.ref)&&integer(v.revision))
 const k=v.kit
 shape(k,'fit cape clad adorn ease05 profile05 fabric')
 requireData(integer(k.fit,2)&&integer(k.cape,3)&&typeof k.clad==='boolean'&&typeof k.adorn==='boolean'&&range(k.ease05,.5,1.6)&&vector(k.profile05,8,-40,40))
 requireData(Array.isArray(k.fabric)&&k.fabric.length===3&&Array.from(k.fabric).every(c=>vector(c,3,0,1)))
 if(v.art!==null){
  shape(v.art,'ground power grace guard finish ink frame legs head eyes wall horizon sweep acting screen chroma warm key')
  for(const [field,n] of Object.entries(v.art))requireData(field==='key'?range(n,-180,180):range(n,-2,2),'Invalid art direction')
 }
}
function checkBody(b){
 shape(b,'actor index hair genes build02 stride clear14 yield14 take ancestry')
 requireData(integer(b.index,2)&&bases[b.index]===b.actor&&['off','tie'].includes(b.hair))
 requireData(b.genes===null||vector(b.genes,8,0,1),'Invalid traits')
 if(b.ancestry!==null){
  const a=b.ancestry
  shape(a,'seed generation environment')
  requireData(integer(a.seed,4294967295)&&integer(a.generation,64)&&vector(a.environment,6,0,1)&&b.genes!==null)
 }
 requireData(range(b.build02,-1.5,1.5)&&range(b.stride,220,620)&&range(b.clear14,20,115)&&range(b.yield14,.4,1.6),'Invalid body dimensions')
 const take=b.take
 const base=resident(0).take
 shape(take,Object.keys(base).join(' '))
 for(const key of Object.keys(base)){
  if(typeof base[key]==='string')requireData(typeof take[key]==='string'&&take[key].length<80)
  else requireData(range(take[key],...(['turn','pitch','drop','scan','carry'].includes(key)?[-60,60]:key==='build'?[-2,2]:[0,3])),'Invalid performance')
 }
}
export function replayItem(item){
 shape(item,'serial events')
 requireData(item.serial==='TP–07'&&Array.isArray(item.events)&&item.events.length>0&&item.events.length<=256,'Invalid equipment')
 let state=fresh04()
 for(const e of item.events){
  shape(e,'holder who job n sample')
  requireData(validRef(e.holder)&&valid04(e),'Invalid custody event')
  observation(e.sample)
  state=advance04(state,e,e.sample)
 }
 return {...state,holder:item.events.at(-1).holder}
}
export function readCharacter(data){
 const r=structuredClone(data)
 shape(r,'format ref revision name body appearance practice equipment')
 requireData(r.format===format&&validRef(r.ref)&&integer(r.revision),'Unknown character or revision')
 requireData(typeof r.name==='string'&&r.name.trim().length&&r.name.length<=40&&!/[\u0000-\u001f]/.test(r.name),'Invalid name')
 checkBody(r.body)
 checkLook(r.appearance)
 requireData(Array.isArray(r.practice)&&r.practice.length>0&&r.practice.length<=512,'Invalid practice record')
 for(const sample of r.practice)observation(sample)
 if(r.equipment!==null)requireData(replayItem(r.equipment).holder===r.ref,'Wrong custodian')
 return r
}
export function newCharacter(index,ref='person-'+crypto.randomUUID()){
 const {name,memory,...body}=resident(index)
 return readCharacter({format,ref,revision:0,name,body:{...body,genes:body.genes??null,ancestry:null},
  appearance:{ref:'look-'+ref,revision:0,kit:fitData(index),art:null},
  practice:Array.from({length:15},()=>structuredClone(traces[index])),equipment:null})
}
export function materializeCharacter(data){
 const r=readCharacter(data)
 const memory=history03(r.practice.map((_,i)=>i),r.practice)
 const {ancestry,...body}=r.body
 return {person:{...body,name:r.name,memory},kit:r.appearance.kit,art:r.appearance.art,
  item:r.equipment?replayItem(r.equipment):null,headSlot:[0,2,1][body.index]}
}
function event(r,job,n){
 return {holder:r.ref,who:r.body.index,job,n,sample:structuredClone(r.practice.at(-1))}
}
export function editCharacter(data,expectedRevision,edit){
 const r=readCharacter(data)
 requireData(expectedRevision===r.revision,'Stale character revision')
 const a=r.appearance
 switch(edit.op){
 case 'rename':r.name=edit.name;break
 case 'dress':a.kit=fitData(edit.fit);a.revision++;break
 case 'tailor':a.kit=structuredClone(edit.kit);a.revision++;break
 case 'practice':r.practice.push(structuredClone(edit.sample));break
 case 'trip':
  requireData(r.equipment&&integer(edit.runs,20)&&edit.runs>0,'No equipment or invalid trip')
  r.equipment.events.push(event(r,edit.job,edit.runs));break
 case 'receive04':{
  const v=edit.route
  requireData(!r.equipment&&v.format==='1228c.character.04'&&integer(v.index,24)&&v.index>0&&v.index<=v.events.length,'Invalid passage import')
  const events=v.events.slice(0,v.index).map(({who,job,n})=>({who,job,n,holder:edit.holders[who],sample:traces[who]}))
  r.equipment={serial:v.serial,events:[...events,event(r,events.at(-1).job,0)]}
  break
 }
 case 'lineage':{
  const {format,seed,environment,generation,relative}=edit.source
  requireData(format==='1228c.xeno08.1'&&relative===0&&integer(seed,4294967295)&&integer(generation,64)&&vector(environment,6,0,1),'Invalid Xeno founder')
  r.body.ancestry={seed,environment,generation}
  r.body.genes=family(environment,seed,generation).winner.g
  break
 }
 case 'atelier':{
  const {source:v,slot,style}=edit
  requireData(v.schema==='1228c.character.05C'&&integer(slot,2)&&integer(style,2),'Select an Atelier wearer and style')
  const {fit,cape,clad,adorn,ease05,profile05,dye,build02,role}=v.wardrobe[slot]
  requireData(integer(role,2)&&typeof dye==='string'&&/^#[0-9a-f]{6}$/i.test(dye))
  a.kit={...fitData(fit),cape,clad,adorn,ease05,profile05}
  a.kit.fabric[1]=dye.slice(1).match(/../g).map(c=>parseInt(c,16)/255)
  a.art=v.art[style]
  a.revision++
  r.body.build02=build02
  r.body.take=resident(r.body.index,role).take
  break
 }
 default:throw Error('Unknown character edit')
 }
 r.revision++
 return readCharacter(r)
}
export function passItem(from,to,fromRevision,toRevision){
 const giver=readCharacter(from),receiver=readCharacter(to)
 requireData(giver.ref!==receiver.ref&&giver.equipment&&!receiver.equipment,'Invalid handoff')
 requireData(fromRevision===giver.revision&&toRevision===receiver.revision,'Stale handoff')
 const item=giver.equipment
 item.events.push(event(receiver,item.events.at(-1).job,0))
 giver.equipment=null
 receiver.equipment=item
 giver.revision++
 receiver.revision++
 return [readCharacter(giver),readCharacter(receiver)]
}
