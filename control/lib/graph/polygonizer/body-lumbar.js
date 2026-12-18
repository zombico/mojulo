// Shared post-skin waist field. Inputs are the corrected rest and the current
// bone frames. Keep sleeves, limbs and free skirt hems on their original drivers.
export const lumbarPart=id=>/^(?:pelvis|torso|navel|petalWaist|petalClasp|adorn\.waistRibbon[^/]*|bust[LR]|pectoral[LR]|[^/]+_(?:torso|pelvis|skirt|bottom|body)(?:[.]\d+)?)\//.test(id);
const dot=(a,b)=>a.reduce((s,x,i)=>s+x*b[i],0);
const sub=(a,b)=>a.map((x,i)=>x-b[i]);
const unit=a=>a.map(x=>x/(Math.hypot(...a)||1));
const cross=([a,b,c],[x,y,z])=>[b*z-c*y,c*x-a*z,a*y-b*x];
const up=b=>b.m.map(row=>row[2]);
const ease=t=>t*t*(3-2*t);
const smooth=(a,b,t)=>ease(Math.max(0,Math.min(1,(t-a)/(b-a))));

// Transport each rest section along a cubic joining rigid hip and rib frames.
// Both overlapping lofts sample the same field in rest height.
export function lumbarTransition(mesh,frame){
  if(!mesh.joints?.pelvisHub || !mesh.joints.navel || !mesh.pointIds)return frame.vertices;
  const hip=mesh.joints.pelvisHub,h=mesh.joints.navel[2]-hip[2];
  const [base,ribs]=['pelvis','torso'].map(id=>frame.bones[mesh.indices[id]]);
  if(!(h>0)||!base||!ribs)return frame.vertices;
  const a=up(base),b=up(ribs),turn=sub(b,a);
  const angle=Math.hypot(...turn);
  if(angle<1e-7)return frame.vertices;
  const strength=smooth(0,.22,angle);
  const lo=.2,hi=1.55;
  function anchor(bone,t){
    const offset=sub([hip[0],hip[1],hip[2]+t*h],bone.restHead);
    return bone.head.map((x,i)=>x+dot(bone.m[i],offset));
  }
  const start=anchor(base,lo),end=anchor(ribs,hi);
  const chord=sub(end,start),length=Math.hypot(...chord);
  return frame.vertices.map((posed,id)=>{
    // The carrier suffix also covers attached hardware such as studs and belt loops.
    if(!lumbarPart(mesh.pointIds[id]))return posed;
    const [x,y,z]=sub(mesh.vertices[id],hip),t=z/h;
    if(t<=lo||t>=hi)return posed;
    const u=(t-lo)/(hi-lo),v=1-u;
    const center=start.map((p,i)=>p+ease(u)*chord[i]+length*u*v*(v*a[i]-u*b[i]));
    const tangent=unit(chord.map((c,i)=>6*u*v*c+length*(v*(1-3*u)*a[i]+u*(3*u-2)*b[i])));
    const lateral=base.m.map((row,i)=>v*row[0]+u*ribs.m[i][0]);
    const front=unit(cross(tangent,lateral)),right=cross(front,tangent);
    if(dot(right,right)<.99)return posed;
    const radial=right.map((r,i)=>x*r+y*front[i]);
    const radius=Math.hypot(...radial);
    const bend=dot(turn,radial)/Math.max(radius,.001);
    const extra=h*Math.exp(-(((t-.72)/.32)**2))*(bend>0?.047:-.032)*bend;
    const tuck=mesh.pointIds[id].startsWith('torso/')?strength*h*.014*(1-smooth(.63,.71,t)):0;
    const blend=strength*smooth(lo,.46,t)*(1-smooth(1.20,hi,t));
    return posed.map((p,i)=>p+blend*(center[i]+radial[i]*(1+(extra-tuck)/Math.max(radius,.001))-p));
  });
}


// Cache the overlap stencil by immutable rest geometry. Sample outward faces
// only, so neither internal closing caps nor garment normals cross the join.
const stencils=new WeakMap();
function stencil(mesh,hip,h){
  const samples=[],rows=[];
  for(const tri of mesh.faces){
    if(!/^(torso|pelvis)\//.test(mesh.pointIds[tri[0]]))continue;
    const [a,b,c]=tri.map(i=>mesh.vertices[i]);
    const center=a.map((x,i)=>(x+b[i]+c[i])/3);
    const t=(center[2]-hip[2])/h;
    if(t<.25||t>1.04)continue;
    const outward=unit([center[0]-hip[0],center[1]-hip[1],0]);
    const n=cross(sub(b,a),sub(c,a));
    if(dot(n,outward)>.65*Math.hypot(...n))samples.push({center,tri});
  }
  const span=(.24*h)**2;
  mesh.vertices.forEach((p,i)=>{
    if(!/^(torso|pelvis)\//.test(mesh.pointIds[i]))return;
    const t=(p[2]-hip[2])/h;
    const weight=smooth(.43,.60,t)*(1-smooth(.72,.88,t));
    if(!weight)return;
    const neighbors=[];
    samples.forEach(({center:q},j)=>{
      const d=(p[0]-q[0])**2+(p[1]-q[1])**2+(p[2]-q[2])**2;
      if(d<span)neighbors.push(j,(1-d/span)**3);
    });
    rows.push({i,weight,neighbors});
  });
  return {samples,rows,h,z:hip[2]};
}

export function waistNormals(mesh,frame,after){
  const normals=new Map();
  if(after===frame.vertices)return normals;
  const hip=mesh.joints.pelvisHub,h=mesh.joints.navel[2]-hip[2];
  const axis=id=>up(frame.bones[mesh.indices[id]]);
  const strength=smooth(0,.22,Math.hypot(...sub(axis('torso'),axis('pelvis'))));
  let cache=stencils.get(mesh.vertices);
  if(!cache||cache.h!==h||cache.z!==hip[2]){
    cache=stencil(mesh,hip,h);
    stencils.set(mesh.vertices,cache);
  }
  const areas=cache.samples.map(({tri:[a,b,c]})=>cross(sub(after[b],after[a]),sub(after[c],after[a])));
  for(const {i,weight,neighbors} of cache.rows){
    const sum=[0,0,0];
    for(let j=0;j<neighbors.length;j+=2){
      const n=areas[neighbors[j]];
      for(let k=0;k<3;k++)sum[k]+=n[k]*neighbors[j+1];
    }
    if(Math.hypot(...sum)>1e-9)normals.set(i,[...unit(sum),weight*strength]);
  }
  return normals;
}
