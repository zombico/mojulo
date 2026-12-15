const dot=(a,b)=>a.reduce((s,x,i)=>s+x*b[i],0);
const sub=(a,b)=>a.map((x,i)=>x-b[i]);
const unit=a=>a.map(x=>x/Math.hypot(...a));
const cross=([a,b,c],[x,y,z])=>[b*z-c*y,c*x-a*z,a*y-b*x];
const up=b=>b.m.map(row=>row[2]);
const ease=t=>t*t*(3-2*t);
const smooth=(a,b,t)=>ease(Math.max(0,Math.min(1,(t-a)/(b-a))));

// Transport each rest section along a cubic joining rigid hip and rib frames.
// Both overlapping lofts sample the same field in rest height.
export function transition(mesh,frame){
  const hip=mesh.joints.pelvisHub,h=mesh.joints.navel[2]-hip[2];
  const [base,ribs]=['pelvis','torso'].map(id=>frame.bones[mesh.indices[id]]);
  const a=up(base),b=up(ribs),turn=sub(b,a);
  if(Math.hypot(...turn)<1e-7)return frame.vertices;
  const lo=.2,hi=1.55;
  function anchor(bone,t){
    const offset=sub([hip[0],hip[1],hip[2]+t*h],bone.restHead);
    return bone.head.map((x,i)=>x+dot(bone.m[i],offset));
  }
  const start=anchor(base,lo),end=anchor(ribs,hi);
  const chord=sub(end,start),length=Math.hypot(...chord);
  return frame.vertices.map((posed,id)=>{
    if(!/^(pelvis|torso|navel)\//.test(mesh.pointIds[id]))return posed;
    const [x,y,z]=sub(mesh.vertices[id],hip),t=z/h;
    if(t<=lo||t>=hi)return posed;
    const u=(t-lo)/(hi-lo),v=1-u;
    const center=start.map((p,i)=>p+ease(u)*chord[i]+length*u*v*(v*a[i]-u*b[i]));
    const tangent=unit(chord.map((c,i)=>6*u*v*c+length*(v*(1-3*u)*a[i]+u*(3*u-2)*b[i])));
    const lateral=base.m.map((row,i)=>v*row[0]+u*ribs.m[i][0]);
    const front=unit(cross(tangent,lateral)),right=cross(front,tangent);
    const radial=right.map((r,i)=>x*r+y*front[i]);
    const radius=Math.hypot(...radial);
    const bend=dot(turn,radial)/Math.max(radius,.001);
    const extra=h*Math.exp(-(((t-.72)/.32)**2))*(bend>0?.047:-.032)*bend;
    const tuck=mesh.pointIds[id].startsWith('torso/')?smooth(0,.22,Math.hypot(...turn))*h*.014*(1-smooth(.63,.71,t)):0;
    const blend=smooth(lo,.46,t)*(1-smooth(1.20,hi,t));
    return posed.map((p,i)=>p+blend*(center[i]+radial[i]*(1+(extra-tuck)/Math.max(radius,.001))-p));
  });
}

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
