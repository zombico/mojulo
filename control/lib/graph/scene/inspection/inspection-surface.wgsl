fn planarNoise(p:vec2f)->f32{
 let i=vec2u(vec2i(floor(p))); let f=smoothstep(vec2f(0),vec2f(1),fract(p));
 let k=i.x*1973u+i.y*9277u;
 return mix(mix(f01(hash(k)),f01(hash(k+1973u)),f.x),mix(f01(hash(k+9277u)),f01(hash(k+11250u)),f.x),f.y);
}
// Supply the existing world-space dpdx/dpdy before divergent material branches.
// Width along each axis in metres per pixel, projected onto the chosen plane.
fn surfaceWidth(dx:vec3f,dy:vec3f,side:bool,top:bool)->vec2f {
  let span=abs(dx)+abs(dy);
  return select(vec2f(select(span.x,span.y,side),span.z),span.xy,top);
}
// Keep resolved detail. Fade subpixel noise to its mean, not to black.
fn surfaceDetail(value:f32, cells:vec2f)->f32 {
  return mix(value,.5,smoothstep(.38,1.65,max(cells.x,cells.y)));
}
// Exact box coverage, including a pixel spanning several repeats.
fn surfaceIntegral(x:f32,duty:f32)->f32 {
  return floor(x)*duty+min(fract(x),duty);
}
fn surfaceRepeat(x:f32,duty:f32,span:f32)->f32 {
  let w=max(.0001,span);
  return clamp((surfaceIntegral(x+w*.5,duty)-surfaceIntegral(x-w*.5,duty))/w,0.,1.);
}
fn surfaceBand(distanceFromCentre:f32,halfWidth:f32,span:f32)->f32 {
  let w=max(.00001,span);
  let start=max(-halfWidth,distanceFromCentre-w*.5);
  let end=min(halfWidth,distanceFromCentre+w*.5);
  return clamp((end-start)/w,0.,1.);
}

fn localVisibility(p:vec3f,n:vec3f,id:i32)->f32 {
  return localLight(p,n,u32(id),1.);
}
fn padDistance(xy:vec2f,area:vec4f)->f32 {
  if (area.z<=0. || area.w<=0.) {return 1e4;}
  return length(max(abs(xy-area.xy)-area.zw,vec2f(0.)));
}
