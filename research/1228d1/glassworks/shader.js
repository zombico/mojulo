const quad=`out vec2 uv;void main(){uv=vec2((gl_VertexID<<1)&2,gl_VertexID&2);gl_Position=vec4(uv*2.-1.,0.,1.);}`
const frame=`
uniform vec3 eye,F,R,B;
uniform vec2 lens,res;
uniform float time,mirror;
const vec3 core=vec3(0.,0.,2.52);
vec4 cam(vec3 p){
 vec3 d=p-eye;float z=dot(d,F);
 return vec4(vec2(dot(d,R),dot(d,B))*lens,z*1.002-.16,z);
}
vec3 ray(vec2 u){vec2 q=(2.*u-1.)/lens;return F+q.x*R+q.y*B;}
float sat(float f){return clamp(f,0.,1.);}
float hash(vec2 p){return fract(52.982*fract(dot(p,vec2(.06711056,.00583715))));}
`
const vertex=`layout(location=0)in vec3 pos;layout(location=1)in vec3 N;layout(location=2)in vec3 col;layout(location=3)in float m;`
const depth=shader(frame+vertex+`out vec3 w;void main(){w=pos;gl_Position=cam(pos);}`,frame+`
in vec3 w;void main(){gl_FragDepth=length(w-core)/28.;}`)
const surface=shader(frame+vertex+`
out vec3 w,n,c;flat out int kind;
void main(){w=pos;n=N;c=col;kind=int(m+.5);gl_Position=cam(pos);}
`,frame+`
in vec3 w,n,c;flat in int kind;
layout(location=0)out vec4 albedo;
layout(location=1)out vec4 normal;
uniform highp sampler2D grains;
void main(){
 if(mirror<0.&&w.z<.044)discard;
 vec3 a=normalize(n);
 if(dot(eye-w,a)<0.)a=-a;
 vec2 t=abs(a.z)>.67?w.xy:abs(a.y)>.6?w.xz:w.yz;
 float u=texture(grains,t*.0043).r,v=texture(grains,t*.021).r,h=texture(grains,t*.104).r;
 float streak=texture(grains,t*vec2(.046,.003)).r;
 vec3 b=c*(.43+.25*u+.28*v+.18*h+.19*streak);
 if(kind==0){
  b*=mix(vec3(1.),vec3(.36,.53,.41),smoothstep(.62,.95,.73*u+.36*streak+.38*max(0.,1.-w.z)));
  b*=.75+.25*smoothstep(.1,.27,h);
 }
 if(kind==2||kind==4)b*=mix(vec3(1.),vec3(.19,.65,.54),smoothstep(.59,.79,.62*u+.48*v));
 if(kind==6)b*=.42+.74*texture(grains,t*vec2(.18,.007)).r;
 if(kind==5||kind>=7)b=c;
 albedo=vec4(b,float(kind+1)/255.);
 normal=vec4(a*.5+.5,1.);
}
`)
const lightShader=shader(quad,frame+`
in vec2 uv;out vec4 frag;
uniform highp sampler2D baseTex,normalTex,zTex,poolTex,grains,backSurface,backNormal,backDepth;
uniform highp sampler3D gas;
uniform highp samplerCube fixedMap,looseMap;
uniform float pulse,radius,wind,cooling,echo;
uniform vec3 relay;
uniform int steps,bodyOn,smokeOn,looseOn,pass,viewStyle;
const vec3 warm=vec3(1.,.337,.069);
uniform highp sampler3D fog;
uniform int illumination,gates;
vec2 sampleAir(vec3 p){
 return texture(fog,p/vec3(10.8,7.2,9.6)+vec3(.5,.5,0.)).rg;
}
float paneMask(vec2 p){
 vec2 d=abs(p);
 float shape=(1.-smoothstep(1.16,1.27,d.x))*(1.-smoothstep(1.31,1.46,d.y));
 vec2 bar=abs(fract(p/vec2(.59,.458)+.5)-.5);
 return shape*(.2+.8*smoothstep(.024,.122,min(bar.x,bar.y)));
}
float throughAir(vec3 p){
 return illumination==1?sampleAir(p).g:1.;
}
float field(vec3 p){
 vec4 t=texture(gas,p*.047);
 return dot(t,vec4(.52,.27,.142,.068));
}
float vis(vec3 p,vec3 n){
 vec3 g=p-core+.04*n;
 float st=texture(fixedMap,g).r;
 if(looseOn==1)st=min(st,texture(looseMap,g).r);
 float d=length(g);
 return smoothstep(-.14,.025,st*28.-d+.038);
}
vec3 light(vec3 p,vec3 v,vec3 n,vec3 c,int k){
 float h=length(eye-p);
 vec3 d=core-p;float d2=dot(d,d);
 vec3 l=normalize(d),r=reflect(v,n);
 float ring=length(p.xy);
 float metal=k==2||k==4?1.:.0;
 float wet=max(metal,.57*(1.-smoothstep(.2,1.57,p.z)));
 vec3 sky=vec3(.052,.107,.178)*(.45+.45*max(n.z,.0)+.33*abs(n.x));
 vec3 key=normalize(vec3(-.54,.38,.87));
 float ao=.56+.44*smoothstep(0.,.59,p.z);
 vec3 base=c*ao*(sky+vec3(.075,.116,.17)*sat(dot(n,key)));
 float glint=pow(sat(dot(r,key)),22.);
 base+=vec3(.21,.44,.57)*glint*(.25+wet);
 base+=wet*(.27*vec3(.063,.231,.34)*sat(r.z)+.41*pow(sat(1.+dot(v,n)),4.)*vec3(.33,.46,.57));
 vec3 lobes=vec3(0.);
 for(int i=0;i<4;i++){
  vec3 q=vec3((i%2==0?-1.:1.)*3.47,i<2?-2.5:2.5,3.63)-p;
  vec3 a=normalize(q);float z=.35+dot(q,q);
  lobes+=vec3(.53,.171,.036)*(c*(.14+sat(dot(n,a)))+.76*pow(sat(dot(r,a)),33.)*wet)*2.9/z;
 }
 if(k==7)base=c*vec3(.28,.51,.64)*(.55+.51*abs(sin(p.z*1.6)));
 if(k==8)base=c*vec3(1.36,.72,.39);
 if(k==3)base=vec3(4.,1.46,.23);
 if(k==5){
  float f=pow(sat(1.+dot(v,n)),2.);
  base=vec3(.015,.071,.113)+c*(.053+.29*f+.27*glint);
  base+=vec3(.25,.79,1.)*(.41*sat(dot(n,key))+.46*pow(abs(dot(r,vec3(.0,1.,0.))),13.));
  if(time<.05)base+=vec3(.017,.64,1.81)*(.4+.65*sat(dot(n,key)));
 }
 float facing=sat(dot(l,n));
 float visible=pulse>0.?vis(p,n):0.;
 float refl=pow(sat(dot(r,l)),k==5?27.:20.);
 vec3 spread=warm*.43*pulse*(.088+.912*visible)/(.87+d2);
 vec3 spill=spread*(c*(.09+facing)+refl*(.13+wet*1.41)+.016);
 if(k==5){
  float fr=pow(1.-sat(dot(-v,n)),3.);
  float strip=pow(max(.0,cos(18.*atan(r.y,r.x))),7.)*smoothstep(.23,.55,abs(r.x));
  vec3 pane=mix(vec3(.019,.05,.086),vec3(.84,.91,.81),strip)*(.26+.65*abs(r.z));
  base=.24*base+pane+fr*.52*vec3(.33,.76,.96);
  spill=spread*(.047*abs(dot(n,l))+2.46*refl+.12*fr);
 }
 vec3 e=relay-p;
 spill+=vec3(.17,.62,1.)*echo*(.28+c*sat(dot(n,normalize(e))))/(.31+dot(e,e));
 vec3 glow=vec3(.011,.494,1.)*(.26+.74*sat(dot(l,n)))*3.8/(.82+d2)*(1.-smoothstep(-.27,.03,time));
 vec3 a=base+lobes+spill+glow;
 if(p.z<7.39){
  float skylight=paneMask(p.xy)*throughAir(p);
  a+=vec3(.54,.84,1.)*skylight*(c*(.4+1.66*sat(n.z))+.41*pow(sat(r.z),18.)+.044);
 }
 if(k==12)a=vec3(1.42,2.81,4.4);
 if(k==14||k==15)a=(gates&(k==14?1:2))!=0?vec3(.17,2.41,2.6):vec3(3.,.44,.055);
 if(k==11)a=vec3(.137,.44,.67)+.21*spread+vec3(.15,.48,.86)*glint;
 if(k==9)a=vec3(.06,3.,6.1);
 if(k==10)a=vec3(.19,5.,2.28);
 if(k==1){
  float s=texture(grains,p.xy*vec2(.033,.101)+time*.026).r;
  float z=texture(grains,p.xy*vec2(.067,.22)-time*.014).r;
  float wave=max(.0,time-.22);
  float front=sin(13.*ring-21.*wave)*exp(-1.74*abs(ring-1.8-2.6*wave))*smoothstep(.01,.12,wave);
  vec2 q=uv+vec2(.034*(s-.5),.126*(.58*s+.42*z-.5)+.024*front)*min(1.,10./h);
  vec3 mirrored=textureLod(poolTex,clamp(q,.001,.999),.76+2.43*abs(s-.5)).rgb;
  a=vec3(.006,.021,.024)*(.64+.65*z)+mirrored*(.33+.47*pow(1.-abs(v.z),3.))*(.54+.72*s)+spill*.27;
 }
 return mix(a,vec3(.027,.077,.119),1.-exp(-.00057*h*h));
}
// Ray integration through a 3D density field, clipped by the current depth buffer.
vec4 march(vec3 O,vec3 D,float farZ,float u){
 if(u<.013||u>2.3||(bodyOn==0&&smokeOn==0))return vec4(0.);
 vec3 C=core+vec3(wind*u*.68,.13*u,.58*u+.41*u*u/(1.+u));
 vec3 scale=vec3(radius,radius*.91,radius*(.93+.19*min(2.,u)));
 vec3 p=(O-C)/scale,d=D/scale;
 float aa=dot(d,d),bb=dot(d,p),cc=dot(p,p)-1.86;
 float h=bb*bb-aa*cc;
 if(h<=0.)return vec4(0.);
 float lo=max(0.,(-bb-sqrt(h))/aa),hi=min(farZ,(-bb+sqrt(h))/aa);
 if(hi<=lo)return vec4(0.);
 int N=mirror<0.?max(8,steps/2):steps;
 float dt=(hi-lo)/float(N),trans=1.,offset=hash(gl_FragCoord.xy);
 vec3 col=vec3(0.);
 float fade=1.-smoothstep(2.2,4.8,u);
 for(int i=0;i<64;i++){
  if(i>=N||trans<.012)break;
  float s=lo+(float(i)+offset)*dt;
  vec3 q=p+d*s;
  vec3 w=O+s*D;
  if(w.z<.055)continue;
  vec3 b=q*2.9+vec3(.16*u,1.6,-1.14*u);
  vec3 warp=texture(gas,b*.027).bgr-.5;
  float broad=field(b+warp*.42);
  float fine=field(4.28*b+warp*2.17+vec3(.44,-.69,-1.67)*u);
  float detail=field(b*11.5+warp*4.-u);
  float bubbles=length(q+vec3(.46,.17,-.26))-.562;
  bubbles=min(bubbles,length(q+vec3(-.45,.19,-.12))-.534);
  bubbles=min(bubbles,length(q+vec3(.16,.32,.4))-.46);
  bubbles=min(bubbles,length(q+vec3(.06,-.04,-.59))-.48);
  bubbles=min(bubbles,length(q)-.797);
  float rr=length(q)+.047*sin(7.*q.x+u)*sin(8.*q.z);
  float density=mix(-bubbles,1.-rr,.26)+(broad-.5)*.96+(fine-.5)*.61+(detail-.5)*.36;
  if(density<-.08)continue;
  float heat=sat(1.195-.72*rr+1.14*(fine-.5)+.81*(broad-.5)+.82*(detail-.5)-cooling+.11*q.z);
  float ash=smoothstep(.07,.56,u)*(.22+.78*(1.-heat));
  float hot=bodyOn==1?smoothstep(.025,.24,heat):.0;
  float dark=smokeOn==1?ash*(1.-smoothstep(.54,1.53,u)):0.;
  float occlusion=max(hot,dark);
  float a=1.-exp(-dt*fade*occlusion*(.59+3.9*smoothstep(-.075,.21,density)));
  vec3 ember=vec3(1.,.024,.001)*heat*1.93+vec3(1.,.337,.018)*pow(heat,2.)*5.3+vec3(1.,.89,.37)*pow(heat,4.)*13.;
  vec3 soot=vec3(.007,.012,.017)+vec3(.122,.148,.162)*pow(sat(.26+.34*q.z-.42*q.x+1.4*(fine-.5)+.73*(detail-.5)),2.);
  soot+=vec3(.142,.056,.014)*sat(1.-cooling)*(1.-sat(rr));
  vec3 emit=mix(soot,ember,hot);
  col+=trans*a*emit;
  trans*=1.-a;
 }
 return vec4(col,1.-trans);
}
// Front to back integration of incident skylight and the local suspension.
vec4 veil(vec3 O,vec3 V,float limit,float age){
 vec3 inv=1./(V+vec3(.0000001));
 vec3 v0=(vec3(-5.17,-1.88,.06)-O)*inv;
 vec3 v1=(vec3(5.17,1.88,9.6)-O)*inv;
 vec3 nearT=min(v0,v1),farT=max(v0,v1);
 float a=max(0.,max(nearT.x,max(nearT.y,nearT.z))),b=min(limit,min(farT.x,min(farT.y,farT.z)));
 if(b<=a)return vec4(0.);
 int N=mirror<0.?max(8,steps/2):steps;
 float stepSize=(b-a)/float(N);
 float u=a+stepSize*hash(gl_FragCoord.xy),tr=1.;
 vec3 col=vec3(0.);
 for(int i=0;i<64;i++){
  if(i>=N||tr<.014)break;
  vec3 p=O+u*V;u+=stepSize;
  float beam=p.z<7.4?paneMask(p.xy):0.;
  vec2 air=sampleAir(p);
  float trans=illumination==1?air.g:1.;
  float smoke=smokeOn==1?air.r*smoothstep(.33,1.27,age):0.;
  float dust=beam*.025;
  if(smoke+dust<.0001)continue;
  float rho=0.;
  vec3 radiance=vec3(.0);
  if(smoke>.0){
   vec3 w=p-vec3(wind*.42,0.,.47)*age;
   vec3 warp=texture(gas,w*.053).rgb-.5;
   vec3 location=p+.44*warp;
   vec2 v=sampleAir(location);
   float broad=field(w*1.44+warp*.84);
   float fine=field(w*4.06+warp*2.62+vec3(.24,.03,-.92)*age);
   float curl=field(w*9.6+warp*4.4+age*.31);
   float billow=clamp(.77+5.45*(broad-.5)+3.8*(fine-.5)+2.02*(curl-.5),.011,2.69);
   rho=smoke*mix(1.,v.r/max(.005,air.r),.61)*4.32*billow;
   float sky=pow(trans,1.45);
   float edge=clamp(.33+.58*warp.x+2.14*(fine-.5)+1.86*(broad-.5)+.72*(curl-.5),.04,1.);
   float daylight=sky*(.085+beam*1.74)*edge;
   radiance=vec3(.008,.012,.021)+vec3(.422,.63,.78)*daylight;
   radiance+=vec3(1.,.46,.132)*(.046+.83*(1.-smoothstep(.69,1.84,age)))*edge*(.3+.7*(1.-trans));
   radiance+=vec3(.048,.12,.177)*edge*abs(p.x)*.17;
  }
  float alpha=1.-exp(-stepSize*(rho+dust));
  vec3 source=(rho*radiance+vec3(.57,.83,1.)*dust*trans*2.75)/(rho+dust+.000001);
  col+=tr*alpha*source;tr*=1.-alpha;
 }
 return vec4(col,1.-tr);
}
void main(){
 vec3 D=ray(uv);float z=.08/(1.001-texture(zTex,uv).r);
 vec3 p=eye+z*D,V=normalize(D);
 vec4 data=texture(baseTex,uv);
 int k=int(data.a*255.+.5)-1;
 vec3 N=normalize(texture(normalTex,uv).xyz*2.-1.);
 vec3 base=k<0?vec3(.033,.067,.092):light(p,V,N,data.rgb*data.rgb,k);
 bool pane=k==5&&time>.03;
 float fres=pow(1.-sat(dot(-V,N)),2.);
 // One layer of glass transmits the cached hall at a displaced point.
 vec2 shift=.018*lens*vec2(dot(N,R),dot(N,B))/max(.72,z*.38);
 vec2 st=clamp(uv+shift,vec2(.001),vec2(.999));
 float stop=z*length(D);
 vec3 through=V;
 if(pane){
  through=normalize(ray(st));
  stop=.08/(1.001-texture(backDepth,st).r)*length(ray(st));
  vec4 data2=texture(backSurface,st);
  vec3 bN=normalize(texture(backNormal,st).xyz*2.-1.);
  int material=int(data2.a*255.+.5)-1;
  vec3 bg=material<0?vec3(.033,.067,.092):light(eye+stop*through,through,bN,data2.rgb*data2.rgb,material);
  if(stop<z*length(D)){stop=z*length(D);bg=base;}
  base=base*(.34+.66*fres)+bg*vec3(.62,.82,.88)*(1.-fres);
 }
 vec4 fire=march(eye,through,stop,time);
 if(pane){fire.rgb*=vec3(.56,.74,.83)*(1.-fres*.69);fire.a*=.62;}
 vec3 result=base*(1.-fire.a)+fire.rgb;
 if(bodyOn==1){
  vec3 rel=core-eye;
  float a=length(rel-clamp(dot(rel,V),0.,z*length(D))*V);
  result+=warm*exp(-a*a*1.66)*smoothstep(-.016,.009,time)*(1.-smoothstep(.02,.17,time))*9.;
 }
 vec4 suspended=veil(eye,through,stop,time);
 float cover=1.-fire.a*(1.-smoothstep(.73,1.58,time));
 result=result*(1.-suspended.a*cover)+suspended.rgb*cover;
 frag=vec4(result,max(fire.a,suspended.a));
}`)
const finish=shader(quad,frame+styles+`
in vec2 uv;out vec4 result;
uniform highp sampler2D src,zTex;
uniform int look,mono,visibleBody;
uniform float radius;
vec3 tone(vec3 c){
 c=max(c,vec3(0.));
 return pow(clamp((c*(2.51*c+.03))/(c*(2.43*c+.59)+.14),0.,1.),vec3(.48));
}
void main(){
 vec2 p=1./res;
 vec4 pixel=textureLod(src,uv,0.);
 vec3 raw=max(vec3(0.),pixel.rgb);
 vec3 halo=.26*textureLod(src,uv,2.4).rgb+.31*textureLod(src,uv,3.9).rgb+.27*textureLod(src,uv,5.4).rgb+.16*textureLod(src,uv,6.6).rgb;
 float expose=1.14-.36*smoothstep(-.12,.1,time)*(1.-smoothstep(.31,1.33,time));
 float vignette=1.-.84*dot(uv-.5,uv-.5);
 vec3 c=tone((raw+.16*halo)*expose*vignette);
 vec3 y=vec3(.2126,.7152,.0722);
 float lum=dot(c,y);
 vec3 h=tone(halo);
 vec4 dir=cam(core);
 vec2 rel=(2.*uv-1.-dir.xy/max(.01,dir.w))*dir.w/(lens*max(.35,radius));
 float mask=dir.w>0.?float(visibleBody):0.;
 float glow=clamp(pixel.a,0.,1.);
 float heat=glow*sat(.76*(raw.r-raw.b));
 float edge=0.;
 float dep=texture(zTex,uv).r;
 for(int i=0;i<4;i++){
  vec2 st=uv+p*(i<2?vec2(i==1?1.:-1.,0.):vec2(0.,i==2?1.:-1.));
  vec3 color=tone((textureLod(src,st,0.).rgb+.16*halo)*expose*vignette);
  float e=abs(texture(zTex,st).r-dep);
  edge=max(edge,sat(1.4*abs(lum-dot(y,color))+145.*e));
 }
 vec2 px=gl_FragCoord.xy;
 vec3 col=vec3(.0);
 if(look==0)col=inkLook(c,h,raw,lum,edge,heat,glow,px,rel,time,mask);
 else if(look==1)col=celLook(c,h,raw,lum,edge,heat,glow,px,rel,time,mask);
 else if(look==2)col=consoleLook(c,h,raw,lum,edge,heat,glow,px,rel,time,mask);
 else if(look==3)col=modernLook(c,h,raw,lum,edge,heat,glow,px,rel,time,mask);
 else if(look==4)col=filmLook(c,h,raw,lum,edge,heat,glow,px,rel,time,mask);
 else col=mix(vec3(.08,.109,.134)+vec3(.51,.56,.57)*lum,mix(vec3(.24,.56,.96),vec3(1.,.56,.13),heat),glow*.85)+edge*.16;
 if(mono==1)col=vec3(dot(col,y));
 result=vec4(col,1.);
}`)
