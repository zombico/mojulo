struct Rock {
 p:vec3f, n:vec3f, face:vec3f, eye:vec3f, sun:vec3f,
 c:vec3f, soil:vec3f, tint:vec3f, grain:vec3f, faults:vec3f, chips:vec3f,
 radius:f32, foot:f32, shadow:f32, contactAO:f32, dist:f32, steep:f32
}
fn strataUV(p:vec3f)->vec2f{return p.xz+vec2f(.57,.83)*p.y;}
fn stoneField(p:vec3f,dx:vec2f,dy:vec2f,n:vec3f,face:vec3f,c:vec3f,soil:vec3f,tint:vec3f,radius:f32,foot:f32,shadow:f32,occlusion:f32)->vec3f{
 let uv=strataUV(p);
 let grain=textureSampleGrad(grit,repeatS,uv*.19,dx*.19,dy*.19).rgb;
 let faults=textureSampleGrad(fractures,repeatS,uv*.025,dx*.025,dy*.025).rgb;
 let chips=textureSampleGrad(fractures,repeatS,uv*.123,dx*.123,dy*.123).rgb;
 let eye=s.eye.xyz-p;
 let query=Rock(p,n,face,normalize(eye),s.sun.xyz,c,soil,tint,grain,faults,chips,radius,foot,shadow,occlusion,length(eye),1.-abs(n.y));
 return max(bed(query),vec3f(0.));
}
