// Heights in metres from the takeoff surface. A handhold alone cannot
// support an ascent. Each consecutive foothold has to be reachable too.
export const fenceSteps=[.31,.63,.94,1.2];
export const fenceGrip={kind:'fence',steps:fenceSteps,top:1.52};
export const handOffset=.96;
export const supports=[
 ...[6,27].map(y=>({kind:'bark',label:'Maple',x:26,y,radius:.238,branch:2.65})),
 {kind:'timber',label:'Cedar pole',x:23,y:2.86,radius:.109},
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
// A hand-supported vault starts from a reachable brace. Both paws stay
// on the lip through takeoff. The rear feet arrive together after the hips.
export function vaultPose(u){
 const spring=ease(.19,.75,u),land=ease(.75,1,u);
 const load=ease(.04,.19,u)*(1-ease(.19,.36,u));
 return {rise:spring+.085*Math.sin(Math.PI*spring)-.048*land*(1-land)*4,
  over:ease(.34,.96,u),low:ease(.3,.83,u),perch:ease(.61,.96,u),
  tuck:Math.sin(Math.PI*ease(.21,.82,u)),dip:.076*load};
}
export function fencePose(t,descending=false){
 if(!descending){
  const p=vaultPose((t-.38)/.62);
  const brace=fenceSteps[1];
  return {...p,rise:fenceSteps[0]*ease(.13,.28,t)+(brace-fenceSteps[0])*ease(.28,.42,t)
   +(fenceGrip.top-brace)*p.rise,close:ease(0,.14,t),reach:ease(.08,.23,t),push:ease(.11,.21,t)};
 }
 // Keep the controlled descent separate from the upward hop.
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
export function footHeight(t,side,descending=false){
 if(!descending){
  const [a,b]=fenceSteps;
  return a*ease(.105,.225,t)+(b-a)*ease(.265,.385,t)+(fenceGrip.top-b)*ease(.51,.85,t);
 }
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

// On a continuous grip the free pair passes the planted pair, rather
// than matching its height. A half-step starts and ends the sequence.
// Fractional step indices let descent sample precisely the same contacts.
export function trunkPose(step,count){
 const k=Math.max(0,Math.min(count,step));
 const beat=k/count*(2*count+1),i=Math.min(2*count,Math.floor(beat)),u=beat-i;
 const moving=i%2===0?1:-1;
 const start=Math.max(0,(i-1)/2),stop=Math.min(count,(i+1)/2);
 const fixed=i/2;
 const swing=ease(.045,.945,u);
 const free=start+(stop-start)*swing;
 const arc=Math.sin(Math.PI*swing);
 return {left:moving>0?free:fixed,right:moving>0?fixed:free,
  rise:(fixed+free)/2,lean:-moving*arc,arc,moving};
}

// The garage lip replaces the highest rung. Grande must still be able
// to grab it while both rear feet are braced on the last support.
export const roofHeight=3.07;
export function transfer(s,t,descending=false){
 if(s.roof&&!descending){
  const p=vaultPose((t-.76)/.24),last=s.steps.at(-1);
  return {...p,rise:last+(roofHeight-last)*p.rise};
 }
 const u=ease(.76,1,t);
 const last=s.steps.at(-1);
 return {
  rise:last+(s.roof?roofHeight-last:0)*ease(.76,.96,t),
  over:u,low:ease(.76,.95,t),perch:ease(.86,1,t)
 };
}
export const maxJump=.99;
// Keep the walking and running starts within Grande's measured reach.
export function leapPlan(body,vx,vy,ax,ay,facing,clear){
 const speed=Math.min(1,Math.hypot(vx,vy)/4.6);
 let dx=vx+ax*1.2,dy=vy+ay*1.2;
 const len=Math.hypot(dx,dy);
 if(len<.01){dx=-Math.sin(facing);dy=Math.cos(facing)}
 else{dx/=len;dy/=len}
 const range=body*(.54+.76*speed);
 let distance=0;
 for(let i=1;i<=24;i++){
  const d=range*i/24;
  if(!clear(dx*d,dy*d))break;
  distance=d;
 }
 if(distance<.32)return null;
 return {dx:dx*distance,dy:dy*distance,speed:speed*distance/range};
}
export function jumpPose(height,time,speed=0,distance=0){
 const flat=height===0;
 const v=flat?1.93+.39*speed:.65,g=9.81,flight=(v+Math.sqrt(v*v+2*g*height))/g;
 const takeoff=flat ? .17-.05*speed:.15;
 const elapsed=Math.min(flight,Math.max(0,time-takeoff));
 const u=elapsed/flight;
 const land=Math.max(0,time-takeoff-flight);
 const load=ease(0,takeoff*.61,time)*(1-ease(takeoff*.61,takeoff,time));
 // Carry horizontal velocity through launch and bleed it off over the wrists.
 const entry=flat?speed*takeoff*.7:0,brake=.14;
 const coast=Math.min(1,land/brake);
 const duration=entry+flight+brake*.5;
 const run=Math.min(1,(entry*Math.min(1,time/takeoff)+elapsed+brake*(coast-.5*coast*coast))/duration);
 const wrist=distance*brake*.5/duration;
 const catchFront=ease(.52,.98,u),rearDown=ease(.012,.145,land);
 const absorb=ease(0,.098,land)*(1-ease(.098,.286,land));
 const spring=ease(takeoff*.56,takeoff,time)*(1-ease(.02,.46,u));
 const tuck=Math.sin(Math.PI*u);
 const dive=catchFront*(1-rearDown);
 return {u,run,z:Math.max(0,height+v*elapsed-g*elapsed*elapsed/2),
  tuck,load,spring,dive,absorb,land,
  pitch:.23*spring-.32*dive-.075*absorb,
  fore:.135*spring+.209*tuck+wrist*catchFront*(1-coast)**2,
  rear:.146*dive+.118*tuck,
  dip:.093*load+.112*absorb,done:land>=.286};
}
// Horizontal limits are nose to rump, excluding the tail. Only a secure
// launch surface renews vertical reach. An edge also needs somewhere to stand.
export function reachRoute(reach,{lip,foot,platform=0,gap=0}){
 if(!(reach.body>0&&reach.hand>0&&reach.step>0&&gap>=0&&platform>=0&&lip>foot&&foot>=0))return null;
 if(platform>reach.step||Math.abs(foot-platform)>reach.step||gap>1.3*reach.body)return null;
 const rise=lip-platform;
 if(rise>reach.hand+Math.min(.3*reach.body,reach.step))return null;
 if(rise>reach.hand||gap>reach.body)return 'hop';
 if(gap>.85*reach.body)return 'stretch';
 if(gap>.5*reach.body)return 'bridge';
 return gap?'step':'stand';
}
