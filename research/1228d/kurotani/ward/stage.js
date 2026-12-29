import * as T from 'three'
import {build} from 'slate'
import {machine} from 'machine'
import {adaptiveGas} from 'adaptive'
import {pipeline} from 'gpu'
import {warrior} from 'rig'
const {min,max,sin,cos,abs,PI,atan2,hypot,exp}=Math,V=(...a)=>new T.Vector3(...a)
export function stage(canvas){
 const gl=canvas.getContext('webgl2',{alpha:false,powerPreference:'high-performance',antialias:false})
 if(!gl)throw Error('WebGL 2 unavailable')
 const r=new T.WebGLRenderer({context:gl,canvas})
 r.info.autoReset=false
 const scene=new T.Scene(),cam=new T.PerspectiveCamera(45,1,.08,550),world=build(T,scene,machine),gpu=pipeline(T,r,adaptiveGas)
 const actors={p:warrior(scene,0,world.floor),e:null},fx={p:0,e:0},bursts=[]
 const guard=[]
 const mat=new T.MeshBasicMaterial({color:0xffc864,blending:T.AdditiveBlending,transparent:true,depthWrite:false})
 const shards=new T.InstancedMesh(new T.BoxGeometry(1,1,1),mat,128),tmp=new T.Object3D()
 shards.frustumCulled=false;scene.add(shards)
 const trails={}
 const arc=new T.ShaderMaterial({uniforms:{tint:{value:new T.Color()},alpha:{value:0}},side:T.DoubleSide,transparent:true,depthWrite:false,blending:T.AdditiveBlending,vertexShader:`
 varying vec2 v;
 void main(){
  int ix=gl_VertexID%6;
  v=vec2((ix==1||ix==4||ix==5)?0.:1.,(float(gl_VertexID/6)+((ix==2||ix==3||ix==5)?1.:0.))/5.);
  gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
 fragmentShader:`varying vec2 v;uniform float alpha;uniform vec3 tint; void main(){
 float rim=smoothstep(.933,1.,v.x);
 gl_FragColor=vec4(tint+rim*.3,alpha*(rim*.41+.29*pow(v.x,2.))*pow(max(0.,1.-v.y),1.5));}`})
 
 const glowMap=document.createElement('canvas')
 glowMap.width=glowMap.height=128
 let g=glowMap.getContext('2d'),grad=g.createRadialGradient(64,64,0,64,64,64)
 for(let [i,h] of [[0,1],[.08,.85],[.21,.31],[.42,.073],[1,0]])grad.addColorStop(i,'rgba(255,255,255,'+h+')')
 g.fillStyle=grad;g.fillRect(0,0,128,128)
 const shine=new T.Sprite(new T.SpriteMaterial({map:new T.CanvasTexture(glowMap),blending:T.AdditiveBlending,depthWrite:false,depthTest:false}))
 scene.add(shine)
 const frost=new T.MeshBasicMaterial({color:0xffedb4,depthWrite:false,transparent:true,blending:T.AdditiveBlending})
 const filaments=new T.InstancedMesh(new T.BoxGeometry(1,1,1),frost,88)
 filaments.frustumCulled=false;scene.add(filaments)
 const water=new T.InstancedMesh(new T.RingGeometry(.945,1,32),new T.MeshBasicMaterial({color:0x8ec9ed,opacity:.31,transparent:true,blending:T.AdditiveBlending,depthWrite:false,side:T.DoubleSide}),6)
 water.frustumCulled=false;scene.add(water)
 function accents(take,elapsed){
  filaments.count=0;water.count=0;shine.visible=false
  const beat=take?.beat
  if(!beat)return
  const age=(take.t-beat.t)/60+elapsed
  if(age>.45||age<0)return
  const main=V(...beat.point),ring=beat.type==='parry',cut=beat.type==='hit',heat=ring?1:cut?.69:.53
  shine.visible=age<.17
  shine.position.copy(main)
  shine.material.color.set(ring?0xffedb4:cut?0xff9e56:0xffbd3f)
  shine.material.opacity=1.3*exp(-age*21)*heat
  shine.scale.set(2.35*heat,1.3*heat,1)
  let n=0
  const random=i=>{let k=sin(i*963.688+beat.t*83.63)*41977.32;return k-Math.floor(k)}
  for(let i=0;i<Math.floor(80*heat);i++){
   const a=random(i)*PI*2,radius=.22+random(i+91)*.68
   const life=.09+.34*random(i+352)
   if(age>life)continue
   let h=sin(a)*radius+.31
   let vel=V(cos(a)*radius,h,(random(i+143)-.5)*1.12).normalize().multiplyScalar(1.1+random(i+253)*6.4)
   if(cut){vel.x*=.52;vel.y-=1.84}
   let u=age+.005+.015*random(i+815),l=.76+random(i+80)*.52
   tmp.position.copy(main).addScaledVector(vel,u*(1-.38*u))
   tmp.position.y-=7*u*u
   if(tmp.position.y<.01)continue
   vel.y-=13*u
   tmp.quaternion.setFromUnitVectors(V(0,1,0),vel.normalize())
   let f=1-age/life
   tmp.scale.set(.011*l*f,.164*f*l,.009*l*f)
   tmp.updateMatrix();filaments.setMatrixAt(n,tmp.matrix)
   filaments.setColorAt(n++,new T.Color(i%4?0xffab43:0xfff4cf).multiplyScalar(1.8*f+.1))
  }
  filaments.count=n;filaments.instanceMatrix.needsUpdate=true
  if(n)filaments.instanceColor.needsUpdate=true
  for(let i=0;i<2;i++){
   tmp.rotation.set(-PI/2,0,0)
   tmp.position.set(main.x,.026,main.z)
   tmp.scale.setScalar(.06+.97*age+i*.125)
   tmp.updateMatrix();water.setMatrixAt(i,tmp.matrix)
  }
  water.count=2;water.instanceMatrix.needsUpdate=true
  water.material.opacity=.36*max(0,1-age/.34)
 }
 const gleam=new T.Group()
 for(let i=0;i<2;i++){
  const blade=new T.Mesh(new T.PlaneGeometry(i?.032:.56,i?.55:.032),new T.MeshBasicMaterial({depthTest:false,color:0xfaffed,transparent:true,opacity:.85,blending:T.AdditiveBlending,depthWrite:false}))
  gleam.add(blade)
 }
 scene.add(gleam)
 for(let k of ['p','e']){
  let geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.BufferAttribute(new Float32Array(6*8*3),3))
  let m=new T.Mesh(geo,new T.MeshBasicMaterial({color:k==='p'?0x99eaff:0xff8942,blending:T.AdditiveBlending,transparent:true,depthWrite:false,side:T.DoubleSide}))
  m.frustumCulled=false;scene.add(m);let ribbon=arc.clone()
  ribbon.uniforms.tint.value.set(k==='p'?0x98edff:0xffb675)
  trails[k]={m,hist:[],ribbon,plain:m.material}
 }
 function impact(v){
  if(v.type==='hit')fx[v.who]=.24
  if(!['parry','block','hit'].includes(v.type))return
  for(let i=0;i<(v.type==='parry'?44:18);i++){
   let dir=V(Math.random()-.5,Math.random()-.38,Math.random()-.5).normalize().multiplyScalar(1.4+Math.random()*5)
   bursts.push({p:V(v.x,1.23,v.z),dir,life:.1+Math.random()*.34})
  }
 }
 let width=0,height=0,detail=1
 function resize(q){
  const w=innerWidth,h=innerHeight,scale=min(1.75,devicePixelRatio||1,Math.sqrt(2100000/w/h))*q
  width=max(2,Math.round(w*scale));height=max(2,Math.round(h*scale));detail=q
  r.setSize(width,height,false);gpu.resize(width,height)
  cam.aspect=w/h
 }
 resize(1)
 function draw(s,t,dt,lens,take=null,elapsed=0){
  const beat=take?.beat,age=beat?take.t-beat.t+elapsed*60:80
  accents(take,elapsed)
  const {p,e}=s
  if(actors.e)actors.e.root.visible=false
  actors.e=guard[e.rank||1]??=warrior(scene,e.rank||1,world.floor)
  actors.e.root.visible=!!e.rank
  for(let k of ['p','e']){
   const pose=actors[k].pose(lens.title&&k==="p"?{...p,yaw:-.56}:s[k],t,take?(beat?.who===k&&beat?.type==="hit"?.275*exp(-age*.39):0):fx[k],lens.fade,take?.[k])
   fx[k]=max(0,fx[k]-dt*2.6)
   if(k==='e'){
    const v=s.e
    gleam.visible=!!v.rank&&v.act==='thrust'&&v.age>=30&&v.age<=42
    gleam.position.copy(pose.base).lerp(pose.tip,.24);gleam.position.y+=.061;gleam.scale.setScalar(.22+.84*max(0,1-(v.age-30)/12))
    gleam.quaternion.copy(cam.quaternion);gleam.rotateZ(.61)
   }
   let {m,hist}=trails[k],at=m.geometry.attributes.position
   if(take){
    hist=take[k].trail.map(([b,a])=>({base:V(...b),tip:V(...a)}))
   }else if(pose.arc>0&&dt>0)hist.unshift(pose);else if(!pose.arc)hist.length=0
   hist.length=min(hist.length,9)
   let u=0
   for(let i=1;i<hist.length;i++){
    let a=hist[i-1],b=hist[i]
    let l=a.base.clone().lerp(a.tip,.31+i*.062),h=b.base.clone().lerp(b.tip,.31+i*.062)
    for(let point of [a.tip,l,b.tip,b.tip,l,h])at.setXYZ(u++,...point)
   }
   m.material=take?trails[k].ribbon:trails[k].plain
   if(take)m.material.uniforms.alpha.value=.79*pose.arc
   else m.material.opacity=.36*pose.arc
   at.needsUpdate=true;m.geometry.setDrawRange(0,u)
  }
  let n=0
  for(let i=bursts.length-1;i>=0;i--){
   const b=bursts[i]
   b.life-=dt
   if(b.life<=0||n>=128){bursts.splice(i,1);continue}
   b.p.addScaledVector(b.dir,dt);b.dir.y-=dt*8
   tmp.position.copy(b.p);tmp.scale.set(.015,min(.24,b.life),.015);tmp.quaternion.setFromUnitVectors(V(0,1,0),b.dir.clone().normalize());tmp.updateMatrix()
   shards.setMatrixAt(n++,tmp.matrix)
  }
  shards.count=n;shards.instanceMatrix.needsUpdate=true
  const a=lens.yaw,dx=sin(a),dz=cos(a),d=hypot(p.x-e.x,p.z-e.z)
  const narrow=max(0,min(1,1.35-cam.aspect)),front=V(dx,0,dz),side=V(-dz,0,dx)
  let at=V(p.x,1.03+world.floor(p.x,p.z),p.z),eye=at.clone(),dist=3.12+narrow*1.65,focus=min(1.7,d*.46)
  if(lens.study){
   let mid=lens.study===2?1.66:1.11
   at.set(.09,1.16,mid)
   eye.set(3.92+narrow,1.32+narrow*.7,mid+1.32)
   cam.fov=41+narrow*32
  }else if(lens.title){
   eye.set(p.x-1.29,1.49+.022*sin(t*.62),p.z+1.61+narrow*1.45)
   at.set(p.x-.51+narrow*.65,1.36-narrow*.48,p.z-.36);cam.fov=37+narrow*14
  }else{
   if(lens.locked)dist=1.65+min(1.15,d*.31)+narrow*1.51
   const bias=e.rank===2?.07:lens.locked?2.55+max(0,2.85-d)*.42:.23
   eye.addScaledVector(front,-dist).addScaledVector(side,bias)
   if(lens.locked&&e.rank!==2&&world.blocked(eye.x,eye.z)){
    const flip=eye.clone().addScaledVector(side,-bias*2)
    if(!world.blocked(flip.x,flip.z))eye.copy(flip)
   }
   let span=1
   for(let j=1;j<=21;j++){
    let q=j/21
    if(world.blocked(p.x+(eye.x-p.x)*q,p.z+(eye.z-p.z)*q)){span=max(.1,q-.067);break}
   }
   eye.lerp(at,1-span)
   eye.y+=min(1.36+max(0,world.floor(eye.x,eye.z)-world.floor(p.x,p.z)),.67+span*1.64)+lens.pitch
   if(p.x< -4.7&&p.x> -11.5&&abs(p.z+4)<3.2)eye.y=min(2.08,eye.y)
   at.addScaledVector(front,lens.locked?focus:1.83).addScaledVector(side,.1)
   at.y+=max(-1.08,min(1.07,world.floor(at.x,at.z)-world.floor(p.x,p.z)))*.88-lens.pitch*.4+.23*(1-span)
   cam.fov=(lens.locked?49:56)+narrow*25+16*(1-span)
   actors.p.root.visible=span>.21
   if(e.rank===2&&lens.locked){eye.y+=1.04;cam.fov+=6}
   if(p.x< -5.17&&p.x> -10.97&&abs(p.z+4)<2.77){
    eye.y=min(2.09,eye.y)
    if(eye.x> -5.33){
     eye.lerp(V(p.x,1.72,p.z),min(1,(eye.x+5.4)/(eye.x-p.x)))
     eye.y=1.79;actors.p.root.visible=p.x< -6.59
    }
   }
   if(lens.nao){
    actors.p.root.visible=false;eye.set(-5.61,1.66,-3.61);at.set(-7.32,1.36,-4.56);cam.fov=37+narrow*25
   }
  }
  if(lens.title)actors.p.root.visible=true
  if(lens.home){
   eye.set(5.37,1.95,3.8);at.set(6.98,.46,-2.5);cam.fov=44+narrow*14
   actors.p.root.visible=actors.e.root.visible=false
  }
  if(lens.cast!=null){
   let main=lens.cast?e:p
   actors.p.root.visible=!lens.cast;actors.e.root.visible=!!lens.cast
   const a=lens.orbit,distance=3.55+narrow*1.6
   eye.set(main.x+sin(a)*distance,1.25,main.z+cos(a)*distance)
   at.set(main.x-.71*cos(a)*(1-narrow*.98),1.02-narrow*.28,main.z+.71*sin(a)*(1-narrow*.98))
   cam.fov=39
  }
  if(take&&age<17){
   const strain=(beat.type==='parry'?1:beat.type==='block'?.39:.78)
   const push=strain*exp(-age*.224)
   eye.addScaledVector(eye.clone().sub(at).normalize(),push*.092)
   at.y+=.046*push*sin(age*1.4)
   cam.fov-=push*1.27
  }
  cam.position.copy(eye);cam.position.y+=lens.shake*sin(t*144);cam.position.x+=lens.shake*cos(t*212)
  cam.lookAt(at);cam.updateProjectionMatrix();cam.updateMatrixWorld()
  world.population?.(cam,t);world.update(t+2,dt,cam,detail)
  return gpu.draw(scene,cam,detail>.54,detail)
 }
 return {cam,world,scene,actors,draw,resize,impact,clear(){bursts.length=0;fx.p=fx.e=0;for(let k in trails)trails[k].hist.length=0}}
}
