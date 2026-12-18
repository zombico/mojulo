function edgeDistance(pos,i,edges,toMM) {
  let best=(60/toMM)**2;
  for(const [a,b] of edges) {
    const dx=pos[i*3]-pos[a],dy=pos[i*3+1]-pos[a+1],dz=pos[i*3+2]-pos[a+2];
    const u=pos[b]-pos[a],v=pos[b+1]-pos[a+1],w=pos[b+2]-pos[a+2];
    const t=Math.min(1,Math.max(0,(dx*u+dy*v+dz*w)/(u*u+v*v+w*w||1)));
    best=Math.min(best,(dx-u*t)**2+(dy-v*t)**2+(dz-w*t)**2);
  }
  return Math.sqrt(best)*toMM;
}

// Keep yarn directions in rest space. Refit sleeve distances when the
// shoulder stretches the fabric so the stitch rows track the posed hem.
export function trimCoordinates({xyz,indices,panels},{neck,inside,sleeves}) {
  const out=new Float32Array(panels.length*4);
  const inset=new Set(inside);
  const cuffs=[];
  for(const ring of [neck,...sleeves]) {
    const collar=ring===neck, members=new Set(ring);
    const centre=ring.reduce((sum,i)=>sum+xyz[3*i],0)/ring.length;
    const edges=[];
    for(let k=0;k<indices.length;k+=3) for(let j=0;j<3;j++) {
      const a=indices[k+j],b=indices[k+(j+1)%3];
      if(a<b && members.has(a) && members.has(b)) edges.push([a*3,b*3]);
    }
    const samples=[];
    for(let i=0;i<panels.length;i++) {
      const sleeve=panels[i]===1;
      if(collar===sleeve || (sleeve && xyz[i*3]*centre<0)) continue;
      const x=xyz[i*3],y=xyz[i*3+1];
      if(sleeve && !inset.has(i)) samples.push(i);
      const d=inset.has(i)?0:edgeDistance(xyz,i,edges,.1);
      out.set([collar?d:60,sleeve?d:60,x-centre,y],i*4);
    }
    if(!collar) cuffs.push({edges,samples});
  }
  function refit(pos) {
    for(const {edges,samples} of cuffs) for(const i of samples) {
      out[4*i+1]=edgeDistance(pos,i,edges,1000);
    }
  }
  return {coords:out,refit};
}

// Millimetres across the trim. Filter both the threads and the outlines
// against pixel footprint to suppress moire at gameplay distances.
const details=`
  float band=vEdge.x, hem=vEdge.y;
  float aa=max(0.20,0.55*fwidth(band));
  float ha=max(0.20,0.55*fwidth(hem));
  vec2 r=vEdge.zw;
  float theta=atan(r.y,r.x+0.0001);
  float pixel=length(fwidth(r))/max(length(r),1.0);
  float ribs=cos(132.0*theta)*(1.0-smoothstep(1.4,3.9,132.0*pixel));
  float knit=1.0-smoothstep(16.0-aa,16.0+aa,band);
  float binding=1.0-smoothstep(1.5,2.8+aa,abs(band-16.0));
  float lip=1.0-smoothstep(0.0,2.0+aa,band);
  float stitch=1.0-smoothstep(0.0,0.7+aa,abs(band-18.5));
  float thread=0.75+0.25*cos(108.0*theta)*(1.0-smoothstep(1.4,3.9,108.0*pixel));
  float cuff=1.0-smoothstep(14.0-ha,14.0+ha,hem);
  float channel=1.0-smoothstep(1.2,3.4+ha,abs(hem-12.0));
  float rows=1.0-smoothstep(0.0,1.05+ha,abs(abs(hem-12.0)-1.9));
  diffuseColor.rgb=mix(diffuseColor.rgb,bindingColor,knit);
  diffuseColor.rgb*=1.0+knit*(-0.28+0.32*ribs)+0.36*lip-0.42*binding+0.52*thread*stitch/max(1.0,aa);
  diffuseColor.rgb*=1.0-0.14*cuff-0.36*channel+1.28*thread*rows/max(1.0,ha);
`;
export function finishTee(material,color) {
  material.userData.binding=color;
  material.onBeforeCompile=shader=>{
    shader.vertexShader='attribute vec4 edgeData; varying vec4 vEdge;\n'+
      shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvEdge=edgeData;');
    shader.uniforms.bindingColor={value:color};
    shader.fragmentShader='uniform vec3 bindingColor; varying vec4 vEdge;\n'+
      shader.fragmentShader.replace('#include <map_fragment>','#include <map_fragment>\n'+details);
  };
}
