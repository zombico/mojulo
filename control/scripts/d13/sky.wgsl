  if((u.misc.w & 2u)!=0u){
   let airD=clamp(d.z*1.65,0.,1.);
   let cloudsD=fibreNoise(d*11.)*.63+fibreNoise(d*31.)*.37;
   c=mix(vec3f(1.32,1.09,.88),vec3f(.26,.55,.92),sqrt(airD));
   c+=vec3f(.38,.34,.31)*smoothstep(.38,.74,cloudsD);
  }
