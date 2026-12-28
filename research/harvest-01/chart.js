// A single new scene. Only the local terrain, rules, materials and helm know
// about a boat. The tile meshes and shadows use the same tools as the asteroid.
const $=id=>document.getElementById(id),canvas=$('water')
const renderer=new T.WebGLRenderer({canvas,antialias:true,powerPreference:'high-performance'})
const scene=new T.Scene(),cam=new T.OrthographicCamera(-1,1,1,-1,.1,160)
scene.background=new T.Color(0x0b2731)
const bed=makeSound(heightField),boat=passage(bed,recipe)
const {cos,sin,PI,max,min}=Math
const vec=(...p)=>new T.Vector3(...p)
const objects=[],tiles=[]
const atlas=staticSun(T,renderer,{
 resolution:1024,range:104,
 wide:{center:[0,0,0],width:98,height:98,bias:.09},
 near:{center:[0,1,0],width:45,height:54,bias:.072},
 casters:()=>objects
})
const u={...atlas.uniforms,tide:{value:0},time:{value:0},dawn:{value:1},hull:{value:new T.Vector4()}}
let morning=true,bakes=0
function sunlight(){
 u.keyDir.value.set(...(morning?[-.72,.73,-.55]:[.62,1.51,-.26])).normalize()
 u.dawn.value=+morning
 $('sun').textContent=morning?'Morning  /  L':'Noon  /  L'
}
const vertex=`uniform float tide;attribute vec3 tint;varying vec3 P,C;varying float bedY;
void main(){
 vec4 p=modelMatrix*vec4(position,1.);
 bedY=p.y;
 #ifdef SOUND
  p.y=max(p.y,tide);
 #endif
 P=p.xyz; C=tint;
 gl_Position=projectionMatrix*viewMatrix*p;
}`
const fragment=atlas.library+`
varying vec3 P,C;varying float bedY;
uniform float time,tide,dawn;uniform vec4 hull;
float hash(vec2 p){vec3 p3=fract(p.xyx*vec3(.1013,.1031,.0973));p3+=dot(p3,p3.yzx+38.13);return fract((p3.x+p3.y)*p3.z);}
float grain(vec2 p){
 vec2 f=fract(p),b=f*f*(3.-2.*f),i=floor(p);
 return mix(mix(hash(i),hash(i+vec2(1,0)),b.x),mix(hash(i+vec2(0,1)),hash(i+1.),b.x),b.y);
}
void main(){
 vec3 n=normalize(cross(dFdx(P),dFdy(P)));
 float lit=sunVisibility(P,n);
 vec3 key=mix(vec3(.78,.91,.98),vec3(1.15,.82,.49),dawn);
 vec3 base=C;
 #ifdef SOUND
 vec2 p=P.xz;
 float g=grain(p*6.4)*.23+grain(p*1.83)*.37+grain(p*.68)*.4;
 float d=tide-bedY;
 if(d>0.){
  vec2 ripple=p*vec2(2.5,10.)+vec2(time*.71,.9*sin(p.x*3.+p.y*4.+time*1.4));
  float waves=grain(ripple)*.48+grain(.51*ripple+vec2(-time,1.34))*.52;
  float depth=max(0.,d+.11*g+.12*waves);
  vec3 pool=mix(vec3(.76,.888,.633),vec3(.154,.671,.632),smoothstep(0.,1.9,depth));
  vec3 blue=mix(vec3(.036,.442,.511),vec3(.024,.206,.316),smoothstep(3.7,6.5,depth));
  vec3 water=mix(pool,blue,smoothstep(1.6,4.15,depth));
  water*=mix(vec3(.4,.58,.72),vec3(1.),lit)*(.872+.256*g);
  water+=vec3(.018,.097,.12)*waves;
  float angle=p.x*.45+p.y*.22+3.;
  float glint=pow(max(0.,cos(angle*.35)),7.)*dawn;
  water+=key*(.12*glint*waves+.75*smoothstep(.785-.093*glint,.886-.11*glint,waves))*lit;
  float lace=(1.-smoothstep(.34,.72,depth))*(.81+.19*sin(24.*depth+2.*time));
  lace+=.48*(1.-smoothstep(.01,.11,abs(depth-.94-.18*sin(1.27*time+p.x))));
  water=mix(water,vec3(.871,.973,.879),lace*(.44+waves*.77));
  vec2 v=p-hull.xy,dir=vec2(cos(hull.z),sin(hull.z));
  vec2 q=vec2(dot(v,dir),dot(v,vec2(-dir.y,dir.x)));
  float wake=abs(abs(q.y)-.576+.246*q.x+.32*(waves-.5));
  float trail=(1.-smoothstep(.0,.21,wake))*(1.-smoothstep(1.,6.,-q.x))*step(q.x,.99);
  water=mix(water,vec3(.89,.98,.94),trail*hull.w*.86);
  water*=1.-.64*exp(-dot(q*vec2(.69,1.49),q*vec2(.69,1.49)));
  gl_FragColor=vec4(water,1.);return;
 }
 float band=P.y+.29*g+.095*sin(p.x*2.12+p.y*2.7);
 base=mix(vec3(.547,.334,.203),vec3(.992,.826,.539),smoothstep(.06,.43,band-tide));
 vec3 cliff=mix(vec3(.322,.283,.278),vec3(.702,.575,.412),g);
 cliff*=.844+.156*sin(band*6.1+p.x*.66);
 base=mix(base,cliff,smoothstep(1.26,1.46,band));
 vec3 turf=mix(vec3(.184,.302,.148),vec3(.65,.69,.302),g);
 base=mix(base,turf,smoothstep(.47,.84,n.y)*smoothstep(2.05,2.41,band));
 base*=.845+.226*g;
 #endif
 vec3 sky=mix(vec3(.345,.406,.56),vec3(.496,.612,.654),n.y*.5+.5);
 float sun=max(0.,dot(keyDir,n))*lit;
 vec3 rgb=base*(sky+key*sun);
 if(C.r>1.3)rgb=C;
 gl_FragColor=vec4(rgb,1.);
}`
const finish=defines=>new T.ShaderMaterial({vertexShader:vertex,fragmentShader:fragment,defines,uniforms:u,side:T.DoubleSide})
const rock=finish({SOUND:1}),paint=finish({})
const float3=a=>new T.Float32BufferAttribute(a,3)
function place(g,mat){
 const mesh=new T.Mesh(g,mat);scene.add(mesh);return mesh
}
// The passage and intertidal surface stay fine. Spend the optional allowance
// on distant cliff profiles. The shadow pass always borrows the fine surface.
for(let j=0;j<bed.depth-1;j+=16)for(let i=0;i<bed.width-1;i+=16){
 const tile=bed.tile(i,j,16,16)
 const p=float3(tile.positions)
 const shape=idx=>{const g=new T.BufferGeometry();g.setAttribute('position',p);g.setIndex(idx);return g}
 const fine=shape(tile.fine),mesh=place(fine,rock)
 objects.push({mesh,geometry:fine})
 const fixed=tile.positions.some((v,k)=>k%3===1&&v>=-.8&&v<=2.8)
 if(!fixed)tiles.push({mesh,fine,coarse:shape(tile.coarse),loss:tile.variance})
}
function detail(pages){
 const plan=surfaceBudget(tiles.map(t=>[t.loss,t.loss,0]),pages)
 tiles.forEach((t,i)=>t.mesh.geometry=plan.modes[i]===2?t.fine:t.coarse)
 return plan.spent
}
detail(32)
let seed=463
const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
// Merge coloured facets into one static draw and one launch draw.
function parts(){
 const points=[],colors=[]
 function add(g,x,y,z,col,rx=0,ry=0,rz=0){
  g.rotateX(rx);g.rotateY(ry);g.rotateZ(rz);g.translate(x,y,z)
  const a=g.getAttribute('position'),h=new T.Color().setHex(col,T.LinearSRGBColorSpace)
  if(col===0xffff8a)h.setRGB(1.7,1.1,.43)
  for(let j=0;j<(g.index?.count??a.count);j++){
   const k=g.index?g.index.getX(j):j
   points.push(a.getX(k),a.getY(k),a.getZ(k));colors.push(h.r,h.g,h.b)
  }
  g.dispose()
 }
 const box=(x,y,z,w,h,d,c,...r)=>add(new T.BoxGeometry(w,h,d),x,y,z,c,...r)
 const round=(x,y,z,a,b,h,n,c,...r)=>add(new T.CylinderGeometry(a,b,h,n),x,y,z,c,...r)
 function finish(){
  const g=new T.BufferGeometry();g.setAttribute('position',float3(points));g.setAttribute('tint',float3(colors))
  return place(g,paint)
 }
 return {add,box,round,finish}
}
const shore=parts(),{box,round}=shore
const chalk=0xffefc8,red=0xbf4127,ink=0x203337,timber=0x834e31
function house(x,z,w,d,c){
 const y=bed.height(x,z),e=y+1.31
 box(x,e-1.1,z,w,2.2,d,chalk)
 for(const sign of [-1,1])box(x,e+.46,z+sign*d*.253,w+.38,.15,d*.69,c,sign*.57)
 box(x-w*.24,e+.96,z-.42,.37,1.14,.36,timber)
 for(let n=-1;n<=1;n++){
  const a=x+n*w*.29
  box(a,e-.67,z+d*.5,n?.35:.49,n?.47:1.2,.06,ink)
  if(n){box(a,e-.67,z+d*.5+.03,.04,.49,.04,chalk);box(a,e-.9,z+d*.5+.08,.48,.045,.2,timber)}
 }
 for(let i=-2;i<=2;i++)box(x+i*w*.188,e+.455,z+d*.25,.028,.064,d*.682,0x753e31,.57)
}
function pier(x,z,sign){
 for(let j=0;j<16;j++)box(x+sign*.275*j,2.16,z,.26,.15,1.36,j%2?0xa16743:0xb77b4d)
 for(let j=0;j<4;j++)for(let r of [-1,1])round(x+sign*1.31*j,.14,z+.65*r,.087,.103,4.51,7,ink)
}
pier(16.1,-5,1);pier(-18.64,5,-1)
house(19.2,-6.6,2.33,1.72,red);house(23.1,-6.4,2.9,1.6,0x953929)
house(-22.1,8.1,3.1,2.1,red);house(-25.9,8.8,2.7,1.77,0x2c5156);house(-19.76,10.25,2.35,1.61,red)
const lx=20.24,lz=-9.08,ly=bed.height(lx,lz)
function tower(y,a,b,h,c){round(lx,ly+y,lz,a,b,h,18,c)}
tower(.15,1.35,1.47,.66,ink);tower(1.02,.88,1.1,1.62,chalk)
tower(2.24,.77,.89,1.01,red);tower(3.32,.65,.77,1.24,chalk)
tower(4.1,1.07,.69,.43,ink);tower(4.73,.66,.66,.92,0xffff8a)
tower(5.22,.89,.93,.16,ink);tower(5.56,.1,.87,.65,red);tower(6,.044,.08,.67,ink)
for(let r of [-1,1]){
 box(lx,ly+1.37,lz+r*.99,.4,1.19,.082,ink)
 box(lx,ly+3.23,lz+r*.704,.26,.44,.049,ink)
}
tower(4.23,1.023,1.023,.065,chalk)
for(let j=0;j<10;j++){
 const a=j*.2*PI
 round(lx+.651*cos(a),ly+4.7,lz+.651*sin(a),.041,.041,1,6,ink)
}
for(let k=0;k<1550;k++){
 const x=(rand()-.5)*72,z=(rand()-.5)*49,y=bed.height(x,z)
 if(y<2.5||x>16&&x<26&&z>-12&&z<-3||x< -18&&x> -28&&z>4&&z<12)continue
 const r=.55+rand()*.96,h=1.47*r
 round(x,y+.42*r,z,.08*r,.109*r,1.32*r,5,timber)
 const tree=[0x153d34,0x285637,0x245746,0x355430,0x4b6b35][k%5]
 for(let j=0;j<3;j++)round(x,y+h*(.61+.31*j),z,.01,(.64-.121*j)*r,h,7,tree+j*0x050600,0,k*.2)
}
for(let k=0;k<1600;k++){
 const x=(rand()-.5)*64,z=(rand()-.5)*44,y=bed.height(x,z)
 if(y<.95||y>3.17)continue
 const size=.08+rand()**2*.58
 shore.add(new T.DodecahedronGeometry(size),x,y,z,rand()>.5?0x746859:0x979481,rand(),x,z)
}
const mainland=shore.finish()
objects.push({mesh:mainland})
const launch=parts()
launch.box(-.16,.19,0,2.36,.44,1.07,ink)
launch.box(-.16,.39,0,2.41,.19,1.119,chalk)
launch.box(-.21,.51,0,2.21,.13,1.05,timber)
launch.round(.99,.28,0,.629,.524,.41,6,chalk,0,PI/6)
launch.box(.24,.77,0,.9,.61,.88,chalk)
launch.box(.24,.85,0,.94,.26,.91,0x154052)
launch.box(.24,1.1,0,1.11,.19,1.02,0xe44721)
launch.box(-.8,.77,0,.54,.43,.81,0xe59632)
launch.round(.09,1.53,0,.036,.044,.91,7,ink)
launch.box(-.12,1.86,0,.41,.24,.041,0xfd4a16)
const hull=launch.finish()
// An articulated mail davit. Its two rigid spars can reach a deck at either
// tide. Only the view reads this pose. Delivery is still a position test.
function davit(x,z,side){
 const root=vec(x,2.86,z),up=vec(0,1,0)
 const arm=(length,c)=>{
  const a=parts()
  a.box(0,0,0,.17,length,.2,c)
  a.round(0,length/2,0,.154,.154,.28,8,ink,PI/2)
  return a.finish()
 }
 const first=arm(2.15,0xe88e1d),second=arm(2.02,0xfcc748)
 const mount=parts()
 mount.round(x,2.51,z,.21,.32,.81,8,ink)
 mount.finish()
 function fit(spar,a,b){
  spar.position.copy(a).lerp(b,.5)
  spar.quaternion.setFromUnitVectors(up,b.clone().sub(a).normalize())
 }
 return function(){
  const reach=hull.localToWorld(vec(-.79,1.11,0))
  if(reach.distanceTo(root)>4.1)reach.set(x+side*2.35,2.26+.42*boat.state.tide,z)
  const {joint,end}=twoLinks(root,reach,vec(0,0,1),2.15,2.02,side)
  fit(first,root,joint);fit(second,joint,end)
 }
}
const cranes=[davit(-19.47,5.55,1),davit(16.71,-4.47,-1)]
const goal=place(new T.RingGeometry(1.06,1.165,64),new T.MeshBasicMaterial({color:0xffdf8a,side:T.DoubleSide}))
goal.rotation.x=-PI/2
const course=place(new T.RingGeometry(.37,.46,32),new T.MeshBasicMaterial({color:0xfcf6d0,side:T.DoubleSide}))
course.rotation.x=-PI/2
const path=new T.Line(new T.BufferGeometry().setFromPoints([vec(),vec()]),new T.LineDashedMaterial({color:0xffe7aa,dashSize:.36,gapSize:.44,transparent:true,opacity:.8,depthTest:false}))
scene.add(path);path.geometry.setAttribute('lineDistance',new T.Float32BufferAttribute([0,0],1));path.frustumCulled=false;path.renderOrder=3
function render(t,speed){
 const s=boat.state,[x,z]=s.pos,y=s.tide
 u.tide.value=y;u.time.value=t
 u.hull.value.set(x,z,s.heading,speed)
 if(atlas.update())bakes++
 hull.position.set(x,max(y,bed.height(x,z)+.06)+sin(t*2.6)*.042,z)
 hull.rotation.set(.058*sin(t*2.1),-s.heading,.026*sin(t*1.9),'YXZ')
 for(const follow of cranes)follow()
 goal.position.set(boat.finish[0],y+.044,boat.finish[1]);goal.visible=!boat.done
 const size=1+.067*sin(t*2.2);goal.scale.setScalar(size)
 path.visible=course.visible=!!s.course
 if(s.course){
  const [a,b]=s.course
  course.position.set(a,y+.058,b)
  const p=path.geometry.attributes.position
  p.setXYZ(0,x,y+.049,z);p.setXYZ(1,a,y+.049,b);p.needsUpdate=true;const distances=path.geometry.attributes.lineDistance
  distances.setX(1,Math.hypot(a-x,b-z));distances.needsUpdate=true
 }
 renderer.render(scene,cam)
}
