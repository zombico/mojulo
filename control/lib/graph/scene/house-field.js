// GeoCube's five-cone room gather in a Y-up live grid. Samples store
// coverage and diffuse reflectance. Light changes do not rebuild the grid.
export const fieldWGSL = `
struct FieldSettings { origin:vec4f, settings:vec4f }
@group(0) @binding(5) var roomGrid:texture_3d<f32>;
@group(0) @binding(6) var roomSampler:sampler;
@group(0) @binding(7) var<uniform> field:FieldSettings;
fn cell(p:vec3f,l:f32)->vec4f{
 let uv=p/vec3f(textureDimensions(roomGrid));
 if(any(uv<vec3f(0))||any(uv>vec3f(1))){return vec4f(0);}
 return textureSampleLevel(roomGrid,roomSampler,uv,l);
}
fn traceRoom(p:vec3f,n:vec3f,dir:vec3f,blur:f32)->vec4f{
 var ray=vec4f(0);
 var d=1.55;
 for(var i=0;i<5;i++){
   let hit=cell(p+n*1.05+dir*d,max(0.,f32(i)-blur));
   ray+=hit*(1.-ray.a)*(1.-.105*f32(i));
   d*=2.;
 }
 return ray;
}
fn gatherRoom(p:vec3f,n:vec3f)->vec4f{
 let t=normalize(cross(n,select(vec3f(0,1,0),vec3f(0,0,1),abs(n.y)>.9)));
 let b=cross(n,t);
 let dir=array<vec3f,5>(n,n*.52+t*.85,n*.52-t*.85,n*.52+b*.85,n*.52-b*.85);
 var total=vec4f(0);
 for(var j=0;j<5;j++){total+=traceRoom(p,n,dir[j],0.);}
 return total*.2;
}
fn contact(p:vec3f,n:vec3f,l:vec3f)->f32{
 var blocked=0.;
 for(var j=0;j<6;j++){
   let d=1.+f32(j)*.95;
   blocked=max(blocked,cell(p+n*1.05+l*d,0.).a*(1.-smoothstep(2.,7.,d)));
 }
 return blocked;
}
fn hash(x: u32) -> u32 { let v = x * 747796405u + 2891336453u; let w = ((v >> ((v >> 28u) + 4u)) ^ v) * 277803737u; return (w >> 22u) ^ w; }
fn f01(h: u32) -> f32 { return f32(h & 0xffffu) / 65536.0; }
fn fibreNoise(p: vec3f) -> f32 {
  let i = vec3u(vec3i(floor(p)));
  let f = smoothstep(vec3f(0),vec3f(1),fract(p));
  let h = i.x*1973u + i.y*9277u + i.z*26699u;
  var layers = vec2f(0);
  for(var k=0u; k<2u; k++){
    let l = h+k*26699u;
    layers[k] = mix(mix(f01(hash(l)),f01(hash(l+1973u)),f.x),
      mix(f01(hash(l+9277u)),f01(hash(l+11250u)),f.x),f.y);
  }
  return mix(layers.x,layers.y,f.z);
}
// Courses sandstone in metres. Keep the kit's mortar, chips and base normals.
// Attenuate each frequency before its wavelength drops below two pixels.
fn sandstone(p:vec3f, pixel:f32) -> vec3f {
  let broad = fibreNoise(p*4.0);
  let rough = fibreNoise(p*18.0);
  let grain = mix(0.5,fibreNoise(p*74.0),1.0-smoothstep(0.005,0.014,pixel));
  let speck = mix(0.5,fibreNoise(p*212.0),1.0-smoothstep(0.0018,0.005,pixel));
  let grit = 0.38*rough+0.37*grain+0.25*speck;
  let layer = p.z+0.035*broad+0.015*rough+0.004*grain+0.016*p.x-0.023*p.y;
  let beds = mix(0.5,fibreNoise(vec3f(p.xy*2.0,layer*38.0)),1.0-smoothstep(0.012,0.028,pixel));
  let line = pow(abs(sin(layer*67.0+beds*2.3)),12.0)*(1.0-smoothstep(0.004,0.015,pixel));
  let pits = smoothstep(0.69,0.9,grit);
  let iron = fibreNoise(p*vec3f(1.25,1.25,3.5));
  let value = 0.46+0.48*beds+0.32*grit+0.28*broad-0.22*line-0.64*pits;
  let height = 0.004*beds-0.0015*line-0.005*pits+0.002*rough+0.0012*grain+0.0005*speck;
  return vec3f(value,iron,height);
}
`;

export const fieldResponse = (dome = 'mix(sky*vec3f(.56,.45,.36),sky*vec3f(1.55,1.8,2.1),horizon)') => `
fn fieldColour(p:vec3f,n:vec3f,base:vec3f,rough:f32,metal:f32,vis:f32)->vec3f{
 let l=u.source.xyz;
 let view=normalize(u.eye.xyz-p);
 let gp=(p-field.origin.xyz)/field.origin.w;
 let incoming=gatherRoom(gp,n);
 let ao=1.-smoothstep(.06,.83,incoming.a)*.78;
 let block=contact(gp,n,l);
 let access=vis*(1.-.60*block);
 let facing=max(0.,dot(n,l));
 let sky=u.ambient.rgb+u.bounce.rgb*(.5-.5*n.y);
 let energy=sky+.29*u.key.rgb;
 let spill=incoming.rgb*energy;
 let peak=max(spill.r,max(spill.g,spill.b));
 let bounce=spill*(1.65/(1.+4.*peak));
 let direct=u.key.rgb*facing*access;
 let fill=sky*ao+bounce;
 let r=reflect(-view,n);
 let reflected=traceRoom(gp,n,r,(1.-rough)*1.15);
 let horizon=smoothstep(-.15,.48,r.y);
 let dome=${dome};
 let env=dome*(1.-reflected.a)+reflected.rgb*energy*1.9;
 let f0=mix(vec3f(.04),base,metal);
 let fresnel=f0+(1.-f0)*pow(1.-clamp(dot(n,view),0.,1.),5.);
 let gloss=(1.-rough)*(1.-rough);
 let shine=fresnel*env*(.28+1.7*gloss)*ao;
 let spec=shine+fresnel*direct*pow(max(0.,dot(n,normalize(l+view))),5.+240.*gloss)*(.25+12.*gloss);
 let sun=base*(1.-metal)*direct;
 let indirect=base*(1.-metal)*fill;
 let haze=1.-exp(-field.settings.z*max(0.,length(u.eye.xyz-p)-5.));
 let lit=mix(sun+indirect+spec,sky*.7,haze);
 switch i32(u.eye.w){
 case 1:{return base;}
 case 2:{return .5+.5*n;}
 case 3:{return vec3f(access);}
 case 4:{return sun;}
 case 5:{return indirect;}
 case 6:{return spec;}
 case 7:{return vec3f(ao);}
 case 8:{return bounce*3.;}
 case 9:{return shine*3.;}
 case 10:{return vec3f(1.-block);}
 default:{return lit;}
 }
}
`;

export const fieldResponseWGSL = fieldResponse();
