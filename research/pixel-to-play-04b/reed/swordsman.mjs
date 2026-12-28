export function build(T){
const root=new T.Group,joints={},V=(...a)=>new T.Vector3(...a),v=p=>V(...p),A=p=>p.toArray(),add=(a,b)=>A(v(a).add(v(b))),mix=(a,b,t)=>A(v(a).lerp(v(b),t)),{PI,sin:S,cos:C}=Math,P=2*PI,
// One periodic material tile. Channels hold wash, scuffs, split fibres and bead glints.
grain=(()=>{
let size=128,seed=83,rand=()=>((seed=seed*16807%2147483647)/2147483647)
let data=new Uint8Array(size*size*4),table=Float32Array.from({length:size*size},rand)
function noise(x,y,f,g=f){
x*=f;y*=g
let i=Math.floor(x),j=Math.floor(y),u=x-i,w=y-j
let h=(a,b)=>table[(a%f)+128*(b%g)]
return ((1-u)*h(i,j)+u*h(i+1,j))*(1-w)+((1-u)*h(i,j+1)+u*h(i+1,j+1))*w}
for(let j=0,k=0;j<size;j++)for(let i=0;i<size;i++){
let x=i/size,y=j/size,b=noise(x,y,8),v=rand()
data[k++]=255*(b*.5+.31*noise(x,y,16)+.19*noise(x,y,32))
data[k++]=255*(v*.61+.39*noise(x,y,64))
data[k++]=255*(noise(x+.015*b,y,80,6)*.75+.25*v)
data[k++]=0}
for(let i=0;i<94;i++){
let x=4+Math.floor(rand()*120),y=4+Math.floor(rand()*120),r=.63+rand()*1.6
for(let j=-3;j<=3;j++)for(let k=-3;k<=3;k++){
let d=Math.hypot(j*.79,k)/r
if(d<=1)data[4*((y+j)*128+x+k)+3]=255*(.56-.39*j/r-.17*k/r)
}}
let a=new T.DataTexture(data,size,size);a.wrapS=a.wrapT=T.RepeatWrapping;a.magFilter=T.LinearFilter;a.minFilter=T.LinearMipmapLinearFilter;a.generateMipmaps=true;a.needsUpdate=true;return a
})(),
mat=new T.ShaderMaterial({side:T.DoubleSide,uniforms:{grain:{value:grain},wet:{value:1},flash:{value:0}},vertexShader:`
attribute vec4 dye,surface,fiber;
varying vec4 col,st,tanU; varying vec3 n,p,q;
uniform float wet;void main(){col=dye;st=surface;tanU=vec4(mat3(modelMatrix)*fiber.xyz,fiber.w);q=position;p=(modelMatrix*vec4(position,1.)).xyz;if(dye.w>.96&&wet<.34)p=modelMatrix[3].xyz;n=mat3(modelMatrix)*normal;gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}`,
fragmentShader:`
varying vec4 col,st,tanU;varying vec3 n,p,q;
uniform float flash,wet;uniform sampler2D grain;
float sat(float v){return clamp(v,0.,1.);}
float wave(float x){return sin(6.28318*x)*(1.-smoothstep(.16,.61,fwidth(x)));}
void main(){
vec3 N=normalize(n),U=tanU.xyz,D=cross(N,U),V=normalize(cameraPosition-p);
if(dot(V,N)<0.)N=-N;
vec3 F=normalize(cross(dFdx(p),dFdy(p)));

int k=int(tanU.w+.5);
bool steel=k==2,brass=k==3,straw=k==4,skin=k==5,cord=k==6,cloth=k==1||k==7||k==8||k==9;
N=normalize(mix(N,F,skin?.18:steel?.19:.43));
vec2 uv=st.xy,xy=st.zw;
vec4 g=texture2D(grain,uv*5.3),a=texture2D(grain,uv*2.1+vec2(.31,.27));
float wash=a.r-.5,dust=g.g-.5,fiber=g.b-.5,grainy=g.r-.5;
float m=col.w,edge=0.,patina=0.,ao=1.,gloss=0.;
vec3 dye=col.rgb;
float t=1.01+.37*wash+.23*grainy+.23*dust;
float rain=wet*(.19+.81*smoothstep(-.27,.89,N.y));
vec2 slope=vec2(fiber,dust)*.042;
if(cloth){
float weft=wave(uv.y*282.),warp=wave(uv.x*296.);
float twill=wave(uv.x*92.+uv.y*62.);
t+=.048*(weft+warp)+.05*twill+.18*fiber;
slope+=vec2(warp+.4*twill,weft)*.025;
if(k==7||k==8){
float dist=k==7?min(xy.x,1.-xy.x)*.077:min(xy.y,1.-xy.y)*.143;
float hem=1.-smoothstep(.002,.006,dist);
float tick=wave((k==7?uv.y:uv.x)*89.);
t+=hem*(.25+.32*tick)-.21*(1.-smoothstep(.0,.0025,abs(dist-.006)));
if(k==7)ao*=.75+.25*smoothstep(.0,.21,xy.y);
if(k==8){
float wear=smoothstep(.5,.99,xy.x);
t*=.89+.24*xy.y+wear*(wash+.4*grainy);
dye+=vec3(.07,.018,.002)*wear*hem;
}}
if(k==9)ao*=mix(.56,1.,smoothstep(.0,.32,xy.y));
m=.017;gloss=.012+.047*rain;
}else if(cord){
float rope=wave(uv.y*170.+xy.x*4.);
t+=.24*rope+.3*fiber;
slope.y+=.117*rope;
m=.102;gloss=.037;
}else if(straw){
float y=xy.y*6.+.021*wash,j=fract(y);
float lip=smoothstep(.925,1.,j),cut=1.-smoothstep(.018,.12,j);
float stalk=wave(xy.x*6.+.14*grainy+.29*floor(y));
float side=min(xy.x,1.-xy.x);
ao*=.68+.32*smoothstep(.01,.14,side);
t+=.17*stalk+.51*fiber+.23*lip-.43*cut+.16*wash;
slope+=vec2(.082*stalk+.18*fiber,.15*lip-.23*cut);
m=.064;gloss=.023+rain*.094;dye*=vec3(1.13,1.10,.93);
}else if(steel||brass){
float polish=wave(uv.y*215.+.44*wash);
t+=.26*fiber+.09*polish;
slope+=vec2(.086*fiber,.022*polish);
patina=smoothstep(.16,.36,grainy+.33*dust);
if(steel&&m>.60&&m<.64){
float d=min(xy.x,1.-xy.x);
edge=(1.-smoothstep(.0,.085,d))*(.53+fiber);
ao=.46+.54*smoothstep(.09,.47,xy.y);
ao*=.78+.22*smoothstep(.04,.16,d);
slope.x+=sign(xy.x-.5)*.33*edge;
dye+=vec3(.14,.083,.04)*edge;
}
gloss=max(.03,(brass?.42:.17)+rain*.17-.15*patina);
dye*=brass?1.04:.72;
}else if(skin){
t=1.+.22*wash+.115*dust;
float face=smoothstep(.022,.104,q.y)*step(.035,q.z);
if(m>.001)ao*=mix(1.,.45,face);
dye+=vec3(.04,.003,.0)*sat(-N.y+.2);
gloss=.045+.08*rain;m=.025;
}else{gloss=.025+m*.14;t+=.23*fiber;}
N=normalize(N+slope.x*U+slope.y*D);
vec3 L=normalize(vec3(.73,.57,.65)),B=normalize(vec3(-1,.45,-.45)),W=normalize(vec3(1,.42,-.56));
vec3 R=reflect(-V,N),moon=vec3(.048,.46,.92),fire=vec3(1.,.414,.064),key=vec3(1.,.784,.52);
float r=pow(1.-sat(dot(N,V)),2.);
float l=dot(L,N),b=sat(dot(N,B)),w=sat(dot(N,W));
float light=smoothstep(-.35,.9,l)*.7+smoothstep(.5,.63,l)*.27;
t*=1.-rain*(cloth?.29:.17);
vec3 c=dye*t*ao*(vec3(.29,.29,.36)+vec3(.79,.61,.48)*light+flash*1.9);
c+=(moon*b*b+fire*w*w)*(r*1.41+.153+m*.18)*t*ao;
float sharp=mix(12.,58.,sat(gloss+.59*rain));
float hl=pow(sat(dot(L,R)),sharp);
vec3 tint=brass?vec3(1.,.57,.19):key;
float strip=pow(sat(dot(R,normalize(vec3(.53,.28,.81)))),10.);
if(brass||steel){
float line=1.-smoothstep(.008,.097,abs(R.x-.55));
float slit=1.-smoothstep(.01,.12,abs(R.x+.69));
vec3 env=tint*(.43*line+.08)*smoothstep(-.57,.22,R.y)+moon*(.42*slit+.068)*smoothstep(-.28,.65,R.y);
c+=env*gloss*ao*(.91+.52*fiber);
}
c+=gloss*(tint*hl+moon*pow(sat(dot(B,R)),sharp*.57)+fire*pow(sat(dot(W,R)),sharp*.62))*ao;
c+=rain*vec3(.28,.51,.82)*smoothstep(.4,1.,R.y)*(r+.046)*(cloth?.27:straw?.24:.46);
float drop=smoothstep(.29,.78,g.a);
c+=rain*drop*(steel||straw||brass?.61:.074)*(moon*b+fire*w+tint*(strip+.22))*ao;
c+=vec3(.23,.54,.85)*flash*(r+.28)*max(0.,N.y+.42);
gl_FragColor=vec4(c,1.);}`})
let g,surface=[],fiber=[],buf=[],colors=[],norm=[],idx=[],seed=79
const rand=()=>((seed=seed*16807%2147483647)/2147483647)
function finish(){
if(!buf.length)return
let geo=new T.BufferGeometry
for(let [k,a,s] of [['position',buf,3],['dye',colors,4],['normal',norm,3],['surface',surface,4],['fiber',fiber,4]])geo.setAttribute(k,new T.Float32BufferAttribute(a,s))
geo.setIndex(idx);g.add(new T.Mesh(geo,mat));surface=[];fiber=[];buf=[];colors=[];norm=[];idx=[]
}
function joint(name,parent,x,y,z){
finish();g=joints[name]=new T.Group;g.name=name;g.o=V(x,y,z);g.position.copy(g.o).sub(parent.o||V());parent.add(g);return g
}
function grid(U,D,c,f,m=0,loop=false,kind=0){
kind=kind||(c===skin?5:c===iron||c===0x352d31||c===black&&m>.4?2:(c===gold||c===bronze)&&m>.29?3:c===ink||c===cloth||c===bone||c===slate||c===0xa18669?1:(c===dark||c===red)&&U<22?6:c===red||c===0x71100f?1:0)
let k=buf.length/3,clr=new T.Color(c),a=[]
for(let j=0;j<=D;j++)for(let i=0;i<=U;i++)a.push(v(f(i/U,j/D,i,j)))
let width=0,length=0
for(let j=0;j<=D;j++)for(let i=0;i<=U;i++){
let b=j*(U+1)+i
if(i)width+=a[b].distanceTo(a[b-1])/(D+1)
if(j)length+=a[b].distanceTo(a[b-U-1])/(U+1)
}
for(let j=0;j<=D;j++)for(let i=0;i<=U;i++){
let b=j*(U+1)+i,H=k+b
let du=a[b+(i<U?1:loop?1-U:0)].clone().sub(a[b-(i?1:loop?1-U:0)]).normalize()
surface.push(width*i/U,length*j/D,i/U,j/D);fiber.push(...A(du),kind)
let n=du.cross(a[b+(j<D?U+1:0)].clone().sub(a[b-(j?U+1:0)])).normalize()
if(n.lengthSq()<.1)n.set(0,1,0)
buf.push(...A(a[b].clone().sub(g.o)));norm.push(...A(n));colors.push(clr.r,clr.g,clr.b,m)
if(j<D&&i<U)idx.push(H,H+1,H+U+1,H+1,H+U+2,H+U+1)
}}
function loft(c,rows,N=16,m=0,mod){
grid(N,rows.length-1,c,(u,d,i,j)=>{
let [y,x,r,s,z=0]=rows[j],a=P*u,p=[x+r*S(a),y,z+s*C(a)]
return mod?mod(p,a,d,j):p
},m,true)}
function ball(c,x,y,z,r,s,d,m=0,N=10){
grid(N,N<=6?4:7,c,(u,t)=>[x+r*S(u*P)*S(t*PI),y-s*C(t*PI),z+d*C(u*P)*S(t*PI)],m,true)}
function tube(c,points,r,m=0,N=7){
let b,frame=[]
points.forEach((p,i)=>{
let h=v(points[Math.min(i+1,points.length-1)]).sub(v(points[Math.max(i-1,0)])).normalize()
if(h.lengthSq()<.001)h=v(points.at(-1)).sub(v(points[0])).normalize()
if(!b)b=Math.abs(h.z)<.85?V(0,0,1):V(1,0,0)
let a=b.clone().cross(h).normalize();b=h.clone().cross(a).normalize();frame.push([a,b])
})
grid(N,points.length-1,c,(u,t,i,j)=>{
let R=Array.isArray(r)?r[j]:r
return A(v(points[j]).addScaledVector(frame[j][0],R*C(P*u)).addScaledVector(frame[j][1],R*S(P*u)))
},m,true)}
function bar(c,a,b,r,m=0,N=10){tube(c,[a,a,b,b],[0,r,r,0],m,N)}
const black=0x100d16,ink=0x201d28,cloth=0x2b2933,slate=0x413c45,iron=0x211b21,gold=0xc18a40,sun=0xf7be67,bronze=0x805228,bone=0xd3b894,skin=0xb66547,red=0xb82316,dark=0x521013
function rings(c,a,b,r,z=.004){for(let t of [.05,.26,.7,.94])bar(c,mix(a,b,t),mix(a,b,t+z*6),r, .7)}
function tassel(x,y,z,l){
ball(red,x,y,z,.011,.012,.011);bar(gold,[x,y-.017,z],[x,y-.01,z],.009,.8)
for(let i=0;i<10;i++)tube(i%3?red:dark,[[x,y-.014,z],[x+.01*S(i*2.5),y-l*.5,z+.008*C(i*2.5)],[x+.022*S(i*2.5)+.006,y-l+rand()*.012,z+.016*C(i*2.5)]],[.005,.006,.003],0,4)}
function loop(c,x,y,z,r,s,R,m=0){tube(c,Array.from({length:21},(_,i)=>[x+r*S(P*i/20),y+s*C(P*i/20),z]),R,m)}
const hip=joint('Pelvis',root,0,1.01,0)
for(let s of [-1,1]){
let thigh=joint(s<0?'Right thigh':'Left thigh',hip,s*.14,.97,0)
loft(ink,[[.26,.33*s,.045,.05],[.29,.33*s,.09,.1],[.34,.34*s,.119,.14],[.43,.31*s,.133,.15],[.77,.19*s,.148,.141],[.99,.13*s,.105,.13]],32,0,([x,y,z],a,t)=>[x+.011*S(8*a+t*5),y+.012*C(a*6+t*9),z+.014*C(a*7+t*4)])
let calf=joint(s<0?'Right knee':'Left knee',thigh,.32*s,.36,0)
let f=.392*s
loft(bone,[[.125,f,.039,.045],[.15,f,.052,.05],[.194,.374*s,.05,.05],[.255,.354*s,.065,.063],[.33,.33*s,.07,.069]])
for(let i=0;i<4;i++){
let y=.165+i*.035,x=s*(.383-i*.011),r=.054+.005*i
tube(i%2?dark:bronze,Array.from({length:21},(_,j)=>[x+r*S(j*P/20),y+.019*S(j*P/20)*(i%2?1:-1),r*C(j*P/20)]),.005)}
let foot=joint(s<0?'Right sandal':'Left sandal',calf,f,.115,0);foot.rotation.y=s*.44
loft(bronze,[[0,f,.075,.136,.053],[.014,f,.082,.15,.053],[.027,f,.08,.148,.053],[.03,f,.001,.001,.053]],28)
for(let i=0;i<39;i++)bar(i%3?gold:bronze,[f+.079*S(i*P/39),.005,.053+.147*C(i*P/39)],[f+.08*S((i+.35)*P/39),.023,.053+.147*C((i+.35)*P/39)],.005,0,5)
loft(ink,[[.026,f,.073,.127,.052],[.064,f,.071,.12,.046],[.113,f,.054,.069,.006],[.157,f,.048,.047]])
for(let i=0;i<5;i++)ball(skin,f+s*(-.045+.024*i),.045,.17-.004*i,i?.013:.023,.018,.031)
for(let i of [-1,1])tube(0x967855,[[f+i*.072,.028,.068],[f+i*.046,.087,.101],[f,.085,.141],[f-.025*s,.042,.19]],.009)
}
joint('Pleated hakama',hip,0,1,0)
function skirt(a,t,d=0){
let fold=.034*C(14*a+.42*t)+.012*S(27*a),r=t*(.31+fold)+.192+.021*S(PI*t)+d
return [r*S(a),1.04-t*(.678+.159*Math.pow(Math.abs(C(a)),6)+.016*S(5*a)+.015*C(14*a)),(.161+t*(.132+fold)+d)*C(a)]}
grid(112,8,ink,(u,t)=>skirt(P*u,t),0,true,9)
for(let s of [-1,1]){
let pan=(u,t,d=.012)=>skirt(s*(.345+u*2.42+.09*t),t*(.79+.105*u),d)
grid(51,8,cloth,(u,t)=>pan(u,t),0,false,9)
grid(65,1,0x161521,(u,t)=>pan(u,.992+.008*t,.014))
grid(65,1,slate,(u,t)=>pan(u,.982+.002*t,.014))
grid(2,12,ink,(u,t)=>pan(.009*u,t,.014))
for(let j=0;j<2;j++){
let c=s>0?0xab773d:0x57412f
for(let i=0;i<6;i++)grid(13,2,c,(u,t)=>pan(.012+i*.056+.09*u+j*.01,.97-.155*j-(.014+S(PI*u)*(.052+.02*C(i*2)))*t,.015+i*.00045))
grid(21,1,c,(u,t)=>pan(.01+.401*u,.974-.155*j-.009*S(PI*u)*t,.019))
}}
loft(black,[[.977,0,.212,.176],[1.12,0,.19,.152]])
for(let i=0;i<3;i++)loft(i===0?0xa18669:bone,[[1+i*.033,0,.211,.176],[1.04+i*.033,0,.209,.169]],36,0,([x,y,z],a)=>[x,y+.013*S(a+i*2),z])
for(let i=0;i<2;i++)tube(i?red:dark,Array.from({length:34},(_,j)=>[.21*S(P*j/33),.983-.035*S(P*j/33)+.004*i,.18*C(P*j/33)]),.006)
ball(bone,-.072,1.047,.185,.058,.039,.036)
for(let i=-1;i<=1;i++)bar(i?0x98806a:bone,[-.09+.015*i,1.014,.21],[-.067+.015*i,1.075,.21],.01)
for(let i of [0,1]){
let sash=(u,t,d=0)=>[-.069-(i?.15:.032)*t+(.041+.084*t)*(u-.5),1.035-(i?.24:.39)*t+.07*t*(u-.5),.204+.129*t-.066*i*t+.008*C(10*u)+d]
grid(10,7,bone,(u,t)=>sash(u,t),0,false,7)
grid(10,1,bronze,(u,t)=>sash(u,.91+.028*t,.003))
grid(8,2,bronze,(u,t)=>sash(.5+(t-.5)*(.69-1.3*Math.abs(u-.5)),.58+.22*u,.003))
grid(7,2,bone,(u,t)=>sash(.5+(t-.5)*(.48-.9*Math.abs(u-.5)),.621+.14*u,.005))
}
loop(gold,.104,.866,.253,.041,.043,.006,.92)
loop(dark,.104,.944,.246,.008,.046,.006)
for(let i of [-1,1])tassel(.104+.021*i,.82,.267,.112)
const body=joint('Spine',hip,0,1.076,0)
loft(cloth,[[1.079,0,.174,.134],[1.122,-.004,.209,.155],[1.148,0,.197,.143],[1.192,0,.216,.158],[1.313,0,.221,.155],[1.411,0,.246,.135],[1.465,0,.196,.127],[1.529,0,.093,.077]],44,0,([x,y,z],a,t)=>[x,y+.009*S(5*a+6*t),z+.007*C(9*a+t*7)])
for(let s of [-1,1]){
let lap=(u,t,d=0)=>[s*(.113-t*.225+(u-.5)*.079),1.478-t*(s<0?.26:.377),.118+.057*S(t*2.5)+.009*S(PI*u)+d]
grid(6,9,s<0?ink:slate,(u,t)=>lap(u,t,s*.008),0,false,7)
grid(1,9,black,(u,t)=>lap(.971+.029*u,t,s*.008+.002))
grid(2,7,s<0?black:bone,(u,t)=>lap(.005+.105*u,t*.54,s*.008+.003))
}
grid(36,4,gold,(u,t)=>{let a=.31+4.13*u,x=.088+.09*S(a)-t*.038*S(PI*u),y=1.305+.096*C(a)+t*.036*S(PI*u);return [x,y,.178-.99*x*x] },.24)
for(let i=0;i<4;i++)grid(10,1,gold,(u,t)=>[.014+.126*u+.012*i,1.18+i*.013+.007*S(8*u+i)*t,.162-.023*u])
loft(0x45212a,[[1.417,0,.083,.076],[1.542,0,.071,.065],[1.613,0,.062,.06]],18)
loft(0x671214,[[1.492,0,.1,.104],[1.536,0,.118,.118],[1.577,0,.085,.081],[1.577,0,.061,.057]],32,0,([x,y,z],a,t)=>[x,y+.024*S(a+.31)+.008*S(4*a+t),z])
for(let s of [-1,1]){
let arm=joint(s<0?'Right shoulder':'Left shoulder',body,s*.214,1.406,0)
loft(cloth,[[.863,.33*s,.01,.008,-.09],[.905,.33*s,.09,.073,-.068],[1.013,.366*s,.121,.14,-.044],[1.124,.346*s,.126,.158],[1.186,.338*s,.143,.149],[1.34,.275*s,.111,.139],[1.445,.236*s,.083,.091],[1.47,.212*s,.021,.04]],32,0,([x,y,z],a,t)=>[x+.018*S(a*6+t*8),y+.024*C(5*a+t*8),z+.019*C(a*7+t*4)])
if(s>0){
for(let j=0;j<4;j++){
let plate=(u,t,d=0)=>{let a=-.49+4.09*u,r=.12+.024*t+.006*j+d
return [.23+j*.033+.027*t+r*S(a),1.488-.062*j-.081*t+.023*S(a),r*1.23*C(a)]}
grid(32,4,iron,(u,t)=>plate(u,t),.53)
for(let i=0;i<14;i++){
grid(5,3,0x352d31,(u,t)=>plate((i+u*.955)/14,t,.004+.002*S(PI*u)),.62)
if(!(i%2)){
let a=(i+.48)/14
for(let s of [-1,1]){
let tie=(u,t)=>plate(a+s*(.008+.014*t)+.004*u,.644+.263*t,.011+.002*S(t*PI))
grid(3,3,dark,tie,.13,false,6)
grid(3,3,0x992116,(u,t)=>tie(u+.24,t),.1,false,6)
}
}
if(i===0||i===13){
grid(3,3,bronze,(u,t)=>plate((i+.79*u)/14,.12+.746*t,.009),.69)
for(let d of [.17,.75])ball(gold,...plate((i+.4)/14,d,.011),.005,.005,.005,.74,6)
}
let p=plate((i+.12)/14,.866,.011)
ball(i%2?dark:gold,...p,.005,.005,.005,.62,6)
}
for(let t of [.01,.99])tube(j==0||j==3?gold:bronze,Array.from({length:33},(_,i)=>plate(i/32,t,.009)),.005,.8)
tube(red,Array.from({length:32},(_,i)=>plate(i/31,.95,.013)),.0035)
grid(32,1,black,(u,t)=>plate(u,.98+.063*t,.006),.43)
grid(32,1,bronze,(u,t)=>plate(u,.047+.029*t,.011),.72)
}
for(let i=0;i<4;i++)loop(red,.2+.015*(i%2),1.389-i*.029,.192,.018,.021,.0035)
tassel(.219,1.273,.195,.096)
}
let a=s>0?[.337,1.15,.093]:[-.327,1.11,.09],b=s>0?[.179,1.055,.279]:[-.373,.884,.17]
let elbow=joint(s<0?'Right elbow':'Left elbow',arm,...a)
ball(ink,...a,.071,.069,.071)
bar(skin,a,b,.039)
tube(iron,[a,a,mix(a,b,.68),b,b],[.002,.069,.048,.04,0],.53,14)
for(let i of [.09,.27,.54,.78,.957]){
let r=.071-.028*i
bar(i===.54?gold:dark,mix(a,b,i-.025),mix(a,b,i+.025),r,.55)
bar(gold,mix(a,b,i),mix(a,b,i+.009),r+.001,.78)
}
for(let i=-1;i<=1;i++)tube(i?black:bronze,[add(a,[.022*i,.007,.065]),add(b,[.012*i,.009,.039])],.004,.54)
let hand=joint(s<0?'Right wrist':'Left wrist',elbow,...b)
if(s<0){
ball(skin,-.376,.841,.172,.035,.065,.029)
for(let i=0;i<4;i++){
let x=-.4+i*.014,y=.8-.009*S(i)
tube(skin,[[x,.84,.163],[x-.007,y,.182],[x,y-.04,.189],[x+.017,y-.058,.179],[x+.023,y-.058,.175]],[.013,.011,.01,.009,.002])
}
tube(skin,[[-.358,.863,.185],[-.334,.828,.196],[-.33,.793,.201]],[.018,.014,.008])
}else{
ball(skin,.136,1.03,.294,.061,.052,.044)
for(let i=0;i<4;i++){
let x=.113+i*.019,y=1.045-i*.013
tube(skin,[[x+.012,y+.012,.309],[x,y,.336],[x-.032,y-.033,.337],[x-.04,y-.047,.31],[x-.034,y-.047,.296]],[.016,.014,.012,.011,.005])
}
tube(skin,[[.129,1.062,.296],[.095,1.053,.285],[.072,1.019,.302],[.078,1.014,.326]],[.02,.017,.014,.008])
let sword=joint('Sheathed katana',hand,.129,1.015,.296)
let h=(t,u=0,d=0)=>[.129+.84*t+.54*u,1.015-.54*t+.84*u,.296+d]
bar(black,h(-.278),h(.086),.022,.21,16)
for(let i=0;i<9;i++){
let t=-.259+i*.026
for(let side of [-1,1]){
grid(4,2,bone,(u,w)=>h(t+.001+.022*u,(w-.5)*.032*(1.-Math.abs(u*2-1)),side*.0233))
for(let s of [-1,1]){
grid(3,6,s===1?0x231d23:0x18141c,(u,w)=>{
let a=(w-.5)*PI
return h(t-.001+s*.014*S(a)+(u-.5)*.008,.024*S(a),side*(.024+.002*S(u*PI)+.001*s)*C(a))
},.17,false,6)
}
}
}
for(let t of [-.285,-.067,.073])bar(gold,h(t),h(t+.017),.026,.82)
bar(gold,h(-.074),h(-.064),.056,.87,22)
bar(iron,h(-.072),h(-.066),.058,.5,22)
for(let s of [-1,1])for(let i=0;i<12;i++){
let a=i*P/12
ball(bronze,...h(s<0?-.074:-.064,.045*S(a),.045*C(a)),.004,.004,.004,.84,5)
}
let sc=t=>add(h(.08+t*.79),[-.06*t*t,-.208*t*t,-.156*t])
tube(black,Array.from({length:18},(_,i)=>sc(i/17)),.022,.51,14)
for(let i=0;i<6;i++)tube(i%2?0x681617:0x381018,[sc(.063+i*.009),sc(.072+i*.009)],.024,.19,12)
for(let t of [.008,.039,.124,.167,.96])bar(t===.039?dark:gold,sc(t),sc(t+(t===.96?.046:.013)),.025,.8)
}}
const scarf=joint('Windblown scarf',body,0,1.49,0)
for(let i=0;i<4;i++){
loft(i%2?red:0x71100f,[[1.419+i*.027,0,.111,.116],[1.449+i*.027,0,.182-.014*i,.163-.006*i],[1.476+i*.027,0,.154-.009*i,.153-.009*i],[1.489+i*.027,0,.094,.087]],36,0,([x,y,z],a,t)=>[x,y+.03*S(a)+.012*S(a*3+i*1.7)+.006*S(7*a+t*2),z+.015*C(3*a+i)])
}
for(let j=0;j<3;j++){
let r=Array.from({length:45},()=>rand()-.5)
grid(44,8,[0x841512,red,0x5f1012][j],(u,t,i)=>{
let w=.091+.102*S(PI*u),b=S(9*u+j)
if(t===0&&u>.56)t=Math.pow(Math.max(0,r[i]*2),3)*.21
if(t===1&&u>.7)t-=Math.pow(Math.max(0,-r[i]*2),3)*.18
if(u>.93)u-=.051*(.9+S(16*t+j))*((u-.93)/.07)**2
return [-.084-u*[.93,1.07,.77][j]+.163*t*t*u**4+.038*r[i]*u,1.489-.055*u-.049*S(6.6*u)-(.067+.236*j)*u*u*.59+w*(t-.5)+.013*b+.025*r[i]*u,.128-.177*u+.065*S(9*u+3*t+j)+.012*S(20*u+t*7)]},0,false,8)
}
const head=joint('Neck',body,0,1.553,0)
ball(black,0,1.682,-.034,.105,.133,.094)
loft(skin,[[1.565,0,.028,.03,.035],[1.605,0,.061,.06,.025],[1.656,0,.077,.079,.013],[1.695,0,.081,.081,.01],[1.756,0,.072,.076],[1.78,0,.01,.01]],24,.01)
for(let s of [-1,1]){
ball(skin,s*.078,1.65,.003,.018,.028,.011)
for(let i=0;i<15;i++){
let z=.071-rand()*.149,x=.06+rand()*.035
tube(black,[[s*.048,1.759,z*.5],[s*x,1.692,z],[s*(x+.014),1.652,z],[s*(x+.017+rand()*.048),1.585+rand()*.09,z+.015]],[.028,.019,.013,.0003],.08)}
let eye=(u,y,d)=>[s*(.012+.047*u),1.667+.011*u+y,.095-.021*u+d]
grid(8,2,black,(u,t)=>eye(u,(t-.5)*.025*S(PI*u),0))
grid(8,2,0xffe2c9,(u,t)=>eye(u,(t-.54)*.014*S(PI*u),.002))
ball(black,...eye(.45,0,.004),.006,.007,.004)
ball(0x88421b,...eye(.45,-.001,.007),.004,.004,.002)
ball(black,...eye(.45,0,.008),.002,.004,.001)
ball(0xffde91,...eye(.41,.002,.01),.002,.002,.002)
tube(black,[eye(-.13,.006,.003),eye(.57,.014,.003),eye(1.21,.023,.002)],[.004,.008,.001])
tube(black,[[s*.038,1.751,.05],[s*.061,1.698,.077],[s*.045,1.677,.093]],[.021,.011,.0001])
}
loft(iron,[[1.553,0,.023,.021,.039],[1.575,0,.049,.046,.038],[1.621,0,.071,.063,.034],[1.653,0,.07,.067,.033]],16,.17,([x,y,z],a,t)=>[x,y-.021*Math.abs(S(2*a))*t,z+.018*Math.pow(Math.abs(C(a)),18)*t])
for(let s of [-1,1]){
grid(6,4,0x201e29,(u,t)=>[s*u*.04,1.65-.044*t-.019*u,.119-.024*u-.014*t+.004*S(u*PI)],.43)
tube(bronze,[[0,1.653,.118],[s*.039,1.632,.092],[s*.07,1.649,.05],[s*.092,1.701,0]],.003,.56)
tube(gold,[[s*.022,1.586,.089],[s*.041,1.603,.089],[s*.037,1.614,.096],[s*.028,1.608,.103],[s*.048,1.611,.094]],[.0007,.0024,.0023,.002,.0005],.4)
}
const hat=joint('Kasa',head,0,1.7,0)
function cone(a,t,d=0){return [.356*t*S(a),1.87-.177*t+.008*S(t*PI)+d,.356*t*C(a)]}
grid(64,5,0x432512,(u,t)=>cone(P*u,t,-.008))
grid(128,1,0x5b3016,(u,t)=>cone(P*u,1.002,.006-.015*t))
for(let i=0;i<32;i++)tube(i%2?0x71381a:0x452512,[cone(P*i/32,.33,-.013),cone(P*i/32,.66,-.012),cone(P*i/32,1,-.008)],.003,0,5)
for(let j of [.66,.91])tube(0x351d11,Array.from({length:65},(_,i)=>cone(P*i/64,j,-.014)),.003,0,5)
for(let i=0;i<64;i++){
let k=rand()*.0035
grid(3,6,[0xa6652e,0x925327,0xb47438,0x995a28][i%4],(u,t)=>cone(P*(i+u)/64,t*(1+k),.003*S(u*PI)+k*.42),.07,false,4)
let a=P*(i+.5)/64
tube(i%2?0x67371d:0x9b6029,[cone(a,.974,.008),cone(a,1.006,.006),cone(a,1.009,-.007),cone(a,.979,-.015)],.0035,.06,5)
if(i%3)tube(i%2?0x744022:0xbb8643,[cone(a+.017,.962,.005),cone(a+.014,1.014,-.002),cone(a+.029,1.018+rand()*.021,-rand()*.011)],[.003,.002,.0002],0,4)
if(i%4===1){
let drop=cone(a,1.005,-.008),l=.01+.021*rand()
tube(0x94acc7,[drop,add(drop,[0,-l*.75,0]),add(drop,[0,-l,0]),add(drop,[0,-l-.004,0])],[.0014,.0012,.0034,.0001],.97,5)
}
if(i%4===0)tube(bronze,[cone(P*i/64,0),cone(P*i/64,.57,.011),cone(P*i/64,1,.005)],.003,.31)
}
for(let i=1;i<=6;i++)tube(i===6?bronze:0x5e361e,Array.from({length:65},(_,j)=>cone(P*j/64,i/6,.006)),i===6?.006:.0016,.25)
for(let s of [-1,1])tube(iron,Array.from({length:22},(_,i)=>cone(s*(i/21-.51),1-i/29,.01)),.005)
ball(black,0,1.878,0,.027,.022,.025)
tube(black,[[0,1.874,0],[.07,1.882,0],[.103,1.877,0]],.005)
function update(t,p,f,wet=1){
mat.uniforms.wet.value=wet
mat.uniforms.flash.value=f
let a=S(t*2)
hip.position.x=-.041*p
hip.position.y=1.01-.038*p
body.rotation.set(.022+.103*p+.009*a,-.19*p,.018+.052*p)
head.rotation.set(-.015-.055*p-.012*a,.23*p+.033*S(t),-.025)
hat.rotation.set(.024,0,.121)
scarf.rotation.set(.032*S(t*3),.067*S(t*2),.045*S(t*2.6))
joints['Right shoulder'].rotation.z=-.21*p+.021*a
joints['Right elbow'].rotation.x=-.57*p
joints['Left shoulder'].rotation.x=-.174*p
joints['Left elbow'].rotation.y=.31*p
joints['Left wrist'].rotation.y=-.24*p
for(let [name,s] of [['Right',-1],['Left',1]]){
let b=joints[name+' thigh'],k=joints[name+' knee'],foot=joints[name+' sandal']
b.rotation.x=-.21*p;k.rotation.x=.57*p
b.rotation.z=.065*p;k.rotation.z=-.01*p
foot.position.copy(foot.o).sub(k.o)
root.updateMatrixWorld(true)
foot.quaternion.copy(b.quaternion).multiply(k.quaternion).invert().multiply(new T.Quaternion().setFromAxisAngle(V(0,1,0),s*.44))
let q=root.localToWorld(foot.o.clone());foot.position.copy(k.worldToLocal(q))
}
}
finish();update(0,0,0);return {root,update,joints}
}
