// Find the open scoop and armhole boundaries in the indexed garment.
// Measure in rest space so the trim stretches with the knit.
export function topCoordinates({indices,xyz,panels},{hem,span,kind}) {
  const edges=new Map();
  if(kind!=='crop') for(let i=0;i<indices.length;i+=3) for(let j=0;j<3;j++) {
    const a=indices[i+j],b=indices[i+(j+1)%3];
    const key=Math.min(a,b)*65536+Math.max(a,b);
    if(edges.has(key)) edges.delete(key);
    else if(Math.min(xyz[a*3+2],xyz[b*3+2])>hem*10000+40) edges.set(key,[a*3,b*3]);
  }
  const rim=[...edges.values()];
  const coords=new Float32Array(panels.length*4);
  const scale=.159/span;
  for(let i=0;i<xyz.length;i+=3) {
    const x=xyz[i],y=xyz[i+1],z=xyz[i+2];
    let best=360000;
    for(const [a,b] of rim) {
      const dx=xyz[b]-xyz[a],dy=xyz[b+1]-xyz[a+1],dz=xyz[b+2]-xyz[a+2];
      const u=x-xyz[a],v=y-xyz[a+1],w=z-xyz[a+2];
      const t=Math.min(1,Math.max(0,(u*dx+v*dy+w*dz)/(dx*dx+dy*dy+dz*dz||1)));
      best=Math.min(best,(u-t*dx)**2+(v-t*dy)**2+(w-t*dz)**2);
    }
    coords.set([x*.1*scale,y*.1*scale,(z*.1-hem*1000)*scale,Math.sqrt(best)*.1*scale],i/3*4);
  }
  // Fair only the open bound edges after skinning. The hem and the
  // stitched sleeve mesh are excluded from this adjustment.
  const neighbors=new Map();
  for(const [a,b] of rim) {
    if(!neighbors.has(a)) neighbors.set(a,[]);
    if(!neighbors.has(b)) neighbors.set(b,[]);
    neighbors.get(a).push(b);
    neighbors.get(b).push(a);
  }
  const rows=[];
  for(const [i,row] of neighbors) if(row.length===2)
    rows.push([i,row[0],row[1],new Float32Array(3)]);
  function bind(pos) {
    for(let pass=0;pass<4;pass++) {
      for(const [i,a,b,next] of rows) for(let k=0;k<3;k++)
        next[k]=pos[i+k]*.6+.2*(pos[a+k]+pos[b+k]);
      for(const [i,,,next] of rows) pos.set(next,i);
    }
  }
  return {coords,bind};
}

export function finishAthletic(material,kind) {
  const previous=material.onBeforeCompile;
  material.customProgramCacheKey=()=>'athletic-'+kind;
  material.onBeforeCompile=(shader,renderer)=>{
    previous.call(material,shader,renderer);
    shader.vertexShader='attribute vec4 activeData; varying vec4 vFit;\n'+
      shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvFit=activeData;');
    shader.fragmentShader='varying vec4 vFit;\n'+shader.fragmentShader.replace('#include <color_fragment>',
      '#include <color_fragment>\n'+details.replace('BAND_MM',kind==='bra'?'33.':kind==='tank'?'21.':'16.'));
  };
}

const details=`{
  float bandH=BAND_MM;
  float u=abs(vFit.x), h=vFit.z, rim=vFit.w;
  float outerPanel=u-92.+.0018*(h-bandH-56.)*(h-bandH-56.)-.18*abs(vFit.y);
  float windowFit=smoothstep(bandH-1.,bandH+1.,h)*(1.-smoothstep(105.,175.,h-bandH));
  float inset=smoothstep(-1.,1.,outerPanel)*windowFit;
  float binding=1.-smoothstep(7.,8.5,rim);
  float bandMask=1.-smoothstep(bandH-1.,bandH+1.,h);
  float stripe=1.-smoothstep(.4,1.2+fwidth(outerPanel),abs(outerPanel-3.));
  float border=1.-smoothstep(.25,1.1+fwidth(rim),abs(rim-6.));
  float thread=1.-smoothstep(.3,1.+fwidth(h),abs(abs(h-bandH+2.)-1.85));
  float ribs=cos(2.4*h)*(1.-smoothstep(.45,1.5,fwidth(h)));
  diffuseColor.rgb*=1.+.57*inset-.35*binding+bandMask*(-.28+.12*ribs)+.68*thread;
  float underBand=1.-smoothstep(.35,1.15+fwidth(h),abs(h-5.));
  diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.26,.50,.58),.72*max(border,max(stripe*windowFit,underBand*.6)));
}`;
