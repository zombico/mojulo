 if(stateD[1]==0u){
  let P=v.world;
  let eyeD=normalize(u.eye.xyz-P);
  let k=u32(surfaceD[v.triD*8u]);
  let wood=k==1u||k==2u||k==6u;
  let floorD=k==3u;
  let metalD=finishD.metal;
  let vis=finishD.occlusion;
  let bounceD=vec3f(.17,.108,.066)*max(0.,.6-G.z);
  let ambD=vec3f(.15,.185,.25)*(.72+.37*G.z);
  let aperture=nearestLightD(P);
  let L=aperture-P;
  let ld=normalize(L);
  let local=1./(1.+dot(L,L)*.43);
  let viewSpec=pow(max(0.,dot(n,normalize(eyeD+ld))),mix(12.,88.,1.-rough));
  let openD=clamp(.5+.6*dot(n,ld),0.,1.);
  let warmth=vec3f(1.,.74,.44);
  let edgeD=pow(1.-clamp(dot(eyeD,n),0.,1.),3.);
  let incident=warmth*local*select(.63,1.48,wood)*(openD*.93+max(dot(n,ld),0.)*1.03);
  let directD=sunlight*vec3f(.66,.63,.60)*max(0.,dot(n,u.sun.xyz));
  let low=select(1.,.56,floorD);
  let contrast=pow(vis,1.95);
  litColour=a*(low*(ambD+bounceD)+incident+directD)*contrast;
  litColour+=vis*(fresnel*spec*.62+warmth*viewSpec*local*(.08+.48*metalD));
  litColour+=metalD*vis*(.008+edgeD*.12)*vec3f(.59,.71,.87);
  let wet=wetD07;
  let breakUp=fibreNoise(P*14.)*.55+fibreNoise(P*41.)*.29+fibreNoise(P*118.)*.16;
  let film=wet*smoothstep(.21,.57,breakUp+.083*vis);
  if(floorD&&u.eye.w>0.&&wet>.001){
    let uv=v.clip.xy*u.more.zw;
    let offset=(n.xy*.004+vec2f(breakUp-.5,fibreNoise(P*52.)-.5)*.003);
    let mpx=1./vec2f(textureDimensions(mirror));
    let centre=clamp(uv+offset,mpx*5.,1.-mpx*5.);
    var reflected=vec4f(0.);
    for(var j=0;j<6;j++){
     let theta=f32(j)*1.047198;
     reflected+=textureSampleLevel(mirror,tileS,centre+mpx*vec2f(sin(theta),cos(theta))*(.7+3.*(1.-film)),0.);
    }
    reflected/=6.;
    let skyFill=vec3f(2.7,2.31,1.68)*(1.-reflected.a);
    let shine=clamp(.26+.96*edgeD+.12*breakUp,.0,.87)*film;
    litColour=mix(litColour,(reflected.rgb+skyFill)*vis,shine);
  }
  if(wood&&wet>.0){
   let ray=reflect(-eyeD,n);
   let highlight=smoothstep(.83,.995,dot(ray,ld));
   litColour+=film*vis*((.018+.23*edgeD)*vec3f(.65,.83,1.)+warmth*highlight*1.18);
  }
  if(wood){
   let along=clamp(dot(n,normalize(vec3f(.82,.47,.51))),0.,1.);
   let polish=pow(max(0.,dot(n,normalize(eyeD+vec3f(.24,.84,.48)))),26.);
   let wear=smoothstep(.31,.69,breakUp);
   litColour+=contrast*(1.-metalD)*a*warmth*(.54*along+.82*polish+.19*wear);
   litColour+=metalD*(vec3f(.39,.35,.29)*pow(max(0.,dot(n,normalize(eyeD+ld))),8.)+.14*edgeD)*vis;
  }
  if(u.eye.w>=0.){
   let beamD=aperture-u.eye.xyz;
   let projD=clamp(dot(-eyeD,beamD),.0,distance(P,u.eye.xyz));
   let offD=length(beamD+eyeD*projD);
   let nearD=exp(-.48*dot(L,L));
   let haloD=exp(-2.1*offD*offD)*smoothstep(1.,3.1,projD);
   litColour+=warmth*(.127*nearD+.115*haloD);
   litColour+=clamp(length(P-u.eye.xyz)*.003,0.,.09)*vec3f(.21,.28,.36);
  }
 }
