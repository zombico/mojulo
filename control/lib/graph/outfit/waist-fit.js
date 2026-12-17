// A folded ring can have twice the columns of its source. Re-use the
// spinal blend at its physical height rather than the old slot numbers.
export function fitWaistMotion(mesh,recipe) {
  const {parts,rig}=recipe;
  if(!mesh.seatJoin || mesh.waistFit || !parts.pelvis || !parts.torso) return mesh;
  const ids=new Map(mesh.pointIds.map((s,i)=>[s,i]));
  const hip=rig.joints.hipR.at[2], height=rig.joints.navel.at[2]-hip;
  if(!(height>0)) return mesh;
  const station=(part,row)=>ids.get(part+'/'+row.id+'.back');
  const level=i=>(mesh.vertices[i][2]-hip)/height;
  const spine=['pelvis','torso'].flatMap(part=>parts[part].stations.map(row=>station(part,row)))
    .filter(i=>i!=null && level(i)>.15 && level(i)<1.95).sort((a,b)=>level(a)-level(b));
  if(spine.length<2) return mesh;
  const pins=[...mesh.clothPins];
  const smooth=t=>{const u=Math.max(0,Math.min(1,t));return u*u*(3-2*u)};
  for(const [i,{part}] of mesh.provenance.entries()) {
    const bottom=/^(skinBottom|bottom)_pelvis$/.test(part);
    const jacket=mesh.jacketFit && /^(outerRib_waist|outer_torso|outerZipTape|outerZipTeeth)$/.test(part);
    if(!bottom && !jacket) continue;
    const z=level(i);
    const w=bottom?smooth((z-.24)/.34):smooth((z-.25)/.35)*smooth((1.86-z)/.3);
    if(!w) continue;
    const k=spine.findIndex(j=>level(j)>=z);
    if(k<1) continue;
    const a=spine[k-1],b=spine[k],t=(z-level(a))/(level(b)-level(a));
    pins.push([i,[a,b,i],[(1-t)*w,t*w,1-w]]);
  }
  return {...mesh,clothPins:pins,waistFit:true};
}
