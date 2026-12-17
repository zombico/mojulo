// Distances in millimetres on the unposed knit. The rear wedge tapers
// into the existing side panel, with a softer drop on loose garments.
const styles={leggings:[76,35,1],training:[72,26,.72],jogger:[65,18,.34]};
const smooth=(a,b,x)=>{
  const t=Math.max(0,Math.min(1,(x-a)/(b-a)));
  return t*t*(3-2*t);
};
export function hipProfile(x,side,z,top,cut) {
  const [depth,drop,fit]=styles[cut];
  const h=top-z;
  const back=smooth(14,79,-side);
  const lateral=smooth(0,169,Math.abs(x));
  const band=depth-h-13*lateral+back*(6-5*lateral);
  const width=26+11*Math.sin(z*.009);
  const reach=smooth(0,85,-side-width);
  const taper=Math.max(0,1-(Math.hypot(x,16)-16)/148);
  const yoke=band+drop*reach*(.15+.85*taper);
  const tension=smooth(5,36,h)*(1-smooth(86,142,h));
  const offset= -3.7*fit*tension+1.8*Math.exp(-((band/8)**2))
    -fit*back*reach*1.6*Math.exp(-((yoke/10)**2));
  return [band,yoke,reach,offset];
}

// Precompute only the one-ring neighbours used by each adjustment.
function relaxation({xyz,indices},top,weight,dims,passes) {
  const rows=new Map();
  for(let i=0;i<indices.length;i+=3) for(let j=0;j<3;j++) {
    const a=indices[i+j]*3;
    const w=weight(Math.abs(xyz[a])/10,xyz[a+1]/10,top-xyz[a+2]/10);
    if(!w) continue;
    if(!rows.has(a)) rows.set(a,{w,ring:new Set(),next:new Float32Array(dims)});
    const {ring}=rows.get(a);
    ring.add(indices[i+(j+1)%3]*3);
    ring.add(indices[i+(j+2)%3]*3);
  }
  return pos=>{
    for(let pass=0;pass<passes;pass++) {
      for(const [a,{w,ring,next}] of rows) for(let k=0;k<dims;k++) {
        let total=0;
        for(const b of ring) total+=pos[b+k];
        next[k]=pos[a+k]+w*(total/ring.size-pos[a+k]);
      }
      for(const [a,{next}] of rows) pos.set(next,a);
    }
  };
}

// Round the sides once, holding the top and vertical stations fixed.
export function hipRest(p,top) {
  const out=Float32Array.from(p.xyz);
  relaxation(p,top,(x,y,h)=>.54*smooth(24,85,h)*(1-smooth(195,290,h))*smooth(40,144,x),2,9)(out);
  return out;
}

// The two leg rigs pull adjacent centre seam triangles past one another.
// Only relax this narrow rear join after skinning.
export function rearJoin(p,top) {
  return relaxation(p,top,(x,y,h)=>.62*(1-smooth(19,53,x))*smooth(-12,45,-y)
    *smooth(120,170,h)*(1-smooth(242,292,h)),3,14);
}
