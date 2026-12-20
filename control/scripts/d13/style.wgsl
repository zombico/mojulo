 let sampleD=heldD(v.uv);
 let wetD07=sampleD.x/3.;
 let grainD=fibreNoise(vec3f(v.world.x*11.,v.world.y*1.6,v.world.z*17.));
 a*=vec3f(1.)*(.78+.42*grainD)*mix(vec3f(1.),vec3f(.24,.39,.49),wetD07);
 let richD=stateD[1]==0u||stateD[1]==6u;
 let finished=richD||stateD[1]==5u;
 let uvD=vec2f((fract(v.uv.x)-.125)*2.,v.uv.y);
 let pixelD=clamp(sqrt(length(cross(gx,gy))),.0002,.12);
 let finishD=surfaceD10(v.triD*8u,uvD,v.world,G,pixelD,wetD07);
 let hD=finishD.relief;
 let txD=cross(gy,G);let tyD=cross(G,gx);let detD=dot(gx,txD);
 let gradientD=(txD*dpdx(hD)+tyD*dpdy(hD))*sign(detD)/max(1e-8,abs(detD));
 if(finished){
  a=finishD.base;
  n=normalize(G-gradientD*min(1.,.62/max(.001,length(gradientD))));
 }
