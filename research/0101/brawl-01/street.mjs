import {lib} from '../fighter-02/setup.mjs'
import {readFileSync} from 'node:fs'
const {readBelt}=await lib('brawl/brawl-belt')
const {brawlYardData}=await lib('brawl/brawl-page')
const {stepStreet,streetOf}=await lib('brawl/brawl-crowd')
const {newReader,readButtons}=await lib('brawl/brawl-moves')
const {brawlHash}=await lib('brawl/brawl-core')
export const source=process.env.CAST||'/tmp/road2/final'
export const roster=JSON.parse(readFileSync(source+'/roster.json'))
export const foes=['knife','heavy','charger']
export const title='Market Street'
export const floor={screens:[{length:16,gate:true}],depth:[-2.3,2.3],angle:'classic'}
export const block={belt:readBelt(floor),register:'western',practice:{roster,players:[0],stakes:1,street:{waves:[{screen:0,crowd:foes.map(type=>({type,n:1}))}]}}}
export const yard=brawlYardData(block)
export const marks=[[4500,0],[6080,420],[7970,-650],[1750,-380]]
const starts=new Map()
export function start(i){
 if(starts.has(i))return starts.get(i)
 const {recipe,style}=yard.roster[i]
 const r=streetOf({belt:yard.belt,players:[{recipe,style}],waves:yard.street.waves,lives:1})
 r.s.bodies.forEach((p,k)=>Object.assign(p,{x:marks[k][0],z:marks[k][1],face:k===0||k===3?1:-1,gone:0,st:"stand",sf:0}))
 r.mind.begun=0; r.mind.entered=marks.length-1; starts.set(i,r); return r
}
export function run(i,policy,n=720){
 let room=start(i),reader=newReader()
 const trace=[],pads=[],hits=[],memo={}
 for(let t=0;t<n;t++){
  const [p,...foes]=room.s.bodies.map(({id,x,z,y,face,st,mv,hp,ko,gone})=>({id,x,z,y,face,st,mv,hp,ko,gone}))
  const b=policy({t,p,foes,memo})||{}
  const buttons={x:Math.sign(b.x||0),z:Math.sign(b.z||0),a:+!!b.a,h:+!!b.h,j:+!!b.j,s:+!!b.s}
  const [pad,r]=readButtons(reader,buttons,room.s.bodies[0],room.ctx.fighters[0])
  reader=r; pads.push(buttons); room=stepStreet(room,[pad])
  trace.push({p,foes,events:room.s.events})
  for(const e of room.s.events)if(e.dmg!=null) hits.push([t+1,e.t,e.p,e.d,e.dmg])
 }
 const hp=room.s.bodies.map(p=>p.hp),damage=start(i).s.bodies.map((p,k)=>p.hp-hp[k])
 return {damage,hp,hits,trace,pads,hash:brawlHash(room.s)}
}
