// Profiles are radial ease at the thigh, knee, calf and hem in mm,
// plus the relative amount of cloth available to form folds.
const cuts={
  tapered:[0,0,0,0,1], straight:[3,5,9,22,.75], relaxed:[8,13,17,26,1.25],
  leggings:[-7,-10,-6,-4,.16], training:[-2,-2,1,5,.55], jogger:[6,10,13,-1,1.25],
};
const smooth=(a,b,v)=>{
  const t=Math.min(1,Math.max(0,(v-a)/(b-a)));
  return t*t*(3-2*t);
};
const peak=(d,w)=>Math.exp(-(d*d)/(w*w));
const mix=(a,b,t)=>a+(b-a)*t;

// Coordinates follow the straight leg. Displace before skinning so a
// fold travels with its panel and never slides across the print.
export function legOffset(x,y,z,{knee,ankle,paths},cut,bend) {
  const [thigh,joint,calf,hem,slack]=cuts[cut];
  const scale=(knee[2]-ankle[2])/.435;
  const h=(z-knee[2])*1000/scale;
  if(h>=238) return [0,0,0];
  const path=paths[x>0?1:0], height=z*10000;
  let j=2;
  while(j+2<path.length && path[j]<height) j+=2;
  const t=Math.max(0,Math.min(1,(height-path[j-2])/(path[j]-path[j-2])));
  const dy=y-mix(path[j-1],path[j+1],t)/10000;
  const dx=Math.abs(x)-Math.abs(knee[0]);
  const r=Math.hypot(dx,dy)||1;
  const side=dx/r,front=dy/r;
  const up=(height-path[0])*.1/scale;
  const cuff=cut==='jogger';
  let ease=mix(joint,thigh,smooth(0,165,h));
  ease=mix(ease,calf,smooth(0,156,-h));
  ease=mix(ease,hem,1-smooth(cuff?34:0,cuff?86:180,up));
  if(cut==='leggings') ease-=4*peak(up-97,52);
  const load=smooth(0,100,bend);
  const back=1-smooth(-.78,.72,front);
  const crease=h+side*19+front*6;
  const kneeFold=(.12+.88*load)*back*(
    8*peak(crease-37,13)-3*peak(crease-16,9)
    +6*peak(h-side*13+3,11)+5*peak(crease+39,15))
    + (1-load)*3*peak(h+side*25-61,21);
  const ankleFold=smooth(10,52,up)*(1-.28*load)*(
    9*peak(up-72+side*19-front*10,24)-2*peak(up-99,17)
    +5*peak(up-123-side*21,25));
  const fade=1-smooth(145,238,h);
  const fold=(kneeFold+ankleFold)*slack*fade;
  // Extra cloth goes to the outer leg where the thighs nearly touch.
  const gain=(ease*fade*(ease<0 ? smooth(12,70,up) : 1)+fold)*scale*.001*(ease>0?smooth(0,.04,Math.abs(x)):1);
  return [Math.sign(x)*side*gain,front*gain,fold*scale*.001];
}

// Keep the same continuous waistband surface, without belt hardware.
// Covered calf faces stay in the rig but are omitted from fixed outfits.
export function sportsWaist(mesh,recipe) {
  const faces=[],groups=[],faceIds=[];
  const waist=recipe.parts.bottom_pelvis.stations.at(-1).points;
  const high=Object.values(waist).reduce((s,v)=>s+v[2],0)/Object.keys(waist).length;
  mesh.faces.forEach((f,k)=>{
    const part=mesh.provenance[f[0]].part;
    if(/^belt/.test(part)) return;
    if(mesh.groups[k]==='Skin' && f.every(i=>/^(shank|thigh)[LR]$/.test(mesh.provenance[i].part)
      && mesh.vertices[i][2]>recipe.rig.joints.ankleR.at[2]+.048)) return;
    faces.push(f); groups.push(mesh.groups[k]==='Waistband'?'Bottom':mesh.groups[k]); faceIds.push(mesh.faceIds[k]);
  });
  return {...mesh,faces,groups,faceIds,sportsBand:high*1000};
}

// Smooth the original horizontal creases once in rest space. Use only
// edges running along the leg so the cross-section retains its volume.
export function relaxKnees({xyz,indices,panels},knee) {
  const left=[], right=[];
  for(let i=0;i<indices.length;i+=3) for(let j=0;j<3;j++) {
    const a=indices[i+j],b=indices[i+(j+1)%3];
    if(panels[a]!==2 || panels[b]!==2 || Math.abs(xyz[3*a+2]/10000-knee[2])>.15) continue;
    const dz=xyz[3*a+2]-xyz[3*b+2];
    if(Math.abs(dz)<10) continue;
    const list=dz>0?left:right;
    const cost=k=>Math.hypot(xyz[3*a]-xyz[3*k],xyz[3*a+1]-xyz[3*k+1])/Math.abs(xyz[3*a+2]-xyz[3*k+2]);
    if(list[a]==null || cost(b)<cost(list[a])) list[a]=b;
  }
  let out=Float32Array.from(xyz),next=out.slice();
  const rows=[];
  left.forEach((b,a)=>{
    const c=right[a];
    if(c==null) return;
    const z=xyz[a*3+2];
    const t=(z-xyz[b*3+2])/(xyz[c*3+2]-xyz[b*3+2]);
    rows.push([a*3,b*3,c*3,t,.72*(1-smooth(.095,.15,Math.abs(z/10000-knee[2])))]);
  });
  for(let pass=0;pass<22;pass++) {
    for(const [a,b,c,t,w] of rows) for(let k=0;k<2;k++)
      next[a+k]=mix(out[a+k],mix(out[b+k],out[c+k],t),w);
    [out,next]=[next,out];
  }
  return out;
}
