import { createMould } from './create-mould.js';

// Independent feeds in one tool. No common runner or balanced fill is assumed.
export function familyMould(M, entries, plan) {
  const placed = [], ports = [], ids = new Set();
  const [w,d,h] = plan.stock;
  const bore = ([x,y,r,z,end]) => M.cylinder(end-z,r,r,64).translate([x,y,z]);
  for (const {id,body,at,feed,vents} of entries) {
    if (!id || ids.has(id)) throw Error('Duplicate cavity identifier');
    ids.add(id);
    const part = body.translate([...at,0]);
    const {min,max} = part.boundingBox();
    if ([w/2,d/2,h].some((a,i)=>min[i]<=-a||max[i]>=a)) throw Error(id+' breaks through stock');
    for (const other of placed) if (other.intersect(part).volume()>1e-6) throw Error('Cavity collision: '+id);
    placed.push(part);
    for (const [index,port] of [feed,...vents].entries()) {
      const [x,y,r,z]=port;
      if (!(r>0 && z>=0 && z<h) || Math.abs(x)+r>=w/2 || Math.abs(y)+r>=d/2) throw Error('Invalid port');
      const cut=[x,y,r,z,h+1];
      if (bore(cut).intersect(part).volume()<1e-6) throw Error(id+' disconnected port');
      if (ports.some(p=>Math.hypot(p.cut[0]-x,p.cut[1]-y)<=p.cut[2]+r)) throw Error('Ports overlap');
      ports.push({owner:id,kind:index?'vent':'feed',cut});
    }
  }
  if(!placed.length) throw Error('Empty family');
  for(const p of ports)for(const [i,part] of placed.entries()) {
    if(entries[i].id!==p.owner && bore(p.cut).intersect(part).volume()>1e-6) throw Error('Port enters neighbouring cavity');
  }
  const master=M.union(placed),pieces=master.decompose();
  const count=pieces.length;
  pieces.forEach(p=>p.delete());
  if(count!==entries.length)throw Error('Expected one separate component per cavity');
  const {lower,upper,audit}=createMould(M,master,{...plan,feed:ports[0].cut,vents:ports.slice(1).map(p=>p.cut)});
  // Check a second release with the feed and vent stems attached. Extending
  // to the plate face represents a flush trim, without an external pour cup.
  const casting=M.union([master,...ports.map(({cut:[x,y,r,z]})=>bore([x,y,r,z,h]))]);
  const castBodies=casting.decompose();
  if(castBodies.length!==count)throw Error('Stems join or detach from parts');
  castBodies.forEach(b=>b.delete());
  const distances=[...new Set([...plan.liftSamples,h,h*2])].sort((a,b)=>a-b);
  const lift=distances.map(d=>{
    const plate=upper.translate([0,0,d]);
    return {mm:d,cast_mm3:Math.abs(plate.intersect(casting).volume()),keys_mm3:Math.abs(plate.intersect(lower).volume())};
  });
  const castClear=lift.every(v=>Math.max(v.cast_mm3,v.keys_mm3)<1e-5);
  return {lower,upper,master,casting,ports,audit:{...audit,cavities:count,with_stems:lift,cast_clear:castClear}};
}
