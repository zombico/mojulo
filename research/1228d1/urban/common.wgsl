struct Surface { p:vec3f, n:vec3f, r:vec3f, eye:vec3f, strength:f32, kind:u32, phase:u32, sun:vec3f }
struct Camera { eye:vec3f, phase:u32, forward:vec3f,lens:f32,right:vec3f,aspect:f32,up:vec3f,clock:f32,sun:vec3f,blue:f32,amb:vec3f,dark:f32,hor:vec3f,exposure:f32,high:vec3f,mode:f32,glow:vec3f,aux:f32,light:vec3f,water:f32 }
@group(0) @binding(0) var<uniform> cam:Camera;
@group(0) @binding(1) var<storage,read> chart:array<u32>;
fn block(xy:vec2f)->vec4f{
 let t=vec2i(floor((xy+vec2f(2200,64))*.5));
 if (any(t<vec2i(0))||any(t>=vec2i(2688,1728))){return vec4f(0);}
 let a=chart[t.x+2688*t.y];return vec4f(f32(a&511u),f32((a>>9u)&63u),f32((a>>15u)&7u),f32(a>>18u));}
fn rand3(x:i32,y:i32,z:i32)->f32{
 var h=u32(x)*72961u+u32(y)*127457u+u32(z)*13919u;
 h=(h^(h>>16u))*0x7feb352du;h=(h^(h>>15u))*0x846ca68bu;return f32((h^(h>>16u))>>8u)/16777216.;}
fn val(p:vec2f)->f32{
 let q=vec2i(floor(p));let z=fract(p);let a=z*z*(3.-2.*z);
 return mix(mix(rand3(q.x,q.y,0),rand3(q.x+1,q.y,0),a.x),mix(rand3(q.x,q.y+1,0),rand3(q.x+1,q.y+1,0),a.x),a.y);}
fn sky(d:vec3f)->vec3f{
 let e=saturate(d.z);let sun=saturate(dot(d,cam.sun));let h=exp(-e*6.2);
 let a=cam.hor*.69+cam.glow*(.14+.86*pow(sun,6.));
 if(e<=0.){return a;}
 var c=mix(cam.high,cam.hor,h)+cam.glow*((.26+h*.9)*(.12+1.18*pow(sun,6.)+.72*pow(sun,47.)));
 let q=d.xy*vec2f(2.45,3.5)/(e+.11)+vec2f(11,28);
 let f=val(q)*.44+val(q*vec2f(2.4,2.8)+vec2f(13,0))*.29+val(q*vec2f(5.1,5.9))*.15+val(q*vec2f(12,11))*.075+val(q*vec2f(24,26))*.045;
 let amount=smoothstep(.43,.76,f)*smoothstep(.002,.12,e);
 c=mix(c,mix(cam.high*.94+cam.hor*.42+cam.glow*(.65+sun*.62),cam.high*.39+cam.hor*.26+cam.glow*.15,smoothstep(.45,.78,f)),amount);
 if(cam.phase==0u){let mu=dot(d-cam.sun,d-cam.sun);c+=vec3f(1,.63,.33)*(exp(-mu*68.)*3.4+exp(-mu*940.)*9.+(1.-smoothstep(.00002,.000056,mu))*125.)*(1.-amount*.96);}
 return mix(a,c,smoothstep(-.003,.097,e));}
fn mist(c:vec3f,distanceM:f32,d:vec3f,meanZ:f32)->vec3f{
 let f=exp(-distanceM*(.00036+.00014*cam.blue)*exp(-max(0.,meanZ)*.00205));
 return c*f+(cam.hor*.69+cam.glow*(.14+.86*pow(saturate(dot(cam.sun,d)),6.)))*(1.-f)*(.25+.74*(1.-f));}
fn film(rgb:vec3f)->vec3f{
 let v=max(vec3f(0),rgb*cam.exposure*.58);
 return pow(saturate(v*(2.51*v+.03)/(v*(2.43*v+.59)+.14)),vec3f(1./2.2));}
