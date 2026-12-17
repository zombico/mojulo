export const unpack = (s,Type=Uint8Array) => new Type(Uint8Array.from(atob(s),c=>c.charCodeAt(0)).buffer);
export async function decode(s) {
  const stream = new Blob([unpack(s)]).stream().pipeThrough(new DecompressionStream('gzip'));
  return new Response(stream).json();
}

// One indexed rest mesh. Apply the sparse cloth/body offsets before
// blending the shared bone transforms for the selected pose.
export function poseBuffer(p,frames) {
  const rest=unpack(p.xyz,Int16Array), pos=new Float32Array(rest.length);
  const bones=unpack(p.bones), weights=unpack(p.weights,Uint16Array);
  const deltas=p.corrections.map(s=>unpack(s,Int16Array));
  function applyPose(n) {
    const local=rest.slice(), d=deltas[n];
    for(let i=0;i<d.length;i+=4) {
      const offset=(d[i]&65535)*3;
      for(let k=0;k<3;k++) local[offset+k]+=d[i+1+k];
    }
    pos.fill(0);
    const start=n*frames.length/deltas.length;
    for(let i=0,j=0;i<local.length;i+=3,j+=4) {
      const x=local[i]/10000,y=local[i+1]/10000,z=local[i+2]/10000;
      for(let s=j;s<j+4;s++) {
        if(!weights[s]) continue;
        const w=weights[s]/65535;
        let m=start+12*bones[s];
        for(let k=0;k<3;k++,m+=4) pos[i+k]+=w*(frames[m]*x+frames[m+1]*y+frames[m+2]*z+frames[m+3]);
      }
    }
  }
  return {pos,applyPose};
}
