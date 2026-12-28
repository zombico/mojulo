export function build(T){
const root=new T.Group(),joints={},V=T.Vector3,F={value:0},tau=Math.PI*2,{sin,cos,abs,pow,PI}=Math
// Four periodic fields in one mip chain. Red is dye density, green is
// filament, blue is hammered grain and alpha is the crossing thread.
const W={value:1},clock={value:0}
let grain=new Uint8Array(256*256*4),noise=new Float32Array(65536),state=9731
for(let i=0;i<noise.length;i++)noise[i]=(state=Math.imul(1664525,state)+1013904223>>>0)/4294967296
function field(x,y,a,b=a){
 let i=Math.floor(x/=a),j=Math.floor(y/=b),u=x-i,v=y-j
 let sample=(k,h)=>noise[(k&(256/a-1))+256*(h&(256/b-1))]
 return (sample(i,j)*(1-u)+sample(i+1,j)*u)*(1-v)+(sample(i,j+1)*(1-u)+sample(i+1,j+1)*u)*v
}
for(let y=0;y<256;y++)for(let x=0;x<256;x++){
 let i=(y*256+x)*4
 grain[i]=156*field(x,y,32)+66*field(x,y,8)+33*field(x,y,4)
 grain[i+1]=168*field(x,y,2,32)+87*field(x,y,1,8)
 grain[i+2]=161*field(x,y,2)+94*noise[i/4]
 grain[i+3]=128+54*cos(x*PI/2)+46*cos(y*PI/2)+24*sin((x+y)*PI/4)
}
const yarn=new T.DataTexture(grain,256,256)
yarn.wrapS=yarn.wrapT=T.RepeatWrapping
yarn.magFilter=T.LinearFilter;yarn.minFilter=T.LinearMipmapLinearFilter
yarn.generateMipmaps=true;yarn.needsUpdate=true
const mat=new T.ShaderMaterial({side:T.DoubleSide,uniforms:{flash:F,rain:W,clock,yarn:{value:yarn}},vertexShader:`
attribute vec4 tint;
attribute vec3 rest,loom;
varying vec4 c;
varying vec3 P,N,D,L;
void main(){
vec4 p=modelViewMatrix*vec4(position,1.);
P=rest;N=normalMatrix*normal;D=-p.xyz;c=tint;L=loom;
gl_Position=projectionMatrix*p;
}`,fragmentShader:`
uniform float flash,rain,clock;
uniform sampler2D yarn;
varying vec4 c;
varying vec3 P,N,D,L;
float sat(float x){return clamp(x,0.,1.);}
float hash(vec2 p){
 vec3 q=fract(p.xyx*vec3(.1031,.1030,.0973));
 q+=dot(q,q.yzx+33.33);
 return fract((q.x+q.y)*q.z);
}
// Filter small repeating elements at grazing angles.
float ridge(float phase,float spread){
 return cos(phase*6.283185)*(1.-smoothstep(.16,.72,spread));
}
void main(){
vec3 n=normalize(N),v=normalize(D);
if(dot(n,v)<0.)n=-n;
vec3 b=c.rgb;
float w=c.a;
int id=int(L.z+.5);
vec2 uv=L.xy;
vec2 st=vec2(P.x+.43*P.z,P.y+.18*P.z);
float radius=length(P.xz);
if(id==1)st=vec2(uv.x*768.,radius);
if(id==2||id==3)st=vec2(uv.x*224.,uv.y*40.);
if(id==4)st=uv*vec2(26.,32.);
if(id==6)st=uv.yx*vec2(86.,560.);
if(id==7)st=uv*vec2(458.,284.);
if(id==8)st=uv*vec2(1250.,387.);
if(id==9)st=uv*vec2(160.,468.);
vec2 fw=fwidth(st),du=fwidth(uv);
vec4 tex=texture2D(yarn,st/205.)-.5;
vec4 fine=texture2D(yarn,st/90.)-.5;
float cloud=tex.r,fil=tex.g,grit=tex.b;
vec3 tx=dFdy(st.y)*dFdx(D)-dFdx(st.y)*dFdy(D);
tx=tx*inversesqrt(.000000000001+dot(tx,tx));
vec3 ty=cross(n,tx);
float rough=.79,metal=0.,ink=0.,spec=.12,relief=.025,slant=0.;
float soak=rain*(.43+.57*sat(n.y+.08));
float dye=1.+.18*cloud+.07*grit;
if(w<0.){
 vec2 p=P.xy;
 if(w< -1.5){
  p.x=abs(p.x);
  p.y+=.245*p.x+sin(p.x*.035)*5.;
  float y=mod(p.y-8.,52.);
  float x=mod(p.x+.4*p.y,48.)-24.;
  float dist=length(vec2(x,y-43.));
  float rings=min(abs(dist-20.),abs(dist-12.));
  float mark=min(max(rings,y-40.),abs(y-44.));
  if(p.y>665.&&p.y<768.&&p.x>69.&&P.z>5.)ink=(1.-smoothstep(2.,4.,mark))*(P.x>0.?.81:.18);
 }else{
  float cres=max(length(p-vec2(40.,273.))-47.,46.-length(p-vec2(21.,255.)));
  if(P.z>48.)ink=1.-smoothstep(-.7,.7,cres);
  if(P.z>52.&&abs(p.x-36.)+abs(p.y-329.+sin(p.x*.073)*2.+cloud*4.)*8.<50.)ink=.8;
 }
 b=mix(b,vec3(.95,.68,.31)*(1.+cloud*.3+fine.r*.22+grit*.2),ink);
 
}
if(id==10){if(rain<.23)discard;b*=.6+.4*rain;}
if(id==1){
 // Nested straw courses with offset butt joints and fine radial reeds.
 float y=(radius-36.)/23.+.09*cloud;
 float x=uv.x*40.+.45*floor(y);
 float seam=abs(fract(x+.5)-.5);
 float overlap=fract(y);
 float a=max(.027,fw.y/23.);
 float join=smoothstep(.015,.085+fw.x/42.,seam);
 float edge=smoothstep(.02,.09+a,overlap);
 float reed=ridge(st.x/5.33+.25*cloud,fw.x/5.33);
 dye*= (.74+.26*join)*(.77+.23*edge)*(1.06+.35*fil+.068*reed+.24*(hash(vec2(floor(x+.5),floor(y)))-.5));
 dye+=.15*smoothstep(.82,.97,overlap);
 rough=.66;spec=.2;relief=.16;slant=.06*reed;
}else if(id==2||id==3){
 // Burnished lacquer separated from the exposed gilt edges.
 metal=id==2?.46:.84;
 rough=id==2?.38:.32;spec=.34;
 float stria=texture2D(yarn,st.yx*vec2(.009,.002)).g-.5;
 dye*=1.+.13*stria+.23*fine.r+.16*grit;
 relief=.058;slant=.05*stria;
 if(id==2){
  float edge=min(uv.y,1.-uv.y);
  float wear=(1.-smoothstep(.017,.046+du.y,edge))*(.33+tex.r+.5*fine.r);
  b+=max(wear,0.)*vec3(.24,.17,.10);
  b*=.74+.26*smoothstep(.22,.53,uv.y);
 }
}else if(id==4){
 float twist=uv.x*4.+uv.y*6.;
 float braid=ridge(twist,du.x*4.+du.y*6.);
 dye*=1.+.25*braid+.24*fil;slant=.1*braid;relief=.11;rough=.72;
}else if(id==5){
 // Small warm reflected bounce on skin below the brim.
 dye=1.+.095*cloud+.06*grit;
 b+=vec3(.065,.016,.008)*(1.-sat(n.y));
 if(P.y<150.)b*=.62+.38*smoothstep(99.,121.,P.y);
 spec=.13;rough=.67;soak*=.45;
}else{
 dye*=1.+.16*fil+.14*tex.a+.11*fine.r;
 rough=.84-.26*ink;spec=.09+.18*ink;relief=.085;
 if(id==6){
  float d=min(uv.y,1.-uv.y);
  float seam=1.-smoothstep(.008,.018+du.y*.5,abs(d-.053));
  b+=vec3(.21,.088,.028)*seam*(.66+.34*ridge(st.y/9.,fw.y/9.));
  dye*=1.+.36*cloud+.16*fil;
  if(uv.x>.68&&cloud+.37*fine.r>.495-.26*(uv.x-.68))discard;
 }
 if(id==7||id==8){
  float d=1.-uv.y;
  float seam=1.-smoothstep(.003,.006+du.y,abs(d-.041));
  b+=vec3(.078,.058,.04)*seam*(.63+.37*ridge(st.x/10.,fw.x/10.));
  dye*=.71+.29*smoothstep(.01,.32,uv.y);
 }
 if(id==9){rough=.28;spec=.32;metal=.39;relief=.025;}
}
float coverage=1.-smoothstep(1.,3.6,max(fw.x,fw.y));
float bead=0.;
if(id==1||id==2||id==9){
 vec2 cell=st/17.;
 vec2 index=floor(cell);
 float seed=hash(index);
 vec2 center=vec2(.18+.62*seed,.49+.24*sin(seed*79.+clock*1.6));
 vec2 q=(fract(cell)-center)*vec2(1.,.73);
 bead=rain*coverage*smoothstep(.45,.8,seed)*(1.-smoothstep(.033,.096,length(q)));
 slant+=bead*q.y*4.;
}
n=normalize(n+tx*(relief*(fil+.54*grit)+bead*.16)+ty*(slant+relief*tex.a));
float nv=sat(dot(v,n));
vec3 l=normalize(vec3(.7,.86,.57));
float k=dot(n,l);
float rim=pow(1.-nv,2.1);
float left=sat(dot(n,normalize(vec3(-1.,.5,-.38))));
float right=sat(dot(n,normalize(vec3(1.,.52,-.45))));
vec3 light=vec3(.68,.69,.77)+vec3(.51,.43,.34)*sat(k)+.1*smoothstep(.12,.17,k);
float damp=soak*clamp(.9+.46*cloud+.24*fine.r,.38,1.);
rough=clamp(rough+.12*cloud-.26*damp,.14,1.);
vec3 a=b*dye*light*(1.+(.066-.20*damp)*(1.-metal));
vec3 moon=vec3(.1,.73,1.24),fire=vec3(1.14,.71,.17);
a+=moon*pow(left,2.35)*(.5+.64*rim);
a+=fire*pow(right,2.25)*(.47+.78*rim);
vec3 r=reflect(-v,n);
vec3 env=mix(fire,moon,smoothstep(-.54,.71,r.y-r.x*.54));
float band=1.-smoothstep(.065,.25+.24*rough,abs(r.y-.38+.21*r.x));
float shine=pow(sat(dot(n,normalize(v+l))),mix(106.,20.,rough));
a+=mix(vec3(1.,.96,.9),b,metal*.58)*shine*(spec+.25*damp);
a+=env*(rim*(.027+.10*damp+.12*metal)+(.12+.10*damp)*metal*band+.074*damp*band);
a+=vec3(.78,.89,1.)*bead*(.23+.38*sat(n.y));
a+=vec3(.58,.8,1.)*flash*(.17+.6*sat(n.y)+rim*.24);
gl_FragColor=vec4(pow(max(vec3(.001),a),vec3(2.2)),1.);
}`})
let seed=221,R=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
const vec=a=>new V(...a),add=(a,b,k=1)=>vec(a).addScaledVector(vec(b),k).toArray(),mix=(a,b,k)=>vec(a).lerp(vec(b),k).toArray()
const world=([x,y,z])=>new V(x*(1-z/1560),Math.max(0,910-y+(y-455)*z/1560*Math.min(1,(910-y)/100)),z).multiplyScalar(1/477)
let A,batches=[]
function part(name,p,parent=root){
let g=new T.Group();parent.add(g);g.o=world(p);g.position.copy(g.o).sub(parent.o||new V());joints[name]=g
g.data=[[],[],[],[],[]];batches.push(g);A=g;return g}
const black=0x17141b,edge=0x35292a,iron=0x292831,gold=0xe3a046,bronze=0x98521d,red=0x9c2012,scarlet=0xcf3417,maroon=0x59110f,skin=0xb96341,shade=0x783528,robe=0x252536,silk=0x35323a,linen=0xd8b48b,rope=0x9d7859
let role=0
function tri(a,b,d,col,w=.1,j=1){
let id=role||(col==gold||col==bronze?3:col==skin||col==shade?5:col==rope||col==red||col==scarlet?4:w>=.35?2:0)
for(let point of [a,b,d])A.data[4].push(point.U||0,point.V||0,id)
let [p,n,c,r]=A.data, u=world(a).sub(A.o),v=world(b).sub(A.o),t=world(d).sub(A.o)
p.push(...u.toArray(),...v.toArray(),...t.toArray());r.push(...a,...b,...d)
let q=v.sub(u).cross(t.sub(u)).normalize().toArray()
for(let i=0;i<3;i++){n.push(...q);c.push((col>>16)*j/255,(col>>8&255)*j/255,(col&255)*j/255,w)}
}
function quad(a,b,c,d,col,w,j=1){tri(a,b,d,col,w,j);tri(b,c,d,col,w,j*(.97+.06*R()))}
function grid(f,m,n,col,w=.1,rough=.1){
let prev
for(let y=0;y<=n;y++){let row=[]
for(let x=0;x<=m;x++){let point=f(x/m,y/n,x,y);point.U=x/m;point.V=y/n;row.push(point);if(y*x)quad(prev[x-1],prev[x],row[x],row[x-1],typeof col=='function'?col(x-1,y-1):col,w,1-rough*R())}
prev=row}}
function oval(p,s,c,w=.13,m=10,n=7){
grid((u,v)=>add(p,[s[0]*cos(tau*u)*sin(PI*v),s[1]*cos(PI*v),s[2]*sin(tau*u)*sin(PI*v)]),m,n,c,w)}
function loft(rows,c,w=.1,m=24,fold=0,k=6){
grid((u,v,i,j)=>{let [x,y,z,a,b,d=0,h=0,f=fold]=rows[j],t=u*tau,r=1+f*cos(k*t+.22*y/100)
return [x+a*sin(t)*r,y+d*sin(t)+h*cos(k*t+.25),z+b*cos(t)*r]},m,rows.length-1,c,w,.155)}
function axes(a,b){
let d=vec(b).sub(vec(a)).normalize(),x=new V(d.y,-d.x,0).normalize()
if(!x.length())x.set(1,0,0);return [x.toArray(),x.cross(d).normalize().toArray()]}
function sweep(a,b,rows,c,w=.12,m=12,start=0,span=tau){
let [x,z]=axes(a,b)
let at=(t,r,h=r,o=0)=>add(add(mix(a,b,t),x,r*sin(o)),z,h*cos(o))
grid((u,v,i,j)=>{let [t,r,h=r,f=0,l=0]=rows[j],o=start+span*u
return at(t+l*cos(3*o),r+f*cos(o*5),h+f*cos(o*5),o)},m,rows.length-1,c,w,.125)
return (t,r,o)=>at(t,r,r,o)}
function bar(a,b,r,c,w=.15,s=r,m=8){return sweep(a,b,[[0,.01],[0,r],[1,s],[1,.01]],c,w,m)}
function path(ps,r,c,w=.2,m=6){for(let i=1;i<ps.length;i++)bar(ps[i-1],ps[i],Array.isArray(r)?r[i-1]:r,c,w,Array.isArray(r)?r[i]:r,m)}
function ring(p,r,b,c,w=.5,m=20,n=6){
grid((u,v)=>add(p,[sin(u*tau)*(r+b*cos(v*tau)),cos(u*tau)*(r+b*cos(v*tau)),b*sin(v*tau)]),m,n,c,w)}
function tassel(x,y,z,s){
bar([x,y,z],[x,y+16*s,z],3*s,maroon)
oval([x,y+14*s,z],[6*s,6*s,6*s],scarlet)
for(let i=-3;i<=3;i++)bar([x+i*s,y+19*s,z],[x+i*3*s+3*s,y+(57+5*R())*s,z+3*cos(i)*s],2*s,i%2?red:scarlet,.1,2.2*s,5)
}
let hip=part('Hips',[0,420,0])
let legs=[]
for(let i of [-1,1]){
let ankle=[i*184,833,0],knee=[i*135,669,0],foot=part(i<0?'Right foot':'Left foot',ankle)
for(let j=0;j<3;j++){
let y=906-6*j
loft([[i*207,y-4,21,47,81],[i*207,y+3,21,48,82],[i*207,y+4,21,2,3]],j==0?black:j==1?rope:bronze,.14,22)}
for(let k=-6;k<=6;k++)bar([i*207+k*6,895,21+80*cos(k*.14)],[i*207+k*6,905,21+80*cos(k*.14)],2,rope)
oval([i*193,866,11],[36,37,56],black)
for(let j=0;j<5;j++){
let p=[i*(184+j*14),883,76-3*j]
oval(p,[j?8:14,11,21],shade)
oval(add(p,[0,-2,12]),[j?6:12,7,10],skin)}
oval([i*208,877,44],[42,21,33],iron)
for(let j of [-1,1])path([[i*196,891,95],[i*197,874,75],[i*(210+j*30),856,46],[i*(200+j*40),886,23]],5,rope)
bar([i*177,800,-5],[i*190,869,7],22,iron,.2,25)
let leg=part(i<0?'Right shin':'Left shin',ankle)
bar(knee,ankle,45,linen,.1,20,16)
for(let j=0;j<8;j++){
let t=.43+j*.078,r=46-24*t,p=mix(knee,ankle,t)
bar(p,add(p,[i*(j%2?6:-2),11,0]),r,j==3||j==6?maroon:0xbfa080,.12,r-1,12)}
path([[i*142,747,30],[i*183,785,30],[i*155,811,24]],3,red)
let thigh=part(i<0?'Right knee':'Left knee',knee,leg)
sweep([i*69,430,0],knee,[[0,50],[.55,81,85,11],[1,83,94,12],[1.24,72,75,8,.046],[1.36,50,48,5],[1.38,26]],robe,.06,24)
legs.push([leg,thigh])}
A=hip
loft([[0,402,0,81,82],[0,516,0,153,114],[0,674,0,179,125],[0,791,-4,139,134,0,26],[0,787,-4,126,119,0,26],[0,699,-4,148,101]],0x25222b,.05,56,.115,14)
role=8
grid((u,v,i,j)=>{
let t=(u-.5)*tau,s=sin(t),f=1+.085*cos(12*t+.18*v),y=417+v*(276+127*pow(abs(cos(t)),5)+20*sin(5*t)+16*cos(12*t))
return [(92+137*v)*s*f,y,(89+55*v)*cos(t)*f+8]},72,6,0x343039,-2,.17)
for(let i of [-1,1])grid((u,v)=>{let t=.4+u*1.55
return [i*(75+154*v)*sin(t),418+v*(285+27*cos(3*t)+15*sin(6*t)),(111+59*v)*cos(t)+10*v*cos(8*t)]},20,4,0x3e3640,-2)
role=0
let chest=part('Spine',[0,403,0],hip)
loft([[0,147,0,42,46],[0,190,0,110,66],[0,250,0,133,87],[0,319,0,114,92,4,6],[0,350,0,112,85,-6,5],[0,364,0,101,80,3,4],[0,402,0,89,77]],silk,-1,32,.047,8)
bar([0,120,0],[0,246,0],33,shade)
for(let i of [-1,1]){
let a=[i*52,165,57],b=i<0?[8,257,100]:[-77,371,95]
grid((u,v)=>add(mix(a,b,v),[(u-.5)*48,0,4*sin(PI*u)+11*sin(PI*v)]),5,4,x=>x==0&&i>0?linen:x==4?black:iron)}
A=hip
for(let j=0;j<5;j++)loft([[0,373+j*9,0,99,92,j%2?5:-7,3],[0,379+j*9,0,103,97,j%2?4:-6,2],[0,390+j*9,0,98,95,j%2?4:-7,3]],j==4?edge:linen,.11,28)
path([[-67,419,99],[0,431,110],[56,446,102],[100,431,41]],5,maroon)
ring([55,486,137],19,4,gold)
path([[57,444,104],[54,460,130],[55,472,141]],4,red)
for(let i of [-1,1])tassel(55+i*10,504,147,1.14)
for(let j=0;j<2;j++){
let p=[-34,396,115],b=j?[-48,589,205]:[-111,523,161]
let f=(u,v)=>add(mix(p,b,v),[(u-.5)*(16+54*v),-(u-.5)*37*v,sin(u*10)*6+8*sin(PI*v)])
grid(f,8,6,linen)
for(let v of [.91,.96])path([0,.25,.5,.75,1].map(u=>add(f(u,v),[0,0,5])),2,bronze)
path([[.5,.56],[.8,.7],[.5,.84],[.2,.7],[.5,.56]].map(([u,v])=>add(f(u,v),[0,0,9])),4,bronze)}
oval([-40,400,119],[25,17,19],rope)
for(let j=0;j<3;j++)bar([-46+j*6,415,127],[-38+j*6,387,129],8,linen)
let arms=[]
for(let i of [-1,1]){
let a=[i*110,218,0],b=i<0?[-145,375,72]:[175,339,65],d=i<0?[-178,478,124]:[96,388,183]
let shoulder=part(i<0?'Right shoulder':'Left shoulder',a,chest)
role=7
let f=sweep(add(a,[0,0,-15]),add(b,[0,0,-73]),[[-.28,19],[.04,61,60,6],[.45,74,75,9,.06],[.62,65,75,7,.07],[.91,86,92,10,.08],[1.25,91,77,11,.15],[1.21,77,62,8,.15],[.75,36]],(x,y)=>y>4?black:robe,.1,30)
role=0
let elbow=part(i<0?'Right elbow':'Left elbow',b,shoulder)
bar(b,d,33,black,.3,17)
let E=t=>mix(b,d,t)
for(let j=0;j<3;j++){
let t=.06+j*.31,r=34-j*5
bar(E(t),E(t+.32),r,iron,.65,r-5,14)
bar(E(t),E(t+.05),r+1,maroon,.3,r,14)
bar(E(t+.06),E(t+.07),r,gold,.65,r,14)}
bar(E(.92),d,21,edge,.25,19)
let hand=part(i<0?'Right wrist':'Left wrist',d,elbow)
arms.push([shoulder,elbow,hand])
if(i<0){
oval([-180,504,122],[18,27,15],skin)
for(let j=0;j<4;j++){
let x=-194+j*7,y=519-abs(j-1)*3,z=117-j*4
path([[x,505,z],[x-5,y+13,z+4],[x-3,y+29,z+6],[x+8,y+40,z+9]],[6,6,5,4],j<2?skin:shade)}
path([[-173,494,119],[-165,509,127],[-162,535,129],[-159,540,126]],[10,9,6,5],skin)
}else{
oval([69,402,209],[30,21,20],skin)
for(let j=0;j<4;j++){
let x=56+10*j,y=389+j*6
path([[x+6,y,214],[x-1,y+11,233],[x-12,y+24,237],[x-22,y+27,221]],[8,7.5,6.6,6],skin,.2,8)}
path([[66,388,210],[52,391,226],[42,406,232]],[11,10,7],skin)
let h=[-59,344,229],q=[85,438,204],end=[369,740,25],H=t=>mix(h,q,t)
bar(h,q,11,black,.27,12)
for(let j=0;j<10;j++){
let t=j*.064
let diamond=(a,b)=>add(H(t+a),[-.55*b,.84*b,11.6])
quad(diamond(0,0),diamond(.032,4.6),diamond(.064,0),diamond(.032,-4.6),linen,.22)
for(let s of [-1,1])bar(add(H(t),[-4*s,6*s,8]),add(H(t+.072),[4*s,-6*s,8]),2.65,rope,.25)}
for(let [t,r,l,c] of [[0,14,.05,bronze],[.046,14,.01,gold],[.61,14,.04,bronze],[.64,28,.037,gold],[.652,29,.021,edge],[.95,20,.053,gold]])bar(H(t),H(t+l),r,c,.65,r,20)
let S=t=>add(mix(q,end,t),[9*sin(t*PI),-9*sin(t*PI),0])
role=9
for(let j=0;j<8;j++)bar(S(j/8),S((j+1)/8),14-j*.5,black,.53,14-j*.5,14)
role=0
for(let t of [.01,.04,.15,.17,.94,.96])bar(S(t),S(t+(t==.96?.046:.013)),t>.9?13:16,t==.15?bronze:gold,.6,t>.9?13:16,14)
}
}
A=arms[1][0]
for(let j=0;j<4;j++){
let a=[101+17*j,176+28*j,26],b=add(a,[16,36,0]),r=66+j*3
let f=sweep(a,b,[[0,r-9],[.1,r],[1,r+7],[1,r-2]],iron,.52,18,-1.06,3.48)
for(let t of [.87,1])sweep(a,b,[[t-.1,r+8],[t,r+9]],t==1?bronze:black,.48,18,-1.06,3.48)
for(let k=0;k<6;k++){
let u=-.93+k*.54
bar(f(.08,r+2,u),f(.86,r+8,u),2.5,black,.5)
oval(f(.8,r+10,u),[3,3,3],gold,.7,6,4)
if(k%2){
bar(f(.51,r+9,u),f(1.19,r+11,u),3,red)
for(let sign of [-1,1]){
let a=f(.61,r+10,u+.14*sign),b=f(.86,r+13,u+.015*sign)
bar(a,b,1.62,scarlet,.2,1.44,6)
oval(a,[2.6,2.6,2.6],bronze,.56,6,4)
}
}
if(k<5)bar(f(.93,r+12,u+.08),f(.93,r+12,u+.46),1.62,maroon,.22,1.62,5)}
}
tassel(108,267,94,1.1)
for(let i of [-1,1])ring([103+9*i,239+6*i,94],9,2,red)
A=chest
let scarf=part('Scarf',[-62,198,-45],chest)
for(let j=0;j<3;j++){
role=6
let end=[[-614,411,-126],[-544,281,-160],[-454,429,-219]][j]
grid((u,v,i,k)=>{let a=add(mix([-53,185+j*9,-43],end,u),[0,(j==1?1:-1)*56*sin(PI*u)+15*sin(6*u)+6*sin(12*u+2*v),30*sin(u*7)])
return add(a,[u**5*(R()*37+115*v+24*sin(v*18)),(.5-v)*(52+56*sin(u*PI))*(1-u**3),14*sin(v*8+u*4)])},20,9,(x,y)=>j==2?maroon:(y%4==1?scarlet:red),.08,.26)}
role=0
A=chest
for(let j=0;j<3;j++)loft([[0,145+j*14,0,69+j*7,56+j*12,-14,3],[0,159+j*14,0,76+j*8,68+j*11,-8-j*10,4],[0,178+j*13,0,60+j*6,62+j*11,-16-j*8,5]],(i,k)=>k?0x82150c:0xb22a12,.09,24,.06)
let head=part('Neck',[0,152,0],chest)
oval([4,101,9],[49,63,48],black,.18,18,12)
loft([[4,69,16,35,33],[4,94,18,39,40],[4,109,18,37,36],[4,123,18,36,40],[4,142,18,30,33],[4,159,22,12,22]],skin,.16)
for(let i of [-1,1]){
for(let j=0;j<16;j++){
let x=37+R()*14,y=73+R()*39,z=-33+R()*71
path([[4+i*31,y-20,z],[4+i*x,y+4,z+8],[4+i*(x+R()*27),y+9+R()*28,z+12]],[10,7,0],j%3?black:0x2a2021,.19)}
oval([4+i*38,116,15],[6,11,7],shade)
let p=(x,y,z)=>[4+i*x,y,z]
tri(p(5,115,60),p(30,104,49),p(15,96,59),shade)
tri(p(5,114,64),p(29,106,57),p(18,120,63),0xffe6c7)
oval(p(16,113,64),[3.8,4.1,2],black,.2)
oval(p(15,112,66),[1.2,1,1],linen)
path([p(4,112,61),p(19,103,60),p(31,99,48)],[2,5,1],black)
path([p(6,114,66),p(18,109,65),p(28,105,59)],[1,1.6,.3],black)
path([p(4,79,54),p(29,90,54),p(34,125,46)],[9,7,0],black)
tri(p(1,105,57),p(9,128,59),p(0,125,71),i>0?skin:shade)
}
loft([[4,120,16,37,27],[4,131,17,38,49],[4,151,21,27,39],[4,165,24,12,25],[4,167,26,3,20]],black,.37,16)
for(let i of [-1,1]){
path([[4,123,70],[4+i*16,129,63],[4+i*31,125,48],[4+i*38,115,26]],[1.4,2,2,1],edge,.55)
path([[4,123,70],[4+i*17,129,63],[4,151,63]],[1,1,1],iron)
tri([4,123,70],[4+i*17,129,63],[4,151,63],iron,.4)
path([[4+i*33,130,48],[4+i*24,141,58],[4+i*15,145,61],[4+i*20,151,57]],[1.6,2,1,1],bronze,.65)}
let hat=part('Kasa',[0,73,0],head)
hat.rotation.z=.127;hat.position.y+=.006
role=1
loft([[0,100,0,159,159],[0,92,0,155,155],[0,34,0,34,34],[0,20,0,9,9]],(x,y)=>y==0?edge:(x%4?0x93522a:0xb6753a),.2,48,.007,16)
role=0
loft([[0,99,0,159,159],[0,95,0,113,113],[0,81,0,34,34]],0x3b2218,.05,48)
for(let j=0;j<5;j++){
let r=149-j*23,y=92-(155-r)*.48
loft([[0,y+.1,0,r+2,r+2],[0,y-1.25,0,r+1,r+1]],j%3?0x804820:0x492519,.28,48)}
for(let j=0;j<40;j++){
let a=j*tau/40,p=(r,y)=>[r*sin(a),y,r*cos(a)]
bar(p(10,20),p(161,96),j%4?1:2,j%4?0xaf7040:edge,.32,1,5)
if(j%3){
let tip=p(157,101+R()*10)
role=10;bar(p(156,99),tip,.66,0x8199ab,.76,.38,5)
oval(tip,[1,1.7,1],0xa5c9da,.75,5,3);role=0
}}
oval([0,16,0],[12,10,12],black)
for(let i of [-1,1]){
path([[0,24,9],[i*31,43,43],[i*76,91,133]],[3,3,3],edge)
bar([0,20,8],[i*37,16,4],2,black,.27,4)}
// Crossed sash staves raised just above the reed face.
for(let i of [-1,1]){
 let pts=[]
 for(let k=0;k<=7;k++){
 let x=126*k/7,z=8+88*k/7
 pts.push([i*x,16+.475*Math.hypot(x,z),z])
 }
 path(pts,2.4,edge,.26,5)
}
for(let g of batches){
let geo=new T.BufferGeometry()
;['position','normal','tint','rest','loom'].forEach((k,i)=>geo.setAttribute(k,new T.Float32BufferAttribute(g.data[i],i==2?4:3)))
g.add(new T.Mesh(geo,mat));delete g.data}
function update(t,p,flash,wet=1){
W.value=wet;clock.value=t
F.value=flash
let a=sin(2.1*t)
hip.position.x=.047*p
chest.rotation.set(.015*a+.09*p,-.24*p,-.018*a-.058*p)
head.rotation.set(.017*a-.072*p,.21*p+.031*sin(t),.036*p)
scarf.rotation.set(.06*sin(3*t),.083*cos(t*2),.049*sin(3*t))
for(let j=0;j<2;j++){
let [s,e,h]=arms[j],[l,k]=legs[j]
l.rotation.z=-.06*p;k.rotation.z=.011*p
s.rotation.x=j?-.16*p:-.54*p
s.rotation.z=(j?.12:.15)*p+.016*a
e.rotation.x=(j?-.1:-.38)*p
e.rotation.z=(j?-.14:1.13)*p
h.rotation.set(.1*p,j?.22*p:-.2*p,j?.24*p:.32*p)
}}
update(0,0,0)
return {root,update,joints}
}
