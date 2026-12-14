import {playYard,layout,links} from './backyard.mjs';

import {lots,lane,rear} from './yards.mjs';
export const planter={x:18.89,y:-6.55,z:1.25};
export const picnic={x:25.55,y:-7.47,z:1};
export const gateY=lane;
export const yardNames=['Barbecue','Potting garden','Picnic'];
export const yardIndex=x=>x<lots[0].right?0:x<lots[1].right?1:2;
const home={x:24.28,y:-6.29};
const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
export function neighbourhood(plan=layout,connections=links){
 const owner={...home,z:0,task:'check',name:'Homeowner',angle:.69,step:0,phase:'watch'};
 const pots={...planter};
 let path=[],hold=0,priority=0,ringAt=-10,carrying=false,complete=false;
 // Each destination has an approach from the shared path. Reverse along
 // that path first so a new sound never sends the resident through a fence.
 function walkTo(destination){
  const exit=lots[yardIndex(owner.x)].gate,entry=lots[yardIndex(destination.x)].gate;
  path=[];
  if(owner.y<rear)path.push({x:exit,y:owner.y},{x:exit,y:gateY});
  else if(owner.y<gateY)path.push({x:owner.x,y:gateY});
  path.push({x:entry,y:gateY},{x:entry,y:destination.y},destination);
 }
 function investigate(r,e){
  const crash=e.kind==='stop';
  if(crash&&e.value<1.1)return;
  const rank=crash?2:1;
  if(rank<priority)return;
  priority=rank;
  const destination=crash?{x:e.x-.73,y:-.99}:{x:e.x+.32,y:e.y+.95};
  walkTo(destination);
  r.phase='listening';r.task='check';hold=.78;
  r.angle=Math.atan2(e.x-r.x,r.y-e.y);
 }
 function step(dt){
  hold-=dt;
  if(owner.phase==='watch'||hold>0)return;
  if(owner.phase==='inspect'){
   priority=0;owner.phase='return';walkTo(home);
  }
  if(owner.phase==='listening')owner.phase='out';
  while(path.length&&dist(owner,path[0])<.001)path.shift();
  if(!path.length){
   owner.task='check';
   if(owner.phase==='return'){owner.phase='watch';owner.angle=.69}
   else{owner.phase='inspect';owner.angle=priority===2?.58:-.31;hold=priority===2?14:9}
   return;
  }
  owner.task='walk';
  const p=path[0],a=Math.atan2(p.x-owner.x,owner.y-p.y),d=Math.min(dt*1.73,dist(owner,p));
  owner.angle=a;owner.x+=Math.sin(a)*d;owner.y-=Math.cos(a)*d;owner.step+=d;
 }
 const g=playYard(plan,connections,{
  bodies:{owner,pots},step,effects:{investigateOwner:investigate},
  links:[
   {from:'cart',on:'stop',to:'owner',range:13,effect:'investigateOwner'},
   {from:'pots',on:'clatter',to:'owner',range:7.5,effect:'investigateOwner'}
  ]
 });
 function station(x,y,z){
  if(z>.14||complete)return;
  if(dist({x,y},pots)<1.53)return 'ring';
  if(!carrying&&Math.hypot((x-picnic.x)*.67,y-picnic.y)<1.74)return 'take';
  if(carrying&&Math.hypot(x-plan.bed[0],y-plan.bed[1])<1.57)return 'finish';
 }
 function act(id,watched){
  if(complete)return;
  if(id==='ring'&&g.field.time-ringAt>.7){
   ringAt=g.field.time;g.field.emit('clatter','pots');g.field.advance(0);
   return owner.phase==='listening'?'Footsteps by the picnic…':'Clink!';
  }
  if(id==='take'&&!carrying){
   if(watched||dist(owner,picnic)<2.4)return 'Guarded  ·  Try the pots next door';
   carrying=true;return 'Cookie secured  ·  Back to the dog bed';
  }
  if(id==='finish'&&carrying&&!watched){
   carrying=false;complete=true;return 'Home free!  ·  Chocolate chip cookie';
  }
 }
 return Object.assign(g,{owner,station,act,drop(){carrying=false},
  status:()=>({carrying,complete,ringAge:g.field.time-ringAt})});
}
