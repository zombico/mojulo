const flecks=shader(frame+`
layout(location=0)in vec3 a;layout(location=1)in vec3 b;
layout(location=2)in vec4 tint;layout(location=3)in float kind;
out vec2 q;out vec3 c;flat out int shape;out float width;
void main(){
 int k=gl_VertexID%6;
 vec2 st=vec2(k==0||k==3||k==5?0.:1.,k==0||k==1||k==3?-1.:1.);
 vec4 p=cam(a),d=cam(b);
 vec2 dir=(d.xy/d.w-p.xy/p.w)*res;
 dir=length(dir)>.001?normalize(dir):vec2(1.,0.);
 float l=length((d.xy/d.w-p.xy/p.w)*res)*.5;
 vec4 f=mix(p,d,st.x);
 float r=max(.78,tint.w*lens.x*res.x*.5/max(.1,f.w));
 f.xy+=(dir*(st.x*2.-1.)+vec2(-dir.y,dir.x)*st.y)*r*2.*f.w/res;
 gl_Position=f;
 q=vec2((st.x*2.-1.)*(l*.5/r+1.),st.y);width=l*.5/r;
 c=tint.xyz;shape=int(kind+.5);
 if(p.w<.1||d.w<.1||(mirror<0.&&a.z<0.))gl_Position=vec4(3.,3.,3.,1.);
}
`,`
in vec2 q;in vec3 c;in float width;flat in int shape;out vec4 result;
void main(){
 float r=length(vec2(max(0.,abs(q.x)-width),q.y));if(r>1.)discard;
 float amt=shape==1?pow(1.-r*r,3.):shape==2?exp(-r*r*7.):.46*exp(-r*r*4.)+.54*exp(-r*r*32.);
 result=vec4(c*amt,0.);
}
`)
