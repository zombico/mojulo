// Solar depth is stored in a sheared window projection. Static hull and fixed
// solar direction only need a new map after a lighting or geometry change.
const sunList=[[.145,.173],[ -.134,.255],[.035,.046]]
const shadowSize=2048,solar=tex(),sunFB=gl.createFramebuffer()
gl.bindFramebuffer(gl.FRAMEBUFFER,sunFB);gl.bindTexture(gl.TEXTURE_2D,solar)
gl.texImage2D(gl.TEXTURE_2D,0,gl.DEPTH_COMPONENT24,shadowSize,shadowSize,0,gl.DEPTH_COMPONENT,gl.UNSIGNED_INT,null)
for(let [p,v] of [[gl.TEXTURE_MAG_FILTER,gl.LINEAR],[gl.TEXTURE_MIN_FILTER,gl.LINEAR],[gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE],[gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE],[gl.TEXTURE_COMPARE_MODE,gl.COMPARE_REF_TO_TEXTURE],[gl.TEXTURE_COMPARE_FUNC,gl.LEQUAL]])gl.texParameteri(gl.TEXTURE_2D,p,v)
gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,gl.TEXTURE_2D,solar,0)
gl.drawBuffers([gl.NONE]);gl.readBuffer(gl.NONE)
if(gl.checkFramebufferStatus(gl.FRAMEBUFFER)!==gl.FRAMEBUFFER_COMPLETE)fail('Depth buffer unavailable')
const occult=shader(`
layout(location=0)in vec3 pos;layout(location=3)in vec4 meta;uniform vec2 slope;
void main(){
 vec2 a=pos.xz+(20.-pos.y)*slope;
 gl_Position=vec4(a/vec2(6.,4.5)-1.,1.-pos.y*.1,1.);
 if(meta.y>.1||meta.x==3.||meta.x>=10.||pos.y>19.665)gl_Position=vec4(2.,2.,2.,1.);
}`,`void main(){}`)
const orbital=shader(`
layout(location=0) in vec3 pos; layout(location=1) in vec3 normal; layout(location=2) in vec3 color; layout(location=3) in vec4 meta;
out vec3 p,n,c; out vec2 uv; flat out int m,r;
uniform vec3 eye,right,up,front;uniform float flip,aspect,clock;uniform int charge;uniform vec2 jitter;
void main(){
 p=pos;n=normal;c=color;m=int(meta.x);r=int(meta.y);uv=meta.zw;
 if(m>=10&&m<=12){p.z+=.08*sin(clock*1.45);if(m-10<charge)c=vec3(.12,.95,.38);else if(m-10>charge)c*=.14;}
 vec3 d=p*vec3(1,1,flip)-eye;float z=dot(d,front);
 gl_Position=vec4(dot(d,right)*1.48,dot(d,up)*1.48*aspect,z*1.0016-.12,z);gl_Position.xy+=jitter*z;
}`,`
in vec3 p,n,c;in vec2 uv;flat in int m,r;out vec4 result;
uniform vec3 eye,locs[42],power[42];uniform vec2 res,slope;
uniform float flip,clock;uniform int phase;uniform sampler2D noiseTex,reflection,atlas,shadow;
uniform highp sampler2DShadow solar;
const vec3 cold=vec3(.57,.79,1.);
float sat(float x){return clamp(x,0.,1.);}
float hash(vec2 x){vec3 p3=fract(vec3(x.xyx)*.1031);p3+=dot(p3,p3.yzx+33.33);return fract((p3.x+p3.y)*p3.z);}
float noise2(vec2 q){return textureLod(noiseTex,q/256.,0.).r;}
float cloud(vec2 q){
 mat2 R=mat2(1.74,-1.31,1.31,1.74);
 float s=0.,a=.485;
 for(int j=0;j<7;j++){s+=noise2(q)*a;q=R*q;a*=.53;}return s;
}
float lightAt(vec3 point){
 vec2 st=point.xz+(20.-point.y)*slope;
 if(st.x<.73||st.x>11.27||st.y<.61||st.y>7.35)return 0.;
 return texture(solar,vec3(st/vec2(12.,9.),1.-point.y*.05-.00016));
}
float shadows(vec3 point,float nx){
 vec3 P=point+vec3(slope.x,1.,slope.y)*.004;
 float dr=.004+.00092*(20.-p.y);
 return .25*(lightAt(P+vec3(.2,0,.93)*dr)+lightAt(P+vec3(.93,0,-.2)*dr)+lightAt(P+vec3(-.93,0,.2)*dr)+lightAt(P+vec3(-.2,0,-.93)*dr));
}
vec3 planetary(vec3 D,vec3 S){
 vec3 A=normalize(vec3(-.042,1.,-.306));
 float v=dot(D,A);
 float d=v<0.?-1.:.446-length(D-A*v);
 vec2 skyUV=D.xz/(.28+abs(D.y));
 float star=hash(floor(skyUV*1360.));
 float day=phase==2?.056:1.;
 vec3 sky=vec3(.0014,.0028,.006)*(.46+cloud(skyUV*4.));
 sky+=smoothstep(.9967,1.,star)*.26;
 if(v<0.){
 vec3 B=normalize(vec3(.065,-1.,.147));float radius=.139;
 float q=length(D-B*dot(B,D));
 if(q<radius){
 vec3 N=normalize(D-B*dot(B,D)-B*sqrt(radius*radius-q*q));
 float rock=cloud(N.xz*4.+35.)*.68+.32*cloud(N.xz*28.);
 float daySide=sat(dot(N,normalize(vec3(.72,.12,.65))));
 sky=vec3(.95,.84,.7)*pow(rock,2.4)*(.09+daySide*1.8)+vec3(.004,.006,.009);
 }
 return sky;
 }
 vec3 rim=vec3(.086,.42,1.17);
 float sd=length(S-D);
 if(d<0.)sky+=rim*(.076+.92*day)*(.64*exp(d*95.)+.075*exp(d*18.)+2.6*exp(d*510.));
 else{
 vec3 N=normalize((v-sqrt(max(0.,.446*.446-(1.-v*v))))*D-A);
 vec2 q=vec2(atan(N.x,-N.y),asin(N.z)) * vec2(7.,12.);
 float night=1.-smoothstep(.25,.55,N.z*.58-N.x*.12+.21);
 float land=cloud(q*1.86),t=cloud(q*.77);
 vec2 warp=q*3.4+vec2(cloud(q*1.58+71.),t)*3.;
 float vapour=cloud(warp+vec2(1.,.13)*cloud(warp*1.91)*.98);
 float sh=cloud(warp+vec2(.049,-.043));
 float a=smoothstep(.436,.687,vapour);
 vec3 rock=mix(vec3(.007,.053,.13),vec3(.134,.168,.151)*(.42+cloud(q*13.)),smoothstep(.48,.58,land));
 vec3 ground=mix(rock*(1.-.78*smoothstep(.42,.63,sh)),vec3(.88,.93,1.)*(.37+.93*smoothstep(.43,.69,vapour)+max(vapour-sh,0.)*1.52),a);
 float lights=smoothstep(.46,.6,land)*(1.-a)*pow(hash(floor(q*93.)),19.)*smoothstep(.45,.72,cloud(q*6.));
 sky=ground*(.011+day*(1.-.91*night)*.455)+vec3(1.,.54,.165)*lights*(phase==2?2.3:.072);
 sky+=rim*(.048+day)*(.235*exp(-d*42.)+1.28*exp(-d*258.)+.034*exp(-d*8.));
 }
 if(phase!=2){
 vec3 white=phase==0?vec3(1.,.47,.166):vec3(.79,.92,1.);
 sky+=white*(.000407/(sd*sd+.000056)+14.*exp(-sd*179.)+19.*(1.-smoothstep(.004,.005,sd)));
 }
 return sky;
}
vec3 tone(vec3 z){
 vec3 a=max(vec3(0.),z);
 return clamp((a*(2.51*a+.03))/(a*(2.43*a+.59)+.14),0.,1.);
}
void main(){
 bool floorMat=m==1;
 if(flip<0.&&floorMat)discard;
 vec3 cam=eye*vec3(1,1,flip),N=normalize(n),E=cam-p;
 float dist=length(E);E/=dist;
 if(dot(N,E)<0.)N=-N;
 vec3 plane=N;
 vec3 S=normalize(vec3(slope.x,1.,slope.y));
 vec3 sun=phase==0?vec3(4.74,2.258,.832):phase==1?vec3(3.4,4.3,5.65):vec3(0.);
 float ambient=phase==2?.35:1.;
 vec2 st=abs(N.z)>.64?p.xy:abs(N.x)>.64?p.yz:p.xz;
 float f=texture(noiseTex,st*.015).r*.48+texture(noiseTex,st*.065).r*.32+texture(noiseTex,st*.35).r*.2;
 float fine=texture(noiseTex,st*.89).r;
 float brush=texture(noiseTex,st*vec2(.13,1.6)).r;
 float stains=texture(noiseTex,st*.005).r;
 float rough=.345+.21*f+.07*(brush-.5);
 float ao=1.;
 vec3 paint=c*c*(.56+.32*f+.13*fine+.13*brush);
 if(m==0||floorMat){
 vec2 q=floorMat?(st-vec2(6.,0.))/vec2(1.17,1.36):st/vec2(1.65,1.3);
 vec2 h=fract(q),edge=min(h,1.-h);
 float e=min(edge.x,edge.y),id=hash(floor(q));
 float aa=min(.022,max(.0005,fwidth(e)));
 float seam=smoothstep(.001,.005+aa,e);
 float ridge=smoothstep(.007,.011+aa,e)*(1.-smoothstep(.012,.016+aa,e));
 if(floorMat){
 paint=vec3(.088,.104,.123)*(.74+id*.31+f*.29);
 if(abs(q.x)>2.16)paint*=.74;
 if(abs(abs(q.x)-1.859)<.019&&fract(q.y*2.)<.72)paint=vec3(.62,.35,.069);
 ao*=texture(shadow,p.xy/vec2(43.,31.)).r;
 rough=.27+.108*f+.105*stains+.082*id;
 }else{ao*=.54+.46*smoothstep(.1,1.3,p.z);paint*=.63;}
 float bolt=length(edge-vec2(.045,.037));
 float slot=step(.455,edge.x)*(1.-smoothstep(.041,.046+aa,edge.y))*step(.024,edge.y);
 paint*=.36+.64*seam;paint*=1.-.73*slot;
 paint*=.89+.21*id;
 paint*=.19+.81*smoothstep(.005,.009+aa,bolt);
 float lip=(1.-smoothstep(.004,.015+aa,e))*seam;
 vec2 u=(edge.x<edge.y?vec2(1,0):vec2(0,1))*sign(.5-h);
 N=normalize(N+lip*.23*(floorMat?vec3(u,0.):abs(N.x)>.6?vec3(0.,u):vec3(u.x,0.,u.y)));
 paint+=ridge*.027;
 }
 float scuff=pow(sat(texture(noiseTex,st*vec2(.37,.016)).r*1.04),15.)*smoothstep(.58,.73,f);
 paint+=vec3(scuff*.18);
 N=normalize(N+vec3(fine-.5,f-.5,brush-.5)*(.032+scuff*.12));
 vec3 R=reflect(-E,N);
 float NV=sat(dot(N,E));
 float metal=m==4?.51:.18;
 vec3 F0=mix(vec3(.04),paint,metal),Fr=F0+(1.-F0)*pow(1.-NV,5.);
 float fromWindow=r==0?exp(-max(0.,19.-p.y)*.122):.115;
 vec3 indirect=vec3(.08,.105,.145)*(.8+.32*N.z)*(.36+.64*ambient);
 indirect+=ambient*fromWindow*vec3(.18,.381,.67)*(.42+.58*max(0.,N.y+.32*N.z));
 vec3 shine=Fr*(.095+.19*fromWindow)*cold;
 vec3 glow=vec3(0);
 for(int j=0;j<7;j++){
 int i=r*7+j;
 vec3 Q=locs[i]-p;
 float d=dot(Q,Q)+.1;
 vec3 L=Q*inversesqrt(d),H=normalize(E+L);
 float NL=sat(dot(N,L));
 vec3 flux=power[i]*(j<4?.295:j==4?.27*ambient:.43)/(1.5+1.3*d);
 indirect+=flux*(.053+.94*NL);
 shine+=flux*mix(F0,vec3(.65),pow(1.-sat(dot(H,L)),5.))*pow(sat(dot(H,N)),2./pow(rough,4.))*NL/(.13+pow(rough,4.));
 if(j>=5){float lineDist=length(Q-E*clamp(dot(Q,E),0.,dist));glow+=power[i]*.014*exp(-lineDist*lineDist*5.);}
 }
 float NL=sat(dot(N,S));
 if(r==0&&phase!=2&&m!=3&&NL>.0){
 float vis=shadows(p+plane*.009,NL);
 vec3 H=normalize(E+S);
 float NH=sat(dot(N,H)),VH=sat(dot(E,H));
 float a=pow(rough,4.);
 float D=a/(3.14159*pow(NH*NH*(a-1.)+1.,2.));
 float k=rough*rough*.5;
 float spec=D/(4.*(NV*(1.-k)+k)*(NL*(1.-k)+k)+.001);
 vec3 F=F0+(1.-F0)*pow(1.-VH,5.);
 indirect+=sun*vis*NL*.93;
 shine+=sun*vis*NL*(spec/(1.+.58*spec))*F;
 }
 vec3 col=ao*(paint*indirect+shine);
 if(m==2)col=c*c*(c.r<.25?1.09:2.05)+.018;
 if(m==3){
 col=planetary(-E,S);
 float fleck=pow(fine,6.)*.1+scuff*.4;
 col+=vec3(.025,.06,.087)*fleck+(.06+.14*stains)*pow(sat(dot(-E,S)),65.)*sun*.038;
 }
 if(m==6)col=pow(texture(atlas,uv).rgb,vec3(2.2))*1.42+shine*.35;
 if(m==9)col=texture(atlas,uv).rgb*indirect*.74;
 if(m>=10){
 vec3 K=reflect(-E,N);
 float e=pow(1.-NV,2.);
 float band=smoothstep(.06,.9,abs(K.x+.18));
 float glint=pow(sat(dot(K,normalize(vec3(.4,.9,.28)))),30.);
 col=c*c*(.033+.83*e+.79*band+.14*pow(abs(sin(uv.y*8.+K.z*2.)),4.))+.004+glint*2.;
 }
 if(floorMat){
 vec2 a=gl_FragCoord.xy/res;
 vec2 jitter=(vec2(f,fine)-.5)*(.002+rough*.009);
 vec3 refl=textureLod(reflection,a+jitter,clamp(1.+(rough-.35)*9.,.6,3.6)).rgb;
 col+=refl*refl*ao*(.039+.31*pow(1.-NV,2.));
 }
 if(m!=3){
 float haze=1.-exp(-dist*.006);
 col=mix(col,vec3(.045,.077,.116)*ambient,haze);
 if(phase!=2&&r==0&&flip>0.){
 float dust=0.,base=hash(gl_FragCoord.xy);
 for(int i=0;i<9;i++){vec3 q=mix(p,cam,(float(i)+base)/9.);dust+=lightAt(q);}
 col+=sun*dust*dist*.000048*(.46+2.9*pow(sat(dot(-E,S)),36.));
 }}
 result=vec4(sqrt(tone(col+glow)),1.);
}`)
const film=shader(`out vec2 uv;void main(){uv=vec2((gl_VertexID<<1)&2,gl_VertexID&2);gl_Position=vec4(uv*2.-1.,0,1);}`,`
in vec2 uv;out vec4 outColor;uniform sampler2D src,depthMap;uniform vec2 size,solarUV;uniform int phase;
float hash(vec2 p){return fract(52.982*fract(dot(p,vec2(.06711056,.00583715))));}
float depth(vec2 u){return .06/(1.0008-texture(depthMap,clamp(u,.001,.999)).r);}
void main(){
 vec3 a=textureLod(src,uv,0.).rgb;
 vec3 halo=vec3(0.);
 float seed=hash(gl_FragCoord.xy),z=depth(uv),occ=0.;
 for(int i=0;i<10;i++){
 float t=(float(i)+seed)*2.39996;vec2 n=vec2(cos(t),sin(t));
 vec2 d=n/size;
 halo+=max(textureLod(src,uv+d*6.,2.74).rgb-.55,0.)*.053+max(textureLod(src,uv+d*22.,4.3).rgb-.445,0.)*.043;
 vec2 q=d*clamp(size.x*.21/z,3.,43.)*(.12+.09*float(i));
 float u=z-depth(uv+q),v=z-depth(uv-q);
 occ+=(smoothstep(.018,.135,u)*(1.-smoothstep(.28,1.2,u))+smoothstep(.018,.135,v)*(1.-smoothstep(.28,1.2,v)))*smoothstep(.005,.12,u+v);
 }
 a*=1.-min(.4,occ*.038);
 a+=halo;
 if(phase!=2&&solarUV.x>0.&&solarUV.x<1.&&solarUV.y>0.&&solarUV.y<1.){
 vec2 q=(uv-solarUV)*vec2(size.x/size.y,1.);
 float s=smoothstep(.88,.993,textureLod(src,solarUV,1.).r)*smoothstep(8.,14.,depth(solarUV));
 vec3 glow=phase==0?vec3(1.,.592,.267):vec3(.7,.87,1.);
 a+=s*glow*(.127*exp(-length(q)*5.)+.175*exp(-abs(q.y)*230.-abs(q.x)*4.)+.12*exp(-length(q)*29.));
 }
 a=pow(max(a-.009,vec3(0)),vec3(1.03))*1.026;
 a*=1.-dot(uv-.5,uv-.5)*.64;
 outColor=vec4(a+(seed-.5)*.011,1.);
}`)
function lightPass(){
 sampleCamera();
 if(dirty){
 gl.bindFramebuffer(gl.FRAMEBUFFER,sunFB);gl.viewport(0,0,shadowSize,shadowSize)
 gl.useProgram(occult);gl.uniform2fv(U(occult,'slope'),sunList[mode]);gl.enable(gl.DEPTH_TEST)
 gl.clear(gl.DEPTH_BUFFER_BIT);gl.drawArrays(gl.TRIANGLES,0,spans[1])
 gl.useProgram(orbital);dirty=false
 }
 gl.uniform2fv(U(orbital,'slope'),sunList[mode]);gl.uniform1i(U(orbital,'phase'),mode)
 bind(orbital,'solar',4,solar)
}
function finishFrame(){
 bind(film,'depthMap',1,zScene);gl.uniform1i(U(film,'phase'),mode)
 let [x,z]=sunList[mode],y=x*sin(yaw)+cos(yaw),w=cos(pitch)*y+z*sin(pitch)
 gl.uniform2f(U(film,'solarUV'),w<=0?-1:.5+.74*(x*cos(yaw)-sin(yaw))/w,.5+.74*W/H*(z*cos(pitch)-y*sin(pitch))/w)
}
