const quad=`out vec2 uv;void main(){uv=vec2((gl_VertexID<<1)&2,gl_VertexID&2);gl_Position=vec4(uv*2.-1.,0,1); }`
const frame=`
uniform vec3 eye,F,R,B;
uniform vec2 lens,res;
uniform float mirror,time,amp;
uniform vec3 hue;

vec4 cam(vec3 p){
 vec3 d=p-eye;
 float z=dot(d,F);return vec4(vec2(dot(d,R),dot(d,B))*lens,z*1.002-.16,z);
}
vec3 ray(vec2 uv){vec2 q=(2.*uv-1.)/lens;return F+q.x*R+q.y*B;}
float sat(float f){return clamp(f,0.,1.);}
float hash(vec2 p){return fract(52.982*fract(dot(p,vec2(.06711056,.00583715))));}
`
const surface=shader(frame+`
layout(location=0)in vec3 pos;layout(location=1)in vec3 N;layout(location=2)in vec3 col;layout(location=3)in float m;
layout(location=4)in vec2 weights;out vec2 coords;out vec3 w,n,c;flat out int kind;
void main(){coords=weights;w=pos;n=N;c=col;kind=int(m);gl_Position=cam(pos);}
`,frame+noiseLib+`
in vec2 coords;in vec3 w,n,c;flat in int kind;
layout(location=0)out vec4 diffuse;
layout(location=1)out vec4 norm;
uniform sampler2D grains;
void main(){
 if(mirror<0.&&w.z<-.0001)discard;
 vec3 a=normalize(n);
 if(dot(eye-w,a)<0.)a=-a;
 vec2 t=abs(a.z)>.64?w.xy:abs(a.y)>.65?w.xz:w.yz;
 float q=texture(grains,t*.012).r,f=texture(grains,t*.091).r,u=texture(grains,t*.45).r;
 float streak=texture(grains,t*vec2(.031,.003)).r;
 float stain=svFbm(w*.96);
 vec3 col=c*(.36+.58*stain+.25*q+.14*f+.1*u+.28*streak);
 if(kind==0){
 col=mix(col,col*vec3(.36,.52,.35),smoothstep(.58,.82,stain+max(.0,.33-w.z)));
 if(abs(a.z)<.28&&abs(w.x)>3.){
 float line=abs(fract(w.z*1.61+.012*q)-.5);
 col*=.46+.54*smoothstep(.0,.022+fwidth(line),line);
 }
 }
 if(kind==4)col=mix(col,col*vec3(.24,.42,.39),smoothstep(.57,.81,stain));
 if(kind==4||kind==0)a=normalize(a+(vec3(q,f,u)-.5)*(kind==4?.11:.25));
 diffuse=vec4(col,float(kind+1)/255.);
 norm=vec4(a*.5+.5,1);
}
`)
const relight=shader(quad,frame+noiseLib+`
in vec2 uv;out vec4 outColor;
uniform highp sampler2D paintTex,normalTex,zTex,poolTex,grains;
uniform vec3 fires[6];
uniform vec3 lamps[8],flux[8];
uniform float glow;
uniform highp int hidden;
vec3 core=vec3(0,0,2.58);
vec3 fog(vec3 p,vec3 v){
 float a=exp(-max(.0,p.z)*.22);
 return mix(vec3(.047,.094,.157),vec3(.081,.156,.184),a)*(.87+.3*v.z);
}
void main(){
 vec3 v=ray(uv),V=normalize(v);
 float depth=texture(zTex,uv).r,z=.08/(1.001-depth),dist=z*length(v);
 vec3 p=eye+v*z;
 vec4 al=texture(paintTex,uv);
 int kind=int(al.a*255.+.5)-1;
 vec3 N=normalize(texture(normalTex,uv).rgb*2.-1.);
 vec3 c=al.rgb*al.rgb;
 vec3 moon=normalize(vec3(-.51,.25,.76)),r=reflect(V,N);
 vec3 col=vec3(0.);
 vec3 D=core-p;float d2=dot(D,D),rad=length(p.xy);
 if(depth>=.99999){
  float q=svFbm(V*vec3(7.,7.,15.)+2.);
  float star=pow(hash(floor(V.xy*634.)),90.);
  col=mix(vec3(.029,.052,.118),vec3(.22,.34,.43),smoothstep(.38,.82,q))*max(.27,1.-V.z);
  col*=.45;col+=star*.25*smoothstep(.2,.6,V.z);
 }else{
 float ao=(.36+.64*smoothstep(.0,.68,p.z))*(.55+.45*smoothstep(.0,.32,abs(rad-1.59)));
 float nl=sat(dot(N,moon)),wet=kind==4?1.:.3;
 col=.43*c*(vec3(.125,.169,.237)*(.72+.44*N.z)+vec3(.28,.49,.76)*nl)*ao;
 col+=.53*vec3(.24,.38,.64)*pow(sat(dot(r,moon)),31.)*wet;
 col+=.24*vec3(.096,.144,.193)*pow(sat(1.+dot(V,N)),3.)*wet;
 for(int i=0;i<6;i++){
  vec3 a=fires[i]-p;float m=dot(a,a);vec3 l=normalize(a);
  float g=(.91+.06*sin(time*9.+float(i)))*.76;
  col+=vec3(1.,.253,.036)*g*(c*(.068+sat(dot(l,N)))+wet*.5*pow(sat(dot(r,l)),33.))*3.7/(.5+m);
 }
 if(kind==2)col=vec3(4.,1.36,.23)*.74;
 vec3 li=normalize(D);
 float spec=pow(sat(dot(normalize(li-V),N)),kind==4?87.:26.);
 vec3 spill=vec3(0.);
 float ripple=0.;
 for(int i=0;i<8;i++){
  vec3 a=lamps[i]-p;
  float length2=dot(a,a);
  vec3 l=a*inversesqrt(.0001+length2);
  float smoothness=kind==4?62.:23.;
  float highlight=pow(sat(dot(N,normalize(l-V))),smoothness);
  vec3 power=flux[i]/(.71+length2);
  spill+=power*(c*(.18+sat(dot(l,N)))+wet*highlight*1.32);
  ripple+=dot(power,vec3(.25,.65,.1))*.073;
 }
 col+=spill;
 if(kind==5){
  float fres=pow(1.-sat(dot(-V,N)),2.4);
  float facet=.14+1.22*sat(dot(N,normalize(vec3(-.23,-.42,.77))));
  col=al.rgb*facet+.45*c*glow+fres*al.rgb*.96+vec3(.91,.89,.79)*(.43*spec+.25*fres)+spill*.21;
 }
 if(kind==3){
  float f=pow(sat(1.+dot(V,N)),2.);
  col=vec3(.035,.107,.14)+vec3(.39,.65,.9)*f+(.1+pow(sat(dot(N,moon)),5.))*vec3(.16,.37,.47);
  col+=hue*amp*(.007+.084*f+.028*pow(sat(dot(N,moon)),8.));
 }
 if(kind==1){
  float a=texture(grains,p.xy*vec2(.026,.086)+time*.014).r,b=texture(grains,p.xy*vec2(.043,.31)-time*.024).r;
  float bump=(a*.63+b*.37-.5);
  float wave=.34*ripple*sin(5.*rad-7.*time+2.2*a);
  vec2 q=uv+vec2(.018*(a-.5),.035*bump+.015*wave)*min(1.,11./dist);
  vec3 ref=textureLod(poolTex,clamp(q,.001,.999),.81+1.5*abs(bump)).rgb;
  col=vec3(.004,.014,.023)*(.65+a)+ref*(.35+.55*pow(1.-abs(V.z),3.))*(.79+.37*b);
  col+=spill*.48+abs(wave)*.12*hue;
 }
 col=mix(col,.5*fog(p,V),1.-exp(-.0013*pow(dist,1.76)));
 }
 if(hidden==0&&amp>.001){
  for(int i=0;i<8;i++){
   vec3 a=lamps[i]-eye;
   float reach=clamp(dot(a,V),0.,dist);
   vec3 h=V*reach-a;
   col+=flux[i]*.011/(.29+dot(h,h));
  }
 }
 outColor=vec4(col,1.);
}
`)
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
const film=shader(quad,frame+`
in vec2 uv;uniform highp sampler2D src;uniform highp int mono;out vec4 result;
vec3 hot(vec2 u,float l){vec3 c=textureLod(src,u,l).rgb;return max(vec3(0),c-.51);}
void main(){
 vec2 tc=uv;
 vec3 color=textureLod(src,tc,0.).rgb;
 vec3 bloom=vec3(0.);
 for(int i=0;i<9;i++){
 float a=float(i)*2.4;
 vec2 q=vec2(cos(a),sin(a))/res;
 bloom+=.033*hot(tc+q*4.,2.)+.055*hot(tc+q*15.,4.)+.088*hot(tc+q*47.,5.7);
 }
 color+=bloom*.75;
 color*=.77-.96*dot(uv-.5,uv-.5);
 color=(color*(2.51*color+.03))/(color*(2.43*color+.59)+.14);
 if(mono==1)color=vec3(dot(color,vec3(.2126,.7152,.0722)));
 result=vec4(pow(clamp(color,0.,1.),vec3(.47))+(hash(gl_FragCoord.xy)-.5)*.013,1);
}
`)

// One oriented, faceted spindle per moving sample. All casts use the same mesh and shader.
const jewel=shader(frame+`
layout(location=0)in vec3 pos;layout(location=1)in vec3 axis;
layout(location=2)in vec3 pigment;layout(location=3)in vec3 dims;
out vec3 shade,n;out float height;
void main(){
 int j=gl_VertexID/3,k=gl_VertexID%3;
 float side=j<4?1.:-1.;
 vec3 w=normalize(axis);
 vec3 u=normalize(cross(w,abs(w.z)>.92?vec3(0.,1.,0.):vec3(0.,0.,1.))),v=cross(w,u);
 float a=1.570796327*float(j%4)+dims.z;
 vec3 b=dims.x*(cos(a)*u+sin(a)*v*.64);
 vec3 c=dims.x*(-sin(a)*u+cos(a)*v*.64);
 vec3 end=dims.y*w*side;
 n=normalize(cross(c-b,end-b))*side;
 vec3 p=pos+(k==0?b:k==1?c:end);
 shade=pigment*(k==2?1.24:.79);
 height=p.z;
 gl_Position=cam(p);
}`,frame+`
in vec3 shade,n;in float height;
layout(location=0)out vec4 diffuse;layout(location=1)out vec4 norm;
void main(){
 if(mirror<0.&&height<0.)discard;
 diffuse=vec4(shade,6./255.);
 norm=vec4(n*.5+.5,1.);
}`)
