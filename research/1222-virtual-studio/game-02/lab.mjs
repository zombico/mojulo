import {poleCard,newState,step,BTN,POLES} from './kernel.js'
export const codes=['steel-serpents','fable-of-artesia','ebon-spirits','fallen-angel']
export const cards=codes.map(k=>poleCard(k))
export const body={strides:[{v:1.5,travel:1.4},{v:5,travel:2.5},{v:9,travel:3.5}],reach:{jab:1.05,cross:1.15,hook:1,kick:1.25,uppercut:1},dv:{jab:3,cross:4,hook:3,kick:5,uppercut:4}}
export const yard={half:9,hero:[0,-6],dummy:[0,2],blocks:[
{id:'low',x:[-5.7,-2.3],y:[-1,1.5],h:.32},{id:'balcony',x:[2.3,5.7],y:[-1,1.5],h:1.08},
{id:'pier west',x:[-2.6,-1.5],y:[3,4.1],h:2.9},{id:'pier east',x:[1.5,2.6],y:[3,4.1],h:2.9},{id:'gate',x:[-1.6,1.6],y:[7.8,8.8],h:3.1}]}
export function spawn(c,point=yard.hero,spar=false){return newState(c,body,{arena:{...yard,hero:point},spar,guard:false})}
export const tasks=['Stride','Arc','Air retry','Low block','Balcony','Roll','Strike','Pressure','Reverse','Rush']
export function trial(card,i,offset=0,noRoll=false){
 const start=[[0,-6],[0,-6],[0,-6],[-4,-6],[4,-6],[0,-6],[0,1],[0,1],[0,-6],[0,-6]][i]
 let s=spawn(card,start),hits=[],peak=0,trail=[],land=null,up=false,top=false,cross=false,dist=0,rev=null
 for(let f=0;f<([60,110,110,136,136,60,72,108,80,60][i]);f++){
 let j=55+offset, b=[0,f>=20?1:0,f>=20&&f!=38?1:0,f>=j?1:0,f>=j?1:0,!f?4:0,!f?2:0,f%13?0:2,0,8][i]
 let y=i===6||i===7?0:i===5&&f>0?0:i===8&&f>=40?-127:127
 if(noRoll)b&=~4
 s=step(s,[0,y,b])
 const h=s.hero,[x,v,z]=h.p
 if(!h.p.every(Number.isFinite))throw Error('invalid state')
 if(i===8&&f>=40&&rev===null&&h.v[1]<0)rev=f-40
 if(z>.01)up=true
 if(up&&h.grounded&&land===null)land=f
 peak=Math.max(peak,z)
 if(h.grounded&&v>=-1&&v<=1.5&&z>.25)top=true
 if(v>=1.85)cross=true
 dist=v-start[1]
 for(const e of s.events)if(e.type==='hit'&&e.by==='hero')hits.push(e)
 trail.push([...h.p,...s.dummy.p,h.act?.kind||'',s.events.map(e=>e.type).join(' ')])
 }
 return {dist,peak,hits,top,cross,land,rev,trail}
}
export const offsets=[-32,-26,-20,-14,-8,-2,4,10,16,22,28,34]
const round=x=>Math.round(x*1000)/1000
export function measure(c,noRoll=false){
 const t=tasks.map((_,i)=>trial(c,i,0,noRoll))
 const sweep=[3,4].map(i=>offsets.map(o=>trial(c,i,o,noRoll)))
 return {run:round(t[0].dist),sprint:round(t[9].dist),reverse:t[8].rev,apex:round(t[1].peak),retry:round(t[2].peak),low:sweep[0].filter(x=>x.top).length,high:sweep[1].filter(x=>x.top).length,roll:round(t[5].dist),first:t[6].hits[0]?.f??72,freeze:t[6].hits[0]?.hitstop??0,contacts:t[7].hits.length}
}
