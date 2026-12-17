// One cached geodesic per pixel. Changing the sky, time or exposure reuses
// the same intersections. The units and Verlet step follow traceRay.
import { LIGHT_SCHEME } from './geodesic.js';

export const rays = /* wgsl */ `
struct Camera {size:vec2f, distance:f32, slope:f32, tiltSin:f32, tiltCos:f32, inner:f32, outer:f32, beta:f32, azSin:f32, azCos:f32}
@group(0) @binding(0) var<uniform> c:Camera;
@group(0) @binding(1) var outputMap:texture_storage_2d<rgba32float,write>;
fn acc(p:vec3f,h:f32)->vec3f{
  let r=length(p);
  return p*(-1.5*h/(r*r*r*r*r));
}
// w = 0 skyline, 1 first disk crossing, 2 captured, 3 step limit.
fn trace(ro:vec3f,rd:vec3f)->vec4f{
  let D=c.distance;
  let radial=ro/D;
  let cr=-dot(rd,radial);
  let tang=rd+radial*cr;
  let st=length(tang);
  var v=rd;
  if(st>1e-7){
    let s=min(1.,st/sqrt(1.-1./D));
    v=tang*(s/st)-radial*sqrt(max(0.,1.-s*s));
  }
  var p=ro;
  let L=cross(ro,v);
  let h=dot(L,L);
  var a=acc(p,h);
  for(var i=0;i<${LIGHT_SCHEME.maxSteps};i++){
    let r=length(p);
    if(r<${LIGHT_SCHEME.horizon}){return vec4f(0.,0.,0.,2.);}
    if(r>max(400.,4.*max(D,c.outer)) && dot(p,v)>0.){return vec4f(normalize(v),0.);}
    let dt=${LIGHT_SCHEME.k}*r;
    let halfV=v+a*(.5*dt);
    let q=p+halfV*dt;
    if(c.outer>0. && (p.z>0.)!=(q.z>0.)){
      let hit=p+(q-p)*(p.z/(p.z-q.z));
      let R=length(hit.xy);
      if(R>=c.inner && R<=c.outer){
        let omega=sqrt(.5/(R*R*R));
        var g=sqrt(1.-1.5/R)/(sqrt(1.-1./D)*(1.+omega*L.z));
        if(c.beta>0.){
          let along=dot(vec3f(-hit.y,hit.x,0.)/R,normalize(ro-hit));
          g=sqrt(1.-1./R)/max(.25,1.-c.beta*sqrt(c.inner/R)*along);
        }
        return vec4f(R,atan2(hit.y,hit.x),g,1.);
      }
    }
    p=q;a=acc(q,h);v=halfV+a*(.5*dt);
  }
  return vec4f(0.,0.,0.,3.);
}
@compute @workgroup_size(8,8)
fn main(@builtin(global_invocation_id) id:vec3u){
  if(any(id.xy>=vec2u(c.size))){return;}
  let uv=(vec2f(id.xy)+.5-.5*c.size)*vec2f(2.,-2.)*c.slope/c.size.y;
  let x=c.azCos;let y=c.azSin;
  let axis=vec3f(x*c.tiltSin,y*c.tiltSin,c.tiltCos);
  let right=vec3f(-y,x,0.);
  let up=cross(axis,right);
  let rd=normalize(-axis+right*uv.x+up*uv.y);
  textureStore(outputMap,id.xy,trace(axis*c.distance,rd));
}`;

export const triangle = `
@vertex fn vertex(@builtin(vertex_index) i:u32)->@builtin(position) vec4f{
  return vec4f(f32(i&1u)*4.-1.,f32(i>>1u)*4.-1.,0.,1.);
}`;

export const light = triangle + /* wgsl */ `
struct Dress {time:f32, exposure:f32, hot:f32, grid:f32, inner:f32, outer:f32, shift:f32, textureOn:f32}
@group(0) @binding(0) var<uniform> d:Dress;
@group(0) @binding(1) var paths:texture_2d<f32>;
fn hash(q:vec2f)->f32{
  var p=fract(q.xyx*vec3f(.1031,.103,.0973));
  p+=dot(p,p.yzx+33.33);
  return fract((p.x+p.y)*p.z);
}
fn noise(p:vec2f)->f32{
  let i=floor(p);let f=fract(p);let u=f*f*(3.-2.*f);
  return mix(mix(hash(i),hash(i+vec2f(1,0)),u.x),mix(hash(i+vec2f(0,1)),hash(i+1.),u.x),u.y);
}
fn stars(p:vec2f,freq:f32,density:f32)->vec3f{
  let q=p*freq;let cell=floor(q);let seed=hash(cell);
  let delta=fract(q)-(.24+.52*vec2f(hash(cell+24.),hash(cell+47.)));
  let amp=max(0.,1.-(1.-seed)/density);
  let brightness=amp*amp*amp;
  return mix(vec3f(.47,.68,1),vec3f(1.,.69,.39),hash(cell+95.))*brightness*
    (exp(-dot(delta,delta)*390.)*4.+exp(-dot(delta,delta)*36.)*.12);
}
fn sky(v:vec3f)->vec3f{
  let p=vec2f(atan2(v.y,v.x),asin(clamp(v.z,-1.,1.)));
  if(d.grid>.5){
    let g=abs(fract(p*(12./3.14159265)+.5)-.5);
    return vec3f(.003,.008,.018)+vec3f(.12,.33,.49)*(1.-smoothstep(.002,.012,min(g.x,g.y)));
  }
  let q=vec2f(v.y+.31*v.x,v.z-.28*v.y);
  let gas=noise(q*9.)*.52+noise(q*31.)*.29+noise(q*93.)*.13+noise(q*270.)*.06;
  let band=exp(-abs(q.y+.21+.12*(gas-.5))*9.);
  let fog=vec3f(.014,.025,.052)*band*pow(gas,2.)+.001*vec3f(.48,.66,1.);
  return fog+stars(p,65.,.09)+stars(p,173.,.14)*.38+stars(p,350.,.19)*.12;
}
fn profile(r:f32)->f32{return pow(r,-.75)*pow(max(0.,1.-sqrt(d.inner/r)),.25);}
fn disk(hit:vec3f)->vec3f{
  let r=hit.x;let a=hit.y-d.time*1.7*pow(d.inner/r,1.5);
  let g=mix(1.,hit.z,d.shift);
  let z=log(r/d.inner);
  let rel=profile(r)/profile(49./36.*d.inner);
  // Seamless polar filaments with an illustrative orbital drift.
  let v=vec2f(cos(a),sin(a));
  let curl=noise(v*4.+z*11.);
  let warp=z+.019*curl+.007*noise(v*13.+z*22.);
  let wisps=noise(vec2f(warp*36.,3.)+v*1.8)*.48+
    noise(vec2f(warp*113.,11.)+v*3.)*.30+noise(vec2f(warp*281.,8.)+v*8.)*.16+
    noise(vec2f(warp*653.,9.)+v*21.)*.06;
  let fibre=.17+pow(wisps,3.)*5.5+pow(.5+.5*sin(395.*warp+4.*curl),9.)*.38;
  let fade=1.-smoothstep(mix(d.inner,d.outer,.64),d.outer,r);
  let temp=rel*g*d.hot/8000.;
  var colour=mix(vec3f(.65,.036,.004),vec3f(1.,.32,.048),smoothstep(.15,.78,temp));
  colour=mix(colour,vec3f(1.,.78,.47),smoothstep(.72,1.22,temp));
  colour=mix(colour,vec3f(.68,.84,1.),smoothstep(1.19,1.95,temp));
  return colour*d.exposure*pow(rel*g,4.)*mix(1.,fibre*fade,d.textureOn);
}
@fragment fn fragment(@builtin(position) pos:vec4f)->@location(0) vec4f{
  let hit=textureLoad(paths,vec2i(pos.xy),0);
  var c=vec3f(0.);
  if(hit.w==1.){c=disk(hit.xyz);}
  if(hit.w==0.){c=sky(hit.xyz);}
  return vec4f(c,1.);
}`;

export const finish = triangle + /* wgsl */ `
@group(0) @binding(0) var hdr:texture_2d<f32>;
@group(0) @binding(1) var smp:sampler;
@group(0) @binding(2) var<uniform> glow:f32;
@fragment fn fragment(@builtin(position) pos:vec4f)->@location(0) vec4f{
  let size=vec2f(textureDimensions(hdr));let uv=pos.xy/size;
  var c=textureSampleLevel(hdr,smp,uv,0.).rgb;
  if(glow>.5){
    var sum=vec3f(0.);
    for(var i=0;i<32;i++){
      let x=(f32(i)+.5)/32.;
      let a=f32(i)*2.39996;
      let offset=vec2f(cos(a),sin(a))*x*x*.086*size.y/size;
      sum+=min(vec3f(3.),textureSampleLevel(hdr,smp,uv+offset,0.).rgb);
    }
    c+=sum*.006*vec3f(1.,.73,.51);
  }
  let mapped=clamp((c*(2.51*c+.03))/(c*(2.43*c+.59)+.14),vec3f(0.),vec3f(1.));
  return vec4f(pow(mapped,vec3f(.454545)),1.);
}`;
