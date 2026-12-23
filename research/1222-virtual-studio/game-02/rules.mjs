import {newState,step,poseOf} from './kernel.js'
import {body} from './lab.mjs'
export const inside=(k,[x,y])=>x>=k.x[0]&&x<=k.x[1]&&y>=k.y[0]&&y<=k.y[1]
export const active=(k,f)=>(f+k.phase)%k.period<k.on
export function begin(c,w,l){return newState(c,body,{arena:{half:9,hero:[w.routes[l].x,-7.5],dummy:[8.65,-8.6],blocks:w.blocks},guard:false})}
export function state(s,w,phase=0){
 let h=s.hero,p=h.p,cover=w.shelters.some(k=>inside(k,p)),inv=!!poseOf(s,'hero').iframes
 let result=h.grounded&&p[2]<=0&&w.gaps.some(k=>inside(k,p))?'Water':!cover&&!inv&&w.sentries.some(k=>inside(k,p)&&p[2]<k.height&&active(k,s.f-1+phase))?'Beam':p[1]>=7?'Ferry':s.f>=300?'Bell':''
 return [...p,cover,inv,result,h.act?.kind||'']
}
export const pad=(f,m,t)=>[0,127,m===0||f<t?0:m===1?1:m===2?+(f!==t+18):m===3?4*+(f===t):m===4?+(f!==t+60):+(f!==t+18&&f!==t+64)]
export function replay(c,w,l,m,t,phase=0,engine=step){
 let s=begin(c,w,l),frames=[]
 for(let f=0;f<300;f++){
 s=engine(s,pad(f,m,t));let a=state(s,w,phase);frames.push(a);if(a[5])break
 }
 return frames
}
export function custom(c,w,l,presses,engine=step,roll=false,shift=-1){
 let s=begin(c,w,l),frames=[]
 for(let f=0;f<300;f++){
 let b=roll?4*(f===presses[0]):+(f>=presses[0]&&!presses.includes(f+1))
 let side=shift>=0&&f>=shift&&s.hero.p[0]<1.7
 s=engine(s,[side?127:0,127,b]);let a=state(s,w);frames.push(a);if(a[5])break
 }
 return frames
}
