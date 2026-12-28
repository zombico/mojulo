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
const views=[[0,1.61,0,-.64,1.43,-10],[1,1.68,-12,-2,1.7,-1],[-12.86,2.05,-11.2,-10.72,1.93,-3],[-8.56,1.33,-5.65,-2,1,-4.95],[-2.65,8.39,-6.7,.84,1.6,5.8],[5,rise+1.7,top,0,1,-6]]
const mid=z=>min(5,max(0,.22*(gate-z)+.55)), roadX=z=>max(0,-z*.04)
const bank=z=>road/2+roadX(z)+max(0,-z-10)*.69
const boxes=[]
function blocked(x,z){
 return z<top-1.7||z>32||abs(x)>22||boxes.some(([a,b,w,d])=>abs(x-a)<w&&abs(z-b)<d)
 ||z<gate-.5&&z>top&&abs(x-mid(z))>1.84
 ||z<top&&abs(x-5)>6
 ||x>bank(z)-.07&&x<bank(z)+stream&&abs(z+7.3)>bridge/2&&abs(z-9)>bridge/2
}
function floor(x,z){
 if(x< -3&&x> -10&&abs(z+5)<3.9)return .19
 if(x>bank(z)&&x<bank(z)+stream)return .18-.05*(x-bank(z)-1.5)**2
 return min(rise,max(0,Math.ceil((-z+gate-2)/.375)*.157))
}
const tex=new T.DataTexture(Uint8Array.from({length:256**2},()=>r(256)),256,256,T.RedFormat)
tex.wrapS=tex.wrapT=T.RepeatWrapping;tex.magFilter=T.LinearFilter;tex.generateMipmaps=true;tex.minFilter=T.LinearMipmapNearestFilter;tex.needsUpdate=true
const time={value:0}, flash={value:0}
const uniforms={time,flash,noiseTex:{value:tex}}
const vert=`
varying vec3 p,n,c,grain;
void main(){
 vec4 q=instanceMatrix*vec4(position,1.);
 p=q.xyz;
 c=instanceColor;
 mat3 b=mat3(instanceMatrix);
 vec3 scale=vec3(dot(b[0],b[0]),dot(b[1],b[1]),dot(b[2],b[2]));
 n=normalize(b*(normal/scale));
 vec3 local=position*sqrt(scale);
 grain=vec3(local.x+local.z,local.y,local.z);
 if(scale.x>scale.y&&scale.x>scale.z) grain.xy=vec2(local.y+local.z,local.x);
 if(scale.z>scale.y&&scale.z>scale.x) grain.xy=vec2(local.x+local.y,local.z);
 grain.xy+=instanceMatrix[3].xy;
 grain.z=position.y;
 gl_Position=projectionMatrix*viewMatrix*q;
}`
const noise=`
uniform sampler2D noiseTex;
uniform float time,flash;
float a(vec2 p){return texture2D(noiseTex,p/256.).r;}
float f(vec2 p){return a(p)*.45+a(p*2.24)*.27+a(p*5.31)*.17+a(p*13.4)*.11;}
`
const frag=noise+`
varying vec3 p,n,c,grain;
float lamp(vec3 L,vec3 N){
 vec3 v=L-p;
 float k=dot(v,v)+.08;
 return (.09+max(0.,dot(N,v)*inversesqrt(k)))/(.46+k);
}
float streak(vec3 L,vec3 v,float wav,float rough){
 vec2 u=L.xz-cameraPosition.xz;
 float span=length(u)+.001;
 u/=span;
 float z=dot(v.xz,u);
 float err=dot(v.xz,vec2(-u.y,u.x))+wav*(.048+.008*abs(z));
 float k=err/(.048+.007*abs(z)+rough);
 float aim=span*(cameraPosition.y-p.y)/max(.3,cameraPosition.y+L.y-2.*p.y);
 float depth=(z-aim)/(.36+span*.17);
 return smoothstep(.04,.84,z)/((1.+k*k*2.9)*(1.+depth*depth));
}
void main(){
 vec3 N=normalize(n),v=p-cameraPosition;
 float d=length(v);
 vec3 V=v/max(.001,d);
 vec2 uv=p.xz+p.y*vec2(.57,1.);
 float b=f(uv*3.);
 float s=a(uv*129.);
 vec3 moon=vec3(.31,.49,.82)*(1.+flash*.7);
 float l=max(0.,dot(N,vec3(.48,.8,-.34)));
 float edge=1.-abs(clamp(dot(N,V),-1.,1.));
 edge*=edge*edge;
 vec3 C=c*(.24+.38*l+.32*b+.12*s);
 bool green=c.g>c.r*1.27&&c.g>c.b;
 bool room=p.x< -3.01&&p.x> -10.1&&abs(p.z+5.)<4.07&&p.y<3.;
 bool river=c.b>1.;
 if(c.r>1.) {
  C=c*(.62+.39*b+.08*s-.46*grain.z*grain.z);
 }else if(c.g>1.){
  vec2 h=vec2(p.x+p.z,p.y-p.z);
  C=vec3(.68,.84,1.)*pow(f(h*vec2(9.,1.7)+vec2(0.,time*4.)),1.45);
 }else{
  vec3 left=p.x< -9.?vec3(-10.67,1.91,-7.88):p.z>0.?vec3(-2.66,1.92,2.56):vec3(-2.49,2.15,-3.44);
  vec3 right=p.x< -9.?vec3(-13.69,1.92,-4.15):p.z> -3.?vec3(6.05,1.92,3.15):vec3(6.02,1.92,-5.85);
  vec3 west=vec3(-1.55,1.27,-13.35),east=vec3(2.65,1.27,-13.35);
  float lux=lamp(left,N)+lamp(right,N)+lamp(west,N)+lamp(east,N);
  if(p.z< -15.){
   float h=clamp(floor((-p.z-15.8)/3.75),0.,5.)*10.+4.5;
   float x=min(5.,.55+.22*(2.+h*.375));
   lux+=lamp(vec3(x+sign(p.x-x)*2.2,1.35+h*.157,-16.-h*.375),N);
   lux+=lamp(vec3(5.,11.,-39.),N)*3.;
  }
  vec3 gold=vec3(1.,.49,.158);
  float spec=s*s*s*s*(.54+.46*smoothstep(.48,.86,b));
  if(c.r>c.b){
   vec2 h=grain.xy*vec2(54.,3.);
   h.x+=2.2*b;
   float fiber=a(h)+.48*a(h*vec2(3.,6.));
   C*=.38+.74*fiber+.19*s;
   if(c.r>.45&&c.g>.23&&p.y>1.&&p.y<2.28&&!room)
    C+=vec3(.39,.24,.084)*(.64+b*.45);
  }
  if(room){
   float inside=lamp(vec3(-6.15,.93,-5.76),N);
   C*=.64+.86*inside;
   C+=gold*(.082+.28*b)*(.7+inside);
   if(p.y<.217)C+=gold*.125*max(0.,1.-abs(p.z+5.)*.43);
  }else{
   if(green){
    C*=.57+b*.87;
    C+=vec3(.053,.117,.023)*l*b;
   }
   C+=moon*((.032+edge*.27)*l+flash*.21);
   C*=.62+.38*smoothstep(-.05,.69,p.y);
   C+=gold*lux*(.25+b*.49)*min(1.,c.r*4.);
   if((N.y>.28&&p.y<.233)||river){
    float pool=smoothstep(.25,.74,a(uv*1.9));
    float wav=2.*a(p.xz*vec2(7.,29.)-vec2(0.,time*(river?6.:.36)))+2.1*b+1.4*s-2.75;
    float rough=.058*(1.-pool)+.022*s;
    float g=streak(left,v,wav,rough)+streak(right,v,wav,rough);
    if(p.z< -1.||cameraPosition.z< -5.){
     g+=streak(west,v,wav,rough)+streak(east,v,wav,rough);
     g+=.58*streak(vec3(5.,11.,-38.),v,wav,rough);
    }
    vec2 cell=floor(uv*1.83);
    float t=fract(.96*time+a(cell)*8.);
    float ring=length(fract(uv*1.83)-.5)-.38*t;
    float ripple=exp(-abs(ring)*75.)*(1.-t);
    float sky=1.-smoothstep(.18,.62,abs(V.x+.08*wav));
    float facet=N.y*N.y;
    float gleam=(.052+.12*pool+.11*abs(wav)+.26*spec+.31*ripple)*(.39+.61*sky);
    if(river){
     C=vec3(.02,.05,.09);
     gleam+=wav*wav*.164;
     facet=.94;
    }else if(p.y<0.)C*=.27;
    else{
     C*=.38+.52*b;
     gleam+=.04+.19*edge;
     if(p.y<.026)gleam=.17+.31*pool+.16*ripple;
     else gleam*=.71+.51*b;
    }
    C+=moon*gleam*facet;
    C+=gold*g*(.31+.65*pool+.54*s+.28*wav+spec)*facet;
   }else{
    C+=moon*(spec*.28+edge*.39)*max(0.,N.y);
    if(p.y>0.&&p.z< -16.&&p.z> -38.&&N.y>.75&&abs(p.x-2.6)<4.3)
     C+=gold*(.045+.58*spec)*smoothstep(.1,.78,b)*max(0.,1.-abs(p.x-clamp((-.22*p.z-2.53),.55,5.))*.64);
   }
  }
 }
 float fog=f(p.xz*.082+p.y*.11);
 float band=clamp(.5+.46*cos(p.y*.89+fog*5.),0.,1.);
 vec3 mist=mix(vec3(.104,.198,.322),vec3(.436,.62,.91),fog*.53+band*.41)+flash*.19;
 C=mix(C,mist,1.-exp(-max(0.,d-6.)*(.005+.010*band)*(.64+.36*step(c.r,1.))));
 gl_FragColor=vec4(pow(max(C,vec3(0.)),vec3(2.2)),1.);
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
 float c=f(u.xz/max(.15,u.y)*3.+.01*time);
 vec3 C=mix(vec3(.026,.061,.142),vec3(.37,.56,.89),c)+flash*.31;
 float x=b.x-.315-b.y*.53;
 x+=(a(vec2(b.y*59.,0.))-.5)*.037+(a(vec2(b.y*181.,3.))-.5)*.014;
 float e=.00082/(abs(x)+.00026)+.013/(abs(x)+.045);
 e+=.00036/(.0006+abs(x+.48-b.y*1.12))*(1.-smoothstep(.4,.42,b.y));
 e+=.00029/(.0006+abs(x-.29+b.y*.69))*(1.-smoothstep(.4,.42,b.y));
 C+=vec3(.71,.85,1.)*e*smoothstep(.14,.22,b.y)*(1.+flash);
 vec2 h=normalize(u.xz);
 float k=f(h*42.+vec2(u.y*37.,-u.y*24.));
 float mist=f(h*6.+vec2(u.y*17.,-u.y*13.));
 for(int i=0;i<4;i++){
  float j=float(i);
  float ridge=.476-.078*j+.235*(f(h*3.5+8.9*j)-.5)+.034*(k-.5);
  ridge-=.12*smoothstep(.25,.53,h.x)*(1.-smoothstep(.55,.76,h.x));
  float z=ridge-u.y;
  vec3 cliff=vec3(.12,.24,.411)*(.28+k+.33*mist-.13*j);
  cliff+=vec3(.29,.415,.61)*smoothstep(.008,.128,z+.088*(mist-.5))*(.34+mist);
  cliff*=.39+.61*smoothstep(-.05,.225,u.y);
  C=mix(C,cliff+.17*flash,smoothstep(-.002,.001,z));
 }
 gl_FragColor=vec4(pow(max(C,vec3(0.)),vec3(2.2)),1.);
 #include <colorspace_fragment>
 }`
}))
sky.renderOrder=8
sky.frustumCulled=false;scene.add(sky)
const V=(x,y,z)=>new T.Vector3(x,y,z),Y=V(0,1,0)
const cube=new T.BoxGeometry(),tube=new T.CylinderGeometry(.5,.5,1,7),rock=new T.DodecahedronGeometry(.5),ball=new T.SphereGeometry(.5,10,7),leafGeo=new T.OctahedronGeometry(.5),tile=new T.CylinderGeometry(.5,.5,1,6,1,true)
let ox=0,oy=0,oz=0,A=0
const origin=(x=0,y=0,z=0,a=0)=>{ox=x;oy=y;oz=z;A=a}
const groups=new Map()
const paving=new T.LatheGeometry([
 new T.Vector2(.53,-.5),new T.Vector2(.518,.24),
 new T.Vector2(.464,.46),new T.Vector2(0,.52)
],8)
const jar=new T.LatheGeometry([
 new T.Vector2(.14,0),new T.Vector2(.242,.29),new T.Vector2(.221,.43),
 new T.Vector2(.126,.51),new T.Vector2(.153,.54),new T.Vector2(.156,.58),
 new T.Vector2(.119,.58),new T.Vector2(.099,.48),new T.Vector2(0,.41)
],22)
function tuft(tree){
 const g=new T.BufferGeometry(),v=[],idx=[]
 for(let i=0;i<(tree?12:11);i++){
  let base=v.length/3,t=i*2.4,m=cos(t),n=sin(t)
  let h=.44+r(.5),w=tree?.047+r(.031):.046
  let x=tree?m*r(.39):0,z=tree?n*r(.39):0
  let y=tree?r(.78)-.39:0
  for(let j=0;j<=2;j++){
   let u=j/2,bend=(tree?.21:.49)*u
   let lift=tree?u*.23:h*(u*2.31-u*u*1.8)
   let width=j==2?.001:j==0?w*.36:w
   for(let k of [-1,1])v.push(x+m*bend+k*n*width,y+lift,z+n*bend-k*m*width)
   if(j){
    let a=base+j*2
    idx.push(a-2,a,a-1,a-1,a,a+1)
   }
  }
 }
 g.setAttribute('position',new T.Float32BufferAttribute(v,3))
 g.setIndex(idx)
 g.computeVertexNormals()
 return g
}
const grass=tuft(false),needles=tuft(true)
const leaves=material.clone()
leaves.uniforms=uniforms
leaves.side=T.DoubleSide

function put(geo,col,x,y,z,w,h,d,rx=0,ry=0,rz=0){

 const q=new T.Quaternion().setFromAxisAngle(Y,A)
 const p=V(x,y,z).applyQuaternion(q).add(V(ox,oy,oz))
 q.multiply(typeof rx=='number'?new T.Quaternion().setFromEuler(new T.Euler(rx,ry,rz)):rx)
 const color=Array.isArray(col)?col:[(col>>16)/255,((col>>8)&255)/255,(col&255)/255]
 const zone=(geo===grass||geo===needles||geo===paving||geo===rock)?12:17
 const key=geo.id+'_'+F((p.x+zone*.5)/zone)+'_'+F((p.z+zone*.5)/zone)
 if(!groups.has(key))groups.set(key,[geo,[]])
 groups.get(key)[1].push([new T.Matrix4().compose(p,q,V(w,h,d)),new T.Color(...color).multiplyScalar(.84+r(.24))])
}
const box=(...a)=>put(cube,...a),orb=(...a)=>put(ball,...a),cyl=(...a)=>put(tube,...a)
function limb(c,x,y,z,a,b,d,w,g=tile){
 let v=V(a-x,b-y,d-z)
 put(g,c,(x+a)/2,(y+b)/2,(z+d)/2,w,v.length()+.025,w,new T.Quaternion().setFromUnitVectors(Y,v.normalize()))
}
const wood=0x392421,oak=0x573528,black=0x171521,slate=0x30394c,red=0x993122,gold=[1.65,.83,.38],fire=[2,.98,.49],stone=0x464f63,moss=0x22352a,foam=[.1,1.5,.4],water=[.1,.2,1.4]
const sides=[-1,1],collide=(x,z,w,d)=>boxes.push([x,z,w/2+.19,d/2+.19])
function pine(x,y,z,h,autumn=false){
 const leaf=autumn?0x9b2615:0x153127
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
 for(let l=0;l<10;l++){
 let u=t+l*2.4,H=h*(.077+r(.053))
 let q=m+cos(u)*L*.25,e=k+sin(u)*L*.25,g=o+r(.041*h)
 if(l%3===0)limb(wood,m,o,k,q,g,e,h*.008)
 put(needles,leaf,q,g,e,H,H*.72,H,r(.71)-.35,u)
 }
 }
 }
}
function boulder(x,y,z,w,h=w,d=w,c=slate){
 put(rock,c,x,y,z,w,h,d,r(.33),r(6),r(.32))
 if(r()<.47)put(rock,moss,x,y+h*.32,z,w*.74,h*.44,d*.74,r(.4),r(6))
}
for(let i=0;i<44;i++){
 let t=tau*i/44,x=cos(t)*29,z=sin(t)*44-7
 if(z< -26)continue
 boulder(x,0,z,10,7+r(7),14)
 if(i%5===0)pine(x,3,z,5+r(4))
}
function lamp(x,y,z,k=1){
 for(let s of sides)cyl(black,x,y+s*.27*k,z,k*.23,k*.061,k*.23)
 orb([1.61,.91,.38],x,y,z,k*.415,k*.57,k*.415)
 for(let i=-4;i<=4;i++){
 let w=k*.423*Math.sqrt(1-i*i/31)
 cyl(black,x,y+i*.052*k,z,w*1.085,.018*k,w*1.085)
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
 put(tile,slate,x,H+.077,z,.138,length+.05,.138,tilt+PI/2)
 if(i==3){
  cyl(black,x,y+.05,s*(d/2+.036),.175,.096,.175,PI/2)
  cyl(slate,x,y+.05,s*(d/2+.093),.118,.021,.118,PI/2)
 }
 }
 for(let sign of sides)box(temple?red:oak,sign*w/2,H,z,.13,.29,length+.055,tilt)
 }
 box(slate,0,y+.004,s*d*.5,w,.035,.094)
 for(let x=-w/2+.33;x<w/2;x+=.83){
  box(wood,x,y-.36,s*(d/2-.63),.14,.13,.59)
  box(oak,x,y-.44,s*(d/2-.67),.1,.084,.32)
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
 for(let j=0;j<8;j++)box(oak,s*3.84,1.46,-j,.13,2.91,.081)
 for(let j=0;j<4;j++)box(wood,s*2.6,1.46,-.23-j*2.17,.12,2.95,.15)
 for(let j=0;j<8;j++)box(oak,s*2,2.82,-j,4,.14,.131)
 windowPanel(s*2.63,1.53,-.169,1.86,1.48,[1.24,.69,.31])
 for(let j=-4;j<=4;j++)box(wood,s*2.63+j*.214,1.53,-.217,.032,1.53,.044)
 for(let j=-3;j<=3;j++)box(j%3?wood:oak,s*2.63,1.53+j*.246,-.222,1.93,j%3?.034:.081,.048)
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
 put(jar,0x303444,-2.23,0,.51,1,1.2,1)
 cyl(oak,-2.23,.697,.51,.321,.014,.321)
 for(let i=0;i<4;i++)box(oak,2.67+.125*i,.94,.22,.105,1.8,.058,-.21)
 for(let i=0;i<2;i++)box(wood,2.87,.5+i*.7,.26,.62,.051,.074,-.21)
 box(oak,0,.145,.131,2.62,.12,.295)
 for(let s of sides){
  for(let i=0;i<13;i++)box(i%2?wood:0x432823,s*(1.41+i*.2),.394,.102,.193,.759,.059)
  box(black,s*2.65,.797,.13,2.61,.065,.08)
 }
 windowPanel(-2.86,1.36,-6.79,.71,1.56)
 
 box(oak,.3,.51,-3.1,2,.11,1.03)
 for(let s of sides){
 box(wood,.3+s*.8,.34,-3.1,.13,.36,.73)
 orb(0x3c3140,.3+s*1.3,.29,-3.1,.67,.23,.77)
 }
 lamp(.76,.85,-3.11,.8)
 windowPanel(0,1.53,-6.8,5,1.93)
 origin(-6.11,0,-1.13,PI)
 windowPanel(0,1.58,0,3.4,1.9,[1.22,.73,.34])
 origin(-3.04,0,-5,PI/2)
 
 for(let i=-1;i<=1;i++){
 cyl(black,i*.38,.58,-3,.259,.031,.259)
 cyl(0xd6be93,i*.38,.65,-3,.121,.109,.121)
 }
 for(let i=0;i<3;i++){
 box(oak,-3.37,.47+i*.381,-2.4,.84,.1,3)
 for(let j=0;j<6;j++)orb(j%2?slate:oak,-3.37,.68+i*.381,-1.22-j*.49,.23,.31,.23)
 }
 for(let i=-4;i<=4;i++)box(wood,i,1.48,-7.18,.14,3,.16)
 box(wood,0,.23,-7.46,8,.27,1)
 box(wood,0,2.68,-7.55,8,.137,1.34,-.25)
 origin(-10.2,0,-5,-PI/2)
 windowPanel(-1.43,1.49,.093,2.8,1.43)
 windowPanel(2.32,1.56,.093,1.93,1.36,0x9d6538)
 lamp(-2.88,1.91,.47)
 box(oak,.74,1.22,.18,1.29,2.44,.12)
 for(let i=0;i<10;i++)box(wood,.15+i*.13,1.22,.27,.042,2.37,.065)
 origin(-3.04,0,-5,PI/2)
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
 cyl(black,1.15,(h>4?2.8:h)*.5+1,.51,.023,(h>4?2.8:h)-2,.023)
 for(let j=0;j<4;j++)box(wood,0,.098+.18*j,.068,6.6,.173,.086)
 if(z===-7){
  for(let j=0;j<3;j++)put(jar,j%2?oak:slate,-2+j*.51,0,.47,.95,1+r(.4),.95)
  for(let j=0;j<4;j++)box(wood,-2.52,1.54,.086,.11,3,.11,0,0,j*.012)
 }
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
 box(0x272331,12.8,.9,-18,5.6,2.2,6.6)
 origin(12.8,0,-14.65)
 for(let i=-3;i<=3;i++)box(wood,i*.86,1,0,.13,2,.137)
 windowPanel(-1.39,1.14,.061,1.11,.84,0x9d6538)
 origin()
 for(let i=0;i<6;i++)boulder(13.8+i*.91,.12,-11-i*.87,3.1,3.6,3.7)

house(-14.2,-3,1)
 for(let z=-13;z<5;z+=.57){
 for(let i=0;i<5;i++)put(paving,slate,-13.72+i*.71,.003,z,.92,.081,.72,0,r(3))
 boulder(-13.98,.06,z,.48,.29,.51,moss)
 }
 pine(-12.8,0,2.66,7.38,true)
 for(let j=0;j<7;j++){
 let z=-2.4-j*.64
 cyl(oak,-10.86,.41,z,.61,.8,.61)
 for(let k of [.13,.67])cyl(black,-10.86,k,z,.632,.05,.632)
 }
house(3,21,-1,5.41)
box(black,0,-2.1,0,70,1,98)
for(let z=-30;z<=38;z+=.52){
 let e=bank(z)
 for(let s of sides){
 let x=e+(s+1)*stream*.5
 box(0x1c2737,x+s*16,-.57,z,32,1.188,.5201)
 boulder(x,-.17,z,.55+r(.37),.38+r(.33),.81)
 if(r()<.59)put(grass,0x344e24,x,.059,z,.57,.56+r(.35),.57,0,r(6))
 }
 let y=-.29-max(0,F((z+10)/5))*.145
 box(water,e+stream/2,y-.15,z,stream+.24,.3,.55)
 if(F((z+10)/5)!=F((z+9.48)/5)){
 for(let i=0;i<24;i++)put(leafGeo,foam,e+r(stream),y+.043,z-.29+r(.26),.173,.12+r(.21),.44)
 }
 if(z<gate-2)continue
 let x=e-road
 if(abs(z+5)>1.42){
 boulder(x,.01,z,.31,.29,.65,moss)
 if(z<12)put(grass,0x374e20,x+.056,.063,z,.48+r(.36),.39+r(.44),.63,0,r(6))
 }
 let shift=F((z+30.1)/.52)%2
 for(let j=0;j<9;j++){
 let w=road/9
 let phase=z*1.06+j*1.48
 let X=x+(j+.29+shift*.48)*w+.084*sin(phase)+r(.082)
 let Z=z+.102*cos(X*3.6+z*.96)+r(.082)
 put(paving,r()<.33?0x323946:slate,X,-.01+r(.021),Z,w*(.94+.166*cos(phase)+r(.132)),.092,.5+r(.118),r(.045)-.022,r(1),r(.041)-.02)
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
 box(slate,x,y-5,z,4,10,.375)
 box(stone,x,y-.016,z+.181,4,.033,.033)
 for(let s of sides){
 box(slate,x+s*1.93,y,z,.31,.39,.391)
 if(i%10==4)toro(x+s*2.2,y,z)
 if(i%3==0){
 boulder(x+s*(6.7+r(2)),y-5,z,8.8,10+r(3),6)
 for(let j=0;j<9;j++)boulder(x+s*(2.75+r(2)),y-.62+r(.54),z+r(1.2),1.14,1.55,1.16,j%2?moss:slate)
 }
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
for(let side of sides){
 for(let i=0;i<11;i++){
  let z=-15-i*1.91,y=i*.805
  let x=mid(z)+side*(3.78+r(1.14))
  if(i%4===0)pine(x,y-.45,z,2.68+r(2.21),side===1&&i===8)
  for(let j=0;j<4;j++)put(needles,moss,x+r(1.12)-.56,y+.47+r(1.15),z+r(.86),1.67,1.38,1.86,0,r(6))
 }
}
for(let s of sides){
 for(let i=0;i<5;i++)box(oak,.55+s*1.44,.719+i*.058,gate,.36,.025,.351)
}
for(let i=0;i<11;i++){
 let y=rise+5.68+(.092*i)
 cyl(i%2?black:oak,5,y,top-4.6,.39-.031*i,.095,.39-.031*i)
}
const sectors=[]
for(let [geo,list] of groups.values()){
 let mesh=new T.InstancedMesh(geo,geo===grass||geo===needles?leaves:material,list.length)
 list.forEach(([m,c],i)=>{mesh.setMatrixAt(i,m);mesh.setColorAt(i,c)})
 mesh.computeBoundingSphere()
 if(geo===grass||geo===needles||geo===tile){
  sectors.push([mesh,geo===grass?28:geo===tile?49:65])
 }
 scene.add(mesh)
}
const rainGeo=new T.BufferGeometry(),drops=[]
for(let i=0;i<10300;i++){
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
 alpha=(.02+h*.32)*smoothstep(0.,4.,length(p));
 p+=cameraPosition+vec3(.019,.29,0.)*h;
 if(p.x< -2.5&&p.x> -10.5&&abs(p.z+5.)<4.5&&p.y<5.5)alpha=0.;
 gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
 }`,fragmentShader:`varying float alpha;void main(){gl_FragColor=vec4(.18,.32,.57,alpha);}`
}))
rain.frustumCulled=false;scene.add(rain)
function update(t,dt,camera,quality=1){
 if(camera){
  for(let [mesh,limit] of sectors){
   let sphere=mesh.boundingSphere
   mesh.visible=sphere.center.distanceTo(camera.position)-sphere.radius<limit*(.72+.28*quality)
  }
 }
 rainGeo.setDrawRange(0,2*F(6100+4200*quality))
 time.value=t
 flash.value=.68*Math.exp(-10*(t%8.3))+.43*Math.exp(-12*((t+.26)%8.3))
}
return {views,blocked,floor,update}
}
