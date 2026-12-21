 // Only station receivers. Keep window emission, rail heads and distant
 // terrain unchanged. The original pools still define the unoccluded radiance.
 vec3 world=vec3(p.xy,-p.z);
 vec3 normal=normalize(cross(dFdx(world),dFdy(world)));
 float reach=smoothstep(2.,4.,p.z)*(1.-smoothstep(22.,24.,p.z))
   *smoothstep(-4.,-2.,p.x+3.2+.202*p.z)*(1.-smoothstep(.75,.97,p.x+.252*p.z))
   *smoothstep(-.09,-.02,p.y)*(1.-smoothstep(4.6,5.,p.y));
 if(reach>0.){
  float sn=nearOn?shade(nearTex,nearVP,world,normal,1024.,.00145):0.;
  float sf=farOn?shade(farTex,farVP,world,normal,1024.,.00145):0.;
  float ss=skyOn?shade(skyTex,skyVP,world,normal,2048.,.00032):0.;
  float remote=1.03*pool((p-vec3(-4.57,0.,19.1))/vec3(1.75,2.25,3.7));
  float local=1.21*pool((p-vec3(-3.35,.5,10.05))/vec3(1.46,1.25,1.99))+
    .95*pool((p-vec3(-3.56,3.18,11.))/vec3(1.59,.97,1.35));
  lit-=.84*reach*(sn*local+sf*remote);
  c*=1.-.27*ss*reach;
 }
