// Shrine Lite 01–06. Keep the view separate from the saved level. Z is up.
import { createHash } from 'node:crypto';

const sub = (a,b) => a.map((x,i)=>x-b[i]);
const dot = (a,b) => a.reduce((s,x,i)=>s+x*b[i],0);
const cross = ([x,y,z],[u,v,w]) => [y*w-z*v,z*u-x*w,x*v-y*u];
function unit(a) {
  const n = Math.hypot(...a);
  if (n < 1e-8) throw Error('Aim away from the eye and off the vertical axis.');
  return a.map(x=>x/n);
}

function clip(points,axis,value,sign) {
  const out=[];
  for(let i=0;i<points.length;i++){
    const a=points[i],b=points[(i+1)%points.length];
    const inside=p=>(p[axis]-value)*sign>=0;
    if(inside(a)) out.push(a);
    if(inside(a)!==inside(b)) out.push(a.map((x,j)=>x+(b[j]-x)*(value-a[axis])/(b[axis]-a[axis])));
  }
  return out;
}

export function lens(camera,w,h) {
  const {pos,target,vfov}=camera??{};
  const triple=a=>Array.isArray(a)&&a.length===3&&a.every(n=>Number.isFinite(n)&&Math.abs(n)<=1e6);
  if(!triple(pos)||!triple(target)||!Number.isFinite(vfov)||vfov<5||vfov>150 ||
     Object.keys(camera).some(k=>!['pos','target','vfov'].includes(k)))
    throw Error('Use camera {pos:[x,y,z],target:[x,y,z],vfov:5..150}.');
  const front=unit(sub(target,pos)), right=unit(cross(front,[0,0,1])), up=cross(right,front);
  const f=h/2/Math.tan(vfov*Math.PI/360);
  const relative=p=>[right,up,front].map(axis=>dot(axis,sub(p.slice(0,3),pos)));
  const screen=([x,y,d])=>[w/2+f*x/d,h/2-f*y/d];
  const rounded=p=>p.map(n=>+n.toFixed(3));
  function project(p){
    const q=relative(p);
    if(q[2]<.01) return null;
    const [x,y]=screen(q);
    return x>=0&&x<w&&y>=0&&y<h ? rounded([x,y]) : null;
  }
  function polygon(corners) {
    let points=clip(corners.map(relative),2,.01,1).map(screen);
    for(const plane of [[0,0,1],[0,w,-1],[1,0,1],[1,h,-1]]) points=clip(points,...plane);
    return points.map(rounded);
  }
  return {project,polygon};
}

export function placement(level,camera,w,h,decision,sample) {
  const {project,polygon}=lens(camera,w,h);
  const floors=level.faces.filter(f=>f.group==='floor').map((f,i)=>({
    floor:i+1,points:polygon(f.corners),fill:f.fill
  })).filter(f=>f.points.length>=3);
  const exit=level.game?.mechanics?.find(m=>m.kind==='reach-exit')?.at;
  const pilot=level.entities?.find(e=>e.pilotable);
  if(!pilot||!exit) throw Error('Use a built island course with a pilot and an exit.');
  let feet=pilot.transform?.pos;
  if(decision){
    const trace=decision.traces[0];
    if(!Number.isInteger(sample)||sample<0||sample>=trace.length) throw Error('Choose sample 0–'+(trace.length-1)+' after takeoff.');
    feet=trace[sample].slice(0,3);
  } else if(sample!==undefined) throw Error('A sample requires a decision.');
  if(!feet) throw Error("The course needs a pilot position.");
  return {revision:createHash('sha256').update(JSON.stringify(level)).digest('hex').slice(0,16),
    camera,floors,exit:project(exit),pilot:pilot.id,feet:project(feet),position:feet,
    ...(decision?{sample,tick:decision.recording.takeoff+sample,alternative:decision.traces[1][sample]?project(decision.traces[1][sample]):null,
      differentLanding:decision.differentLanding}:{}),
    scope:'Screen coordinates before occlusion. Null means outside the view. The actor mark locates the feet.'};
}

// Shrine Lite 04. A proposal for the paint layer only.
export function lightAdvice(accent) {
  const {x,span,blocked=[]}=accent??{};
  if(!Number.isFinite(x)||!Number.isFinite(span)||span<=0||x-span/2<0||x+span/2>1||
     !Array.isArray(blocked)||blocked.some(s=>!['left','right'].includes(s)))
    throw Error('Use a visible warm accent with normalized x and span. Reserve left or right with blocked.');
  if(span>.12 || Math.abs(.5-x)<.075) return {abstain:'The accent is broad or central.'};
  const side=x<.5?'right':'left';
  if(blocked.includes(side)) return {abstain:'That field is reserved.'};
  return {side,x:side==='left'?[.1,.3]:[.7,.9],y:[.12,.31],
    words:'Pool cool ambient light in the upper '+side+' and taper toward the warm accent.'};
}
