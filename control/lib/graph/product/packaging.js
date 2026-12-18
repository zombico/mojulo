// Axis-aligned component envelopes. Coordinates in mm, +Y nose, +Z up.
// Screen a linearly interpolated superellipse at sampled cross sections.
// This is deliberately independent of mesh tessellation.
export function screenLayout(frame, parts, layout, gapMm=2) {
  const {stations,n,belly}=frame.build;
  const {length,width,height}=frame.dims;
  const L=length*1000;
  if(!Number.isFinite(gapMm)||gapMm<0) throw Error('Invalid gap');
  const boxes=[], issues=[];
  for(const [id,part] of Object.entries(parts)) {
    const center=layout[id], tol=part.plusMm??[0,0,0];
    if(!Array.isArray(center)||center.length!==3||!center.every(Number.isFinite)||
       tol.length!==3||!tol.every(v=>Number.isFinite(v)&&v>=0)) throw Error('Invalid placement: '+id);
    const [l,w,h]=part.size.map((v,i)=>v+tol[i]);
    if(![l,w,h].every(v=>Number.isFinite(v)&&v>0)) throw Error('Invalid size');
    const size=[w,l,h];
    const [x,y,z]=center;
    const count=Math.ceil(l+2*gapMm);
    if(count>10000) throw Error('Envelope too large');
    for(let i=0;i<=count;i++) {
      const t=.5-(y+(i/count-.5)*(l+2*gapMm))/L;
      let inside=t>=0&&t<=1;
      if(inside) {
        const j=stations.findIndex((s,k)=>k>0&&s[0]>=t);
        const a=stations[j-1], b=stations[j], u=(t-a[0])/(b[0]-a[0]);
        const at=k=>a[k]+u*(b[k]-a[k]);
        const rx=width*500*at(1), rz=height*500*at(2), cz=height*1000*at(3);
        const X=(Math.abs(x)+w/2+gapMm)/rx;
        const Z=Math.max((z+h/2+gapMm-cz)/rz,(cz-z+h/2+gapMm)/(rz*belly));
        inside=X**n+Z**n<=1;
      }
      if(!inside) {issues.push(id+':shell');break;}
    }
    for(const other of boxes) {
      if(size.every((v,i)=>Math.abs(center[i]-other.center[i])<(v+other.size[i])/2+gapMm))
        issues.push(other.id+' / '+id+':overlap-or-gap');
    }
    boxes.push({id,center,size});
  }
  return {boxes,gapMm,issues};
}

// Rank caller-proposed layouts by the largest sampled all-around gap.
// An infeasible set returns no winner instead of hiding the collisions.
export function bestLayout(frame, parts, proposals, gaps) {
  if(!gaps.length || gaps.some(g=>!Number.isFinite(g)||g<0)) throw Error('Invalid gap search');
  let tested=0, best=null;
  const targets=[...gaps].sort((a,b)=>b-a);
  for(const layout of proposals) {
    tested++;
    for(const gap of targets) {
      if(best && gap<=best.gapMm) break;
      const result=screenLayout(frame,parts,layout,gap);
      if(!result.issues.length) {best=result;break;}
    }
  }
  return {tested,best};
}
