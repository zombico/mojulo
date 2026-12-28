// Survey native WebGPU materials. The projection entering this module uses
// Three's [-w,w] GL clip depth. Each rasterization maps it to [0,w] once.
struct Scene {
 vp:mat4x4f, right:vec4f, up:vec4f, eye:vec4f, sun:vec4f,
 key:vec4f, fill:vec4f, bounce:vec4f, flash:vec4f,
 lamp:vec4f, axis:vec4f, fixtures:array<vec4f,5>, enabled:vec4f,
 feet:array<vec4f,6>, roots:array<vec4f,3>, brace:vec4f, spare:vec4f, spare2:vec4f,
 wide:mat4x4f, nearMap:mat4x4f, shadows:array<mat4x4f,3>,
 exterior:vec4f, cab:vec4f
}
struct Body { model:mat4x4f, colour:vec4f, props:vec4f, base:vec4f, state:vec4f }
@group(0) @binding(0) var<uniform> s:Scene;
@group(0) @binding(1) var<storage,read> bodies:array<Body>;
@group(1) @binding(0) var repeatS:sampler;
@group(1) @binding(1) var edgeS:sampler;
@group(1) @binding(2) var compareS:sampler_comparison;
@group(1) @binding(3) var ore:texture_2d<f32>;
@group(1) @binding(4) var geology:texture_2d<f32>;
@group(1) @binding(5) var grit:texture_2d<f32>;
@group(1) @binding(6) var fractures:texture_2d<f32>;
@group(1) @binding(7) var mars:texture_2d<f32>;
@group(1) @binding(8) var land:texture_2d<f32>;
@group(1) @binding(9) var marks:texture_2d<f32>;
@group(1) @binding(10) var ridges:texture_depth_2d;
@group(1) @binding(11) var chassis:texture_depth_2d;
@group(2) @binding(0) var badge:texture_2d<f32>;
const planetDir=vec3f(-.27892,.40357,-.87163);
struct Vertex {
 @location(0) p:vec3f, @location(1) n:vec3f, @location(2) c:vec3f,
 @location(3) metal:f32, @location(4) stamp:vec3f, @location(5) uv:vec2f,
 @location(6) star:f32
}
struct Surface {
 @builtin(position) screen:vec4f, @location(0) p:vec3f, @location(1) n:vec3f,
 @location(2) rest:vec3f, @location(3) tint:vec4f, @location(4) stamp:vec3f,
 @location(5) uv:vec2f, @location(6) @interpolate(flat) id:u32
}
fn clip(p:vec3f)->vec4f{
 let h=s.vp*vec4f(p,1);
 return vec4f(h.xy,(h.z+h.w)*.5,h.w);
}
@vertex fn depthOnly(@location(0) p:vec3f,@builtin(instance_index) i:u32)->@builtin(position) vec4f{
 return clip((bodies[i].model*vec4f(p,1)).xyz);
}
@vertex fn frame(v:Vertex,@builtin(instance_index) i:u32)->Surface{
 let obj=bodies[i]; let model=obj.model;
 var p=(model*vec4f(v.p,1)).xyz;
 let n=(model*vec4f(v.n,0)).xyz;
 if(obj.props.x==1.){p=v.p+s.eye.xyz;}
 if(obj.props.x==2.||obj.props.x==3.){
   p=model[3].xyz+s.right.xyz*v.p.x*length(model[0].xyz)+s.up.xyz*v.p.y*length(model[1].xyz);
 }
 return Surface(clip(p),p,n,v.p,vec4f(v.c,v.metal+v.star),v.stamp,v.uv,i);
}
fn wideShadow(p:vec3f,n:vec3f)->f32 {
 if(s.sun.w<.5){return 1.;}
 var vp=s.nearMap; var bias=.49;
 if(any(abs((vp*vec4f(p,1)).xy)>vec2f(.99))){vp=s.wide;bias=1.94;}
 let q=p+bias*(n*(1.34-.92*saturate(dot(n,s.sun.xyz)))+.64*s.sun.xyz);
 let v=(vp*vec4f(q,1)).xyz;
 if(any(abs(v.xy)>vec2f(.997))){return 1.;}
 let xy=v.xy*vec2f(.5,-.5)+.5;
 let uv=vec2f(select(xy.x*2.,2.+xy.x,bias<1.)/3.,xy.y);
 let z=v.z*.5+.5;
 let d=vec2f(.57)/vec2f(textureDimensions(ridges));
 return .25*(textureSampleCompareLevel(ridges,compareS,uv+d,z)
   +textureSampleCompareLevel(ridges,compareS,uv-d,z)
   +textureSampleCompareLevel(ridges,compareS,uv+vec2f(d.x,-d.y),z)
   +textureSampleCompareLevel(ridges,compareS,uv+vec2f(-d.x,d.y),z));
}
fn rigLight(p:vec3f,n:vec3f,i:u32,pen:f32)->f32{
 if(s.enabled[i]<=0.){return 1.;}
 let q=(s.shadows[i]*vec4f(p+n*.024,1)).xyz;
 if(any(abs(q.xy)>vec2f(.982))||abs(q.z)>1.){return 1.;}
 let uv=vec2f((q.x*.5+.5+f32(i))/3.,.5-.5*q.y);
 let z=.5*q.z+.49933;
 let r=vec2f(pen/1536.,pen/512.);
 return mix(1.,.25*(textureSampleCompareLevel(chassis,compareS,uv+r*vec2f(.22,.8),z)
  +textureSampleCompareLevel(chassis,compareS,uv+r*vec2f(.86,-.24),z)
  +textureSampleCompareLevel(chassis,compareS,uv-r*vec2f(.22,.8),z)
  +textureSampleCompareLevel(chassis,compareS,uv-r*vec2f(.86,-.24),z)),s.enabled[i]);
}
fn mineral(c:vec3f)->vec3f{
 let grey=dot(c,vec3f(.3,.59,.11));
 return mix(vec3f(grey),c,select(.40,.72,s.sun.w==2.));
}
fn bounced(n:vec3f,c:vec3f)->vec3f{
 let sky=mix(s.bounce.rgb*(.77+.52*c),s.fill.rgb,smoothstep(-.87,.98,n.y));
 return sky+vec3f(.52,.19,.074)*pow(saturate(dot(n,planetDir)),1.45)*select(.25,1.,s.sun.w>2.5);
}
fn lamps(p:vec3f,n:vec3f,workSpill:f32)->vec3f{
 if(s.fill.w<=0.||abs(p.x)>168.||abs(p.z)>320.){return vec3f(0);}
 var total=vec3f(0);
 for(var i=0u;i<5u;i++){
  let a=s.fixtures[i].xyz-p;
  if(i<3u){
   let d=dot(a,a);
   let light=select(vec3f(.29,.748,1.),vec3f(1.,.59,.26),i==2u);
   total+=light*180./(d+92.)*(1.-smoothstep(400.,2600.,d))*(.16+.84*saturate(dot(n,normalize(a))));
  }else{
   let r=length(a.xz);let fall=max(0.,r-9.);
   total+=vec3f(.82,.392,.114)*45./(92.+fall*fall+a.y*a.y)*(1.-smoothstep(11.,36.,r));
  }
 }
 let delta=p-s.lamp.xyz;
 if(s.lamp.w>.5&&length(delta.xz)<81.){
  let along=vec2f(dot(delta.xz,s.axis.xy),dot(delta.xz,vec2f(-s.axis.y,s.axis.x)));
  let cone=1.-smoothstep(.19,.49,abs(along.y)/(max(along.x,0.)+3.));
  let pool=cone*smoothstep(1.3,8.,along.x)*(1.-smoothstep(30.,73.,along.x))*(1.-smoothstep(2.,8.,abs(delta.y+.193*along.x)));
  total+=vec3f(.68,.83,1.)*pool*(.39+.71*saturate(dot(n,-normalize(delta+vec3f(0,.001,0)))))*workSpill;
  let vent=along+vec2f(2,0);
  total+=vec3f(.08,.49,1.)*s.axis.z*exp(-dot(vent,vent)*.047)*workSpill;
 }
 return total*s.fill.w;
}
fn air(c:vec3f,p:vec3f)->vec4f{
 let v=p-s.eye.xyz;let d=length(v);
 let r=s.flash.xyz-p;
 let fire=vec3f(1.,.54,.21)*s.flash.w/(1.+dot(r,r)*.008);
 let sun=pow(saturate(dot(normalize(v),s.sun.xyz)),6.);
 if(s.sun.w<.5){return vec4f(mix(c+fire,mix(vec3f(.29,.35,.45),vec3f(.94,.59,.35),sun),min(.78,1.-exp(-d*.00102*s.bounce.w))),1);}
 let rim=sun*select(.37,1.,s.sun.w==2.);
 let amount=(.28+.32*rim)*smoothstep(20.,650.,d)*s.bounce.w;
 return vec4f(max(mix(c*s.key.w,mix(s.fill.rgb*.44,s.key.rgb*.61,rim),amount)+fire,vec3f(0)),1);
}
@fragment fn sky(v:Surface)->@location(0) vec4f {
 let d=normalize(v.rest); let P=planetDir;
 let t=normalize(cross(P,vec3f(0,1,0)));let b=cross(t,P);
 let q=vec2f(dot(t,d),dot(b,d))/.322;
 let r=length(q);let z=sqrt(max(0.,1.-r*r));
 let uv=vec2f(.57+atan2(q.x,z+.000001)/6.28318,.48-asin(clamp(q.y*.96+q.x*.20,-1.,1.))/3.14159);
 let rock=textureSampleLevel(mars,repeatS,uv,0.).rgb;
 let dust=textureSampleLevel(mars,repeatS,uv*vec2f(.48,1.23)+vec2f(.26,-.13),0.).r;
 let l=saturate(dot(d,s.sun.xyz));
 var rgb=mix(vec3f(.005,.009,.023),vec3f(.026,.041,.088),select(0.,1.,s.sun.w>2.5));
 rgb+=vec3f(.037,.049,.092)*pow(saturate(1.-abs(d.y*.89+.074)),11.)*s.bounce.w;
 if(s.sun.w<.5){rgb+=vec3f(.26,.21,.19)*s.bounce.w*exp(-5.4*abs(d.y+.11));}
 let radial=distance(d,s.sun.xyz);
 rgb+=s.key.rgb*(.055*pow(l,9.)+.34*pow(l,94.)+1.21*pow(l,1960.)+5.*(1.-smoothstep(.0069,.0083,radial)));
 if(dot(P,d)>0.){
  let n=q.x*t+q.y*b-z*P;
  let light=dot(n,s.sun.xyz);
  let corona=mix(vec3f(.057,.11,.24),vec3f(1.16,.446,.157),smoothstep(-.28,.52,light));
  let day=pow(max(0.,light),.62);
  let albedo=max((rock-.41)*1.31+.41+.111*(dust-.53),vec3f(.005));
  var colour=albedo*(vec3f(.03,.038,.093)+day*vec3f(1.18,.962,.8));
  colour+=vec3f(.012,.017,.037)+corona*pow(1.-z,2.42);
  rgb+=corona*exp(-max(0.,r-.998)*73.)*.51;
  rgb=mix(rgb,colour,1.-smoothstep(.9975,1.,r));
 }
 return vec4f(rgb,1.);
}
@fragment fn stars(v:Surface)->@location(0) vec4f{
 return vec4f(vec3f(.87,.93,1.),v.tint.w*1.35);
}

// Only the light from the sun is blocked. Pressure remains visible in shade.
fn contact(p:vec3f,n:vec3f,direct:vec3f)->vec3f{
 var gain=vec3f(1);
 for(var i=0u;i<3u;i++){
  if(s.enabled[i]<=0.){continue;}
  let root=s.roots[i];let d=(p.xz-root.xy)/root.z;
  if(dot(d,d)>484.){continue;}
  gain*=1.-.96*direct*(1.-rigLight(p,n,i,1.25));
  if(dot(d,d)>64.){continue;}
  gain*=1.-.45*root.w*exp(-.16*dot(d,d));
  for(var f=0u;f<2u;f++){
   let toe=s.feet[i*2u+f];let w=(p.xz-toe.xy)/root.z;
   let a=cos(toe.z);let b=sin(toe.z);
   let q=vec2f(a*w.x-b*w.y,-b*w.x-a*w.y);
   let r=length(max(vec2f(0),abs(q)-vec2f(.57,1.06)));
   gain*=1.-toe.w*(.71+.13*s.brace[i])*exp(-3.59*r);
   gain+=vec3f(.16,.092,.043)*toe.w*s.brace[i]*exp(-41.*(r-.41)*(r-.41));
  }
 }
 return gain;
}
@fragment fn terrain(v:Surface)->@location(0) vec4f {
 let p=v.p; let coord=p.xz/3072.+.5; let l=s.sun.xyz;
 let n=normalize(cross(dpdy(p),dpdx(p)));
 let dir=s.eye.xyz-p;let d=length(dir);
 let g=textureSample(grit,repeatS,p.xz*.045+p.y*.022).r-.5;
 let h=textureSample(grit,repeatS,p.xz*.162+p.y*.083).r-.5;
 let uv=coord+.5/3072.;
 let albedo=mineral(textureSample(ore,edgeS,uv).rgb);
 let slope=textureSample(geology,edgeS,uv).rgb;
 let ax=clamp((slope.rg-.502)*2.02,vec2f(-1),vec2f(1));
 let survey=normalize(vec3f(ax.x,sqrt(max(.0001,1.-dot(ax,ax))),ax.y));
 let grain=normalize(mix(n,survey,.83)+vec3f(g*.52,0,h*.58));
 let direct=max(0.,dot(l,grain))*wideShadow(p,n);
 let beam=s.key.rgb*direct*1.13;
 let total=bounced(grain,albedo)*(.73-.24*slope.b)*select(1.,.87,s.sun.w>2.5)+beam+lamps(p,grain,1.);
 var c=albedo*total*(1.-.59*slope.b)*(1.+.91*g+.48*h);
 var fraction=beam/max(total,vec3f(.001));
 let sparkle=pow(saturate(dot(grain,normalize(l+normalize(dir)))),32.);
 c+=s.key.rgb*direct*sparkle*max(0.,.23+h*.74);
 if(s.sun.w==0.){
  let ao=textureSample(marks,edgeS,p.xz*vec2f(.002441406,.001220703)+.5).r;
  c=textureSample(land,edgeS,coord).rgb*(.84+.19*saturate(dot(n,l))+g+.57*h)*mix(vec3f(.08,.13,.23),vec3f(1.),ao)*vec3f(1.03,.936,.847);
  fraction=vec3f(.73,.64,.53);
 }
 if(bodies[v.id].props.y>0.){
  let f=textureSampleLevel(fractures,repeatS,p.xz*.012+vec2f(.41,.62)*p.y*.017,0.).rgb;
  let r=textureSampleLevel(fractures,repeatS,p.xz*.037+p.y*.013,0.).rgb;
  c*=1.+smoothstep(1.35,5.2,s.axis.w/(.15+d))*(.135*(f.r-.5)+.15*(r.r-.5)-.33*f.g*(.64+g)-.16*r.g+.048*(f.b-.5));
 }
 let tex=textureSample(grit,repeatS,p.xz*.214+vec2f(.022,.098)*p.y).rgb;
 let sand=textureSample(fractures,repeatS,p.xz*.094+.016*p.y).rgb;
 c*=1.+(1.-smoothstep(24.,96.,d))*(.94*(tex.r-.5)+.48*(sand.r-.42)-.34*sand.g*smoothstep(.382,.61,g+.52));
 c*=contact(p,n,fraction)*(.11+.89*smoothstep(-915.,-390.,p.y));
 return air(c,p);
}
@fragment fn alloy(v:Surface)->@location(0) vec4f {
 let p=v.p;let n=normalize(v.n);let E=normalize(s.eye.xyz-p);let L=s.sun.xyz;
 let tint=v.tint.rgb;let kind=v.tint.w;
 let stone=bodies[v.id].props.z==1.;
 let reflected=reflect(-E,n);
 let lit=wideShadow(p,n);
 let base=select(tint,tint*mineral(textureSample(ore,edgeS,p.xz/3072.+.5).rgb),stone);
 let beam=s.key.rgb*lit*saturate(dot(n,L));
 let total=bounced(n,base)*select(.83,.66,stone)+beam+lamps(p,n,1.);
 var c=base*total;
 if(stone){c*=contact(p,n,beam/max(total,vec3f(.001)));}
 else{
  let metal=select(0.,1.,kind>.5&&kind<2.5);
  let glint=pow(saturate(dot(n,normalize(E+L))),34.);
  let fresnel=pow(1.-saturate(dot(E,n)),3.);
  let mirror=s.fill.rgb*(.59+.15*n.y)+s.bounce.rgb*saturate(-reflected.y);
  c+=s.key.rgb*lit*(glint*(.34+.86*metal)+.12*pow(saturate(dot(reflected,L)),8.));
  c+=mirror*(fresnel*(.26+.26*metal)+.17*metal);
  if(abs(kind-3.)<.45){c=1.6*base;}
 }
 if(bodies[v.id].props.w>0.&&fract(dot(floor(v.screen.xy),vec2f(.75487766,.56984029)))>.176){discard;}
 return air(c,p);
}
// Paint, oxide and small impact marks are sampled in local plate space.
@fragment fn armour(v:Surface)->@location(0) vec4f {
 let obj=bodies[v.id];let slot=u32(obj.props.z);
 let p=v.p;let E=normalize(s.eye.xyz-p);let L=s.sun.xyz;
 let M=v.tint.w;let C=v.tint.rgb;let A=v.rest;
 var n=normalize(v.n);var base=C;
 let bevel=step(5.5,M);let bare=step(.5,M)*(1.-step(2.5,M));
 let polish=1.-step(.42,abs(M-1.));let glass=1.-step(.35,abs(M-4.));
 let ao=clamp(v.uv.y,.3,1.);let anchor=obj.base.xyz;
 let soil=mineral(textureSampleLevel(ore,edgeS,anchor.xz/3072.+.5,0.).rgb)*(.46+.39*wideShadow(anchor+vec3f(0,2,0),vec3f(0,1,0)));
 let u=A.xy+A.z*vec2f(.51,1.04);
 var grain=.5;var stain=.5;var flake=0.;
 let a=textureSample(grit,repeatS,u*.55+vec2f(.42,.39)).rgb;
 let b=textureSample(fractures,repeatS,u*.095+vec2f(.03,.42)).rgb;
 let rough=textureSample(grit,repeatS,u*vec2f(.037,1.14)).r;
 let patina=textureSample(grit,repeatS,u*.119).r;
 let scratch=textureSample(grit,repeatS,u*vec2f(.077,.469)).r;
 let chips=A.xy*vec2f(.91,1.12)+A.z*vec2f(.43,.59);
 let grain2=textureSample(grit,repeatS,chips*.264).r;
 let pits=textureSample(grit,repeatS,chips*vec2f(1.31,.71)).r;
 if(obj.props.y>0.){
  grain=a.r;stain=patina;
  let seam=abs(fract(u.y*4.73+u.x*.25)-.5)*2.;
  let scuff=(1.-smoothstep(.20,.37,scratch))*(1.-smoothstep(.013,.031,seam));
  flake=saturate(smoothstep(.471,.558,grain*.51+stain*.29+b.g*.11+.14*bevel)+scuff);
  base*=clamp(.995+1.62*(grain-.5)+.32*(rough-.5)+.67*(stain-.5)+.146*(b.r-.49),.54,1.29);
  base=mix(base,vec3f(.486,.405,.314),flake*.76);
  n=normalize(n+.075*(b.rbg-vec3f(.43,.12,.41))+.09*(a-.5));
  if(slot==2u){
    let dents=(.51-grain2)*.72+(.51-pits)*.96+(.47-grain)*.48;
    base*=clamp(1.-dents*.92,.69,1.16);
    base=mix(base,vec3f(.089,.052,.044),smoothstep(.143,.251,dents+.034*bevel)*.74);
    base=mix(base,vec3f(.495,.437,.368),smoothstep(.167,.26,-dents)*.75);
  }
 }
 if(v.stamp.z>.5){
  if(textureSampleLevel(badge,edgeS,vec2f(v.stamp.x,1.-v.stamp.y),0.).a<.48){discard;}
  base*=.93;
 }
 let height=v.uv.x;
 let band=1.-smoothstep(.02,2.67,height+1.8*(stain-.51));
 let dust=clamp((.076+.072*max(n.y,0.)+.331*band+.16*(1.-ao)+obj.state.z*band)*(.43+grain*.96),0.,.82);
 let chrome=mix(.36,1.,polish)*bare*(1.-dust);
 base=mix(base,soil*.59+vec3f(.043,.03,.02),dust);
 let V=reflect(-E,n);let edge=pow(1.-saturate(dot(n,E)),3.6);
 let front=saturate(dot(L,n));let high=wideShadow(p,n);
 let sun=high*mix(.075,1.,rigLight(p,n,slot,.69));
 let dome=bounced(n,soil)+lamps(p,n,select(1.,0.,slot==0u));
 var specSky=mix(s.bounce.rgb*(.29+soil*.52),s.fill.rgb*.78,smoothstep(-.19,.32,V.y));
 specSky+=s.key.rgb*high*.6*pow(saturate(dot(V,L)),8.);
 specSky+=vec3f(.96,.374,.146)*pow(saturate(dot(V,planetDir)),17.);
 specSky+=vec3f(.15,.192,.23)*pow(saturate(1.-abs(V.y)),9.);
 var c=base*(dome*ao*.912+s.key.rgb*sun*front*(.73+.27*ao));
 c=mix(c,specSky*(.48+.3*grain)*ao,chrome*.63+glass*.46);
 let spec=pow(saturate(dot(n,normalize(L+E))),mix(28.,120.,chrome)*(.53+grain));
 c+=s.key.rgb*spec*sun*(.16+bevel*.35+.48*chrome+.47*flake)*(1.-dust);
 c+=specSky*(edge*(.33+.41*bare)+.051+bevel*.17)*ao;
 let rim=normalize(vec3f(-L.x,.42,-L.z));
 c+=s.fill.rgb*saturate(dot(n,rim))*ao*(.09+.24*edge);
 c+=s.bounce.rgb*saturate(dot(n,planetDir))*edge*.32;
 c+=vec3f(.073,.068,.056)*smoothstep(0.,1.,front)*sun;
 c+=vec3f(.035,.29,.53)*obj.state.w*exp(-.96*abs(height-5.36))*saturate(dot(n,normalize(p-anchor+vec3f(0,.1,0))));
 let warn=obj.state.x;
 if(abs(M-3.)<.35){c=C*1.57+vec3f(.13,.085,.04);}
 if(abs(M-7.)<.35){c=mix(vec3f(.15,.044,.01),vec3f(2.27,.38,.04),warn);}
 if(abs(M-8.)<.35){c=mix(C*1.47,vec3f(1.89,.039,.004),warn*.842);}
 if(abs(M-9.)<.35){c=mix(C*.76,vec3f(1.44,.46,2.31),obj.state.y);}
 if(abs(M-10.)<.35){c=C*(.81+.48*warn)+vec3f(.43,.05,.01);}
 return air(c,p);
}
@fragment fn cockpit(v:Surface)->@location(0) vec4f{
 let p=v.rest;let n=normalize(v.n);
 let e=normalize(-p);let l=s.cab.xyz;
 let uv=p.xy+p.z*vec2f(.538,.67);
 let g=textureSample(grit,repeatS,uv*1.73).r;
 let nick=smoothstep(.647,.81,textureSample(grit,repeatS,uv*vec2f(4.21,1.06)).r);
 let beam=wideShadow(s.exterior.xyz,vec3f(0,1,0));
 let face=beam*max(dot(n,l),0.);
 let rim=pow(saturate(1.-dot(n,e)),4.);
 let gap=saturate(1.8*abs(p.x)+p.y*1.2);
 let top=saturate(n.y*.5+.5);
 let light=face*(.42+.58*gap);
 let base=mix(v.tint.rgb*clamp(1.+(g-.5)*2.04,.53,1.52),vec3f(.356,.31,.26),nick*.52);
 var c=base*(s.fill.rgb*(.41+top*.87)+s.key.rgb*light);
 let spec=beam*pow(saturate(dot(n,normalize(l+e))),36.);
 c+=(spec*.57+rim*.086)*vec3f(1.,.821,.596);
 c+=(1.-step(.4,abs(v.tint.a-1.)))*(.06+.196*top)*vec3f(.67,.74,.88);
 c+=.035*top*vec3f(.512,.692,.989);
 c+=(vec3f(.18,.6,.963)*s.cab.w*(.03+.064*top)+s.exterior.w*(vec3f(.082,.358,.55)*top+vec3f(.014,.041,.115)))*saturate(-p.y*2.);
 return vec4f(select(c,v.tint.rgb*1.74,abs(v.tint.a-3.)<.4),1);
}
@fragment fn effects(v:Surface)->@location(0) vec4f{
 let obj=bodies[v.id];let fx=obj.props.x;
 var a=obj.colour.w;var c=obj.colour.rgb;
 let r=2.*length(v.uv-.5);
 if(fx==2.){a*=(exp(-r*r*74.)*.69+.31*exp(-r*3.7))*(1.-smoothstep(.74,1.,r));}
 if(fx==3.){a*=1.-smoothstep(.11,1.,r);}
 if(fx==4.){a*=1.-smoothstep(.04,1.,r);}
 if(fx==5.){
  let f=saturate(1.-v.uv.y);
  c=mix(vec3f(.69,1.,1.),vec3f(.059,.29,.96),smoothstep(.09,.76,v.uv.y))*1.85;
  a=(.45+.55*f)*(.76+.235*sin(v.uv.y*39.-s.eye.w*16.))*(1.-smoothstep(.24,1.,v.uv.y));
 }
 if(fx==6.){
  c=mix(vec3f(1.,.8,1.),vec3f(.43,.143,.937),smoothstep(0.,.37,v.uv.y));
  a=(.77+.23*sin(v.uv.y*27.-24.*s.eye.w))*.48*pow(saturate(1.-v.uv.y),2.61);
 }
 if(fx==7.){
  let q=v.stamp.xy;let gritValue=textureSampleLevel(grit,repeatS,v.p.xz*.338,0.).r-.51;
  let edge=max(abs(q.x)-.721+.089*gritValue,abs(q.y-.061)-1.195+.092*gritValue)+.037*max(0.,abs(q.y)*4.-3.1);
  let lip=(1.-smoothstep(.045,.15,abs(edge-.073)))*step(0.,edge);
  let ribs=abs(fract((q.y-.13*abs(q.x))/.267)-.5);
  let groove=(1.-smoothstep(.21,.35,ribs))*(.43+.57*smoothstep(.36,.54,abs(q.x)));
  let ink=(1.-smoothstep(-.075,.057,edge))*(.256+.43*groove);
  let fade=1.-smoothstep(5.,11.,s.eye.w-v.stamp.z);
  a=clamp((lip*.24+ink)*fade*(.812+.96*gritValue),0.,.75);
  c=mix(vec3f(.094,.052,.052),vec3f(.88,.548,.267),lip);
 }
 return vec4f(c,a);
}
