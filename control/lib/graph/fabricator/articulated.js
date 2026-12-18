import {assembly} from './assembly-motion.js';
import {sorter} from './cartesian.js';
import {sizeStepper} from './sizing.js';

// Planar shoulder, elbow and wrist. Positive angles raise a +X link about -Y.
export function solveArm({links,origin,tool,limits},x,z,branch=-1){
  const [a,b]=links,X=x-origin[0],Z=z+tool-origin[1];
  if(![a,b,x,z,X,Z,tool].every(Number.isFinite)||a<=0||b<=0||![-1,1].includes(branch))throw Error('Invalid arm');
  const cos=(X*X+Z*Z-a*a-b*b)/(2*a*b);
  if(Math.abs(cos)>1)throw Error('Unreachable wrist');
  const e=branch*Math.acos(cos);
  if(Math.abs(Math.sin(e))<.05)throw Error('Near singular reach');
  const s=Math.atan2(Z,X)-Math.atan2(b*Math.sin(e),a+b*Math.cos(e));
  const q=[s,e,-s-e];
  if(q.some((v,i)=>v<limits[i][0]||v>limits[i][1]))throw Error('Joint limit');
  return q;
}

export function armTip({links:[a,b],origin:[x,z],tool},[s,e,w]){
  return [x+a*Math.cos(s)+b*Math.cos(s+e)+tool*Math.sin(s+e+w),
    z+a*Math.sin(s)+b*Math.sin(s+e)-tool*Math.cos(s+e+w)];
}

export function motorScreen(peaks,efficiency=.8){
  if(!(efficiency>0&&efficiency<=1))throw Error('Invalid efficiency');
  return peaks.map(t=>{
    if(!Number.isFinite(t)||t<=0)throw Error('Invalid joint demand');
    for(const reduction of [1,3,5,10,15,20,25,30,40]){
      const motor=sizeStepper({torqueNm:t/(reduction*(reduction===1?1:efficiency))});
      if(motor.frame)return {peakNm:t,reduction,motor};
    }
    return {peakNm:t,fail:'No screened drive'};
  });
}

export function armSorter(job){
  const plan=sorter(job);
  const arm={links:[185,175],origin:[-215,145],tool:70,limits:[[-.25,2.6],[-2.75,-.1],[-2,2]],
    ...job.arm};
  if(![arm.links,arm.origin].every(v=>Array.isArray(v)&&v.length===2&&v.every(Number.isFinite))
    ||!Array.isArray(arm.limits)||arm.limits.length!==3||
    arm.limits.some(r=>!Array.isArray(r)||r.length!==2||!r.every(Number.isFinite)||r[0]>=r[1])
    ||!Number.isFinite(arm.tool)||arm.tool<=0)throw Error('Invalid joint configuration');
  const nodes=[{id:'frame',parent:null,part:'pedestal',joint:'fixed'}];
  for(const id of ['shoulder','elbow','wrist']){
    nodes.push({id,parent:nodes.at(-1).id,part:'hinge',joint:'rotary',axis:'y',input:id,scale:-1});
  }
  nodes.push({id:'head',parent:'wrist',part:'level tool mount',joint:'fixed'});
  plan.drive.nodes=assembly([...nodes,...plan.drive.nodes.slice(plan.drive.nodes.findIndex(n=>n.id==='servo'))]);
  for(const key of ['lead','pulleyTeeth','beltPitch'])delete plan.drive[key];
  plan.arm=arm;
  let last=[plan.home,175];
  plan.initial=solveArm(arm,...last);
  for(const c of plan.cycles){
    c.motion=c.route.map(([phase,x,z])=>{
      const n=phase==='close'||phase==='release'?42:Math.ceil(18+Math.hypot(x-last[0],z-last[1])/3.6);
      const samples=Array.from({length:n+1},(_,i)=>{
        const u=i/n,p=u**3*(10-15*u+6*u*u);
        return solveArm(arm,last[0]+p*(x-last[0]),last[1]+p*(z-last[1]));
      });
      last=[x,z];
      return {phase,samples};
    });
  }
  plan.sampleSeconds=.02;
  return plan;
}
