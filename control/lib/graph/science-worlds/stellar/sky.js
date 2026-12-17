import { shared } from './shaders.js';

const sky = shared + /* wgsl */ `
fn space(d:vec3f)->vec3f{
  return vec3f(.00025,.00042,.0014)+stars(d,112.)*.7+stars(d,229.)*.26;
}
fn sphere(o:vec3f,d:vec3f,r:f32)->vec2f{
  let h=dot(o,d);let q=h*h-dot(o,o)+r*r;
  if(q<0.){return vec2f(1e5,-1.);}
  return -h+vec2f(-1.,1.)*sqrt(q);
}
fn display(c:vec3f)->vec4f{return vec4f(develop(max(c,vec3f(0.))*frame.up.w),1.);}
`;

export const rings = sky + /* wgsl */ `
fn opacity(r:f32)->f32{
  let u=(r-frame.b.x)/(frame.b.y-frame.b.x);
  let gap=smoothstep(.016,.022,abs(u-.69))*smoothstep(.002,.004,abs(u-.92));
  let fine=grain3(vec3f(276.*u,3.,7.));
  return frame.look.w*gap*smoothstep(0.,.04,u)*(1.-smoothstep(.985,1.,u))*
    (.31+.62*smoothstep(.25,.28,u)-.27*smoothstep(.67,.71,u))*(.63+.33*fine+.04*cos(1220.*u));
}
@fragment fn main(@builtin(position) pixel:vec4f)->@location(0) vec4f{
  let d=direction(vec2f(pixel.x,frame.size.y-pixel.y));let o=frame.cam.xyz;
  let sun=normalize(frame.a.xyz);let k=vec3f(1.,1./frame.a.w,1.);
  let t=sphere(o*k,normalize(d*k),1.).x/length(d*k);
  var c=space(d);
  if(t>0. && t<100.){
    let p=o+d*t;let n=normalize(p*k*k);let f=dot(n,sun);
    let y=p.y+.018*grain3(p*8.)+.003*grain3(p*57.);
    let bands=.52+.19*sin(y*43.)+.13*cos(89.*y)+.08*sin(205.*y)+.06*sin(401.*y);
    let base=mix(vec3f(.49,.28,.12),vec3f(1.28,1.11,.79),bands);
    let shadow=opacity(length((p-sun*p.y/sun.y).xz))*select(0.,1.,p.y*sun.y<0.);
    let rim=pow(max(0.,1.+dot(n,d)),3.);
    c=base*(.019+1.82*max(0.,f)*(1.-shadow))+
      vec3f(.8,.67,.4)*rim*(.11+max(0.,f)+frame.b.z*.52);
  }
  if(abs(d.y)>.00001){
    let tr=-o.y/d.y;let p=o+d*tr;let r=length(p.xz);
    if(tr>0. && tr<t && r>frame.b.x && r<frame.b.y){
      let tau=opacity(r);
      let shadow=select(1.,.065,sphere(p*k,normalize(sun*k),1.).x<100.);
      let dust=mix(vec3f(.87,.71,.5),vec3f(1.2,1.17,1.07),.5+.5*sin(42.*r));
      let glow=1.+frame.b.z*2.8*pow(max(0.,dot(d,sun)),10.);
      c=mix(c,dust*shadow*glow*(.28+tau),tau);
    }
  }
  return display(c);
}`;

export const pulsar = sky + /* wgsl */ `
@fragment fn main(@builtin(position) pixel:vec4f)->@location(0) vec4f{
  let d=direction(vec2f(pixel.x,frame.size.y-pixel.y));let o=frame.cam.xyz;
  let angle=frame.right.w*frame.a.y;let chi=frame.a.x;
  let axis=vec3f(sin(chi)*cos(angle),cos(chi),sin(chi)*sin(angle));
  let pulse=pow(frame.a.z,6.)*frame.look.w; // Same alignment as the phase plot.
  let q=o-dot(o,d)*d;let impact=length(q);
  var c=space(d);let ds=frame.size.z/36.;
  for(var i=0;i<72;i++){
    let p=q+d*(f32(i)-35.5)*ds;let r=length(p);
    let z=dot(p,axis);let w=length(p-axis*z);
    let beam=exp(-sq(w/(.052+.095*r)))*exp(-.22*r)*(1.-smoothstep(4.,9.,r));
    let wave=.75+.25*cos(r*4.-frame.right.w*9.);
    let f=grain3(p*.94+frame.right.w*.04)*.7+.3*grain3(p*4.);
    let haze=exp(-.46*r)*pow(f,4.)*.25;
    let belt=exp(-sq(p.y/.21)-sq((length(p.xz)-1.65)/.48))*(.2+f);
    c+=ds*(vec3f(.05,.55,1.8)*beam*wave*frame.look.w*4.+
      vec3f(.53,.14,1.)*haze+vec3f(.47,.16,.61)*belt);
  }
  c+=vec3f(.39,.81,1.7)*(18.*exp(-sq(impact/.2))+.11/(.027+impact*impact))*(1.+pulse*7.);
  return display(c);
}`;

export const air = sky + /* wgsl */ `
// The same optical coefficients and scale heights as atmosphere-view.
const beta=vec3f(1.55,3.64,6.27);
fn rho(p:vec3f)->vec2f{return exp(-max(0.,length(p)-frame.size.z)/vec2f(.08,.02));}
fn depth(v:vec2f)->vec3f{return beta*v.x+5.5*v.y;}
fn sunlight(p:vec3f,s:vec3f)->vec3f{
  if(sphere(p,s,frame.size.z).x>0. && sphere(p,s,frame.size.z).x<100.){return vec3f(0.);}
  let ds=sphere(p,s,frame.size.w).y/8.;
  var od=vec2f(0.);
  for(var i=0;i<8;i++){od+=rho(p+s*(f32(i)+.5)*ds)*ds;}
  return exp(-depth(od));
}
@fragment fn main(@builtin(position) pixel:vec4f)->@location(0) vec4f{
  let d=direction(vec2f(pixel.x,frame.size.y-pixel.y));let o=frame.cam.xyz;
  let sun=normalize(frame.a.xyz);let ground=sphere(o,d,frame.size.z).x;
  let shell=sphere(o,d,frame.size.w);var c=space(d);
  let mu=dot(d,sun);let pr=.059683*(1.+mu*mu);
  let pm=2.*pr*(1.-.5776)/(2.5776*pow(1.5776-1.52*mu,1.5));
  if(ground<100.){
    let p=o+ground*d;let n=normalize(p);let light=max(0.,dot(n,sun));
    let land=grain3(n*5.)*.6+grain3(n*13.)*.25+grain3(n*47.)*.15;
    let albedo=mix(vec3f(.009,.032,.071),vec3f(.093,.132,.051),smoothstep(.545,.565,land));
    c=.001+albedo*light*frame.a.w*.26*mix(vec3f(1.),sunlight(p+n*.0001,sun),frame.look.w);
  }
  if(shell.y>0. && frame.look.w>.5){
    let ds=(min(shell.y,ground)-shell.x)/40.;var sum=vec3f(0.);var od=vec2f(0.);
    for(var i=0;i<40;i++){
      let p=o+d*(shell.x+(f32(i)+.5)*ds);let dv=rho(p)*ds;
      sum+=exp(-depth(od+.5*dv))*sunlight(p,sun)*(beta*dv.x*pr+5.*dv.y*pm);
      od+=dv;
    }
    c=c*exp(-depth(od))+sum*frame.a.w;
  }
  return display(c);
}`;

export const storm = sky + /* wgsl */ `
fn bend(t:f32,k:f32)->f32{
  let q=vec3f(t,k,frame.right.w*.2);
  return (grain3(q*5.)-.5)*2.+(grain3(q*19.)-.5)*.89+(grain3(q*68.)-.5)*.39;
}
// One vertex per invocation, shared by all camera rays.
@group(0) @binding(1) var<storage,read_write> points:array<vec4f>;
@group(0) @binding(2) var<storage,read> channels:array<vec4f>;
@compute @workgroup_size(64)
fn build(@builtin(global_invocation_id) id:vec3u){
  let i=id.x;let j=id.y;
  if(i>56u){return;}
  let time=frame.right.w;let across=frame.a.x>.5;
  let seed=floor((time+1.57)/3.14159);
  let phase=fract(time/3.14159+.5);
  let limit=smoothstep(.12,.49,phase);
  let k=f32(j);let start=select(0.,round((.08+.1*k)*56.)/56.,j>0u);
let len=select(1.,.18+.16*seed3(vec3f(k,19.,seed)),j>0u);
  let u=f32(i)/56.;let t=start+u*len;

  var p=select(vec3f(0.,14.*(1.-t),0.),vec3f(-12.+24.*t,12.-3.*sin(3.14*t),0.),across);
  let a=bend(t,seed+3.);let b=bend(t,seed+8.);
  p+=select(vec3f(a,0.,b),vec3f(0.,a,b),across);
  if(j>0u){
    let offset=u*select(-4.,4.,j%2u==0u)+.39*u*bend(u,k);
    p+=select(vec3f(offset,0.,u*sin(k)*4.),vec3f(0.,offset,u*cos(k)*4.),across);
      }

  points[j*57u+i]=vec4f(p,select(0.,1.,t<=limit));
}
@fragment fn main(@builtin(position) pixel:vec4f)->@location(0) vec4f{
  let d=direction(vec2f(pixel.x,frame.size.y-pixel.y));let o=frame.cam.xyz;
  let across=frame.a.x>.5;let time=frame.right.w;let pulse=pow(.5+.5*cos(time*2.),5.);
  let glow=vec3f(.39,.43,1.3);let violet=vec3f(.25,.16,.67);
  var c=vec3f(.002,.005,.014)+glow*.045*exp(-abs(d.y)*8.);
  var arc=vec3f(0.);
  for(var j=0;j<7;j++){
    if(j>0 && frame.look.w<.5){break;}
    var prev=vec3f(0.);
    var best=99.;
    for(var i=0;i<=56;i++){
      let point=channels[j*57+i];
      if(point.w<.5){break;}
      let p=point.xyz;
      let v=p-o;let q=v-d*dot(v,d);
      if(i>0 && dot(v,d)>0.){
        let e=q-prev;best=min(best,length(prev+e*clamp(-dot(prev,e)/max(1e-7,dot(e,e)),0.,1.)));
      }
      prev=q;
    }
    let power=select(1.,.18,j>0);
    arc+=power*(vec3f(.75,.87,1.)*14.*exp(-best*56.)+glow*1.3*exp(-best*7.)+violet*.35*exp(-best*1.9));
  }
  var trans=1.;var clouds=vec3f(0.);
  for(var i=0;i<52;i++){
    let p=o+d*(.5+f32(i))*.92;
    let n=grain3(p*.17+time*.024)*.59+grain3(p*.48)*.28+grain3(p*1.43)*.13;
    let cloud=smoothstep(10.,16.,p.y+n*6.)*smoothstep(.31,.76,n);
    let hot=exp(-length((p-vec3f(0.,13.,0.))*vec3f(select(.19,.083,across),.29,.23)));
    clouds+=trans*cloud*(vec3f(.007,.013,.035)*(.2+n)+glow*hot*pulse*(.1+n*n)*1.75);
    if(i==23){clouds+=sqrt(trans)*arc*pulse;}
    trans*=exp(-cloud*.61);
  }
  c=c*trans+clouds;
  if(d.y<0. && -o.y/d.y<length(o)-.05){
    let g=o-o.y/d.y*d;
    c=vec3f(.002,.003,.008)+glow*pulse*exp(-abs(g.x)*1.25-abs(g.z)*.25)*select(.42,.012,across)*grain3(g*vec3f(.9,1.,7.));
  }
  return display(c);
}`;
