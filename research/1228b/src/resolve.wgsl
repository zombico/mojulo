// Colour is authored in display space. Keep energy above 1.0 for glints,
// jets and signals, spread it on two scales and resolve before drawing HUD.
struct Tap {@builtin(position) position:vec4f, @location(0) uv:vec2f}
@vertex fn quad(@builtin(vertex_index) i:u32)->Tap{
 let uv=vec2f(f32(i&1u),f32(i>>1u))*2.;
 return Tap(vec4f(uv*vec2f(2,-2)+vec2f(-1,1),0,1),uv);
}
@group(0) @binding(0) var edge:sampler;
@group(0) @binding(1) var src:texture_2d<f32>;
@group(0) @binding(2) var sheen:texture_2d<f32>;
@group(0) @binding(3) var scatter:texture_2d<f32>;
fn tap(q:vec2f)->vec3f{return textureSampleLevel(src,edge,q,0.).rgb;}
@fragment fn mip(t:Tap)->@location(0) vec4f{return vec4f(tap(t.uv),1);}
@fragment fn bright(t:Tap)->@location(0) vec4f{
 let d=vec2f(1.)/vec2f(textureDimensions(src));let q=t.uv;
 let c=(tap(q+d)+tap(q-d)+tap(q+vec2f(d.x,-d.y))+tap(q+vec2f(-d.x,d.y)))*.25;
 let high=max(c.r,max(c.g,c.b));
 return vec4f(min(c,vec3f(4))*smoothstep(.61,1.21,high),1);
}
@fragment fn blur(t:Tap)->@location(0) vec4f{
 let d=vec2f(1.23)/vec2f(textureDimensions(src));let q=t.uv;
 var c=tap(q)*4.;
 c+=2.*(tap(q+vec2f(d.x,0))+tap(q-vec2f(d.x,0))+tap(q+vec2f(0,d.y))+tap(q-vec2f(0,d.y)));
 c+=tap(q+d)+tap(q-d)+tap(q+vec2f(d.x,-d.y))+tap(q+vec2f(-d.x,d.y));
 return vec4f(c*.0625,1);
}
fn y(c:vec3f)->f32{return dot(c,vec3f(.299,.587,.114));}
@fragment fn resolve(t:Tap)->@location(0) vec4f{
 let q=t.uv;let px=1./vec2f(textureDimensions(src));
 let a=tap(q-.5*px);let b=tap(q+px*vec2f(.5,-.5));
 let c=tap(q+px*vec2f(-.5,.5));let d=tap(q+.5*px);
 var rgb=tap(q);
 let lo=min(y(rgb),min(min(y(a),y(b)),min(y(c),y(d))));
 let hi=max(y(rgb),max(max(y(a),y(b)),max(y(c),y(d))));
 if(hi-lo>max(.045,.16*hi)){
  let dir=vec2f(y(c+d-a-b),y(a+c-b-d));
  let ds=clamp(dir/(min(abs(dir.x),abs(dir.y))+.04),vec2f(-4),vec2f(4))*px;
  let one=.5*(tap(q-ds*.17)+tap(q+ds*.17));
  let two=.5*one+.25*(tap(q-ds*.5)+tap(q+ds*.5));
  rgb=mix(rgb,select(two,one,y(two)<lo||y(two)>hi),.79);
 }
 let short=textureSampleLevel(sheen,edge,q,0.).rgb;
 let wide=textureSampleLevel(scatter,edge,q,0.).rgb;
 rgb+=short*.132+wide*.18;
 let radius=length((q-.5)*vec2f(1.3,1.));
 rgb=max((rgb-.22)*1.058+.215,vec3f(0))*(1.-.18*smoothstep(.44,.88,radius));
 let peak=max(rgb-vec3f(.732),vec3f(0));
 rgb=rgb-peak+peak/(1.+peak*3.55);
 let grain=fract(52.982*fract(dot(t.position.xy,vec2f(.06711,.005837))));
 return vec4f(saturate(rgb+(grain-.5)*.0035),1);
}
