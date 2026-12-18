import { worldToSand } from '../polygonizer/house-light.js';
// One Y-up frame for all receivers. Clip transform is a Three/WebGL matrix.
export function packHouseFrame(matrix, eye, light, channel = 0) {
  const { key, ambient, bounce } = light.house;
  return new Float32Array([
    ...matrix,
    ...eye,
    channel,
    ...worldToSand(light.toLight),
    0,
    ...key,
    0,
    ...ambient,
    0,
    ...bounce,
    0,
  ]);
}
export const houseWGSL = `
struct LightFrame { camera:mat4x4f, eye:vec4f, source:vec4f, key:vec4f, ambient:vec4f, bounce:vec4f }
@group(0) @binding(0) var<uniform> u:LightFrame;
fn fromLight(p:vec3f)->vec4f {
 let l=u.source.xyz;
 let right=normalize(cross(select(vec3f(0,1,0),vec3f(0,0,1),abs(l.y)>.9999),l));
 let d=p-vec3f(0,1,0);
 return vec4f(dot(d,right)/3.8,dot(d,cross(l,right))/3.8,.5-dot(d,l)/18.,1.);
}
fn houseColour(p:vec3f,n:vec3f,base:vec3f,rough:f32,metal:f32,vis:f32)->vec3f{
 let l=u.source.xyz;
 let eye=normalize(u.eye.xyz-p);
 let facing=max(0.,dot(n,l));
 let fill=u.ambient.rgb+u.bounce.rgb*(.5-.5*n.y);
 let direct=u.key.rgb*vis*facing;
 let f0=mix(vec3f(.04),base,metal);
 let fresnel=f0+(1.-f0)*pow(1.-clamp(dot(n,eye),0.,1.),5.);
 let gloss=(1.-rough)*(1.-rough);
 let spec=fresnel*(fill*(metal+.3)+direct*pow(max(0.,dot(n,normalize(l+eye))),5.+240.*gloss)*(.25+12.*gloss));
 let sun=base*(1.-metal)*direct;
 let indirect=base*(1.-metal)*fill;
 switch i32(u.eye.w){
 case 1:{return base;}
 case 2:{return .5+.5*n;}
 case 3:{return vec3f(vis);}
 case 4:{return sun;}
 case 5:{return indirect;}
 case 6:{return spec;}
 default:{return sun+indirect+spec;}
 }
}
`;
