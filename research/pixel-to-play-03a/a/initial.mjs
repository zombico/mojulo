export function build(T,scene,machine){
const {sin,cos,PI,abs,min,max,floor:F,pow}=Math, tau=PI*2
let seed=73841
const r=(k=1)=>((seed=seed*16807%2147483647)/2147483647)*k
const {answers:{road,gate,top,rise,bridge,stream,stairs}}=machine({
 road:g=>g("guests")>2?5.6:4.6,
 stream:g=>g("water")==="brook"?3:5,
 bridge:g=>g("road")*.4,
 gate:g=>-g("road")*2.5,
 stairs:g=>g("span")==="high"?58:38,
 rise:g=>g("stairs")*.157,
 top:g=>g("gate")-g("stairs")*.375-2
})({water:"brook",span:"high",guests:4})
const views=[[0,1.61,0,-.64,1.43,-10],[1,1.68,-12,-2,1.7,-1],[-13,2,-7,-6,1,-3],[-6,1.52,-3.8,2,1.1,-7],[-6,7.6,-6,2,1,5],[5,rise+1.7,top,0,1,-6]]
const mid=z=>min(5,max(0,.22*(gate-z)+.55)), roadX=z=>max(0,-z*.04)
const bank=z=>road/2+roadX(z)+max(0,-z-10)*.69
const boxes=[]
function blocked(x,z){
 return abs(z)>43||abs(x)>22||boxes.some(([a,b,w,d])=>abs(x-a)<w&&abs(z-b)<d)
 ||z<gate-.5&&z>top&&abs(x-mid(z))>1.84
 ||z<top&&abs(x-5)>6
 ||x>bank(z)-.07&&x<bank(z)+stream&&abs(z+7.3)>bridge/2&&abs(z-9)>bridge/2
}
function floor(x,z){
 if(x< -3&&x> -10&&abs(z+5)<3.9)return .19
 return min(rise,max(0,Math.ceil((-z+gate-2)/.375)*.157))
}
const tex=new T.DataTexture(Uint8Array.from({length:256**2},()=>r(256)),256,256,T.RedFormat)
tex.wrapS=tex.wrapT=T.RepeatWrapping;tex.magFilter=tex.minFilter=T.LinearFilter;tex.needsUpdate=true
const mirror=new T.WebGLRenderTarget(768,432), mc=new T.PerspectiveCamera()
let time={value:0}, flash={value:0}, pass={value:0}
const uniforms={time,flash,pass,noiseTex:{value:tex},reflection:{value:null},project:{value:new T.Matrix4()}}
const vert=`
varying vec3 p,n,c;
void main(){
 vec4 q=modelMatrix*instanceMatrix*vec4(position,1.);
 p=q.xyz;c=instanceColor;
 n=normalize(mat3(instanceMatrix)*normal);
 gl_Position=projectionMatrix*viewMatrix*q;
}`
const noise=`
uniform sampler2D noiseTex;
uniform float time,flash,pass;
float a(vec2 p){return texture2D(noiseTex,p/256.).r;}
float f(vec2 p){return a(p)*.45+a(p*2.24)*.27+a(p*5.31)*.17+a(p*13.4)*.11;}
`
const frag=noise+`
varying vec3 p,n,c;
uniform mat4 project;
uniform sampler2D reflection;
void main(){
 if(pass>.5&&p.y<.04)discard;
 vec3 N=normalize(n),v=p-cameraPosition;
 float d=length(v);
 vec2 uv=p.xz+p.y*vec2(.57,1.);
 float b=f(uv*3.),s=a(uv*86.),w=a((p.xz+vec2(p.z,p.x)*.37)*vec2(33.,29.)+p.y);
 vec3 moon=vec3(.36,.55,.91)*(1.+flash*.8);
 float l=max(0.,dot(N,vec3(.48,.8,-.34)));
 vec3 C=c*(.49+.52*l+.43*b+.26*s)+moon*(pow(l,6.)*.28+flash*.23);
 if(c.r>1.) C=c*(.84+.18*b+.18*s);
 else if(c.b>1.) C=vec3(.035,.091,.11)*(b+s*.36);
 else {
 if(c.r>c.b)C*=.62+w*.64;
 float light=0.;
 for(int i=0;i<10;i++){
 vec3 L=i==0?vec3(-2.48,2.14,-3.38):i==1?vec3(6.,1.83,-8.2):i==2?vec3(-4.4,1.,-4.9):i==3?vec3(-1.58,1.52,-13.35):i==4?vec3(2.62,1.52,-13.35):i==5?vec3(5.,11.,-38.):i==6?vec3(-3.,2.,-12.):i==7?vec3(-2.7,2.,4.):i==8?vec3(6.,1.9,6.):vec3(-8.,1.,-5.);
 vec3 u=L-p;
 light+=(.13+max(0.,dot(N,normalize(u))))/(.49+dot(u,u));
 }
 C+=vec3(1.,.475,.154)*light*(.32+b*.48)*min(1.,c.r*4.);
 }
 if(c.g>1.) {
 vec2 h=vec2(p.x+p.z,p.y-p.z);
 C=vec3(.51,.72,1.)*pow(f(h*vec2(9.,1.7)+vec2(0.,time*4.)),1.45);
 }
 if(p.y<.039&&N.y>.35&&pass<.5&&p.y> -2.){
 bool river=p.y<-.17;
 vec2 k=p.xz*vec2(4.,15.);
 float ripple=river?a(k+vec2(0.,-time*5.)):.25*s+.75*a(k);
 vec4 q=project*vec4(p,1.);
 vec2 U=q.xy/q.w*.5+.5;
 U+=vec2(b-.5,ripple-.5)*(river?.091:.046);
 vec3 R=texture2D(reflection,U).rgb;
 C=mix(C*(.37+b*.5),R*(.73+s*.46),river?.57:clamp(.21+b*.39+(a(uv)-.5)*.6,.16,.89));
 C+=moon*pow(s,8.)*.23;
 }
 float mist=f(p.xz*.07+p.y*.16);
 float band=pow(.5+.5*cos(p.y*.66+mist*6.),3.);
 vec3 fog=mix(vec3(.09,.173,.29),vec3(.43,.59,.85),mist*.56+band*.43)+flash*.21;
 C=mix(C,fog,1.-exp(-max(0.,d-7.)*(.0047+.014*band)));
 gl_FragColor=vec4(pass>.5?C:pow(max(C,vec3(0.)),vec3(2.2)),1.);
 #include <colorspace_fragment>
}`
const material=new T.ShaderMaterial({uniforms,vertexShader:vert,fragmentShader:frag})
const sky=new T.Mesh(new T.SphereGeometry(180,32,18),new T.ShaderMaterial({
 side:T.BackSide,uniforms,vertexShader:`
 varying vec3 ray;
 void main(){ray=position;gl_Position=projectionMatrix*viewMatrix*vec4(position+cameraPosition,1.);gl_Position.z=gl_Position.w;}`,
 fragmentShader:noise+`
 varying vec3 ray;
 void main(){
 vec3 u=normalize(ray);
 vec2 b=u.xy/max(.1,-u.z);
 float c=f(u.xz/max(.15,u.y)*2.+.01*time);
 vec3 C=mix(vec3(.013,.046,.137),vec3(.33,.54,.91),c)+flash*.31;
 float x=b.x-.398-b.y*.62;
 x+=(a(vec2(b.y*37.,0.))-.5)*.037+(a(vec2(b.y*131.,3.))-.5)*.014;
 float dist=abs(x);
 float e=.0011/(dist+.00041);
 float glow=.029/(dist+.065);
 e+=.0005/(.001+abs(x+.42-b.y*1.32))*(1.-smoothstep(.31,.33,b.y));
 C+=vec3(.8,.89,1.)*(e+glow)*step(.172,b.y)*(1.+flash);
 gl_FragColor=vec4(pass>.5?C:pow(max(C,vec3(0.)),vec3(2.2)),1.);
 #include <colorspace_fragment>
 }`
}))
sky.frustumCulled=false;scene.add(sky)
scene.onBeforeRender=(renderer,s,cam)=>{
 if(pass.value)return
 const target=renderer.getRenderTarget()
 mc.copy(cam)
 let v=cam.getWorldDirection(new T.Vector3())
 mc.position.y*=-1
 v.y*=-1
 mc.lookAt(v.add(mc.position));mc.updateMatrixWorld()
 uniforms.project.value.multiplyMatrices(mc.projectionMatrix,mc.matrixWorldInverse)
 pass.value=1;uniforms.reflection.value=null
 renderer.setRenderTarget(mirror);renderer.render(scene,mc)
 renderer.setRenderTarget(target);pass.value=0;uniforms.reflection.value=mirror.texture
}
const V=(x,y,z)=>new T.Vector3(x,y,z),Y=V(0,1,0)
const cube=new T.BoxGeometry(),tube=new T.CylinderGeometry(.5,.5,1,10),rock=new T.DodecahedronGeometry(.5),ball=new T.SphereGeometry(.5,13,10),tile=new T.CylinderGeometry(.5,.5,1,6,1,true)
let ox=0,oy=0,oz=0,A=0
const origin=(x=0,y=0,z=0,a=0)=>{ox=x;oy=y;oz=z;A=a}
const groups=new Map()
function put(geo,col,x,y,z,w,h,d,rx=0,ry=0,rz=0){
 if(!groups.has(geo))groups.set(geo,[])
 const q=new T.Quaternion().setFromAxisAngle(Y,A)
 const p=V(x,y,z).applyQuaternion(q).add(V(ox,oy,oz))
 q.multiply(typeof rx=='number'?new T.Quaternion().setFromEuler(new T.Euler(rx,ry,rz)):rx)
 const color=Array.isArray(col)?col:[(col>>16)/255,((col>>8)&255)/255,(col&255)/255]
 groups.get(geo).push([new T.Matrix4().compose(p,q,V(w,h,d)),new T.Color(...color).multiplyScalar(.84+r(.24))])
}
const box=(...a)=>put(cube,...a),orb=(...a)=>put(ball,...a),cyl=(...a)=>put(tube,...a)
function limb(c,x,y,z,a,b,d,w,g=tile){
 let v=V(a-x,b-y,d-z)
 put(g,c,(x+a)/2,(y+b)/2,(z+d)/2,w,v.length()+.025,w,new T.Quaternion().setFromUnitVectors(Y,v.normalize()))
}
const wood=0x392421,oak=0x573528,black=0x171521,slate=0x30394c,red=0x993122,gold=[1.65,.83,.38],fire=[2,.98,.49],stone=0x464f63,moss=0x22352a,foam=[.1,1.5,.4],water=[.1,.2,1.4]
const sides=[-1,1],collide=(x,z,w,d)=>boxes.push([x,z,w/2+.19,d/2+.19])
function pine(x,y,z,h,autumn=false){
 const leaf=autumn?0x922920:0x102824
 let X=x,Z=z,U=y
 for(let i=0;i<6;i++){
 let a=x+r(h*.18)-.08*h,b=y+h*(i+1)/6,d=z+r(.13*h)
 limb(wood,X,U,Z,a,b,d,h*(.064-.008*i))
 X=a;Z=d;U=b
 if(i<2)continue
 for(let j=0;j<3;j++){
 let t=(j+i*.43)*2.09,L=(.75+r(.33))*h*(.75-i*.13)
 let m=a+cos(t)*L,k=d+sin(t)*L,o=b+r(.15*h)
 limb(wood,a,b,d,m,o,k,h*.022)
 for(let l=0;l<7;l++){
 put(rock,leaf,m+r(.2*h)-h*.1,o+r(.08*h),k+r(.19*h)-.09*h,.12*h+r(.09*h),h*.087,h*.193,r(.32),t)
 }
 }
 }
}
function boulder(x,y,z,w,h=w,d=w,c=slate){
 put(rock,c,x,y,z,w,h,d,r(.33),r(6),r(.32))
 if(r()<.47)put(rock,moss,x,y+h*.32,z,w*.74,h*.44,d*.74,r(.4),r(6))
}
for(let i=0;i<880;i++){
 let t=i*2.4,D=42+r(63),x=cos(t)*D,z=sin(t)*D-15
 if(abs(x)<24&&abs(z)<47)continue
 let h=(.19+sin(t*7)*.071+cos(t*14)*.045+r(.056))*D+6
 if(D>71)h+=9
 if(cos(t)>.29&&cos(t)<.52&&z<0)h*=.63
 boulder(x,0,z,7+r(7),h*2,9,0x0e1927)
 if(i%4==0)pine(x,h*.79,z,4+r(6))
}
for(let i=0;i<65;i++){
 let t=r(tau),x=cos(t)*25,z=sin(t)*35-7
 if(z< -22)continue
 boulder(x,0,z,8,8+r(10),10)
 pine(x,4,z,6+r(8))
}
function lamp(x,y,z,k=1){
 cyl(black,x,y,z,k*.27,k*.57,k*.27)
 orb(fire,x,y,z,k*.395,k*.53,k*.395)
 for(let i=-4;i<=4;i++){
 let w=k*.4*Math.sqrt(1-i*i/25)
 cyl(oak,x,y+i*.052*k,z,w,.006*k,w)
 }
}
function windowPanel(x,y,z,w,h,c=gold){
 box(c,x,y,z,w,h,.06)
 for(let i=-w/2;i<w/2+.02;i+=.19)box(wood,x+i,y,z+.047,.026,h,.038)
 for(let i=-h/2;i<h/2+.02;i+=.27)box(wood,x,y+i,z+.046,w,.024,.036)
 for(let s of sides)box(oak,x,y+s*h/2,z+.04,w,.09,.12)
}
function roof(w,d,y,h,temple=false){
 for(let s of sides){
 for(let i=0;i<4;i++){
 let f=i/4,j=f+.25,b=h*(1-f)**1.58,a=h*(1-j)**1.58
 let z=(f+j)*s*d/4,tilt=s*Math.atan((b-a)*8/d),length=Math.hypot(d/8,b-a)
 let H=y+(b+a)/2
 box(black,0,H,z,w,.16,length+.06,tilt)
 for(let x=-w/2;x<w/2;x+=.23){
 cyl(slate,x,H+.077,z,.138,length+.05,.138,tilt+PI/2)
 if(i==3)cyl(black,x,y+.05,s*d*.503,.17,.098,.17,PI/2)
 }
 for(let sign of sides)box(temple?red:oak,sign*w/2,H,z,.13,.29,length+.055,tilt)
 }
 box(temple?red:wood,0,y-.12,s*(d/2-.09),w,.24,.2)
 for(let x=-w/2;x<w/2;x+=.39)box(oak,x,y-.26,s*(d/2-.55),.11,.16,1.06,.23*s)
 }
 cyl(black,0,y+h+.11,0,.37,w+.26,.37,0,0,PI/2)
}
function inn(){
 origin(-3.04,0,-5,PI/2)
 box(wood,0,.05,-3.5,8,.28,7)
 box(wood,0,2.99,-3.5,8,.2,7)
 box(wood,0,1.5,-7,8,3,.18)
 for(let s of sides){
 box(wood,s*4,1.5,-3.5,.16,3,7)
 box(wood,s*2.67,1.5,0,2.63,3,.16)
 windowPanel(s*2.2,1.5,.1,1.29,1.45,0x9d6538)
 windowPanel(s*3.89,1.6,-3,1.7,1.5)
 for(let i=0;i<3;i++)box(wood,s*(1.3+i*1.33),1.55,.13,.18,3.1,.21)
 for(let i=0;i<7;i++)for(let j=0;j<4;j++)box(0xb88b53,s*(j+.5),.19,-i-.5,.974,.03,.959)
 }
 for(let i=-2;i<3;i++){
 box(0x17152f,i*.505,2.07,.22,.48,.73+r(.1),.04,0,r(.13),r(.045)-.02)
 if(i%2==0)for(let j=0;j<6;j++)orb(0xcd985e,i*.505+cos(j*1.047)*.066,2.06+sin(j*1.047)*.066,.25,.065,.119,.01,0,0,j*1.047-1.57)
 }
 lamp(-1.56,2.15,.55,1.18)
 limb(black,-1.56,2.2,.55,-1.56,2.8,.55,.027)
 box(wood,0,2.53,.2,3,.07,.09)
 box(oak,2,.42,.43,1.24,.099,.39)
 for(let s of sides)box(wood,2+s*.43,.22,.43,.095,.44,.28)
 orb(slate,-2.23,.36,.51,.49,.73,.49)
 cyl(black,-2.23,.68,.51,.29,.12,.29)
 box(oak,.3,.51,-3.1,2,.11,1.03)
 for(let s of sides){
 box(wood,.3+s*.8,.34,-3.1,.13,.36,.73)
 orb(0x3c3140,.3+s*1.3,.29,-3.1,.67,.23,.77)
 }
 lamp(.76,.85,-3.11,.8)
 windowPanel(0,1.53,-6.8,5,1.93)
 box(wood,0,4.18,-3.5,8,2.32,6.5)
 windowPanel(0,4.19,-.16,5,1.33)
 for(let i=-4;i<=4;i++)box(wood,i,4.18,-.08,.12,2.33,.16)
 origin(-6.54,5.34,-5,PI/2)
 roof(9,8.6,0,1.62)
 origin(-3.03,0,-5,PI/2)
 roof(8.9,2.27,2.99,.46)
 origin()
 collide(-3.04,-7.7,.16,2.64);collide(-3.04,-2.3,.16,2.64)
 for(let z of [-9,-1])collide(-6.5,z,7,.16)
 collide(-10,-5,.16,8)
}
inn()
function house(x,z,s,h=3,y=0){
 origin(x,y,z,s*PI/2)
 box(wood,0,h/2-.2,-2.8,6.6,h+.4,5.6)
 for(let i=-3;i<=3;i++)box(oak,i,h/2,.05,.136,h,.165)
 windowPanel(-1,1.49,.079,3.38,1.54)
 windowPanel(1.94,1.56,.079,1.23,1.32,0x945333)
 lamp(1.15,1.92,.51,.86)
 if(h>4){
 windowPanel(.4,4.05,.08,4.58,1.37)
 roof(7.19,1.99,2.8,.44)
 }
 for(let i of sides){
 origin(x-s*2.8,y,z+i*3.34,i<0?PI:0)
 windowPanel(0,1.5,0,2.26,1.46,0x945333)
 }
 origin(x-s*2.8,y,z,s*PI/2)
 roof(7.84,7.75,h,1.67)
 origin()
 collide(x-s*2.8,z,5.6,6.6)
}
house(6.53,-7,-1)
house(-3.45,-13.7,1,5.32)
house(-3.17,3.71,1,3.1)
house(6.56,2,-1,5.33)
house(-4,12,1,5.26)
house(6.4,11,-1)
house(-3.1,-22,1,3,1.3)
house(10,-18,-1,3,2)
house(-14.2,-3,1)
house(3,21,-1,5.41)
box(black,0,-2.1,0,70,1,98)
for(let z=-30;z<=38;z+=.52){
 let e=bank(z)
 for(let s of sides){
 let x=e+(s+1)*stream*.5
 box(0x171c26,x+s*16,-.57,z,32,1.105,.57)
 boulder(x,-.12,z,.59+r(.48),.41+r(.45),.88)
 if(r()<.63)for(let i=0;i<12;i++)limb(moss,x,.08,z,x+r(.6)-.3,.14+r(.35),z+r(.68)-.34,.032)
 }
 let y=-.29-max(0,F((z+10)/5))*.145
 box(water,e+stream/2,y-.15,z,stream+.24,.3,.55)
 if(F((z+10)/5)!=F((z+9.48)/5)){
 for(let i=0;i<42;i++)orb(foam,e+r(stream),y+.043,z-.29+r(.26),.173,.12+r(.21),.44)
 }
 if(z<gate-2)continue
 let x=e-road
 boulder(x,.03,z,.31,.39,.65,moss)
 for(let j=0;j<9;j++){
 let w=road/9
 put(rock,slate,x+j*w+.31,.001-r(.016),z+r(.125),w*1.34,.078,.697,0,r(3))
 }
}
for(let z of [-7.3,9]){
 let x=bank(z)+1.5
 for(let j=-8;j<=8;j++)box(oak,x+j*.236,.023+.113*(1-j*j/64),z,.225,.138,bridge)
 for(let i of sides)for(let j of sides)box(black,x+i*1.43,-.33,z+j*bridge/2,.164,1.42,.165)
}
for(let z=-9;z> -15;z-=1.33) {
 let x=bank(z)-.25
 box(wood,x,.44,z,.124,.97,.123)
 for(let y of [.36,.74])box(wood,x,y,z-.64,.092,.096,1.46,0,-.51)
}
function toro(x,y,z){
 for(let [u,w,h] of [[.13,.67,.28],[.33,.47,.17],[.65,.233,.64],[1,.57,.12],[1.508,.64,.12],[1.62,.42,.15],[1.74,.18,.21]])box(stone,x,y+u,z,w,h,w)
 box(fire,x,y+1.27,z,.291,.39,.29)
 for(let s of sides)for(let j of sides)box(wood,x+s*.17,y+1.28,z+j*.17,.05,.41,.05)
}
for(let s of sides){
 toro(.55+s*2.1,0,gate+.65)
 let x=.55+s*1.43
 cyl(red,x,1.71,gate,.338,3.52,.338,0,0,s*.061)
 cyl(black,x+s*.084,.329,gate,.37,.68,.37)
 box(red,x,3.39,gate,.51,.167,.51)
}
box(red,.55,2.82,gate,4.04,.186,.22)
box(red,.55,3.25,gate,.33,.55,.14)
for(let i=-6;i<=6;i++){
 let y=3.51+i*i*.005
 box(red,.55+i*.37,y,gate,.399,.212,.37,0,0,i*.028)
 box(black,.55+i*.38,y+.17,gate,.412,.161,.49,0,0,i*.028)
}
for(let i=0;i<stairs;i++){
 let z=gate-2-(i+.5)*.375,y=(i+1)*.157,x=mid(z)
 box(stone,x,y-5,z,4,10,.38)
 for(let s of sides){
 box(slate,x+s*1.93,y,z,.31,.39,.391)
 if(i%10==4)toro(x+s*2.2,y,z)
 if(i%3==0)boulder(x+s*(5+r(2)),y-5,z,9,10+r(3),6)
 }
}
box(slate,5,rise-5,top-5,14,10,10)
origin(5,rise,top-4.6)
box(red,0,1.56,0,7,3.12,5)
windowPanel(0,1.51,2.54,4.49,2.44,fire)
for(let i=-3;i<=3;i++)box(red,i,1.63,2.74,.21,3.26,.27)
roof(9.8,8.27,3.3,2.28,true)
origin(5,rise,top-4.6,PI/2)
roof(5.75,5.64,3.68,2.28,true)
origin()
for(let s of sides){
 toro(5+s*4.5,rise,top-1)
 pine(5+s*6.4,rise-1,top-2,10+r(3))
 pine(5+s*7,6,top+6,7,s==1)
}
for(let [geo,list] of groups){
 let mesh=new T.InstancedMesh(geo,material,list.length)
 list.forEach(([m,c],i)=>{mesh.setMatrixAt(i,m);mesh.setColorAt(i,c)})
 scene.add(mesh)
}
const rainGeo=new T.BufferGeometry(),drops=[]
for(let i=0;i<6200;i++){
 let x=r(32),y=r(22),z=r(32)
 drops.push(x,y,z,x,y,z)
}
rainGeo.setAttribute('position',new T.Float32BufferAttribute(drops,3))
const rain=new T.LineSegments(rainGeo,new T.ShaderMaterial({
 transparent:true,depthWrite:false,uniforms,vertexShader:`
 uniform float time;
 varying float alpha;
 void main(){
 float h=float(gl_VertexID%2);
 vec3 p=mod(position+vec3(-time,-14.*time,0.)-cameraPosition+vec3(16.,11.,16.),vec3(32.,22.,32.))-vec3(16.,11.,16.);
 alpha=(.02+h*.39)*smoothstep(0.,4.,length(p));
 p+=cameraPosition+vec3(.022,.331,0.)*h;
 if(p.x< -2.5&&p.x> -10.5&&abs(p.z+5.)<4.5&&p.y<5.5)alpha=0.;
 gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
 }`,fragmentShader:`varying float alpha;void main(){gl_FragColor=vec4(.28,.44,.71,alpha);}`
}))
rain.frustumCulled=false;scene.add(rain)
function update(t){
 time.value=t
 flash.value=.68*Math.exp(-10*(t%8.3))+.43*Math.exp(-12*((t+.26)%8.3))
}
return {views,blocked,floor,update}
}
