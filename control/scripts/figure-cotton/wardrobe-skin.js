import { hipRest,hipProfile,rearJoin } from './hip-fit.js';
import { legOffset, relaxKnees } from './leg-fit.js';
import { fabricOffset } from './fabric-tension.js';
import { restore } from './wardrobe-layers.js';
export const unpack = (s,Type=Uint8Array) => new Type(Uint8Array.from(atob(s),c=>c.charCodeAt(0)).buffer);
export async function decode(s) {
  const stream = new Blob([unpack(s)]).stream().pipeThrough(new DecompressionStream('gzip'));
  return new Response(stream).json();
}

export async function decodeLayer(data,count) {
  const stream=new Blob([unpack(data)]).stream().pipeThrough(new DecompressionStream('gzip'));
  const buffer=await new Response(stream).arrayBuffer();
  const sizes=new Uint32Array(buffer,0,6+count);
  let offset=sizes.byteLength;
  const arrays=Array.from(sizes,(size,i)=>{
    const Type=i===1||i===3 ? Uint16Array : i===0||i>=6 ? Int16Array : Uint8Array;
    const result=new Type(buffer.slice(offset,offset+size));
    offset+=size;
    return result;
  });
  if(offset!==buffer.byteLength) throw Error('Invalid layer length');
  const [xyz,indices,bones,weights,panels,rgb,...corrections]=arrays;
  return {xyz:restore(xyz,3), indices:restore(indices,1), bones, weights, panels, rgb,
    corrections:corrections.map(row=>restore(row,4))};
}

// One indexed rest mesh. Apply the sparse cloth/body offsets before
// blending the shared bone transforms for the selected pose.
export function poseBuffer(p,frames,folds,legs) {
  const {xyz:rest,bones,weights,corrections:deltas}=p;
  const smoothLeg=legs ? relaxKnees(p,legs.knee) : null;
  const hips=legs?.band ? hipRest(p,legs.band) : null;
  const relaxJoin=hips && rearJoin(p,legs.band);
  const yoke=hips && new Float32Array(rest.length);
  const hipDelta=hips && new Float32Array(rest.length);
  let currentCut;
  const pos=new Float32Array(rest.length);
  const relief=folds || legs ? new Float32Array(rest.length/3) : null;
  function applyPose(n,cut) {
    const local=rest.slice(), d=deltas[n];
    for(let i=0;i<d.length;i+=4) {
      const offset=(d[i]&65535)*3;
      for(let k=0;k<3;k++) local[offset+k]+=d[i+1+k];
    }
    if(hips && currentCut!==cut) {
      currentCut=cut;
      for(let i=0;i<rest.length;i+=3) {
        const [edge,line,reach,d]=hipProfile(rest[i]/10,legs.coords[i/3*4],rest[i+2]/10,legs.band,cut);
        yoke[i]=edge; yoke[i+1]=line; yoke[i+2]=reach;
        const scale=10*d/(Math.hypot(rest[i],rest[i+1])||1);
        hipDelta[i]=hips[i]-rest[i]+rest[i]*scale;
        hipDelta[i+1]=hips[i+1]-rest[i+1]+rest[i+1]*scale;
      }
    }
    pos.fill(0);
    const start=n*frames.length/deltas.length;
    for(let i=0,j=0;i<local.length;i+=3,j+=4) {
      let x=local[i]/10000,y=local[i+1]/10000,z=local[i+2]/10000;
      if(folds && p.panels[i/3]===0) {
        const a=rest[i]/10000,b=rest[i+1]/10000;
        const d=fabricOffset(a,b,rest[i+2]/10000,folds,folds.poses[n]);
        relief[i/3]=d;
        const radius=Math.hypot(a,b)||1;
        x+=a*d/radius;
        y+=b*d/radius;
      }
      if(legs && p.panels[i/3]===2) {
        const lift=legs.poses[n][2];
        const bend=rest[i]>0 && lift ? lift+10 : 0;
        const [dx,dy,depth]=cut ? legOffset(rest[i]/10000,rest[i+1]/10000,rest[i+2]/10000,legs,cut,bend) : [0,0,0];
        x+=dx+(smoothLeg[i]-rest[i])/10000; y+=dy+(smoothLeg[i+1]-rest[i+1])/10000; relief[i/3]=depth;
      }
      if(hips) { x+=hipDelta[i]/10000; y+=hipDelta[i+1]/10000; }
      for(let s=j;s<j+4;s++) {
        if(!weights[s]) continue;
        const w=weights[s]/65535;
        let m=start+12*bones[s];
        for(let k=0;k<3;k++,m+=4) pos[i+k]+=w*(frames[m]*x+frames[m+1]*y+frames[m+2]*z+frames[m+3]);
      }
    }
    if(relaxJoin) relaxJoin(pos);
  }
  return {pos,applyPose,relief,yoke};
}
