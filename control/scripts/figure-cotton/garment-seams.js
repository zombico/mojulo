// Coordinates in mm on the undeformed garment. The signed distance
// crosses zero at the join, so even narrow stitches survive coarse lofts.
export function seamCoordinates({xyz,panels},cut,shoulder) {
  const out=new Float32Array(panels.length*4);
  if(cut.paths) {
    for(let i=0;i<panels.length;i++) {
      const x=xyz[3*i], y=xyz[3*i+1], z=xyz[3*i+2];
      const path=cut.paths[x>0?1:0];
      let j=2;
      while(j<path.length-2 && path[j]<z) j+=2;
      const t=Math.max(0,Math.min(1,(z-path[j-2])/(path[j]-path[j-2])));
      const side=path[j-1]+t*(path[j+1]-path[j-1]);
      out.set([(y-side)/10,(z-path[0])/10,z/10,x/10],i*4);
    }
    return out;
  }
  // Fit a smooth armscye to the shoulder span. The sleeve bridge has
  // uneven zig-zag triangles, so its individual edges are poor stitch guides.
  const span=shoulder[0]*1000;
  for(let i=0;i<panels.length;i++) {
    const x=Math.abs(xyz[3*i])/10, y=xyz[3*i+1]/10, z=xyz[3*i+2]/10;
    const h=z-shoulder[2]*1000;
    const armhole=span*.97+.13*h-.58*y*y/span;
    out.set([x-armhole,z-cut.hem,y,h],4*i);
  }
  return out;
}

const tee=`
  float atShoulder=seamLine(vS.x,vS.w+vS.z*.48);
  float crest=(seamLine(vS.z-8.,abs(vEdge.z)*.1)-1.)*smoothstep(-4.,15.,vS.w)
    *(1.-smoothstep(-5.,0.,vS.x))*smoothstep(16.,23.,vEdge.x);
  float sleeveFade=smoothstep(-78.,-43.,vS.w)*smoothstep(14.,34.,vEdge.y);
  diffuseColor.rgb*=mix(1.,atShoulder,.75*sleeveFade)*(1.+crest);
  diffuseColor.rgb*=hemLine(vS.y,atan(vEdge.w,vEdge.z+.0001)*139.,18.);
`;
const trousers=`
  float outside=smoothstep(70.,110.,abs(vS.w));
  float line=seamLine(vS.x,vS.z);
  diffuseColor.rgb*=mix(1.,line,smoothstep(0.,13.,vS.y)*mix(.65,1.,outside));
  diffuseColor.rgb*=hemLine(vS.y,abs(vS.w),31.);
`;
const stitches=`
varying vec4 vS;
float yarn(float s) {
  return .78+.22*cos(1.42*s)*(1.-smoothstep(1.,3.,fwidth(s)));
}
float seamLine(float d,float s) {
  float aa=max(.25,fwidth(d)*.55);
  float ditch=1.-smoothstep(.35,1.65+aa,abs(d));
  float stitch=1.-smoothstep(0.,.85+aa,abs(d-2.9));
  return 1.+(-.63*ditch+1.25*yarn(s)*stitch)/max(1.,aa);
}
float hemLine(float d,float s,float width) {
  float aa=max(.25,fwidth(d)*.55);
  float rows=1.-smoothstep(.0,1.+aa,abs(abs(d-width)-1.9));
  float groove=1.-smoothstep(1.4,3.6+aa,abs(d-width));
  return 1.-.13*(1.-smoothstep(width-aa,width+aa,d))
    +(1.25*yarn(s)*rows-.37*groove)/max(1.,aa);
}
`;

export function finishSeams(material,isTee,tailoring,band,yoke=false) {
  const previous=material.onBeforeCompile;
  material.customProgramCacheKey=()=>yoke?'sports-yoke':band?'activewear':isTee?'crew-construction':tailoring?'trouser-details':'trouser-construction';
  material.onBeforeCompile=(shader,renderer)=>{
    previous.call(material,shader,renderer);
    shader.vertexShader='attribute vec4 seamData; varying vec4 vS;\n'+
      shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvS=seamData;');
    if(yoke) {
      shader.vertexShader='attribute vec3 yokeData; varying vec3 vY;\n'+shader.vertexShader.replace('vS=seamData;','vS=seamData; vY=yokeData;');
      shader.fragmentShader='varying vec3 vY;\n'+shader.fragmentShader;
    }
    if(band) shader.uniforms.bandTop={value:band};
    if(tailoring) {
      shader.uniforms.beltLow={value:tailoring.low};
      shader.uniforms.beltWidth={value:tailoring.width};
    }
    shader.fragmentShader=stitches+(band?'uniform float bandTop;\n':'')+(tailoring?pocketFunctions:'')+shader.fragmentShader.replace('#include <color_fragment>',
      '#include <color_fragment>\n'+(isTee?tee:yoke?sportYoke:band?sports:trousers+(tailoring?pockets:'')));
  };
}

const pocketFunctions=`
uniform float beltLow;
uniform float beltWidth;
float strokeMM(float d,float width) {
  float aa=max(.35,.6*fwidth(d));
  return 1.-smoothstep(max(0.,width-aa),width+aa,abs(d));
}
float segmentMM(vec2 p,vec2 a,vec2 b) {
  vec2 v=b-a;
  return length(p-a-v*clamp(dot(p-a,v)/dot(v,v),0.,1.));
}
`;
const pockets=`
  float drop=beltLow-vS.z;
  float across=vS.w*162./beltWidth;
  float faceMask=smoothstep(9.,42.,vS.x);
  float rearMask=smoothstep(9.,42.,-vS.x);
  vec2 pt=vec2(abs(across),drop);
  float waistband=1.-smoothstep(13.,16.,drop);
  float waistFinish=mix(1.,seamLine(drop-14.,across),.82);
  float frontCut=segmentMM(pt,vec2(97.,15.),vec2(151.,123.));
  float frontStitch=segmentMM(pt,vec2(92.,17.),vec2(146.,125.));
  float bar=segmentMM(pt,vec2(144.,124.),vec2(152.,120.));
  float slash=-.58*strokeMM(frontCut,1.38)-.16*strokeMM(frontCut,4.)
      +1.2*strokeMM(frontStitch,.83)*yarn(drop)+.94*strokeMM(bar,1.3);
  float welt=drop-65.-.065*(pt.x-85.);
  float endFade=1.-smoothstep(47.,49.,abs(pt.x-86.));
  float rear=endFade*(-.82*strokeMM(welt,1.65)+.29*strokeMM(welt-4.,3.)
      -.42*strokeMM(welt-8.,1.)+.68*strokeMM(welt-6.,.8)*yarn(across));
  float button=length(vec2(pt.x-86.,welt-18.));
  rear+=-.64*strokeMM(button,6.)+.28*strokeMM(button-4.,1.);
  float fly=segmentMM(vec2(across,drop),vec2(-2.,14.),vec2(-2.,150.));
  float curve=length(vec2(across+2.,max(0.,drop-120.)))-30.;
  float zip=-.55*strokeMM(fly,1.2)+(.93*strokeMM(curve,.85)*yarn(drop+across*.48)
      -.2*strokeMM(curve,2.9))*smoothstep(-2.,0.,across)*smoothstep(13.,15.,drop);
  float tack=segmentMM(vec2(across,drop),vec2(-2.,150.),vec2(7.,150.));
  diffuseColor.rgb*=waistFinish*max(.12,1.-.15*waistband+rearMask*rear+
    faceMask*(slash+zip+.85*strokeMM(tack,1.25)));
`;

const panelFinish=`
  float rise=smoothstep(-1.,1.,edge);
  float panelWidth=26.+11.*sin(vS.z*.009);
  float panel=1.-smoothstep(panelWidth-2.,panelWidth,abs(vS.x));
  float flank=smoothstep(80.,114.,abs(vS.w))*(1.-rise);
  diffuseColor.rgb*=1.-.23*rise+.58*panel*flank;
  diffuseColor.rgb*=seamLine(edge,abs(vS.w))*mix(1.,seamLine(abs(vS.x)-panelWidth,vS.z),flank*.6);
  float piping=1.-smoothstep(.8,1.8+fwidth(vS.x),abs(vS.x-panelWidth+5.));
  diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.26,.5,.58),.7*piping*flank);
  diffuseColor.rgb*=hemLine(vS.y,abs(vS.w),16.);
`;

const sports='float edge=vS.z-bandTop+73.-.00055*vS.w*vS.w;'+panelFinish;
const sportYoke='float edge=vY.x;'+panelFinish+`
  float phase=abs(vS.w)+.22*vS.x;
  float wedge=(1.-rise)*smoothstep(-1.,1.,vY.y)*vY.z;
  diffuseColor.rgb*=1.-.31*wedge;
  diffuseColor.rgb*=mix(1.,seamLine(vY.y,phase),.76*smoothstep(.0,.32,vY.z));
  diffuseColor.rgb*=mix(1.,seamLine(-vY.x+6.,phase),.38);
  float spine=1.-smoothstep(0.,1.7+fwidth(vS.w),abs(vS.w));
  diffuseColor.rgb*=1.-.32*spine*vY.z*(1.-smoothstep(-8.,0.,vY.y));
`;
