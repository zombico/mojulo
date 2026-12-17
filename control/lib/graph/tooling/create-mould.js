// Fixed ±Z two-plate study. Inputs are mm, with z=0 at the parting plane.
// The caller owns the kernel session and disposes it after the batch.
export function createMould(M, part, graph) {
  const { stock:[x,y,h], keys, feed, vents, radialGap, endGap, liftSamples }=graph;
  const cylinder=([cx,cy,r,z0,z1],extra=0)=>M.cylinder(z1-z0,r+extra,r+extra,64).translate([cx,cy,z0]);
  const box=M.cube([x,y,h],true);
  const bottom=box.translate([0,0,-h/2]), top=box.translate([0,0,h/2]);
  const root=M.union([bottom,top]);
  const check=(obj,label)=>{
    if(obj.status()!=='NoError'||obj.isEmpty()||obj.volume()<=0) throw Error(label+' invalid');
  };
  check(part,'master');
  if(part.subtract(root).volume()>1e-6) throw Error('Part exceeds stock');
  for(const cut of [feed,...vents]){
    const bore=cylinder(cut);
    if(bore.intersect(part).volume()<1e-6 || cut[4]<=h) throw Error('Blind or disconnected port');
  }
  for(const k of keys) if(cylinder(k,radialGap).intersect(part).volume()>1e-6) throw Error('Key intersects cavity');
  const A=M.union([bottom,...keys.map(k=>cylinder(k))]).subtract(part);
  const B=top.subtract(M.union([part,cylinder(feed),...vents.map(v=>cylinder(v)),
    ...keys.map(([cx,cy,r,,end])=>cylinder([cx,cy,r,-1,end+endGap],radialGap))]));
  const audit={};
  for(const [name,body,sign] of [['lower',A,-1],['upper',B,1]]){
    check(body,name);
    const pieces=body.decompose();
    const overlaps=liftSamples.map(d=>Math.max(0,body.translate([0,0,d*sign]).intersect(part).volume()));
    audit[name]={components:pieces.length,volume_mm3:body.volume(),lift_mm:liftSamples,interference_mm3:overlaps};
    pieces.forEach(p=>p.delete());
  }
  audit.plate_overlap_mm3=Math.max(0,A.intersect(B).volume());
  audit.sampled_clear=audit.plate_overlap_mm3<1e-5&&[audit.lower,audit.upper].every(v=>v.components===1&&Math.max(...v.interference_mm3)<1e-5);
  return {lower:A,upper:B,audit};
}
