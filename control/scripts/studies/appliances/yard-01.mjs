import {screen,handoff,reserve} from './core/appliance.mjs'
const pi=Math.PI,clamp=(v,l,h)=>Math.max(l,Math.min(v,h))
export const modes=['World','RGB','Vision','Hybrid','Shadows','Rescue','Full','Relative']
export function decide(w,yard,read,mode,budget=8){
 const {lanes,obs}=yard
 const occluded=[2,7],attended=[]
 const rank=(v)=>v.map((x,i)=>[i,x]).sort((a,b)=>b[1]-a[1]||a[0]-b[0]).map(r=>r[0])
 let scores=[]
 if(mode==='World'||mode==='Full'){
 scores=lanes.map((y,i)=>w.points.reduce((s,[a,b,c,m])=>s+(Math.abs(b-y)<.45&&a<10.95&&a>.88&&!obs.some(([x,o])=>Math.abs(o-y)<.5&&Math.abs(a-x)<1)?m:0),0))
 }else{
 let poor=['Shadows','Rescue'].includes(mode),rgb=mode==='Relative'?w.relative:poor?w.bad:w.clear
 scores=rgb.map(v=>v[0])
 if(mode==='Vision'){scores=read.clear.map(v=>v*45);attended.push(...lanes.keys())}
 if(mode==='Hybrid'||mode==='Rescue'){
  const order=rank(scores),cut=(scores[order[budget-1]]+scores[order[budget]])/2
  for(let i=0;i<10;i++){
   if(Math.abs(scores[i]-cut)<22||rgb[i][1]>.25){
    attended.push(i);scores[i]=(poor?read.degraded:read.clear)[i]*45
   }
  }
 }
 }
 return {scores,attended,selected:rank(scores).slice(0,mode==='Full'?10:budget).sort((a,b)=>b-a)}
}
export function route(yard,plan,cleanup){
 const {lanes,obs}=yard;let x=.5,y=lanes[0],a=0,cal={},legs=[],t=0
 function add(X,Y,A,action,seconds,lane=-1){
  const slot=reserve(cal,{resources:['base'],earliest:t,duration:seconds})
  cal=slot.calendar;legs.push({x,y,a,X,Y,A,action,start:t,end:slot.end,lane});x=X;y=Y;a=A;t=slot.end
 }
 function turn(b){let d=Math.atan2(Math.sin(b-a),Math.cos(b-a));if(Math.abs(d)>.001)add(x,y,a+d,'Pivot',Math.abs(d)/1.65)}
 function go(X,Y,work=false,lane=-1){
  const d=Math.hypot(X-x,Y-y)
  if(d<.001)return
  turn(Math.atan2(Y-y,X-x))
  add(X,Y,a,work?(lane<0?'Pile':'Rake'):'Transit',d/(work?.78:1.25),lane)
 }
 for(let i=0;i<10;i++){go(.5,lanes[i]);turn(0);add(x,y,a,'Scan',.35,i)}
 for(let i of plan.selected){
  const y0=lanes[i],o=obs.find(v=>Math.abs(v[1]-y0)<.4)
  go(.5,y0)
  if(o){
   const j=o[0],k=y0+1.05
   go(j-1.15,y0,true,i);go(x,k);go(j+.84,k);go(x,y0)
  }
  go(10.36,y0,true,i)
  if(o){
   go(o[0]+.84,y0);go(x,y0+1.05);go(o[0]-1.15,y);go(x,y0)
  }
  go(.5,y0)
 }
 go(.5,.46);go(10.95,.46);go(10.95,3.43,true);go(10.95,7.54);go(10.95,4.57,true)
 if(cleanup){
  go(11.16,7.54);go(11.16,4.57,true)
  go(10.76,.46);go(10.76,3.43,true)
 }
 add(x,y,a,'Park',1)
 return legs
}
export function run(w,yard,plan,fan=false,keep=false,cleanup=true){
 const legs=route(yard,plan,cleanup),{obs}=yard
 let leaves=w.points.map(([x,y,c,m],i)=>({x,y,c,m,i,history:[[0,x,y]]}))
 let distance=0,angle=0,fant=0,closest=Infinity,edge=Infinity
 const hash=(i,n)=>{let k=Math.imul(i+23,2654435761)^Math.imul(n+21,14716337);k=Math.imul(k^(k>>>16),0x45d9f3b);return ((k^(k>>>16))>>>0)/4294967296}
 for(const [n,l] of legs.entries()){
  const {x,y,a,X,Y,action,start,end,lane}=l,dx=X-x,dy=Y-y,len=Math.hypot(dx,dy)
  distance+=len;angle+=Math.abs(a-l.A)
  for(const [cx,cy,r] of obs){
   const f=clamp(((cx-x)*dx+(cy-y)*dy)/(len*len||1),0,1)
   closest=Math.min(closest,Math.hypot(cx-x-f*dx,cy-y-f*dy)-r-.45)
  }
  edge=Math.min(edge,x-.45,12-x-.45,y-.45,8-y-.45)
  if(action!=='Rake'&&action!=='Pile')continue
  const u=Math.cos(a),v=Math.sin(a),width=.45,lip=.38
  if(fan)fant+=end-start
  for(const p of leaves){
   const along=(p.x-x)*u+(p.y-y)*v,side=(p.y-y)*u-(p.x-x)*v
   const key=Math.round(x*83+y*133+X*181+Y*107),h=hash(p.i,2*key),g=hash(p.i,2*key+1)
   const jet=fan&&(Math.abs(side)>width||along<lip||p.m>1.28)
   if(along<(jet?-.37:lip)||along>len+lip||Math.abs(side)>(jet?.59:width))continue
   if(jet&&h<.14&&(Math.abs(side)>width||along<lip))continue
   const resistance=(p.x<6?.065:.023)*(jet?.28:1)
   if(g<resistance)continue
   const slip=(Math.abs(side)>.34&&h<.19)
   const progress=slip?along+(len+lip-along)*(.25+.45*g):len+lip
   const lateral=slip?Math.sign(side)*((lane===0&&side<0||lane===9&&side>0)?.32:.48):side*.58+(h-.5)*.16
   const depth=.035+g*.32
   let ax=x+u*(progress+depth)-v*lateral,ay=y+v*(progress+depth)+u*lateral
   if(obs.some(([cx,cy,r])=>Math.hypot(ax-cx,ay-cy)<r+.04))continue
   if(keep){
    const t=start+clamp((along-lip)/len,0,.99)*(end-start),finish=start+clamp((progress-lip)/len,.01,1)*(end-start)
    p.history.push([t,p.x,p.y],[finish,ax,ay])
   }
   p.x=ax;p.y=ay
  }
 }
 let total=0,inside=0,lost=0,count=0
 for(let p of leaves){
  total+=p.m
  if(p.x>=10&&p.x<=12&&p.y>=3&&p.y<=5){inside+=p.m;count++}
  if(p.x<0||p.x>12||p.y<0||p.y>8)lost+=p.m
 }
 const mass=inside/total*100
 const gate=handoff({sourceClear:true,destinationReady:true,measurements:{edge,closest,lost}},{edge:[0,12],closest:[0,12],lost:[0,0]})
 const ok=screen({mass},{mass:[85,100]}).ok&&gate.ok
 return {mass,ok,edge,closest,lost,total,inside,count,distance,angle,fanSeconds:fant,seconds:legs.at(-1).end,energy:distance+angle*.24+fant*.45,legs:keep?legs:undefined,leaves:keep?leaves:undefined}
}
