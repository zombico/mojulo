export { lumbarTransition as transition } from '../../../control/lib/graph/polygonizer/lumbar-transition.js';
const dot=(a,b)=>a.reduce((s,x,i)=>s+x*b[i],0);
const sub=(a,b)=>a.map((x,i)=>x-b[i]);
const unit=a=>a.map(x=>x/Math.hypot(...a));
const cross=([a,b,c],[x,y,z])=>[b*z-c*y,c*x-a*z,a*y-b*x];
const up=b=>b.m.map(row=>row[2]);
const ease=t=>t*t*(3-2*t);
const smooth=(a,b,t)=>ease(Math.max(0,Math.min(1,(t-a)/(b-a))));

// Average nearby outward-facing triangles across the overlap. Ignore the
// internal closing caps, whose normals otherwise darken the bottom ring.
export function waistNormals(mesh,frame,after){
  const hip=mesh.joints.pelvisHub,h=mesh.joints.navel[2]-hip[2];
  const normals=new Map(),samples=[];
  if(after===frame.vertices)return normals;
  const axis=id=>up(frame.bones[mesh.indices[id]]);
  const strength=smooth(0,.22,Math.hypot(...sub(axis('torso'),axis('pelvis'))));
  for(const tri of mesh.faces){
    if(!/^(torso|pelvis)\//.test(mesh.pointIds[tri[0]]))continue;
    const [a,b,c]=tri.map(i=>mesh.vertices[i]);
    const center=a.map((x,i)=>(x+b[i]+c[i])/3);
    const t=(center[2]-hip[2])/h;
    if(t<.25||t>1.04)continue;
    const outward=unit([center[0],center[1],0]);
    const n=cross(sub(b,a),sub(c,a));
    if(dot(n,outward)<.65*Math.hypot(...n))continue;
    const [p,q,r]=tri.map(i=>after[i]);
    samples.push([center,cross(sub(q,p),sub(r,p))]);
  }
  mesh.vertices.forEach((p,i)=>{
    if(!/^(torso|pelvis)\//.test(mesh.pointIds[i]))return;
    const t=(p[2]-hip[2])/h;
    const weight=strength*smooth(.43,.60,t)*(1-smooth(.72,.88,t));
    if(!weight)return;
    const sum=[0,0,0],span=(.24*h)**2;
    for(const [q,n] of samples){
      const d=(p[0]-q[0])**2+(p[1]-q[1])**2+(p[2]-q[2])**2;
      if(d<span)for(let k=0;k<3;k++)sum[k]+=n[k]*(1-d/span)**3;
    }
    if(Math.hypot(...sum)>1e-9)normals.set(i,[...unit(sum),weight]);
  });
  return normals;
}
