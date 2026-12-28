// In metres. Positive x is east, z south. Frame-local forward is -z.
const V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z), Q=()=>new T.Quaternion()
const {sin,cos,exp,sqrt,hypot,min,max,abs,floor,atan2,PI,pow}=Math, tau=2*PI,
clamp=(a,lo=0,hi=1)=>min(hi,max(lo,a)),mix=(a,b,f)=>a+(b-a)*f,smooth=t=>(t=clamp(t),t*t*(3-2*t)),ease=(t,a,b)=>smooth((t-a)/(b-a)),seg=(t,a,b)=>clamp((t-a)/(b-a))
let seed=324512,rnd=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
const opt=new URLSearchParams(location.search), capture=opt.has('capture'),W=+(opt.get('w')||1280),H=+(opt.get('h')||600)
const stage=document.querySelector('#stage'), canvas=document.querySelector('#frame'), hud=document.querySelector('#ui'),ctx=hud.getContext('2d')
const renderer=new T.WebGLRenderer({canvas,alpha:false,antialias:!opt.has('fast'),preserveDrawingBuffer:capture,powerPreference:'high-performance'})
const world=new T.Scene(),cam=new T.PerspectiveCamera(52,W/H,.25,38000)
const group=(par=world)=>{let m=new T.Group();par.add(m);return m},mesh=(g,m,par=world)=>{let a=new T.Mesh(g,m);par.add(a);return a}
const col=hex=>new T.Color().setHex(hex,T.LinearSRGBColorSpace)
const attr=(g,k,v,n=3)=>g.setAttribute(k,new T.Float32BufferAttribute(v,n))
const constMat=(c)=>new T.MeshBasicMaterial({color:c})
function size(){
 const kind=stage.dataset.format
 const ratio=kind==='film'?1280/600:kind==='play'?max(1.45,innerWidth/innerHeight):innerWidth/innerHeight
 const cssWidth=min(innerWidth,innerHeight*ratio),cssHeight=cssWidth/ratio
 stage.style.width=cssWidth+'px';stage.style.height=cssHeight+'px';stage.style.margin='auto'
 let w=capture?W:Math.ceil(cssWidth*Math.min(devicePixelRatio,1.4,1480/cssWidth)), h=capture?H:Math.round(w/ratio)
 renderer.setSize(w,h,false);hud.width=w;hud.height=h;cam.aspect=w/h;cam.updateProjectionMatrix()
}
size();window.addEventListener('resize',size)
let bin=s=>Uint8Array.from(atob(DATA[s]),v=>v.charCodeAt(0)), grid=new Int16Array(bin('height.bin').buffer)
let actors=await new Response(new Blob([bin('actors.gz')]).stream().pipeThrough(new DecompressionStream('gzip'))).json()
async function loadTexture(f,tile=false){let im=new Image();im.src='data:image/jpeg;base64,'+DATA[f+'.jpg'];await im.decode()
 const tex=new T.Texture(im);tex.flipY=false;tex.needsUpdate=true;if(tile)tex.wrapS=tex.wrapT=T.RepeatWrapping;return tex}
const [surface,detail,planet,cracks]=await Promise.all([loadTexture('land'),loadTexture('stone',true),loadTexture('mars',true),loadTexture('field',true)])
// The visible and walkable surfaces use the same diagonal for every triangle.
const relief=new Int16Array(bin('relief.bin').buffer)
const mission=createMission(T,grid,relief,recipe)
const {ground,site,cell,masts,missions,patrol,playerDest,visible}=mission
const shared={clock:{value:0},land:{value:surface},stone:{value:detail},mars:{value:planet},mist:{value:1},hotspot:{value:new T.Vector4(0,0,0,0)},field:{value:cracks},px:{value:700}}
const haze=`
uniform float mist;
uniform vec4 hotspot;
vec3 haze(vec3 v,vec3 p){
 float d=length(p-cameraPosition);
 float f=min(.78,1.-exp(-d*.00102*mist));
 float g=max(0.,dot(normalize(p-cameraPosition),normalize(vec3(-1.,.9,-.33))));
 vec3 dust=mix(vec3(.295,.351,.45),vec3(.94,.59,.35),g*g);
 v+=vec3(1.,.49,.18)*hotspot.w/(1.+dot(p-hotspot.xyz,p-hotspot.xyz)*.008);
 return (mix(v,dust,f)-.19)*1.12+.174;
}
`
const shader=(vertexShader,fragmentShader,options={})=>new T.ShaderMaterial({uniforms:shared,vertexShader,fragmentShader,...options})
function buf(pos,idx){let g=new T.BufferGeometry();attr(g,'position',pos);if(idx)g.setIndex(idx);return g}
const landSurface=(base)=>shader(`varying vec3 P;
void main(){P=position;gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}`,haze+`
varying vec3 P;uniform sampler2D land,stone,darks,field;uniform float px;
void main(){
 vec2 uv=P.xz/3072.+.5;
 float d=length(P-cameraPosition);
 vec3 c=texture2D(land,uv).rgb;
 float gr=texture2D(stone,P.xz*.045+P.y*.022).r-.5;
 float r=texture2D(stone,P.xz*.162+P.y*.083).r-.5;
 vec3 n=normalize(cross(dFdx(P),dFdy(P)));
 float diffuse=max(0.,dot(n,normalize(vec3(-1.,1.03,-.33))));
 c*=.84+.19*diffuse+gr*1.00+r*.57;
 vec2 au=P.xz*vec2(.002441406,.001220703)+.5;
 if(abs(au.x-.5)<.5&&abs(au.y-.5)<.5)c*=mix(vec3(.08,.13,.23),vec3(1.),texture2D(darks,au).r);
 c*=vec3(1.03,.936,.847);
 #ifndef BASE_SURFACE
 float vis=smoothstep(1.35,5.2,px/(.15+d));
 vec3 grain=texture2D(field,P.xz*.012+vec2(.41,.62)*P.y*.017).rgb;
 vec3 fault=texture2D(field,P.xz*.037+P.y*.013).rgb;
 c*=1.+vis*(.135*(grain.r-.5)+.15*(fault.r-.5)-.33*grain.g*(.64+gr)-.16*fault.g+.048*(grain.b-.5));

 #endif
 c*=smoothstep(-915.,-390.,P.y)*.89+.11;
 gl_FragColor=vec4(haze(c,P),1.);
}`,{defines:base?{BASE_SURFACE:1}:{}})
const landMat=landSurface(false),baseLand=landSurface(true)
const terrainGroup=group()
for(let z=0;z<384;z+=48)for(let x=0;x<384;x+=48){
 let pos=[],idx=[]
 for(let j=z;j<=z+48;j++)for(let i=x;i<=x+48;i++){
   let y=grid[i+j*385]/32,k=pos.length/3;pos.push((i-192)*8,y,(j-192)*8);
   if(i>x&&j>z&&!(i>176&&i<=208&&j>164&&j<=232)&&max(y,grid[i+j*385-386]/32)>-911)idx.push(k-50,k-1,k-49,k-49,k-1,k)
 }
 mesh(buf(pos,idx),landMat,terrainGroup)
}
const sky=mesh(new T.SphereGeometry(21000,48,28),shader(`varying vec3 D;
void main(){D=position;gl_Position=projectionMatrix*viewMatrix*vec4(position+cameraPosition,1.);}`,
`varying vec3 D;uniform sampler2D mars;uniform float mist;
void main(){
 vec3 d=normalize(D);float l=max(0.,dot(d,normalize(vec3(-1.,.88,-.33))));
 vec3 rgb=mix(vec3(.012,.025,.069),vec3(.17,.206,.286),pow(max(0.,1.-abs(d.y+.05)),6.));
 rgb+=vec3(.65,.362,.18)*pow(l,12.)+vec3(.5,.44,.4)*pow(l,140.);
 rgb+=vec3(.32,.238,.19)*mist*exp(-5.4*abs(d.y+.11));
 vec3 p=normalize(vec3(-.32,.463,-1.));
 vec3 t=normalize(cross(p,vec3(0.,1.,0.))),b=cross(t,p);
 float radius=.322;vec2 q=vec2(dot(t,d),dot(b,d))/radius;
 float r=length(q);
 if(dot(d,p)>0.){
  rgb+=mix(vec3(.41,.18,.065),vec3(.95,.59,.32),pow(l,3.))*exp(-max(0.,r-1.)*20.)*.57;
  if(r<1.){
   float z=sqrt(max(0.,1.-r*r)); vec3 normal=vec3(q,z);
   float I=dot(normal,normalize(vec3(-1.,.37,.13)));
   vec2 uv=vec2(.57+atan(q.x,z)/6.28318,.48-asin(q.y*.966+q.x*.20)/3.14159);
   vec3 rock=texture2D(mars,uv).rgb;
   vec3 surface=rock*(.05+1.37*pow(max(I,0.),.67))+vec3(.035,.046,.077);
   surface+=mix(vec3(.11,.12,.21),vec3(1.,.685,.42),smoothstep(-.58,.3,I))*pow(1.-z,2.5);
   rgb=mix(rgb,surface,1.-smoothstep(.997,1.,r));
  }
 }
 gl_FragColor=vec4(rgb,1.);
}`,{side:T.BackSide,depthWrite:false}))
sky.frustumCulled=false;sky.renderOrder=-500
let stars=[],weights=[]
for(let i=0;i<7800;i++){
 let v=V(rnd()*2-1,rnd()*2-1,rnd()*2-1).normalize()
 if(v.dot(V(-.32,.463,-1).normalize())>.933)continue
 stars.push(...v.multiplyScalar(18000).toArray());weights.push(.15+pow(rnd(),7)*.83)
}
let sg=buf(stars);attr(sg,'weight',weights,1)
const st=new T.Points(sg,shader(`attribute float weight; varying float w;
void main(){w=weight;gl_Position=projectionMatrix*viewMatrix*vec4(cameraPosition+position,1.);gl_PointSize=.6+w*1.3;}`,`varying float w;
void main(){gl_FragColor=vec4(vec3(.89,.93,1.),w*(1.-smoothstep(.21,.6,length(gl_PointCoord-.5))));}`,{transparent:true,depthWrite:false}))
st.frustumCulled=false;st.renderOrder=-300;world.add(st)
const steel=shader(`attribute vec3 tint;attribute float mat; varying vec3 C,P,N; varying float M;
void main(){C=tint;M=mat;P=(modelMatrix*vec4(position,1.)).xyz;N=normalize(mat3(modelMatrix)*normal);gl_Position=projectionMatrix*viewMatrix*vec4(P,1.);}`,haze+`
varying vec3 C,P,N; varying float M;
void main(){
 vec3 n=normalize(N),eye=normalize(cameraPosition-P),l=normalize(vec3(-1.,1.03,-.33));
 float I=dot(n,l),sky=clamp(n.y*.5+.5,0.,1.),f=pow(1.-max(0.,dot(eye,n)),3.);
 float a=max(0.,dot(n,normalize(eye+l)));float glint=pow(a,34.);
 vec3 amb=mix(vec3(.34,.23,.22),vec3(.56,.71,.90),sky);
 vec3 outCol=amb*C*.81+vec3(1.08,.925,.708)*C*max(0.,I)+vec3(.064,.12,.19)*max(0.,-I);
 vec3 re=reflect(-eye,n);
 float metal=step(.5,M)*(1.-step(2.5,M));
 outCol+=vec3(.93,.94,1.)*(glint*(.48+.85*metal)+f*(.077+.083*sky));
 outCol+=vec3(.9,.62,.35)*pow(max(0.,dot(re,l)),5.)*.24;
 if(M>.5&&M<1.5)outCol=mix(outCol,vec3(.17,.18,.22)+vec3(.51,.63,.76)*abs(re.y)+vec3(.77,.54,.3)*smoothstep(-.51,-.07,-re.y)*max(0.,re.y+.48),.55);
 if(M>2.5&&M<3.5)outCol=1.35*C;
 gl_FragColor=vec4(haze(outCol,P),1.);
}`)
function geometry(p,n,c,m,idx){let g=buf(p,idx);attr(g,'normal',n);attr(g,'tint',c);attr(g,'mat',m,1);return g}
function makeParts(){
 let p=[],n=[],c=[],m=[],idx=[]
 function add(geo,xyz,sizes,hex,rot=[0,0,0],mat=0){
   let base=p.length/3,v=V(),co=col(hex),q=Q().setFromEuler(new T.Euler(...rot)),A=geo.attributes
   for(let i=0;i<A.position.count;i++){
    v.fromBufferAttribute(A.position,i);v.x*=sizes[0];v.y*=sizes[1];v.z*=sizes[2];v.applyQuaternion(q);p.push(v.x+xyz[0],v.y+xyz[1],v.z+xyz[2])
    v.fromBufferAttribute(A.normal,i);v.x/=sizes[0];v.y/=sizes[1];v.z/=sizes[2];v.normalize().applyQuaternion(q);n.push(v.x,v.y,v.z);c.push(co.r,co.g,co.b);m.push(mat)
   }
   if(geo.index)for(let k of geo.index.array)idx.push(base+k)
   else for(let i=0;i<A.position.count;i++)idx.push(base+i)
 }
 return {add,box:(...args)=>add(box,...args),cyl:(...args)=>add(cyl,...args),bake:()=>geometry(p,n,c,m,idx)}
}
const box=new T.BoxGeometry(),cyl=new T.CylinderGeometry(.5,.5,1,10),cone=new T.CylinderGeometry(.29,.52,1,8)
function haloMap(star=false,shadow=false){
 let c=document.createElement('canvas');c.width=c.height=128;let g=c.getContext('2d'),f=g.createRadialGradient(64,64,0,64,64,64)
 for(let [at,a] of (shadow?[[0,1],[.4,.79],[1,0]]:star?[[0,1],[.06,.8],[.2,.2],[.5,.06],[1,0]]:[[0,1],[.48,.65],[1,0]]))f.addColorStop(at,'rgba(255,255,255,'+a+')')
 g.fillStyle=f;g.fillRect(0,0,128,128);let t=new T.CanvasTexture(c);return t
}
const bloom=haloMap(true),soft=haloMap(false),ao=haloMap(false,true)
function glow(parent,color,s,xyz=[0,0,0],intensity=1){
 let b=new T.Sprite(new T.SpriteMaterial({map:bloom,color,opacity:intensity,transparent:true,blending:T.AdditiveBlending,depthWrite:false}))
 b.position.set(...xyz);b.scale.setScalar(s);parent.add(b);return b
}
function shade(parent,w,d,opacity=.8){
 let b=mesh(new T.PlaneGeometry(w,d),new T.MeshBasicMaterial({map:ao,transparent:true,depthWrite:false,color:0x080915,opacity,polygonOffset:true,polygonOffsetFactor:-2}),parent)
 b.rotation.x=-PI/2;return b
}
function tangent(b,x,z,y=.09){b.position.copy(site(x,z,y));b.rotation.order='YXZ';b.quaternion.setFromUnitVectors(V(0,0,1),V((ground(x-2,z)-ground(x+2,z))*.25,1,(ground(x,z-2)-ground(x,z+2))*.25).normalize());return b}
const shadow=shader(`varying float Depth;
uniform vec3 plane; uniform vec2 slope;
void main(){vec3 p=(modelMatrix*vec4(position,1.)).xyz;
 float a=max(0.,p.y-plane.y);
 p+=vec3(.97,-1.,.32)*a;p.y=plane.y+.102+dot(slope,p.xz-plane.xz);
 gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}`,`void main(){gl_FragColor=vec4(.071,.077,.132,1.);}`,{side:T.DoubleSide,uniforms:{plane:{value:V()},slope:{value:new T.Vector2()}},polygonOffset:true,polygonOffsetFactor:-1})
const beamMat=c=>new T.MeshBasicMaterial({color:c,transparent:true,depthWrite:false,blending:T.AdditiveBlending})
const cold=0x65ebff,hot=0xff8038,cream=0xe8dbbf,iron=0x3c4550,black=0x1a1c24,signal=0xff492d,gold=0xe99021
function model(a,scale=1){
 const parent=group(),body=group(parent);body.rotation.x=-PI/2;body.scale.setScalar(scale)
 const shadeMat=shadow.clone(),bones=[],by={},burners=[]
 const floorShade=shade(world,8*scale,7*scale)
 for(let bone of a.bones){
  let p=[],n=[],c=[],m=[],v=bone.v
  for(let i=0;i<v.length;i+=8){p.push(v[i]*.001,v[i+1]*.001,v[i+2]*.001);n.push(v[i+3]/127,v[i+4]/127,v[i+5]/127);c.push((v[i+6]>>16)/255,((v[i+6]>>8)&255)/255,(v[i+6]&255)/255);m.push(v[i+7])}
  let e=mesh(geometry(p,n,c,m),steel,body),s=mesh(e.geometry,shadeMat,e)
  e.proj=s;s.frustumCulled=false;s.renderOrder=2
  bones.push(e);by[bone.id]={e,rest:V(...bone.head)}
 }
 for(let f of a.thrusters.filter(x=>x.kind==='main')){
  let {e,rest}=by[f.bone],root=group(e);root.position.copy(V(...f.at).sub(rest));root.quaternion.setFromUnitVectors(V(0,1,0),V(...f.dir).normalize())
  let flare=glow(root,cold,3.1,[0,.13,0],1.4)
  for(let i=0;i<2;i++){
   let b=mesh(new T.ConeGeometry(i?.13:.23,i?1.78:3.8,8),beamMat(i?0xc1ffff:0x257dff),root);b.position.y=i?.92:1.9
  }
  burners.push(root)
 }
 function muzzle(name='armR'){
   const mount=a.mounts[name]||a.mounts.armR,{e,rest}=by[mount.bone]
   return e.localToWorld(V(...mount.at).sub(rest))
 }
 function pose(v,yaw,clip='idle',phase=0,burn=0){
  floorShade.visible=parent.visible
  if(!parent.visible)return
  parent.position.copy(v);parent.rotation.y=yaw
  let base=ground(v.x,v.z);tangent(floorShade,v.x,v.z,.12);floorShade.material.opacity=clamp(1-(v.y-base)*.06)*.83
  shadeMat.uniforms.plane.value.set(v.x,base,v.z);shadeMat.uniforms.slope.value.set((ground(v.x+4,v.z)-ground(v.x-2,v.z))/6,(ground(v.x,v.z+4)-ground(v.x,v.z-2))/6)
  const A=a.clips[clip],i0=floor(phase)%A.k,i1=A.once?min(i0+1,A.k-1):(i0+1)%A.k,u=phase%1
  for(let i=0;i<bones.length;i++){
   let b=bones[i],k=(i0*bones.length+i)*7,j=(i1*bones.length+i)*7
   b.quaternion.fromArray(A.b,k).slerp(Q().fromArray(A.b,j),u)
   b.position.fromArray(A.b,k+4).lerp(V().fromArray(A.b,j+4),u)
   b.proj.visible=v.distanceTo(cam.position)<155&&v.y-base<7
  }
  burners.forEach((b,i)=>{b.visible=burn>.04;b.scale.y=(.63+.34*sin(shared.clock.value*51+i*3))*burn})
 }
 return {parent,pose,bones,muzzle,body,base:parent.position}
}
const hero=model(actors.hero),cole=model(actors.cole),rhino=model(actors.rhino,1.29)
actors=null;
const shard=new T.DodecahedronGeometry(1,0),peb=new T.IcosahedronGeometry(1,0)
const shadows=[];let debris=group()
for(let b=0;b<14;b++){
 const a=makeParts()
 for(let i=0;i<350;i++){
  let x=(rnd()-.5)*424,z=420-b*60-rnd()*60,field=abs(x)
  let h=.09+pow(rnd(),5)*(field<78?1.15:field<115?2.9:6)
  if(field<62)h*=.33
  if(ground(x,z)>22)h*=.14
  if(h>.16)shadows.push([x+h*.35,z+h*.12,h*1.75,1.36])
  if(field>110&&rnd()<.09)h*=1.5
  let tex=[0x745041,0x81533a,0x9d653f,0x735040,0x423542,0x824c34,0x433536][floor(rnd()*7)]
  a.add(peb,[x,ground(x,z)-.45*h,z],[h,h*(.3+rnd()),h*1.44],tex,[rnd()*.75,rnd()*4,rnd()*.53])
 }
 mesh(a.bake(),steel,debris)
}
const stones=group()
for(let b=0;b<5;b++){
 const a=makeParts()
 for(let i=0;i<58;i++){
   let u=rnd()*tau,dist=1800+rnd()*6300,s=8+rnd()**3*41
   a.add(i%3?peb:shard,[cos(u)*dist,rnd()*2000-940,sin(u)*dist],[s*.61,s,s*.83],i%2?0x555056:0x886e63,[rnd()*4,rnd()*4,rnd()*3])
 }
 mesh(a.bake(),steel,stones)
}
function ship(){
 let a=makeParts()
 a.box([0,0,0],[103,13,17],iron);a.box([-39,3,0],[28,18,14],cream)
 for(let s of [-1,1]){
   a.box([18,0,s*19],[56,9,9],0xcabfb4)
   a.box([7,1,s*15],[10,8,24],black)
   for(let i=0;i<6;i++)a.box([-30+i*9,4,s*9],[7,8,4],i===1?signal:0x67676a)
   a.cyl([41,0,s*19],[11,21,11],black,[0,0,PI/2])
   a.cyl([52,0,s*19],[8,1,8],cold,[0,0,PI/2],3)
   for(let i=0;i<13;i++)a.box([i*7-47,1,s*8.8],[3,.6,.65],cold,[0,0,0],3)
 }
 for(let j=0;j<2;j++){a.box([18+j*8,13,0],[4,24-5*j,3],cream);a.box([18+j*8,22-j*3,0],[4,2,3.5],signal)}
 let m=mesh(a.bake(),steel);for(let s of [-1,1])glow(m,cold,28,[56,0,s*19])
 return m
}
let rose=ship()
function drone(){
 let a=makeParts()
 a.add(shard,[0,0,0],[1.25,.97,1.54],0x43373a)
 a.box([0,0,-1.21],[1.35,.42,.4],signal,[0,0,0],3)
 for(let s of [-1,1]){
   a.box([s*1.4,0,.35],[1.9,.4,.6],black)
   a.cyl([s*1.82,.03,.46],[1,3.1,1],iron,[PI/2,0,0])
   a.cyl([s*1.82,.03,-.58],[1.1,.71,1.1],signal,[PI/2,0,0])
   a.box([s*2.31,.35,.39],[1.1,.15,1.78],0xd8b693,[0,-s*.35,s*.6])
   a.box([s*.66,.97,.9],[.21,1.36,.57],signal,[-.33,0,-s*.4])
 }
 let d=mesh(a.bake(),steel);glow(d,signal,6,[0,.11,-1.5]);return d
}
const drones=[drone(),drone(),drone()]
function rig(x,z,h,flag){
 let p=group();p.position.copy(site(x,z))
 const a=makeParts()
 a.cyl([0,1,0],[6,3,6],iron);a.cyl([0,2.15,0],[5,.8,5],gold)
 a.cyl([0,h*.5,0],[1,h,1],0xcab397)
 for(let i=0;i<4;i++){
   let k=i*PI/2,s=sin(k),c=cos(k)
   a.box([2.3*s,h*.27,2.3*c],[.42,h*.58,.42],i%2?0x9d5035:cream,[0,k,0])
   for(let j=0;j<5;j++)a.box([1.24*s,h*(.13+j*.085),1.24*c],[.25,.25,3.1],black,[0,k,0])
 }
 a.cyl([0,h*.58,0],[5,1.7,5],black);a.cyl([0,h*.63,0],[5,.44,5],flag,[0,0,0],3)
 for(let i=0;i<3;i++){
   a.box([0,h*.65+i*h*.084,0],[.51,.7,6-i],cream,[0,i*.4+.8,0])
 }
 a.box([0,h,0],[.53,1.15,.53],flag,[0,0,0],3)
 for(let i=0;i<8;i++)a.box([rnd()*17-8,1,rnd()*6+4],[1.9,2.65,rnd()*4+1.2],i%3===1?gold:iron)
 mesh(a.bake(),steel,p);tangent(shade(world,23,19,.8),x,z,.14)
 let b=glow(p,flag,14,[0,h,0])
 return {p,b,h}
}
const rigs=masts.map(([x,z,h],i)=>rig(x,z,h,i===2?gold:cold))
const PADS=[[-38,-164],[49,-179]]
function candle(x,z){
 const base=site(x,z),a=makeParts(),dock=makeParts()
 for(let k=0;k<8;k++){
  let j=k*PI/4,r=10;dock.box([r*sin(j),.1,r*cos(j)],[7,2.1,3],iron,[0,j,0]);dock.box([r*sin(j),1.32,r*cos(j)],[3.9,.3,.91],gold,[0,j,0],3)
  a.box([6.4*sin(j),7,6.4*cos(j)],[1.41,14,2.4],k%2?black:gold,[0,j,0])
  a.cyl([5.2*sin(j),18,5.2*cos(j)],[1.56,29,1.56],k%2?iron:cream)
 }
 dock.cyl([0,.1,0],[21,1.35,21],0x353945)
 mesh(dock.bake(),steel).position.copy(base)
 a.cyl([0,18,0],[10,34,10],0xb1b1a5)
 for(let y of [1,8,11,24,30,32])a.cyl([0,y,0],[13.5,y===24?3:1.52,13.5],y===24?0xc9451d:black)
 a.add(cone,[0,36,0],[16,11,16],iron,[PI,0,0]);a.cyl([0,41.45,0],[17,1,17],cream)
 a.cyl([0,42,0],[15.8,.45,15.8],black)
 const m=mesh(a.bake(),steel)
 const flame=group(m);flame.position.y=41
 for(let i=0;i<3;i++){
   let nozzle=mesh(new T.ConeGeometry(9-i*1.2,153-42*i,14),beamMat([0x1c449f,0x4bdcff,0xfff3d2][i]),flame)
   nozzle.position.y=(153-42*i)*.5
 }
 glow(flame,0x71ebff,114,[0,13,0],2);glow(flame,0x3fbcff,144,[0,7,0])
 let floor=glow(world,0xffa558,36,base.clone().add(V(0,1,0)).toArray())
 return {m,flame,base,floor}
}
let candles=PADS.map(p=>candle(...p))
// Sun shadows and boot-scale contact in the traversable corridor.
const sc=document.createElement('canvas');sc.width=768;sc.height=1536
let cx=sc.getContext('2d');cx.fillStyle='#fff';cx.fillRect(0,0,2048,4096);cx.setTransform(1.875,0,0,1.875,384,768)
function foot(x,z,r,stretch=1){
 cx.save();cx.translate(x,z);cx.rotate(.312);cx.scale(stretch,1)
 let g=cx.createRadialGradient(0,0,.27*r,0,0,r)
 g.addColorStop(0,'rgba(0,0,0,.8)');g.addColorStop(.6,'rgba(0,0,0,.32)');g.addColorStop(1,'rgba(0,0,0,0)');cx.fillStyle=g;cx.fillRect(-r,-r,r*2,r*2);cx.restore()
}
function shadowOf(m){
 const a=m.geometry.attributes.position,idx=m.geometry.index.array
 const X=m.position.x,Z=m.position.z,Y=m.position.y
 cx.fillStyle='#535359';cx.beginPath()
 for(let i=0;i<idx.length;i++){
   let k=idx[i],t=a.getY(k)+Y-ground(a.getX(k)+X,a.getZ(k)+Z)
   let x=X+a.getX(k)+t*.97,z=Z+a.getZ(k)+t*.32
   if(i%3===0)cx.moveTo(x,z);else cx.lineTo(x,z)
   if(i%3===2)cx.closePath()
 }cx.fill()
}
for(let {p} of rigs){let m=p.children[0].clone();m.position.copy(p.position);shadowOf(m);foot(p.position.x,p.position.z,10)}
for(let [x,z] of PADS)foot(x,z,16)
const shadowMap=new T.CanvasTexture(sc);shadowMap.flipY=false
shared.darks={value:shadowMap}

for(let s of shadows)foot(...s);shadowMap.needsUpdate=true;
