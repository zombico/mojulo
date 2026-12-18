struct Scene{t:f32,kind:f32,r:f32,wet:f32,at:vec2f,depth:f32,water:f32}
struct Point{p:vec4f,style:vec4f}
struct Out{@builtin(position) clip:vec4f,@location(0) p:vec3f,@location(1) n:vec3f,@location(2) uv:vec2f,@location(3) style:vec4f}
@group(0) @binding(0) var<uniform> u:Scene;
@group(0) @binding(1) var<storage,read> heights:array<vec4f>;
@group(0) @binding(2) var<storage,read> particles:array<Point>;
fn project(p:vec3f)->vec4f{
 return vec4f(p.x*.51,p.y*.52+p.z*.303-.025,.55+p.y*.09-p.z*.13,1.);
}
fn height(x:i32,y:i32)->f32{
 let v=heights[clamp(y,0,80)*81+clamp(x,0,80)];
 return v.x+v.y*u.water;
}
@vertex fn vertex(@builtin(vertex_index) i:u32)->Out{
 let x=i32(i%81u);let y=i32(i/81u);
 let p=vec3f(f32(x)*.05-2.,f32(y)*.05-2.,height(x,y));
 let n=vec3f(height(x-1,y)-height(x+1,y),height(x,y-1)-height(x,y+1),.1);
 var v:Out;v.clip=project(p);v.p=p;v.n=normalize(n);v.uv=heights[i].yz;return v;
}
fn hash(p:vec2f)->f32{
 var q=fract(p.xyx*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);
}
fn noise(p:vec2f)->f32{
 let i=floor(p);let f=fract(p);let w=f*f*(3.-2.*f);
 return mix(mix(hash(i),hash(i+vec2f(1.,0.)),w.x),mix(hash(i+vec2f(0.,1.)),hash(i+1.),w.x),w.y);
}
@fragment fn ground(v:Out)->@location(0) vec4f{
 let p=v.p.xy;let h=v.p.z;let n=normalize(v.n);
 let sun=normalize(vec3f(-.83,.33,.48));let eye=vec3f(0.,-.6,.8);
 let light=max(0.,dot(n,sun));
 let halfDir=normalize(sun+eye);
 let grain=noise(p*126.);let detail=noise(p*43.);let patches=noise(p*4.)*.52+noise(p*16.)*.26+.22*detail;
 let sand=u.kind==2.;let clay=u.kind==1.;
 let hit=clamp(v.uv.y+.16*(patches-.5),0.,1.);
 let dark=smoothstep(.0,.26,-h);
 let base=select(select(vec3f(.39,.22,.11),vec3f(.25,.073,.034),clay),vec3f(.88,.59,.27),sand);
 let grass=smoothstep(.35,.69,patches+.22*(grain-.5))*(1.-smoothstep(.0,.32,hit));
 var c=mix(base,vec3f(.12,.187,.047),select(grass,0.,sand||clay));
 c*=.36+.68*patches+.4*grain;
 let grit=smoothstep(.76,.92,noise(p*59.))*select(.16,.04,sand);
 c+=vec3f(grit);
 c*=1.-hit*.46;
 c*=(.32+light*1.43)*(.93-.52*dark);
 if(clay){c+=vec3f(.38,.26,.23)*pow(max(0.,dot(n,halfDir)),22.)*(.18+detail);}
 if(u.water>0. && v.uv.x>.001){
   let flow=noise(p*vec2f(6.,21.)+vec2f(.5,-.75)*u.t);
   let s=normalize(n+vec3f(.045*sin(p.y*17.+flow*4.),.032*sin(p.x*26.+u.t*2.),0.));
   let deep=smoothstep(.02,.44,v.uv.x);
   let aqua=mix(vec3f(.066,.34,.313),vec3f(.004,.064,.088),deep);
   let foam=smoothstep(.21,.63,length(n.xy))*(.24+.7*grain);
   let water=aqua*(.48+flow*.52+.44*light)+vec3f(.48,.73,.78)*(foam+.6*pow(max(0.,dot(halfDir,s)),19.)+.15*detail);
   c=mix(c,water,smoothstep(.002,.055,v.uv.x));
 }
 let dist=distance(p,u.at);
 let flash=exp(-u.t*10.)*u.r;
 c+=vec3f(3.,1.2,.22)*flash/(.25+dist*dist);
 c*=1.-.23*smoothstep(1.45,2.8,length(p));
 let tone=c/(1.+.4*c);
 return vec4f(pow(max(tone,vec3f(0.)),vec3f(.4545)),1.);
}
@vertex fn sprite(@builtin(vertex_index) id:u32,@builtin(instance_index) j:u32)->Out{
 let w=particles[j];let p=w.p.xyz;
 let q=array(vec2f(-1,-1),vec2f(1,-1),vec2f(-1,1),vec2f(-1,1),vec2f(1,-1),vec2f(1,1))[id];
 var v:Out;v.clip=project(p);v.clip.x+=q.x*w.p.w*.51;
 v.clip.y+=q.y*w.p.w*select(.51,.95,w.style.x==6.);
 v.uv=q;v.style=w.style;return v;
}
@fragment fn plume(v:Out)->@location(0) vec4f{
 let q=v.uv;let d=length(q);let kind=v.style.x;let seed=v.style.w;
 let f=noise(q*3.+seed+u.t)*.66+.34*noise(q*8.+seed-u.t);
 if(kind>3.5){
   if(d>.81+.22*f){discard;}
   let shine=clamp(.66-.32*q.x+.22*q.y,0.,1.);
   if(kind==6.){return vec4f(mix(vec3f(.25,.65,.69),vec3f(.98,1.,1.),shine),.86);}
   let dirt=select(select(vec3f(.36,.22,.13),vec3f(.36,.15,.075),u.kind==1.),vec3f(.87,.63,.32),u.kind==2.);
   return vec4f(dirt*(.51*shine+.51*f+.18),1.-smoothstep(.55,1.,d));
 }
 let k=max(0.,1.-d+.42*(f-.58));
 let opacity=smoothstep(.0,.78,k)*v.style.y;
 if(kind==1.){
   let heat=clamp(1.-v.style.z*.96-d*.38+.65*(f-.5),0.,1.);
   let fire=mix(vec3f(.31,.12,.067),vec3f(1.,.39,.04),smoothstep(.03,.42,heat));
   return vec4f(mix(fire,vec3f(1.,.97,.74),smoothstep(.4,.88,heat)),opacity);
 }
 let dust=select(select(vec3f(.56,.4,.29),vec3f(.78,.64,.46),u.kind==2.),vec3f(.64,.86,.87),u.kind==3.);
 return vec4f(mix(dust,vec3f(.22,.209,.192),select(.0,.64,kind==2.))*(.6+.76*f),opacity);
}
