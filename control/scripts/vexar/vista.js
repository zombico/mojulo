// A distant ridge study for inspecting the cube's palette through the openings.
export const vistaWGSL = `
fn vista(ray:vec3f)->vec3f{
 let x=ray.x/max(.1,-ray.z);
 let y=ray.y/max(.1,-ray.z);
 let sky=worldSky(ray);
 let night=world.high.w;
 let q=vec3f(x*5.,y*23.,3.);
 let clouds=fibreNoise(q)+.45*fibreNoise(q*2.8)+.21*fibreNoise(q*7.);
 var col=mix(sky,world.low.rgb+u.key.rgb*.28,.67*smoothstep(.81,1.23,clouds)*world.fog.w);
 let star=vec2f(x,y)*112.;
 let seed=fract(52.982*fract(dot(floor(star),vec2f(.06711,.005837))));
 col+=night*step(.988,seed)*(1.-smoothstep(.02,.19,length(fract(star)-.5)))*.86;
 let light=u.ambient.rgb+.38*u.key.rgb;
 if(y<-.218){
  let wave=fibreNoise(vec3f(x*36.,y*812.,1.));
  col=mix(world.water.rgb*light,world.low.rgb,.27+.39*wave);
 }
 for(var i=0;i<4;i++){
  let t=f32(i);
  let c=vec3f(x*5.,4.+3.*t,.5);
  let f=fibreNoise(c)+.39*fibreNoise(c*3.)+.17*fibreNoise(c*8.)+.09*fibreNoise(c*27.)+.045*fibreNoise(c*100.);
  let ridge=-.091-.052*t+.146*(f-.86);
  if(y<ridge && y>-.216-.034*t){
   let land=world.land.rgb*light*(.16+.32*f);
   let mist=clamp(.76-.213*t+1.6*(ridge-y)+world.low.w*4.,0.,.96);
   col=mix(land,world.fog.rgb,mist*world.fog.w);
  }
 }
 return col;
}
`;
