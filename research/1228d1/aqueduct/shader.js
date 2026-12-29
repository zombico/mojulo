const space=`
uniform vec3 eye,forward,right,up;
uniform vec2 lens;
uniform float time,reflecting;
uniform highp sampler2D noiseTex,waterTex;
uniform highp sampler2DShadow landscapeMap,spanMap;
const vec3 sun=vec3(-.7952,-.302,.526);
const vec3 warm=vec3(1.,.652,.316);
vec4 project(vec3 p){
 vec3 d=p-eye;float z=dot(d,forward);
 return vec4(dot(d,right)*lens.x,dot(d,up)*lens.y,1.001*z-.142,z);
}
vec4 sunlight(vec3 p){
 vec3 u=normalize(cross(sun,vec3(0.,0.,1.))),v=cross(u,sun);
 vec3 a=p-vec3(0.,0.,3.);
 return vec4(dot(a,u)/16.,dot(a,v)/16.,-dot(a,sun)/48.,1.);
}
float sat(float x){return clamp(x,0.,1.);}
float noise(vec2 p){return textureLod(noiseTex,p/256.,0.).r;}
float fbm(vec2 p){return .48*noise(p)+.28*noise(p*2.17)+.16*noise(p*4.39)+.08*noise(p*8.94);}
float shade(vec3 v){
 if(any(greaterThan(abs(v.xy-.5),vec2(.499))))return 1.;
 return min(texture(landscapeMap,v),texture(spanMap,v));
}
vec3 tone(vec3 x){
 x=max(vec3(0.),(x-.018)*1.14);
 return pow(clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.),vec3(.48));
}
vec3 skyColor(vec3 ray){
 float d=pow(max(0.,dot(ray,sun)),9.);
 float veil=fbm(ray.xy*3.1/max(.1,ray.z+.1));
 vec3 sky=mix(vec3(.96,.68,.36),vec3(.125,.365,.49),smoothstep(-.04,.45,ray.z));
 return sky+warm*(.13+1.24*d)+smoothstep(.52,.74,veil)*vec3(.51,.38,.27);
}
`
const geoIn=`layout(location=0)in vec3 pos;layout(location=1)in vec3 nor;layout(location=2)in vec3 tint;layout(location=3)in float type;`
const depthShader=shader(space+geoIn+`void main(){gl_Position=sunlight(pos);}`,`void main(){}`)
const vista=shader(`out vec2 uv;void main(){uv=vec2((gl_VertexID<<1)&2,gl_VertexID&2);gl_Position=vec4(2.*uv-1.,1.,1.);}`,space+`
in vec2 uv;out vec4 result;
uniform vec4 ripple;
void main(){
 vec3 d=normalize(forward+right*(2.*uv.x-1.)/lens.x+up*(2.*uv.y-1.)/lens.y);
 vec3 col=skyColor(d);
 if(reflecting<.5&&d.z<-.003){
  vec3 w=eye-eye.z*d/d.z;
  float dist=length(eye-w);
  float r=length(w.xy-ripple.xy);
  float u=max(0.,ripple.z);
  float wave=sin(19.*r-23.*u)*exp(-4.*abs(r-1.9*u))*ripple.w;
  float q=fbm(w.xy*vec2(2.6,9.)+time*.6),v=fbm(w.xy*vec2(2.,5.1)-time*.4);
  vec2 offset=vec2(q-.5,.65*v+.35*q-.5)*vec2(.061,.186);
  vec2 st=uv+offset*min(1.,16./dist)+wave*.018;
  vec3 refl=texture(waterTex,clamp(st,.001,.999)).rgb;
  vec3 L=sunlight(w).xyz*.5+.5;L.z-=.00055;
  float lit=shade(L),f=pow(1.-abs(d.z),4.);
  vec3 water=mix(vec3(.008,.04,.063),vec3(.009,.161,.167),q)*(.39+.84*lit);
  water+=refl*(.36+.63*f)*(.45+.59*v);
  water+=max(wave,0.)*vec3(.16,.26,.24)+warm*(.85*pow(sat((q+v)*.62),18.))*lit;
  col=mix(water,col,smoothstep(31.,115.,dist));
 }
 result=vec4(reflecting>.5?col:tone(col),1.);
}`)
const sceneShader=shader(space+geoIn+`
out vec3 w,n,c;
flat out int mat;
void main(){w=pos;n=nor;c=tint;mat=int(type+.5);gl_Position=project(pos);}
`,space+`
in vec3 w,n,c;flat in int mat;out vec4 result;
uniform int study;
void main(){
 if(w.z<0.)discard;
 vec3 V=normalize(eye-w),N=normalize(n);
 if(dot(V,N)<0.)N=-N;
 vec2 p=abs(N.z)>.63?w.xy:(abs(N.x)>.65?w.yz:w.xz);
 float d=length(eye-w),fine=noise(p*92.),grain=noise(p*24.),stain=fbm(p*2.8);
 float streak=fbm(p*vec2(11.,.49));
 float weather=1.-smoothstep(.09,1.13,w.z);
 float pat=.38+.45*stain+.23*grain+.12*fine+.26*streak;
 vec3 a=c*c*pat;
 if(mat==0||mat==5){
  float moss=smoothstep(.55,.84,stain+.27*weather+.17*streak-.08);
  a*=mix(vec3(1.),vec3(.29,.44,.24),moss);
  a*=.84+.16*smoothstep(.15,.31,fine);
 }else if(mat==6)a*=.6+.63*noise(p*vec2(79.,1.));
 if(mat==1)a*=mix(vec3(1.),vec3(.18,.65,.47),smoothstep(.57,.71,stain));
 float ndl=dot(N,sun);
 vec3 L=sunlight(w+N*.017).xyz*.5+.5;L.z-=.00028;
 vec3 o=vec3(.00046,.00046,0.);
 float light=.25*(shade(L+o)+shade(L-o)+shade(L+vec3(o.x,-o.y,0))+shade(L+vec3(-o.x,o.y,0)));
 vec3 skylight=vec3(.102,.192,.318)*(.76+.34*N.z);
 vec3 bounce=vec3(.065,.037,.014)*(.63-.51*N.z)+vec3(.0,.12,.13)*max(0.,-N.z);
 vec3 al=a*(skylight+bounce)*(.47+.53*smoothstep(.0,.41,w.z));
 vec3 H=normalize(V+sun);
 float spec=pow(sat(dot(N,H)),mat==1?47.:27.);
 al+=light*warm*(a*(1.79*max(0.,ndl)+.16)+(mat==1?1.44:.057+.28*weather)*spec);
 if(mat==1)al+=.18*c*skyColor(reflect(-V,N))+.26*c*pow(1.-sat(dot(V,N)),2.);
 if(mat==2)al+=light*vec3(.059,.099,.018);
 if(mat==4)al+=vec3(.011,.149,.199)*(.65+.6*noise(p*vec2(7.,18.)-time));
 if(mat==5)al+=vec3(.073,.032,.013);
 if(w.z<1.85)al+=vec3(.021,.089,.072)*smoothstep(.54,.76,fbm(w.xy*2.+w.z+time*.3))*(1.-w.z/1.85);
 float l=floor(gl_FragCoord.x)+floor(gl_FragCoord.y)*.793;
 float r=fract(52.982*fract(.06711056*l));
 float rays=0.;
 for(int i=0;i<8;i++){
  float t=(float(i)+r)/8.;
  vec3 q=mix(w,eye,t);
  if(q.z>0.)rays+=shade(sunlight(q).xyz*.5+.5);
 }
 vec3 fog=vec3(.275,.384,.53)+warm*(.09+.89*pow(max(0.,dot(-V,sun)),4.));
 al=mix(al,fog,1.-exp(-.00014*d*d-.00087*pow(max(0.,d-20.),2.)));
 al+=warm*rays*.000167*min(d,35.);
 if(study==1)al=mix(vec3(dot(al,vec3(.25,.66,.09))),al,.1);
 result=vec4(reflecting>.5?al:tone(al)+(r-.5)*.013,1.);
}`)
const clouds=shader(space+`
layout(location=0)in vec3 pos;layout(location=1)in vec4 param;
out vec2 q;out vec3 data;
void main(){
 int k=gl_VertexID%6;
 q=vec2(k==0||k==3||k==5?-1.:1.,k==0||k==1||k==3?-1.:1.);
 gl_Position=project(pos+param.x*(right*q.x+up*q.y));data=param.yzw;
}`,space+`
in vec2 q;in vec3 data;out vec4 result;
void main(){
 float a=max(0.,1.-dot(q,q));
 float f=fbm(q*3.65+data.z+time*.41);
 float k=data.y;
 result=vec4(k<.5?vec3(.87,.734,.531):k<1.5?vec3(.86,.96,.98):vec3(1.,.86,.45),a*a*data.x*(.08+f*1.2));
}`)
