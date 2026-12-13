// Heights in metres from the takeoff surface. A handhold alone cannot
// support an ascent. Each consecutive foothold has to be reachable too.
export const fenceSteps=[.31,.63,.94,1.2];
export const fenceGrip={kind:'fence',steps:fenceSteps,top:1.52};
export const handOffset=.96;
export const supports=[
 ...[6,27].map(y=>({kind:'bark',label:'Maple',x:26,y,radius:.238,branch:2.65})),
 {kind:'timber',label:'Cedar pole',x:23,y:2,radius:.109},
 {kind:'pipe',label:'Drainpipe',x:26.44,y:9.6,radius:.088,secured:true,roof:true},
 {kind:'ladder',label:'Ladder',x:24,y:9.6,radius:.064,secured:true,roof:true}
].map(item=>({...item,steps:Array.from({length:7},(_,i)=>(i+1)*.32)}));

export function canClimb(surface,reach){
 if(!surface||!['fence','bark','timber','pipe','ladder'].includes(surface.kind))return false;
 const {steps,top,kind}=surface;
 if((kind==='pipe'||kind==='ladder')&&!surface.secured)return false;
 if(!steps?.length||!(reach.hand>0&&reach.step>0))return false;
 if(surface.kind!=='fence'){
  if(surface.roof&&(roofHeight<=steps.at(-1)||roofHeight-steps.at(-1)>reach.hand))return false;
  if(!(surface.radius>0)||handOffset>reach.hand)return false;
  if(['timber','pipe'].includes(kind)&&!(surface.radius<=reach.wrap))return false;
 }
 // The high crosspiece must be reachable from the floor. The first
 // foothold then has to bring the cap within forepaw reach.
 if(surface.kind==='fence'&&(steps.at(-1)>reach.hand||top>steps[0]+reach.hand))return false;
 let foot=0;
 for(const height of steps){
  if(!(height>foot&&height-foot<=reach.step+1e-6))return false;
  if(surface.kind!=='fence'&&height-foot+handOffset>reach.hand)return false;
  foot=height;
 }
 if(surface.kind==='fence')return top>foot&&top-foot<=reach.step;
 return true;
}
export const ease=(a,b,t)=>{
 const k=Math.max(0,Math.min(1,(t-a)/(b-a)));
 return k*k*(3-2*k);
};
export function fencePose(t){
 // The climb and descent share contact points. The feet rise first on
 // the way up and the hands release last on the way down.
 const pull=ease(.43,.86,t),over=ease(.68,.96,t);
 const rise=.32*ease(.26,.43,t)+.88*pull+.32*over;
 return {
  rise,
  close:ease(0,.17,t),
  over,
  low:ease(.63,.94,t),
  perch:ease(.79,1,t),
  reach:ease(.1,.24,t),
  push:ease(.2,.30,t),
 };
}
export function footHeight(t,side){
 const lead=side>0?0:.066;
 const at=t-lead;
 const [a,b,c,d]=fenceSteps;
 return a*ease(.19,.282,at)+(b-a)*ease(.415,.5,at)+(c-b)*ease(.515,.596,at)+
  (d-c)*ease(.618,.706,at)+(fenceGrip.top-d)*ease(.745,.884,at);
}
// One pair remains braced as the other pair advances. At the two ends
// all four contacts settle, so reversing direction needs no reset.
export function anchorHeight(steps,k){
 const i=Math.floor(k),a=steps[i-1]??0;
 return a+((steps[i]??a)-a)*(k-i);
}
export function shaftPose(step,count){
 const k=Math.max(0,Math.min(count,step)),i=Math.floor(k),u=k-i;
 const part=(a,b)=>Math.min(count,i+ease(a,b,u));
 return {rise:part(.14,.9),left:part(0,.43),right:part(.52,.97)};
}

// The garage lip replaces the highest rung. Grande must still be able
// to grab it while both rear feet are braced on the last support.
export const roofHeight=3.07;
export function transfer(s,t){
 const u=ease(.76,1,t);
 const last=s.steps.at(-1);
 return {
  rise:last+(s.roof?roofHeight-last:0)*ease(.76,.96,t),
  over:u,low:ease(.76,.95,t),perch:ease(.86,1,t)
 };
}
export const maxJump=.99;
export function jumpPose(height,time){
 // A small push off, then gravity. Horizontal range stays short even
 // when the launch is high above the ground.
 const v=.65,g=9.81,flight=(v+Math.sqrt(v*v+2*g*height))/g;
 const elapsed=Math.min(flight,Math.max(0,time-.15));
 const u=elapsed/flight;
 const load=ease(0,.09,time)*(1-ease(.09,.18,time));
 const land=Math.max(0,time-.15-flight);
 return {u,z:Math.max(0,height+v*elapsed-g*elapsed*elapsed/2),
  tuck:Math.sin(Math.PI*u),dip:.085*load+.115*Math.sin(Math.PI*Math.min(1,land/.24)),
  done:land>=.24};
}
