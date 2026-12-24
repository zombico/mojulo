import {poleCard,BTN,newState,step} from './kernel.js'
import assert from 'node:assert/strict'
import {writeFileSync} from 'node:fs'
const ids=['ebon-spirits','fable-of-artesia','fallen-angel','vigilante-justice','mech-battle-kai']
function run(id,turn,lock,press,move='hook',origin=0,width=4){
 const card=poleCard(id)
 assert(!card.lane)
 const body={strides:[{v:12,travel:3}],dv:{jab:3,cross:5}}
 let s=newState(card,body,{arena:{half:20,blocks:[],hero:[0,0],dummy:[1.2*Math.sin(origin),1.2*Math.cos(origin)]},spar:true,sparMoves:[move]})
 let yaw=origin,contact=null
 s.hero.yaw=origin
 for(let f=0;f<56;f++){
 // Right stick slews camera during telegraph. Left stick pulses right after slew.
 if(f<18)yaw+=turn*Math.PI/36
 const side=f>=18&&f<18+width?127:0
 const buttons=(lock&&f===1?BTN.LOCK:0)|(f>=press?BTN.GUARD:0)
 s=step(s,[side*Math.cos(yaw),-side*Math.sin(yaw),buttons])
 for(const e of s.events)if(['parry','block','hit','whiff','evaded','guard-break'].includes(e.type)){
 const [x,y]=s.hero.p
 contact={f,type:e.type,locked:!!s.lock,x,y,yaw,face:s.hero.yaw,bearing:Math.atan2(s.dummy.p[0]-x,s.dummy.p[1]-y)}
 }
 if(contact)break
 }
 return {id,turn,lock,press,move,width,origin,contact}
}
const rows=[]
for(const id of ids)for(const turn of [-1,0,1])for(const lock of [false,true]){
 const summary={}
 for(const press of [24,30,34,38,42,50]){
 const r=run(id,turn,lock,press)
 rows.push(r)
 ;(summary[r.contact?.type]??=[]).push(press)
 }
 console.log(id,turn,lock,summary)
}
writeFileSync('plays.json',JSON.stringify(rows,null,1))
const designs=[]
for(const id of ids){
 let pick=null
 for(const width of [2,4,6,8,10,12,14,16]){
 const pair=[false,true].map(lock=>run(id,0,lock,38,'hook',0,width))
 if(pair[0].contact?.type==='hit'&&pair[1].contact?.type==='parry'){
 const checks=[]
 for(const a of [0.73,2.1])for(const p of [36,38])for(const lock of [false,true])checks.push(run(id,0,lock,p,'hook',a,width))
 pick={width,pair,checks,passed:checks.filter(r=>r.contact?.type===(r.lock?'parry':'hit')).length,
 control:[false,true].map(lock=>run(id,0,lock,38,'hook',0,0))}
 break
 }
 }
 designs.push({id,pick})
 console.log(id,pick?.width,pick?.passed,pick?.control.map(x=>x.contact?.type))
}
assert(rows.every(r=>r.contact&&Number.isFinite(r.contact.face)))
writeFileSync('facing.json',JSON.stringify(designs,null,1))
const alternatives=designs.filter(d=>d.pick).map(({id,pick})=>({id,tests:[-1,-.75,-.5,-.25,0,.25,.5,.75,1].map(t=>run(id,t,false,38,'hook',0,pick.width))}))
writeFileSync('angles.json',JSON.stringify(alternatives,null,1))
for(const a of alternatives)console.log(a.id,a.tests.map(t=>t.contact?.type).join(' '))
