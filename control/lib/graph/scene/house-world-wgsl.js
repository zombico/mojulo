export function packWorld({ air, rim, night, bases }, airOn = true, rimOn = true) {
  return new Float32Array([
    ...air.zenith,
    night,
    ...air.horizon,
    airOn ? air.density : 0,
    ...air.fog,
    +airOn,
    ...bases.foliage,
    rimOn ? rim[0] : 0,
    ...bases.water,
    rim[1],
  ]);
}
// Same neutral curve used by color-theorist/light.js when solving the bases.
export const worldWGSL = `
struct World { high:vec4f, low:vec4f, fog:vec4f, land:vec4f, water:vec4f }
@group(0) @binding(9) var<uniform> world:World;
fn neutral(c:vec3f)->vec3f{
 let x=min(c.r,min(c.g,c.b));
 let v=c-select(.04,x-6.25*x*x,x<.08);
 let peak=max(v.r,max(v.g,v.b));
 if(peak<.76){return v;}
 let np=1.-.0576/(peak-.52);
 return mix(vec3f(np),v*(np/peak),1./(1.+.15*(peak-np)));
}
fn worldSky(ray:vec3f)->vec3f{
 let h=clamp(ray.y*2.6+.48,0.,1.);
 let sky=mix(world.low.rgb,world.high.rgb,h);
 let sun=max(0.,dot(ray,u.source.xyz));
 return sky+u.key.rgb*(.3*pow(sun,20.)+4.*pow(sun,1600.));
}
fn worldFinish(rgb:vec3f,p:vec3f,n:vec3f,actor:bool)->vec3f{
 let view=normalize(u.eye.xyz-p);
 var result=rgb;
 if(actor){
  let edge=pow(1.-clamp(dot(n,view),0.,1.),world.water.w);
  // The shoulder of the neutral curve crushes dark source pigment.
  // Preserve a fraction of the uncompressed response on the cast.
  let fill=(world.low.rgb+u.ambient.rgb)*(.17+.12*n.y);
  result+=min(fill,vec3f(.024))*world.land.w;
  result+=edge*world.land.w*(.5*world.low.rgb+u.key.rgb*(.5+1.4*max(0.,dot(n,u.source.xyz))));
 }
 let haze=1.-exp(-world.low.w*max(0.,length(p-u.eye.xyz)-4.)*2.);
 let exposed=mix(result,world.fog.rgb,haze);
 return mix(neutral(exposed),min(exposed,vec3f(1.)),select(0.,.66,actor));
}
`;
