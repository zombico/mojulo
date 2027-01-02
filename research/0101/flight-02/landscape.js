// The native rules use metres and Z up. Shelf pieces have their nose on +Y.
const $=id=>document.getElementById(id),vec=(...a)=>new T.Vector3(...a)
const renderer=new T.WebGLRenderer({canvas:$('sky'),antialias:true,alpha:false})
const scene=new T.Scene(),camera=new T.PerspectiveCamera(49,1,.15,52000)
const air=new T.Group()
scene.add(air)
let seed=703
const rnd=()=>(seed=seed*16807%2147483647)/2147483647
const sun=new T.DirectionalLight(0xffecd2,2.35),ambient=new T.HemisphereLight(0xcce8ff,0x9fb3ca,1.95)
sun.position.set(7,-5,8);ambient.position.set(0,0,1);scene.add(ambient,sun)
const mesh=(parent,geo,mat,x=0,y=0,z=0)=>{
 const m=new T.Mesh(geo,mat);m.position.set(x,y,z);parent.add(m);return m
}
const basic=color=>new T.MeshBasicMaterial({color,side:T.DoubleSide})
const paint=color=>new T.MeshLambertMaterial({color,flatShading:true,side:T.DoubleSide})
const cube=new T.BoxGeometry()
function boxes(parent,items,material=paint(0xffffff)){
 const m=new T.InstancedMesh(cube,material,items.length)
 items.forEach(([x,y,z,w,d,h,color,ang=0],i)=>{
  const a=new T.Matrix4().makeRotationZ(ang).scale(vec(w,d,h)).setPosition(x,y,z)
  m.setMatrixAt(i,a);m.setColorAt(i,new T.Color(color))
 })
 parent.add(m)
}
const samples=new Uint8Array(256*256)
let state=369
for(let i=0;i<samples.length;i++){state=state*16807%2147483647;samples[i]=state%256}
const tile=new T.DataTexture(samples,256,256,T.RedFormat)
tile.wrapS=tile.wrapT=T.RepeatWrapping
tile.minFilter=tile.magFilter=T.LinearFilter
tile.needsUpdate=true
const grain={value:tile}
const noise=`
uniform sampler2D grain;
float noise(vec2 p){return texture2D(grain,(p+.5)/256.).r;}
float fb(vec2 p) {
 float q=0.,a=.54;for(int i=0;i<5;i++){q+=a*noise(p);p=mat2(1.8,1.1,-1.1,1.8)*p+27.;a*=.49;}return q;
}`
const wind={value:new T.Vector2()},travel={value:new T.Vector2()},eye={value:vec()},clock={value:0}
const vertexShader=`varying vec3 pt;void main(){pt=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`
const skyMat=new T.ShaderMaterial({side:T.BackSide,depthWrite:false,uniforms:{travel,eye,grain},vertexShader,fragmentShader:`
varying vec3 pt;uniform vec2 travel;uniform vec3 eye;
${noise}
void main(){
 vec3 d=normalize(pt);float h=max(d.z,0.);
 vec3 c=mix(vec3(.99,.86,.69),vec3(.14,.43,.71),pow(min(1.,h*2.),.48));
 vec2 p=(eye.xy+d.xy*(340.-eye.z)/max(h,.025)-travel)/570.;
 float f=fb(p)+.12*fb(p*4.);
 c=mix(c,mix(vec3(.99,.96,.92),vec3(.62,.73,.82),smoothstep(.58,.94,f)),smoothstep(.53,.74,f)*smoothstep(.015,.13,h));
 float s=max(0.,dot(d,normalize(vec3(.94,.36,.24))));
 c+=vec3(1.,.78,.49)*(.32*pow(s,15.)+.27*pow(s,120.)+1.65*pow(s,2900.));
 gl_FragColor=vec4(c,1.);
}`})
const dome=mesh(scene,new T.SphereGeometry(38500,48,30),skyMat);dome.renderOrder=-10
const surface=new T.ShaderMaterial({side:T.DoubleSide,uniforms:{wind,travel,clock,grain},vertexShader,fragmentShader:`
varying vec3 pt;uniform vec2 wind,travel;uniform float clock;
${noise}
void main(){
 vec2 p=pt.xy;float r=length((p-vec2(790.,0.))/vec2(1050.,475.))+.10*fb(p/155.)+.028*noise(p/28.);
 float v=length(wind);vec2 dir=v>.001?wind/v:vec2(0.,-1.);
 vec2 a=p-travel*.6;vec2 wave=vec2(dot(a,dir),dot(a,vec2(-dir.y,dir.x)));
 float q=fb(wave*vec2(.47,.09));
 float wake=.5+.5*sin(wave.x*.55+5.*fb(wave*.07));
 float far=length(pt-cameraPosition);
 float reflect=smoothstep(.57,.95,normalize(pt-cameraPosition).x);
 vec3 sea=mix(vec3(.035,.26,.43),vec3(.035,.69,.66),clamp(1.7-r*.75+.18*noise(p/88.),0.,1.));
 sea+=vec3(.52,.67,.69)*(.11+.065*v)*(.20*wake+.3*q+.64*reflect*smoothstep(.64,.78,q))*smoothstep(0.,.8,v);
 sea+=.075*sin(p.y*.1+clock*.5+noise(p*.05)*6.);
 sea=mix(sea,vec3(.93,.98,.91),1.-smoothstep(0.,.013,abs(r-1.01+.012*wake)));
 vec3 c=mix(sea,vec3(.84,.75,.56),1.-smoothstep(.99,1.,r));
 float pasture=.37*fb(p/23.)+.5*fb(p/140.)+.13*noise((p-.32*travel)*vec2(.65,2.1));
 vec3 grass=mix(vec3(.18,.34,.16),vec3(.76,.76,.41),pasture);
 grass+=mix(.03,-.03,step(.5,fract(p.x/16.)))*(1.-smoothstep(48.,95.,abs(p.y)));
 grass+=.05*noise(p*6.);
 c=mix(c,grass,1.-smoothstep(.951,.97,r));
 c=mix(c,vec3(.91,.86,.74),smoothstep(1500.,5600.,far));
 gl_FragColor=vec4(c,1.);
}`})
surface.depthWrite=false
mesh(air,new T.PlaneGeometry(40000,40000,32,32),surface,0,0,-.025).renderOrder=-9
scene.fog=new T.FogExp2(0xe9dbc1,.0005)
const paved=document.createElement('canvas')
paved.width=4096;paved.height=192
const c=paved.getContext('2d')
c.fillStyle='#424a51';c.fillRect(0,0,4096,192)
for(let i=0;i<180000;i++){
 c.fillStyle=rnd()<.5?'#ffffff13':'#10192218';c.fillRect(4096*rnd(),192*rnd(),rnd()*4+1,1)
}
c.scale(4096/1500,192/45)
for(let i=0;i<1500;i+=9){c.fillStyle='#11192345';c.fillRect(i,0,.14,45)}
for(let i=0;i<160;i++){c.fillStyle='#1418210c';c.fillRect(90+240*rnd(),22.5+(rnd()-.5)*7,rnd()*130,.3)}
c.fillStyle='#fff9df'
for(const j of [1,43.4])c.fillRect(0,j,1500,.5)
for(let i=0;i<10;i++)c.fillRect(4,4+i*3.85,27,2.15)
for(let i=88;i<1500;i+=35)c.fillRect(i,22.05,19,.9)
for(const y of [7.5,33])c.fillRect(253,y,44,4.5)
for(let i=1;i<=4;i++)for(let j=0;j<2;j++)for(const y of [9,33])c.fillRect(i*110+12,y+j*2,16,1.2)
c.save();c.translate(39,22.5);c.rotate(Math.PI/2);c.scale(1,1.55);c.font='900 18px sans-serif';c.textAlign='center';c.fillText('09',0,0);c.restore()
const tex=new T.CanvasTexture(paved);tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=2
mesh(air,new T.PlaneGeometry(1500,45),new T.MeshBasicMaterial({map:tex}),750,0,0)
const buildings=[],lights=[]
for(let i=0;i<=1500;i+=30)for(const y of [-23,23])lights.push([i,y,.24,.35,.35,.32,0xffedbe])
for(let j=0;j<4;j++)for(let k=-3;k<=3;k++)lights.push([-5-j*24,k*1.35,.53,.36,.36,.5,0xffbd47])
for(let i=-19;i<=19;i+=2)lights.push([0,i,.16,.48,.44,.27,0x5bff99])
for(let j=0;j<2;j++){
 const y=j?1:-1
 buildings.push([729,y*104,.01,1380,18,.06,0x6e7071],[650,y*104,.06,1220,.3,.05,0xffc151])
 for(let x=96;x<1490;x+=400)buildings.push([x,y*62,.006,17,78,.05,0x666865])
}
buildings.push([475,-167,.05,678,143,.15,0x7f8383])
for(let j=0;j<8;j++){
 const x=246+j*73
 buildings.push([x,-207,8,58,51,16,0xc4c8bf],[x,-207,16,61,54,1,j%3?0x457184:0xce6433],
 [x,-181,6,47,1,12,0x334250],[x,-180.4,9,48,1,.9,0x92b6c4])
 for(let a=-20;a<=20;a+=8)buildings.push([x+a,-180.7,6,.22,.65,12,0x7d9094])
}
buildings.push([165,-153,15,9,9,30,0xe0d5bf],[165,-153,29,16,15,1,0xab4c22],[165,-153,32,15,14,5,0x243b52],[165,-153,35,17,16,1,0xe29a54],[165,-153,40,.32,.32,10,0xeeeeee])
for(let j=0;j<14;j++)buildings.push([150+j*24,159,6,18,26,12,0xbcaf94],[150+j*24,159,12.6,19,28,1,0x795952])
const trees=new T.InstancedMesh(new T.ConeGeometry(1,1,7).rotateX(Math.PI/2),paint(0xffffff),850)
let treeCount=0
for(let j=0;j<845;j++){
 const x=rnd()*1510-60,y=(rnd()<.5?1:-1)*(135+rnd()*214)
 if(y<0&&y>-253&&x<845&&x>110||y>0&&y<180&&x>112&&x<506)continue
 const size=6+rnd()*14
 trees.setMatrixAt(treeCount,new T.Matrix4().makeScale(.23*size,.23*size,size).setPosition(x,y,size/2))
 trees.setColorAt(treeCount++,new T.Color(rnd()<.64?0x264d34:0x61733d))
}
trees.count=treeCount;air.add(trees)
boxes(air,buildings)
boxes(air,lights,basic(0xffffff))
for(let j=0;j<38;j++){
 // Keep the western ridge clear of the approach and its overhead camera.
 const a=j/38*Math.PI*2,r=Math.max(2200+rnd()*2000,Math.cos(a)<-.7?3650:2200)
 const m=mesh(air,new T.IcosahedronGeometry(1,2),paint(j%2?0x4b6d70:0x5f7c77),740+r*Math.cos(a),r*Math.sin(a),-120)
 m.renderOrder=-9.5
 m.scale.set(600+rnd()*840,460+rnd()*670,250+rnd()*525)
}
const papi=[]
for(let j=0;j<4;j++){
 const y=29+j*4
 mesh(air,cube,paint(0x343234),275,y,.52).scale.set(1.55,2,.89)
 const lens=mesh(air,cube,basic(0xffffff),274.15,y,.72);lens.scale.set(.44,1.9,.58);papi.push(lens)
}
// The inset is a second camera on the striped sock at the side of this runway.
// Each section lags the preceding one and droops as the air goes still.
const sockCamera=new T.PerspectiveCamera(30,1,.1,52000)
sockCamera.position.set(168,-35,10.7);sockCamera.up.set(0,0,1);sockCamera.lookAt(187,-35,9.4)
const socks=[]
for(const [x,y] of [[187,-35],[15,38],[355,36],[700,-32]]){
 const mast=mesh(air,new T.CylinderGeometry(.075,.14,11,10),paint(0xd5d1bb),x,y,5.5)
 mast.rotation.x=Math.PI/2
 mesh(air,new T.SphereGeometry(.17),basic(0xff4219),x,y,11.25)
 const parts=Array.from({length:10},(_,j)=>{
  const m=mesh(air,new T.CylinderGeometry(.52-.032*(j+1),.52-.032*j,.53,16,1,true),paint(Math.floor(j/2)%2?0xfff8db:0xff4b0e))
  return m
 })
 socks.push({x,y,parts})
}
const upY=vec(0,1,0)
function weather(sim){
 const o=sim.see(),air=sim.e.rule.air
 wind.value.set(o.windX,o.windY);travel.value.set(...sim.drift);clock.value=o.t
 eye.value.copy(camera.position)
 for(const {x,y,parts} of socks){
  const start=vec(x,y,10.8)
  parts.forEach((m,i)=>{
   const [wx,wy]=desk.airAt(air,Math.max(0,o.t-i*.075))
   const energy=Math.hypot(wx,wy),flap=.065*energy*Math.sin(o.t*6.1-i*.85)
   const axis=vec(wx+.6*flap,wy,-1.95+.09*energy-i*.055+flap).normalize()
   m.quaternion.setFromUnitVectors(upY,axis)
   m.position.copy(start).addScaledVector(axis,.24);start.addScaledVector(axis,.48)
  })
 }
 const slope=Math.atan2(o.z,275-o.x)*180/Math.PI
 papi.forEach((m,i)=>m.material.color.set(slope>2.45+i*.37?0xfffbcc:0xff3624))
}
const decode=s=>Uint8Array.from(atob(s),c=>c.charCodeAt(0))
const metallic=Array.isArray(art)?new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide,flatShading:true}):new T.MeshStandardMaterial({vertexColors:true,metalness:.1,roughness:.59,side:T.DoubleSide})
// Paint on the original shelf coordinates. Matching wing bands make bank visible against grass.
const livery=metallic.clone()
livery.onBeforeCompile=shader=>{
 shader.vertexShader='varying vec3 body;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n body = position + localOrigin;')
 shader.vertexShader='attribute vec3 localOrigin;\n'+shader.vertexShader
 shader.fragmentShader='varying vec3 body;\n'+shader.fragmentShader.replace('#include <color_fragment>',`
  #include <color_fragment>
  float x=body.x,y=abs(body.y),z=body.z;
  vec3 navy=vec3(.012,.047,.091), ivory=vec3(.99,.98,.83);
  vec3 coat=diffuseColor.rgb;
  if(coat.r>coat.b*1.5)coat*=vec3(1.46,1.32,1.);
  if(y>4.4 && y<5.46)coat=y>4.66 && y<4.85?ivory:navy;
  if(x< -2.57 && z>2.08)coat=z<2.22?ivory:navy;
  if(x< -3.01 && y>1.22)coat=y<1.34?ivory:navy;
  float stripe=z-(1.19-.069*x);
  if(y<.61 && stripe>-.04 && stripe<.20)coat=stripe<.12?navy:ivory;
  if(x>.64 && x<2.71 && z>1.44 && z<1.95 && x+(.70*(z-1.44))<2.71 &&
     (x<1.27 || x>1.35) && (x<2.03 || x>2.1) && y>.035)
    coat=mix(navy,vec3(.12,.32,.47),smoothstep(1.47,1.95,z));
  diffuseColor.rgb=coat;
 `)
}
// Share this airfield and both cameras with the fleet review. Each flight is a separate run.
function makeVisual(art){
const finish=art.finish?art.finish(metallic,art.craft):livery
const plane=new T.Group(),propellers=[],wheels=[]
scene.add(plane)
for(const a of art.parts){
 const geo=new T.BufferGeometry(),v=Float32Array.from(new Int16Array(decode(a.pos).buffer),x=>x*art.scale)
 geo.setAttribute('position',new T.BufferAttribute(v,3))
 geo.setAttribute('color',new T.BufferAttribute(Float32Array.from(decode(a.col),x=>(x/255)**2),3))
 geo.rotateZ(-Math.PI/2);geo.computeVertexNormals()
 if(a.id==='nose'||a.id.startsWith('main-')){
  for(let j=0;j<v.length;j+=3)if(v[j+2]<.25)wheels.push(vec(v[j],v[j+1],v[j+2]))
 }
 const [x,y,z]=a.origin
 geo.translate(-x,-y,-z)
 const coated=/^(hull|wing-|stab-|fin|canopy)/.test(a.id)
 if(coated){
  const origins=new Float32Array(v.length)
  for(let j=0;j<v.length;j+=3)origins.set(a.origin,j)
  geo.setAttribute('localOrigin',new T.BufferAttribute(origins,3))
 }
 const part=mesh(plane,geo,coated?finish:metallic,x,y,z)
 if(a.id.startsWith('prop'))propellers.push(part)
}
// Project the assembled mesh onto the pavement. One solid silhouette avoids dark seams.
const shade=new T.Group();scene.add(shade);shade.matrixAutoUpdate=false
const shadeMat=basic(0x232934)
for(const p of plane.children)mesh(shade,p.geometry,shadeMat,...p.position.toArray())
function attitude(o,sim){
 const trim=3*Math.PI/180
 plane.rotation.set(o.bank,-o.pitch-trim,o.heading,'ZYX')
 const rot=new T.Matrix4().makeRotationFromQuaternion(plane.quaternion).elements
 let min=Infinity
 for(const v of wheels)min=Math.min(min,rot[2]*v.x+rot[6]*v.y+rot[10]*v.z)
 plane.position.set(o.x,o.y,o.z-min)
 for(const prop of propellers)prop.rotation.x=sim.e.gaitPhase*3
 plane.updateMatrix()
 shade.matrix.set(1,0,-.87,0,0,1,.625,0,0,0,0,.023,0,0,0,1).multiply(plane.matrix)
 shade.matrixWorldNeedsUpdate=true;shade.visible=o.x>0&&o.x<1500&&Math.abs(o.y)<22.5&&o.z<22
}
return {plane,shade,attitude,art}
}
const visuals=(Array.isArray(art)?art:[art]).map(makeVisual)
function render(sim,view,w,H,options={}){
 const {index=0,left=0,bottom=0,inset=true}=options
 for(const model of visuals)model.plane.visible=model.shade.visible=false
 const {plane,attitude,art:model}=visuals[index]
 const scale=Math.max(model.length/10,model.span/11.18)
 const framing=model.craft?scale*Math.max(1,1.45*H/w):1
 camera.aspect=w/H
 const o=sim.see(),p=vec(o.x,o.y,o.z+(model.craft?model.height*.50:1.4)),up=vec(0,0,1),f=vec(Math.cos(o.heading),Math.sin(o.heading),0)
 attitude(o,sim)
 camera.up.copy(up)
 plane.visible=view!==1
 camera.fov=view===2?(model.craft?29:37):49
 if(!view){
  camera.position.copy(p).add(vec(-18.3*framing,0,model.craft?6.7*framing:5.8))
  camera.lookAt(p.clone().add(vec(0,0,model.craft?2.35*framing:2.2)))
 }else if(view===1){
  camera.position.copy(p).add(vec(0,0,model.craft?model.height*.12:.33))
  camera.up.applyAxisAngle(f,o.bank)
  camera.lookAt(camera.position.clone().add(f).add(vec(0,0,Math.tan(o.pitch-.044))))
 }else if(view===2){
  camera.position.copy(p).add(vec(12*framing,-22*framing,3.9*framing))
  camera.lookAt(p.clone().add(vec(1,0,0)))
 }else{
  camera.position.copy(p).add(vec(-.1,0,model.craft?84*Math.max(1,H/w):84))
  camera.up.set(1,0,0);camera.lookAt(p)
 }
 camera.updateProjectionMatrix();dome.position.copy(camera.position)
 weather(sim)
 renderer.setViewport(left,bottom,w,H);renderer.setScissor(left,bottom,w,H)
 renderer.setScissorTest(true);renderer.render(scene,camera)
 if(!inset){renderer.setScissorTest(false);return}
 const a=Math.round(Math.min(181,w*.226)),b=Math.round(a*.59),x=12,y=53
 sockCamera.aspect=a/b;sockCamera.updateProjectionMatrix()
 renderer.setViewport(left+x,bottom+H-y-b,a,b);renderer.setScissor(left+x,bottom+H-y-b,a,b);renderer.setScissorTest(true)
 dome.position.copy(sockCamera.position);eye.value.copy(sockCamera.position)
 renderer.render(scene,sockCamera);renderer.setScissorTest(false)
 return {a,b,x,y}
}
