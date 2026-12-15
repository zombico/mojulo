import { dot, sub, unit, cross } from './body-relational-vec.js';
const up=b=>b.m.map(row=>row[2]);
const ease=t=>t*t*(3-2*t);
const smooth=(a,b,t)=>ease(Math.max(0,Math.min(1,(t-a)/(b-a))));

// Transport each rest section along a cubic joining rigid hip and rib frames.
// Both overlapping lofts sample the same field in rest height.
export function lumbarTransition(mesh,frame){
  if (!mesh.joints.pelvisHub || !mesh.joints.navel || !mesh.pointIds) return frame.vertices;
  const hip=mesh.joints.pelvisHub,h=mesh.joints.navel[2]-hip[2];
  const [base,ribs]=['pelvis','torso'].map(id=>frame.bones[mesh.indices[id]]);
  if (!base || !ribs || !(h > 1e-6)) return frame.vertices;
  const a=up(base),b=up(ribs),turn=sub(b,a);
  if(Math.hypot(...turn)<1e-7)return frame.vertices;
  const lo=.2,hi=1.55;
  function anchor(bone,t){
    const offset=sub([hip[0],hip[1],hip[2]+t*h],bone.restHead);
    return bone.head.map((x,i)=>x+dot(bone.m[i],offset));
  }
  const start=anchor(base,lo),end=anchor(ribs,hi);
  const chord=sub(end,start),length=Math.hypot(...chord);
  if (length < 1e-7) return frame.vertices;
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
