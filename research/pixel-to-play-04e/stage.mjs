import * as T from 'three'
import {build as village} from 'slate1'
import {machine} from 'machine'
import {pipeline} from 'gpu'
import {adaptiveGas} from 'adaptive'
import {field} from 'illumination'
import {keeper} from 'keeper'
import {ward,patrol} from 'watch'
import {posts} from 'posts'
import {ascent} from 'ladder'

export function stage(canvas,makers){
 const r=new T.WebGLRenderer({canvas,antialias:false,powerPreference:'high-performance'})
 r.info.autoReset=false
 const scene=new T.Scene(),cam=new T.PerspectiveCamera(38,16/9,.08,550)
 cam.rotation.order='YXZ'
 const world=village(T,scene,machine),gpu=pipeline(T,r,adaptiveGas)
 const ladder=ascent(T,scene,1,cam),memory=field(T,r,scene)
 const citizen=keeper(T,scene,world),street=ward(world),fixtures=posts(T,scene,street.lamps),watch=patrol(citizen,street)
 const [x,y,z]=world.views[5],origin=new T.Vector3(x,y-1.7,z-.89)
 const mount=new T.Group();mount.position.copy(origin);scene.add(mount)
 const figures=makers.map(make=>make(T))
 for(const a of figures)mount.add(a.root)
 const shadow=new T.Mesh(new T.PlaneGeometry(2.45,1.44),new T.ShaderMaterial({
  transparent:true,depthWrite:false,
  vertexShader:'varying vec2 q;void main(){q=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader:`varying vec2 q;void main(){float a=exp(-3.6*dot(q,q));float b=exp(-19.*dot(vec2(abs(q.x)-.32,q.y),vec2(abs(q.x)-.32,q.y)));gl_FragColor=vec4(.002,.003,.008,.64*a+.29*b);}`
 }))
 shadow.rotation.x=-Math.PI/2;shadow.position.y=.009;mount.add(shadow)
 function resize(w,h){r.setSize(w,h,false);gpu.resize(w,h);cam.aspect=w/h;cam.updateProjectionMatrix()}
 function frame(az=0,dy=.13,d=3.27,focus=.95){
  cam.fov=38;cam.updateProjectionMatrix()
  cam.position.copy(origin).add(new T.Vector3(Math.sin(az)*d,focus+dy,Math.cos(az)*d))
  cam.lookAt(origin.x,origin.y+focus,origin.z);cam.updateMatrixWorld()
 }
 // Only create the clipped programs on demand. Single-model rendering
 // and the 720p benchmark retain the makers' original shader programs.
 const edge={value:0},cuts=new Map(),meshes=[]
 figures.forEach((a,i)=>a.root.traverse(o=>{if(o.isMesh)meshes.push([o,o.material,i])}))
 let clipped=false
 function comparison(on){
  if(clipped===on)return
  clipped=on
  for(const [o,m,i] of meshes){
   if(!on){o.material=m;continue}
   if(!cuts.has(m)){
    const copy=m.clone()
    copy.uniforms={...m.uniforms,boundary04:edge}
    copy.fragmentShader='uniform float boundary04;\n'+m.fragmentShader.replace(/void\s+main\s*\(\s*\)\s*\{/,
     start=>start+'if(gl_FragCoord.x'+(i>=2?'>=':'<')+'boundary04)discard;')
    cuts.set(m,copy)
   }
   o.material=cuts.get(m)
  }
 }
 function draw(index,t,pose,turn=0,dt=0,quality=1,wet=1,split=null){
  const pair=split!==null&&index>=0&&index<2
  comparison(pair);edge.value=(split??0)*canvas.width
  mount.rotation.y=turn
  mount.visible=index>=0
  figures.forEach((a,i)=>a.root.visible=i===index||(pair&&i===index+2))
  const flash=.72*Math.exp(-11*(t%9))+.35*Math.exp(-15*((t+.31)%9))
  const dist=Math.hypot(cam.position.x-origin.x,cam.position.z-origin.z)
  const close=1-T.MathUtils.smoothstep(dist,.72,2.1)
  cam.userData.nearPortrait=close;cam.userData.cinema=index<2?1:0;cam.userData.divider=pair?split:0
  if(index>=0)figures[index].update(t,pose,flash,wet,close)
  if(pair)figures[index+2].update(t,pose,flash,wet)
  cam.updateMatrixWorld()
  watch.step(dt);fixtures.sync(t)
  world.update(t,dt,cam,quality);memory.set(true)
  return gpu.draw(scene,cam,true,quality)
 }
 return {r,scene,cam,world,figures,origin,mount,shadow,ladder,watch,street,resize,frame,draw}
}
