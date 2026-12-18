import { FX_LIGHT } from './effect-light.js';
// Bind after the room grid. Trace a segment from the receiver toward
// each emitter. Stop short of the source and avoid the receiver cell.
export const eventWGSL = `
struct Lamp { p:vec4f, rgb:vec4f }
@group(0) @binding(8) var<uniform> lamps:array<Lamp,${FX_LIGHT.max}>;
fn eventRadiance(p:vec3f,n:vec3f,base:vec3f,rough:f32,metal:f32)->vec3f{
 var total=vec3f(0);
 let view=normalize(u.eye.xyz-p);
 for(var j=0;j<${FX_LIGHT.max};j++){
   let lamp=lamps[j];
   if(lamp.p.w<=0.){break;}
   let d=lamp.p.xyz-p;
   let r2=max(.00001,dot(d,d));
   let l=d*inverseSqrt(r2);
   let ndl=max(0.,dot(n,l));
   if(ndl<=0.){continue;}
   let reach=sqrt(r2)/field.origin.w;
   let start=(p-field.origin.xyz)/field.origin.w+n*1.05;
   var block=0.;
   for(var i=0;i<22;i++){
     let distance=1.+f32(i)*max(1.,(reach-2.)/22.);
     if(distance>=reach-1.4){break;}
     block=max(block,cell(start+l*distance,0.).a);
   }
   let incoming=lamp.rgb.xyz*lamp.p.w*(1.-.91*block)/(r2+lamp.rgb.w);
   let gloss=(1.-rough)*(1.-rough);
   let spec=mix(vec3f(.04),base,metal)*pow(max(0.,dot(n,normalize(l+view))),6.+200.*gloss)*(.8+12.*gloss);
   total+=incoming*ndl*(base*(1.-metal)+spec);
 }
 return total;
}
`;
