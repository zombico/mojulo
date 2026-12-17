// Transfer a smooth field of torso influences to fitted layers in rest space.
// Independent of station numbering, panel direction and fold density.
export function fitLayerMotion(mesh,recipe) {
  if(!mesh.layerFit || mesh.layerMotion) return mesh;
  const {shoulderR,navel}=recipe.rig?.joints??{};
  if(!shoulderR || !navel) return mesh;
  const height=shoulderR.at[2]-navel.at[2];
  if(!(height>0)) return mesh;
  const radius=height*.34;
  const pins=[...(mesh.clothPins??mesh.tankPins??[])];
  const smooth=x=>{const t=Math.max(0,Math.min(1,x));return t*t*(3-2*t)};
  const anchors=[],cells=new Set();
  for(const [i,p] of mesh.provenance.entries()) {
    if(p.part==='torso' && !/\/(back|tip)$/.test(mesh.pointIds[i])) {
      const key=mesh.vertices[i].map(v=>Math.round(v/(height*.081))).join('/');
      if(!cells.has(key)) anchors.push(i);
      cells.add(key);
    }
  }
  let count=0;
  for(const [i,p] of mesh.provenance.entries()) {
    if(!/^(top|skinTop|outer|vest)_(torso|body)$/.test(p.part)) continue;
    const [x,y,z]=mesh.vertices[i],h=(z-navel.at[2])/height;
    const w=smooth((h-.06)/.48)*smooth((1.28-h)/.18);
    if(!w) continue;
    const near=[];
    for(const j of anchors) {
      const a=mesh.vertices[j],dz=a[2]-z;
      if(Math.abs(dz)>radius) continue;
      const d=((x-a[0])**2+(y-a[1])**2+dz*dz)/(radius*radius);
      if(d<1) near.push([j,d]);
    }
    if(!near.length) continue;
    const closest=Math.min(...near.map(v=>v[1]));
    const share=w*smooth((1-closest)/.5);
    const weights=near.map(([,d])=>(1-d)**3);
    const sum=weights.reduce((s,v)=>s+v,0);
    pins.push([i,[i,...near.map(([j])=>j)],[1-share,...weights.map(v=>v*share/sum)]]);
    count++;
  }
  return count?{...mesh,clothPins:pins,layerMotion:count}:mesh;
}
