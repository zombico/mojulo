import { cutTank } from '../../lib/graph/polygonizer/tank-fit.js';

// A cut across the garment loft, sharing rim points and interpolation
// weights on neighbouring faces. Reuse the fitted armholes and collar.
export function athleticTop(mesh,recipe,kind) {
  const [span,,shoulder]=recipe.rig.joints.shoulderR.at;
  const waist=recipe.rig.joints.navel.at[2];
  const hem=kind==='bra'?waist+.21*span:kind==='crop'?waist-.14*span:recipe.rig.joints.hipR.at[2]+.88*span;
  const pins=[...(mesh.clothPins??mesh.tankPins??[])];
  const top={...mesh,vertices:mesh.vertices.slice(),pointIds:mesh.pointIds.slice(),
    provenance:mesh.provenance.slice(),clothPins:pins,athletic:{kind,hem,span,shoulder}};
  // Take up the extra room at the lower ribs and ease it out before
  // the bust. The fitted tank follows the waist into the high rise.
  const smooth=t=>{ t=Math.min(1,Math.max(0,t)); return t*t*(3-2*t); };
  top.vertices.forEach(([x,y,z],i)=>{
    if(top.provenance[i].part!=='top_body') return;
    const load=1-smooth((z-hem)/(span*(kind==='tank'?1.1:.42)));
    const take=load*(kind==='crop' ? .035 : kind==='tank' ? .038*smooth((z-hem)/.085) : .066);
    top.vertices[i]=[x*(1-take),y*(1-take*.63),z];
  });
  if(kind==='tank') return top;
  const edge=new Map();
  top.vertices.forEach(([x,y,z],i)=>{
    if(top.provenance[i].part!=='top_body') return;
    edge.set(i,z-hem);
  });
  if(!edge.size) throw Error('Missing athletic top loft');
  return cutTank(top,edge,pins,true);
}
