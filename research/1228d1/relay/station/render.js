function shader(v,f){
 let p=gl.createProgram()
 for(let [s,k] of [[v,gl.VERTEX_SHADER],[f,gl.FRAGMENT_SHADER]]){
 let a=gl.createShader(k);gl.shaderSource(a,'#version 300 es\nprecision highp float;\n'+s);gl.compileShader(a)
 if(!gl.getShaderParameter(a,gl.COMPILE_STATUS))fail(gl.getShaderInfoLog(a));gl.attachShader(p,a)}
 gl.linkProgram(p);if(!gl.getProgramParameter(p,gl.LINK_STATUS))fail(gl.getProgramInfoLog(p));return p
}
const main=shader(`
layout(location=0) in vec3 pos; layout(location=1) in vec3 normal; layout(location=2) in vec3 color; layout(location=3) in vec4 meta;
out vec3 p,n,c; out vec2 uv; flat out int m,r;
uniform vec3 eye,right,up,front;uniform float flip,aspect,clock;uniform int charge;
void main(){
 p=pos;n=normal;c=color;m=int(meta.x);r=int(meta.y);uv=meta.zw;
 if(m>=10&&m<=12){p.z+=.1*sin(clock*2.);if(m-10<charge)c=vec3(.23,.95,.4);else if(m-10>charge)c*=.22;}
 vec3 d=p*vec3(1,1,flip)-eye;float z=dot(d,front);
 gl_Position=vec4(dot(d,right)*1.48,dot(d,up)*1.48*aspect,z*1.0016-.12,z);
}`,`
in vec3 p,n,c;in vec2 uv;flat in int m,r;out vec4 result;
uniform vec3 eye,locs[42],power[42];uniform vec2 res;
uniform float flip,clock;uniform int theme;uniform sampler2D noiseTex,reflection,atlas,shadow;
float noise2(vec2 q){return textureLod(noiseTex,q/256.,0.).r;}
float fb(vec2 q){return .47*noise2(q)+.27*noise2(q*2.13)+.15*noise2(q*4.65)+.08*noise2(q*10.)+.03*noise2(q*24.);}
vec3 planet(vec2 a){
 vec2 v=(a-vec2(.45,-.28))*vec2(1.55,1.);float d=length(v);
 float star=step(.996,noise2(floor(a*vec2(720,440))))*noise2(a*71.);
 vec3 sky=vec3(.004,.008,.027)+star+vec3(.02,.043,.1)*pow(fb(a*6.),2.);
 vec3 rim=vec3(.11,.54,1.7);float rad=.973;
 if(d>rad)return sky+rim*(.65*exp((rad-d)*39.)+1.6*exp((rad-d)*300.));
 vec3 V=vec3(v,sqrt(rad*rad-d*d))/rad;
 float day=smoothstep(-.1,.66,dot(V,normalize(vec3(.7,.63,-.31))));
 vec2 q=vec2(atan(V.x,V.z),asin(V.y)) * 8.;
 float f=fb(q+fb(q*4.)),cloud=smoothstep(.48,.77,fb(q*3.+f*3.));
 vec3 land=mix(vec3(.014,.095,.22),vec3(.24,.31,.27)*(.4+fb(q*32.)),smoothstep(.52,.56,f));
 return mix(land,vec3(.9,.96,1.),cloud)*(.09+day*1.7)+rim*(pow(d/rad,14.)*.42+2.2*pow(d/rad,105.))*(day+.24);
}
vec3 rose(vec2 v){
 float d=length(v),a=atan(v.y,v.x);
 vec2 w=vec2(cos(a*12.),sin(a*12.));
 float ribs=abs(sin(a*6.))*.4+(.36-d)*.1;
 float f=min(abs(d-.88),min(abs(d-.3),abs(d-.6-.19*w.x)));
 vec3 l=mix(vec3(.09,.23,1.1),vec3(.18,1.,1.65),smoothstep(.15,.85,noise2(v*14.)));
 if(d<.23||d>.91)l=mix(vec3(1.,.32,.085),l,.52+.4*w.x);
 return (f<.026||ribs<.03||d>.99)?vec3(.022,.028,.047):l*(.45+noise2(v*70.));
}
void main(){
 bool floorMat=m==1;
 if(flip<0.&&floorMat)discard;
 vec3 N=normalize(n),E=eye*vec3(1,1,flip)-p;float dist=length(E);E/=dist;
 if(dot(E,N)<0.)N=-N;
 vec2 st=abs(N.z)>.65?p.xy:(abs(N.x)>.65?p.yz:p.xz);
 float grime=fb(st*3.6),grain=texture(noiseTex,st*.54).r;
 vec3 albedo=c*c*(.68+.46*grime+.32*grain);
 float ao=1.,spec=.13;
 if(m==0||floorMat||m==8){
 vec2 q=st*(floorMat?vec2(.86,.86):(theme==0?vec2(.85,1.65):vec2(.51,.72)));
 if(theme==0&&!floorMat)q.x+=floor(q.y)*.5;
 vec2 h=fract(q);vec2 edge=min(h,1.-h);
 float e=min(edge.x,edge.y);float k=smoothstep(.001,.012,e);
 ao*=mix(.48,1.,k)*(.84+noise2(floor(q)*1.25)*.28);
 ao+=.17*(smoothstep(.013,.018,e)-smoothstep(.018,.027,e));
 if(theme!=0&&length(edge-vec2(.035))<.007)ao*=.32;
 if(!floorMat)ao*=.5+.5*smoothstep(0.,1.,p.z);
 }
 if(floorMat){ao*=texture(shadow,p.xy/vec2(43.,31.)).r;
 if(theme==0&&abs(p.x-6.)<1.25&&p.y<16.){float s=abs(p.x-6.);albedo=mix(vec3(.23,.014,.02),vec3(.57,.25,.055),step(.95,s)*step(s,1.)+step(1.185,s)*step(s,1.2))*(.46+grain*.5);spec=.04;}
 }
 vec3 glow=vec3(0);vec3 light=vec3(.075,.1,.16)*(.86+.34*N.z),shine=vec3(0);
 for(int j=0;j<7;j++){
 int i=7*r+j;vec3 q=locs[i]-p;float d=dot(q,q)+.14;vec3 L=q*inversesqrt(d);
 vec3 flux=power[i]*(theme==0?.36:(theme==3?.196:(theme==2?.17:.244)))/(1.+d*1.47);
 if(theme==0&&j<4)flux*=1.+.057*sin(clock*7.+float(i))+.04*sin(clock*15.);
 float z=clamp(dot(q,E),0.,dist);
 vec3 closest=q-z*E;
 float rad=dot(closest,closest);
 if(theme==0&&j<4&&power[i].r>power[i].b)glow+=power[i]*(.048*exp(-rad*8.)+.008*exp(-rad*.96));
 else glow+=power[i]*.0017*exp(-rad*.38);
 light+=flux*(.088+.95*max(dot(N,L),0.));
 shine+=flux*pow(max(dot(normalize(L+E),N),0.),m==4?56.:24.)*spec;
 }
 vec3 col=(light*albedo+shine)*ao;
 if(theme==0&&floorMat&&r==0){
 vec2 v=(p.xy-vec2(3.85,8.6))/vec2(3.1,4.7);v.x+=.45*v.y;
 if(length(v)<1.)col+=rose(v)*(.11+grime*.22)*ao;
 }
 if(theme==2&&r==0){vec2 q=vec2(p.x-.29*p.z,p.y+1.85*p.z);float l=smoothstep(5.,14.,q.y)*smoothstep(.01,.05,abs(fract(q.x*.59)-.5))*smoothstep(.016,.049,abs(fract(q.y*.4)-.5));col+=l*vec3(1.5,.67,.16)*albedo*ao*.35;}
 if(m==2)col=c*1.18;if(m==2&&theme==2&&abs(n.y)>.95&&p.z>1.&&c.r>.9)col*=.36+.68*pow(uv.x,2.);
 if(m==3)col=planet(uv)*.56;
 if(m==5){if(length(uv-.5)>.5)discard; col=rose(uv*2.-1.)*.56;}
 if(m==6)col=texture(atlas,uv).rgb*1.08;
 if(m==7)col=c*(1.17+.31*sin(clock*8.+p.x));
 if(m>=10)col=c*(.36+.62*abs(dot(N,normalize(vec3(1.,-1.,.6))))+.18*sin(clock*3.));
 if(floorMat){
 vec2 a=gl_FragCoord.xy/res+vec2(grime-.5,grain-.5)*.009;
 vec3 refl=textureLod(reflection,a,1.3+1.25*grime).rgb;
 col+=refl*refl*(.1+.45*pow(1.-abs(E.z),3.))*ao*(spec/.13);
 }
 col+=glow;float fog=1.-exp(-dist*(theme==0?.016:.011));col=mix(col,vec3(.04,.065,.12),fog*.84);
 result=vec4(sqrt(max(vec3(0.),col)),1.);
}`);
const post=shader(`out vec2 uv;void main(){uv=vec2((gl_VertexID<<1)&2,gl_VertexID&2);gl_Position=vec4(uv*2.-1.,0,1);}`,`
in vec2 uv;out vec4 outColor;uniform sampler2D src;uniform vec2 size;
void main(){vec3 a=textureLod(src,uv,0.).rgb;
 vec3 halo=vec3(0);
 for(int i=0;i<8;i++){
 float t=float(i)*.785398;vec2 d=vec2(cos(t),sin(t))/size;
 halo+=max(textureLod(src,uv+d*5.,2.6).rgb-.46,0.)*.107+max(textureLod(src,uv+d*23.,4.4).rgb-.32,0.)*.071;}
 a+=halo*vec3(1.13,.88,.76);
 a=pow(max(a-.035,vec3(0)),vec3(1.05))*1.16;
 a*=1.-dot(uv-.5,uv-.5)*.65;
 outColor=vec4(a,1.);
}`);
const tex=()=>gl.createTexture(),U=(p,n)=>gl.getUniformLocation(p,n),bind=(p,s,i,t)=>{gl.activeTexture(gl.TEXTURE0+i);gl.bindTexture(gl.TEXTURE_2D,t);gl.uniform1i(U(p,s),i)}
function mip(t){gl.bindTexture(gl.TEXTURE_2D,t);gl.generateMipmap(gl.TEXTURE_2D)}
const noise=tex(),atlas=tex(),shadow=tex(),buf=gl.createBuffer()
gl.bindTexture(gl.TEXTURE_2D,noise);gl.texImage2D(gl.TEXTURE_2D,0,gl.R8,256,256,0,gl.RED,gl.UNSIGNED_BYTE,Uint8Array.from({length:65536},()=>rand()*256));mip(noise)
function upload(t,c){gl.bindTexture(gl.TEXTURE_2D,t);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,c);mip(t)}
function target(){return {fb:gl.createFramebuffer(),tex:tex(),depth:gl.createRenderbuffer()}}
let zScene=tex(),mirror=target(),scene=target(),W,H,lite=false
function resize(){
 let s=min(devicePixelRatio, (lite?900:2048)/innerWidth,(lite?570:1250)/innerHeight)
 W=$('c').width=max(4,floor(innerWidth*s));H=$('c').height=max(4,floor(innerHeight*s))
 for(let a of [mirror,scene]){
 let w=a.w=a===scene?W:W>>1,h=a.h=a===scene?H:H>>1
 gl.bindFramebuffer(gl.FRAMEBUFFER,a.fb);gl.bindTexture(gl.TEXTURE_2D,a.tex)
 gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,w,h,0,gl.RGBA,gl.UNSIGNED_BYTE,null);mip(a.tex)
 gl.bindRenderbuffer(gl.RENDERBUFFER,a.depth);gl.renderbufferStorage(gl.RENDERBUFFER,gl.DEPTH_COMPONENT24,w,h)
 gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,a.tex,0)
 gl.framebufferRenderbuffer(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,gl.RENDERBUFFER,a.depth)
 if(a==scene){
 gl.bindTexture(gl.TEXTURE_2D,zScene);gl.texImage2D(gl.TEXTURE_2D,0,gl.DEPTH_COMPONENT24,w,h,0,gl.DEPTH_COMPONENT,gl.UNSIGNED_INT,null)
 gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.NEAREST);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.NEAREST)
 gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,gl.TEXTURE_2D,zScene,0)
 }
 }}
resize();addEventListener('resize',resize)
function draw(){
 let P=enhanced()?orbital:main
 gl.useProgram(P);gl.bindBuffer(gl.ARRAY_BUFFER,buf)
 for(let i=0;i<4;i++){gl.enableVertexAttribArray(i);gl.vertexAttribPointer(i,i==3?4:3,gl.FLOAT,false,52,i*12)}
 const vec=(s,...a)=>gl.uniform3f(U(P,s),...a)
 vec('eye',px,py,1.72+bob);vec('front',sin(yaw)*cos(pitch),cos(yaw)*cos(pitch),sin(pitch));vec('right',cos(yaw),-sin(yaw),0);vec('up',-sin(pitch)*sin(yaw),-sin(pitch)*cos(yaw),cos(pitch))
 gl.uniform3fv(U(P,'locs[0]'),locs);gl.uniform3fv(U(P,'power[0]'),power)
 gl.uniform1i(U(P,'theme'),theme);gl.uniform1i(U(P,'charge'),charge);gl.uniform1f(U(P,'clock'),time)
 gl.uniform1f(U(P,'aspect'),W/H);gl.uniform2f(U(P,'res'),W,H)
 bind(P,'noiseTex',0,noise);bind(P,'atlas',1,atlas);bind(P,'shadow',2,shadow)
 if(enhanced())lightPass();gl.enable(gl.DEPTH_TEST);gl.clearColor(.03,.05,.08,1)
 for(let a of [mirror,scene]){
 gl.bindFramebuffer(gl.FRAMEBUFFER,a.fb);gl.viewport(0,0,a.w,a.h)
 gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT)
 if(lite&&a==mirror){gl.activeTexture(gl.TEXTURE3);mip(a.tex);continue}
 gl.uniform1f(U(P,'flip'),a===mirror?-1:1);bind(P,'reflection',3,a==mirror?noise:mirror.tex)
 gl.drawArrays(gl.TRIANGLES,...(a===mirror?[0,total]:visible()));mip(a.tex)}
 gl.bindFramebuffer(gl.FRAMEBUFFER,null);gl.viewport(0,0,W,H);gl.disable(gl.DEPTH_TEST);if(enhanced())prepareFilm()
 let fx=enhanced()?film:post;gl.useProgram(fx);if(enhanced())finishFrame();bind(fx,'src',0,scene.tex);gl.uniform2f(U(fx,'size'),W,H);gl.drawArrays(gl.TRIANGLES,0,3);if(enhanced())present()
}
