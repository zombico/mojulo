// Build a support track from the authored stance changes. Positions are
// in pelvis-relative Vajra coordinates until converted for the Sand player.
import {articulate,basePositions,LIMITS} from '../polygonizer/figure-vajra.js';
import {plantedFoot,solveTwoBone} from '../polygonizer/station-loft-rig.js';
import {createPerformance} from './performance.js';
const toV=([x,y,z])=>[-x/1000,z/1000,y/1000];
const toS=([x,y,z])=>[-1000*x,1000*z,1000*y];
const pt=([x,y,z])=>({x,y,z});
const xyz=({x,y,z})=>[x,y,z];
const add=(a,b)=>a.map((x,i)=>x+b[i]),sub=(a,b)=>a.map((x,i)=>x-b[i]);
const len=a=>Math.hypot(...a);
const mix=(a,b,f)=>a+(b-a)*f;
const smooth=x=>x*x*(3-2*x);
const rad=Math.PI/180;
const clamp=x=>Math.max(0,Math.min(1,x));
export function bakeLower(actor,options){
 const {rig,performanceRig}=actor;
 if(!['L','R'].includes(options.lead)||![options.turn?.L,options.turn?.R,options.lift,options.transfer].every(Number.isFinite)||options.lift<=0||options.transfer<0)
  throw Error('Expected lead, L/R toe angles, positive lift and nonnegative transfer');
 const {performancePose}=createPerformance(actor);
 const hz=60,rest=basePositions(),joints={},legs={},clips={};
 const pelvis=rig.find(n=>n.role==='pelvis');
 rest.pelvisHub=pt([0,0,0]);
 rest.pelvisTilt=pt([0,0,.1]);
 const sides=['L','R'];
 for(const k of sides){
  const s=k==='L'?1:-1;
  const find=role=>rig.find(n=>n.role===role&&n.s===s);
  const a=find('thigh'),b=find('shin'),c=find('foot');
  if(!pelvis||a?.parentId!==pelvis.id||b?.parentId!==a.id||c?.parentId!==b.id||!c.plant||!c.sole)
   throw Error('Expected planted pelvis, thigh, shin and foot chain');
  const hip='hip'+k,knee='knee'+k,hock='ankle'+k,toeBase='ball'+k,toeTip='toe'+k;
  joints[hip]=toV(a.at);
  joints[knee]=add(joints[hip],toV(b.at));
  joints[hock]=add(joints[knee],toV(c.at));
  const turn=options.turn[k],t=turn*rad;
  const forward=[-Math.sin(t),Math.cos(t),0];
  const sole=c.sole/1000;
  joints[toeBase]=add(joints[hock],[-.18*Math.sin(t),.18*Math.cos(t),-sole]);
  joints[toeTip]=add(joints[toeBase],[-.13*Math.sin(t),.13*Math.cos(t),0]);
  for(const id of [hip,knee,hock])rest[id]=pt(joints[id]);
  legs[k]={hip,knee,hock,toeBase,toeTip,s,turn,forward,sole,upper:len(toV(b.at)),lower:len(toV(c.at))};
 }
 function step(keys,time){
  const j=keys?.findIndex(([t])=>t>time);
  if(!(j>0))return null;
  const [start,a]=keys[j-1],[end,b]=keys[j];
  if(a.width===b.width&&a.lead===b.lead)return null;
  const opening=Math.abs(b.lead)>Math.abs(a.lead);
  // Snap the handover to a sample so interpolation always has a planted foot.
  const mid=Math.round(hz*(start+end)/2)/hz;
  if(mid<=start||mid>=end)throw Error('Step too short for support handover');
  const f=time<mid ? .5*(time-start)/(mid-start):.5+.5*(time-mid)/(end-mid);
  return {a,b,first:opening?options.lead:options.lead==='L'?'R':'L',f};
 }
 function sample(name,time){
  const st=performancePose(name,time);
  const phase=step(performanceRig.attacks[name]?.keys,time);
  const wave=Math.sin(time*2*Math.PI/5);
  const yaw=st.turn*.65,hinge=Math.max(0,st.torso[0]*.38);
  const m=articulate({pelvis:yaw,hinge},rest);
  const target={},hip={};
  let support=0;
  for(const k of sides){
   const l=legs[k];
   let {width,lead}=st,lift=0;
   if(phase){
    const {a,b,f,first}=phase;
    const u=clamp(2*f-(first===k?0:1)),t=smooth(u);
    width=mix(a.width,b.width,t);lead=mix(a.lead,b.lead,t);
    const arc=16*u*u*(1-u)*(1-u);
    lift=arc*options.lift;
    support-=l.s*arc;
   }
   const height=joints[l.hip][2]-joints[l.toeBase][2];
   const foot=plantedFoot({joints},l,{stance:width/Math.abs(joints[l.hip][0]*1000),stagger:-2*lead/(1000*height)});
   const ankle=add(foot.toeBase,sub(joints[l.hock],joints[l.toeBase]));
   ankle[2]=l.sole+lift/1000;
   target[k]=ankle;
   hip[k]=xyz(m[l.hip]);
  }
  // Move the load onto the support leg. Give the pelvis a small lead
  // along the stance during a thrust. The authored upper clip stays intact.
  const cues=options.drive?.[name],next=cues?.findIndex(([t])=>t>time);
  let dx=0,dz=0;
  if(next>0){
   const [a,x,z]=cues[next-1],[b,u,v]=cues[next],f=smooth((time-a)/(b-a));
   dx=mix(x,u,f);dz=mix(z,v,f);
  }
  const root=toV([st.shift+6*wave+support*options.transfer+dx,
   st.height+5*wave,-st.shift*.45+support*45+dz]);
  for(const k of sides){
   const l=legs[k],v=sub(target[k],add(root,hip[k]));
   const horizontal=Math.hypot(v[0],v[1]),reach=l.upper+l.lower-.003;
   if(horizontal>=reach)throw Error('Step exceeds leg reach');
   root[2]=Math.min(root[2],target[k][2]-hip[k][2]+Math.sqrt(reach*reach-horizontal*horizontal));
  }
  const hipLine=sub(hip.R,hip.L);
  const turn=Math.atan2(hipLine[1],hipLine[0])/rad;
  const tilt=Math.atan2(m.pelvisTilt.y,m.pelvisTilt.z)/rad;
  const row=[...toS(root),turn,tilt];
  for(const k of sides){
   const l=legs[k],a=add(root,hip[k]),b=target[k];
   const solution=solveTwoBone(a,b,l.upper,l.lower,l.forward);
   if(!solution.ok)throw Error('Unreachable '+k+' ankle in '+name);
   const flex=Math.acos(Math.min(1,Math.max(-1,(solution.d**2-l.upper**2-l.lower**2)/(2*l.upper*l.lower))))/rad;
   if(flex>LIMITS.knee)throw Error('Knee limit exceeded');
   row.push(...toS(a),...toS(solution.mid),...toS(b));
  }
  if(!row.every(Number.isFinite))throw Error('Invalid leg sample in '+name);
  return row.map(n=>Math.round(n*1e5)/1e5);
 }
 for(const name of [...Object.keys(performanceRig.stances),...Object.keys(performanceRig.attacks)]){
  const seconds=performanceRig.attacks[name]?.keys.at(-1)[0]??5;
  if(!Number.isFinite(seconds)||seconds<=0||seconds>60)throw Error('Invalid step duration');
  clips[name]=Array.from({length:Math.ceil(hz*seconds)+1},(_,i)=>sample(name,i/hz));
 }
 return {hz,clips,turn:options.turn};
}
