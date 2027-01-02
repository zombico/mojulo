// All heights, winds and velocities in this local coast use metres and seconds.
export const TOWER=[-15,14], HOME=[0,39], FIRE=[0,-42], SKIFF=[19,11.8]
export const cap=(v,l=0,h=1)=>Math.max(l,Math.min(h,v))
const mix=(a,b,k)=>a+(b-a)*k
const fade=n=>cap(n)**2*(3-2*cap(n))
const length=(x,z)=>Math.hypot(x,z)
export function earth(x,z){
 const ripple=.15*Math.cos(.61*x+z*.1)+.16*Math.sin(z*.63-x*.2)
 const southern=z-(9.2+1.1*Math.cos(x*.42)+3.6*Math.sin(x*.17)+5.5*Math.exp(-((x-18)**2)/25))
 const northern=-z-(12+2*Math.sin(x*.36)+3*Math.cos(x*.09))
 const coast=Math.max(southern,northern)
 let h=Math.min(coast*.36,-.65+fade((coast+2)/6)*1.98)
 h+=ripple*cap((coast+2)/4)
 if(z>0){
  h+=9.2*fade((coast-4)/24)*fade((37-x)/29)
  h=Math.max(h,9.28-1.28*Math.max(0,length(x+15,z-14)-5.8)+ripple)
  h=Math.max(h,6.8-1.9*Math.max(0,length(x+29,z-12)-7.5)+ripple)
 }else{
  h+=7.3*fade((coast-4)/24)
  h=Math.max(h,9.4-1.93*Math.max(0,length(x+27,z+15)-9)+ripple)
  h=Math.max(h,8.76-.66*Math.max(0,length(x,z+42)-5))
 }
 // A narrow western causeway is the surviving spine of the old coast road.
 if(x<-18&&Math.abs(z)<19)h=Math.max(h,2.17-1.15*Math.max(0,Math.abs(x+29-1.6*Math.sin(z*.27))-1.75)+ripple)
 h=Math.min(h,(52-Math.abs(x)+1.9*Math.sin(z*.28))*1.7,(61-Math.abs(z))*1.38)
 return Math.max(-4,h)
}
export const onTower=(x,z)=>length(x+15,z-14)<=3.58
export const floor7=(x,z)=>onTower(x,z)?24.45:earth(x,z)
export function air7(x,z,t){
 const gust=1+.28*Math.sin(t*.54+x*.051)+.13*Math.sin(t*1.37+z*.16)
 return [2.2*gust+Math.sin(z*.08),1.72*Math.exp(-((x+8)**2+(z+1)**2)/91)*gust,-3.65*gust]
}
export const current7=(x,z,t)=>[1.21*Math.exp(-z*z/110)+.12*Math.sin(z+t),.22*Math.sin(x*.22+t*.54)]
export const d7=(a,p)=>length(p[0]-a.x,p[1]-a.z)
export function start7(){
 return {t:0,x:HOME[0],z:HOME[1],y:earth(...HOME),vx:0,vy:0,vz:0,a:0,mode:'foot',energy:100,lit:false,
   boat:{x:SKIFF[0],z:SKIFF[1],a:0},safe:[...HOME],rescues:0,clock:0,log:[],trail:[],tip:'',until:0,rest:0,step:0}
}
export const describe7=(s)=>d7(s,FIRE)<6?'Crown light':d7(s,TOWER)<4.2?'Gullwatch':s.z<-12?'Far shore':Math.abs(s.z)<10?'The Narrows':s.x<-20?'Old coast road':s.x>11?'The lee beach':'Lagoona'
export const stamp7=(s,m,frames=133)=>{s.tip=m;s.until=s.t+frames}
const mark7=(s,id)=>{if(!s.log.includes(id))s.log.push(id)}
function change7(s,mode){
 if(s.mode===mode)return
 s.mode=mode;s.clock=0
 if(mode==='swim'||mode==='glide'||mode==='sail'||mode==='climb')mark7(s,mode)
}
function reset7(s,why){
 change7(s,'foot');[s.x,s.z]=s.safe;s.y=floor7(s.x,s.z);s.energy=100;s.rest=0;s.vx=s.vy=s.vz=0;s.rescues++
 stamp7(s,why+'  ·  Back on firm ground')
}
export const boatDist7=s=>length(s.x-s.boat.x,s.z-s.boat.z)
export function transfer7(s){
 if(s.mode==='sail'){
  for(let dist of [1.9,2.6,3.3,4]){
   for(let i=0;i<16;i++){
    const a=s.a+i*Math.PI/8,x=s.x+Math.sin(a)*dist,z=s.z-Math.cos(a)*dist,h=floor7(x,z)
    if(h>-.44&&h<1.66){
     s.x=x;s.z=z;s.y=h;s.vx=s.vz=0;change7(s,'foot');stamp7(s,'Ashore');return
    }
   }
  }
  s.x+=1.9*Math.cos(s.a);s.z+=1.9*Math.sin(s.a)
  change7(s,'swim');s.y=-1.15;s.vx=s.vz=0;return
 }
 if(boatDist7(s)<4.2&&['swim','foot'].includes(s.mode)){
  s.x=s.boat.x;s.z=s.boat.z;s.a=s.boat.a;s.y=.53;s.vx=s.vz=0;change7(s,'sail');stamp7(s,'Steer with movement  ·  E to land');return
 }
 if(s.mode==='foot'&&d7(s,FIRE)<3.75){
  if(!s.lit){s.lit=true;s.finished=s.t;stamp7(s,'The light returns to Lagoona',260)}
  return
 }
}
export function tick7(s,i={}){
 const dt=1/60
 s.t++;s.clock++;s.rest=Math.max(0,s.rest-1)
 if(s.t%24===0){s.trail.push([s.x,s.z]);if(s.trail.length>260)s.trail.shift()}
 if(i.use){transfer7(s);return}
 let dx=i.x||0,dz=i.z||0
 const m=length(dx,dz)
 if(m){dx/=m;dz/=m}
 const move=!!m,a=move?Math.atan2(dx,-dz):s.a
 const wind=air7(s.x,s.z,s.t*dt),flow=current7(s.x,s.z,s.t*dt)
 const turn=(k)=>{s.a+=cap(Math.atan2(Math.sin(a-s.a),Math.cos(a-s.a)),-k,k)}
 const edge=(x,z)=>Math.abs(x)>55||Math.abs(z)>63
 const ground=floor7(s.x,s.z)
 if(s.mode==='sail'){
  if(move)turn(.044)
  const u=Math.sin(s.a),v=-Math.cos(s.a),drive=wind[0]*u+wind[2]*v
  const speed=move?cap(4.1+drive*.76,2.18,9.8):0
  s.vx=mix(s.vx,u*speed+flow[0]*.45,.047);s.vz=mix(s.vz,v*speed+flow[1]*.45,.047)
  let x=s.x+dt*s.vx,z=s.z+dt*s.vz
  if(edge(x,z)||earth(x,z)>-.44){
   s.vx=s.vz=0
   if(s.until<s.t)stamp7(s,edge(x,z)?'Open sea  ·  Turn back':'Shallows  ·  E to land',60)
  }else{s.x=x;s.z=z}
  s.boat={x:s.x,z:s.z,a:s.a};s.energy=cap(s.energy+.4,0,100);s.step+=speed*dt;return
 }
 if(s.mode==='climb'){
  if(i.drop||i.jump||s.energy<=0){
   s.rest=35;s.vx=-Math.sin(s.a)*3.4;s.vz=Math.cos(s.a)*3.4;s.vy=i.jump?4:0;change7(s,'air');return
  }
  // Contact normal is fixed for a grip. The tested lip moves with the wall.
  const u=Math.sin(s.a),v=-Math.cos(s.a)
  const lip=floor7(s.x+u*.48,s.z+v*.48)
  if(move){
   if(dx*u+dz*v<-.24){s.rest=26;change7(s,'air');return}
   const rate=i.fast?4.55:3.15
   s.y+=rate*dt;s.energy-=(i.fast?16.5:10.2)*dt;s.step+=rate*dt
  }
  if(s.y>=lip-.03){
   s.x+=u*.49;s.z+=v*.49;s.y=floor7(s.x,s.z);if(floor7(s.x+u*.46,s.z+v*.46)-s.y<.68)change7(s,'foot')
   if(onTower(s.x,s.z)){mark7(s,'tower');stamp7(s,'Gullwatch   ·   Jump, then open the wing')}
  }
  return
 }
 if(s.mode==='foot'&&i.jump){s.vy=7.25;change7(s,'air')}
 else if(s.mode==='air'&&i.jump&&s.energy>5){
  change7(s,'glide');s.vy=Math.max(s.vy,-1.5)
 }else if(s.mode==='glide'&&(i.jump||i.drop||s.energy<=0))change7(s,'air')
 const wet=s.mode==='swim',glide=s.mode==='glide',walk=s.mode==='foot'
 if(move)turn(glide?.056:.21)
 let speed=walk?(i.fast&&s.energy>2?8.3:5.24):wet?(i.fast?5.18:3.42):5.08
 if(glide){
  const f=move?9.6:6.2
  s.vx=mix(s.vx,Math.sin(s.a)*f+wind[0]*.74,.067)
  s.vz=mix(s.vz,-Math.cos(s.a)*f+wind[2]*.74,.067)
  s.vy=mix(s.vy,-3.82+wind[1],.078)
  s.energy-=dt*5.2
 }else{
  if(wet){
   s.energy-=dt*(i.fast?12.6:7.6);s.vy=0
   if(s.energy<=0){reset7(s,'Swept back');return}
  }else if(walk){
   s.energy=cap(s.energy+(move&&i.fast?-10:move?7:24)*dt,0,100);s.vy=0
  }else s.vy-=18.4*dt
  const k=wet?.1:walk?.33:move?.079:.017
  s.vx=mix(s.vx,dx*speed+(wet?flow[0]:0),k);s.vz=mix(s.vz,dz*speed+(wet?flow[1]:0),k)
 }
 const x=s.x+dt*s.vx,z=s.z+dt*s.vz
 if(edge(x,z)){reset7(s,'Beyond the headland');return}
 const top=floor7(x,z),rise=top-ground
 const steep=move&&(floor7(s.x+dx*.46,s.z+dz*.46)-ground>.68)
 const wall=top>Math.max(s.y,ground)+.28||((walk||wet)&&steep&&rise>0)
 if(wall&&move&&s.energy>0&&!s.rest&&!glide&&floor7(s.x+dx*.48,s.z+dz*.48)>s.y+.32){
  change7(s,'climb');s.a=a;s.vx=s.vy=s.vz=0;s.y=Math.max(s.y,ground);return
 }
 if(!wall&&(s.y>12.5||length(x,z+42)>1.56||length(x,z+42)>d7(s,FIRE))){s.x=x;s.z=z}else{s.vx=s.vz=0}
 const floor=floor7(s.x,s.z)
 s.step+=length(s.vx,s.vz)*dt
 if(walk&&floor<s.y-.23)change7(s,'air')
 if(s.mode==='air'||glide){
  s.y+=s.vy*dt
  if(s.y<=Math.max(floor,-.57)&&s.vy<=0){
   if(floor<-.56){change7(s,'swim');s.y=-1.15}
   else if(s.vy<-17){reset7(s,'Hard landing');return}
   else{change7(s,'foot');s.y=floor}
   s.vy=0
  }
 }else if(floor<-.56){if(!wet)change7(s,'swim');s.y=-1.15}
 else{if(wet)change7(s,'foot');s.y=floor}
 if(s.mode==='foot'&&s.y>.12&&s.clock>20&&s.energy>35&&s.t%20===0)s.safe=[s.x,s.z]
}
export const save7=s=>JSON.stringify(s)
export function reopen7(raw){
 const s=JSON.parse(raw)
 if(!['foot','sail','swim','air','glide','climb'].includes(s.mode)||!['x','z','a','y','vx','vy','vz','t','energy','step','clock'].every(k=>Number.isFinite(s[k]))||
 !Array.isArray(s.log)||!Array.isArray(s.trail)||!s.boat||!Number.isFinite(s.boat.x)||Math.abs(s.x)>56||Math.abs(s.z)>64)throw Error('Invalid crossing')
 return s
}
