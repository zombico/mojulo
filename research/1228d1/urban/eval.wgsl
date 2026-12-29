struct Hit {p:vec4f,n:vec4f,r:vec4f,coeff:vec4f,base:vec4f,truth:vec4f}
@group(0) @binding(2) var<storage,read> samples:array<Hit>;
@group(0) @binding(3) var<storage,read_write> results:array<u32>;
@compute @workgroup_size(64)
fn measure(@builtin(global_invocation_id) id:vec3u) {
 let i=id.x;
 if(i>=arrayLength(&samples)){return;}
 let a=samples[i];
 let s=Surface(a.p.xyz,a.n.xyz,a.r.xyz,cam.eye,a.p.w,u32(a.n.w),cam.phase,cam.sun);
 let en=incoming(s);
 let rgb=round(255.*film(a.base.xyz+a.coeff.xyz*en));
 let delta=abs(rgb-round(255.*a.truth.xyz));
 results[i]=u32(rgb.x)|(u32(rgb.y)<<8u)|(u32(rgb.z)<<16u)|(min(nb,15u)<<24u)|(min(ns,3u)<<28u)|(min(nm,3u)<<30u);}
