import {adaptiveGas} from 'adaptive'
import {pipeline} from 'gpu'
import {courier} from 'courier'
import {drawing} from 'drawing'
export function projection(T,scene,world,fixtures,street,canvas){
 const g=canvas.getContext('2d',{alpha:false}),surface=document.createElement('canvas')
 const paper=drawing(),runner=courier(T,scene,world)
 const cam=new T.PerspectiveCamera(46,1,.08,550)
 let r,gpu,available=true
 function open(){
  if(r)return true
  if(!available)return false
  try{
   const gl=surface.getContext('webgl2',{alpha:false,powerPreference:'high-performance'})
   if(!gl)throw Error('WebGL 2 unavailable')
   r=new T.WebGLRenderer({canvas:surface,context:gl})
   r.info.autoReset=false;gpu=pipeline(T,r,adaptiveGas)
   return true
  }catch{available=false;return false}
 }
 function paint(s,ink){
  const ratio=Math.min(1.5,window.devicePixelRatio||1,1460/canvas.clientWidth)
  const w=Math.max(1,Math.round(canvas.clientWidth*ratio)),h=Math.max(1,Math.round(canvas.clientHeight*ratio))
  if(w!==canvas.width||h!==canvas.height){canvas.width=w;canvas.height=h}
  g.fillStyle='#142734';g.fillRect(0,0,w,h)
  if(ink||!open()){paper(g,w,h,s);return available}
  if(w!==surface.width||h!==surface.height){r.setSize(w,h,false);gpu.resize(w,h)}
  const t=1.05+s.tick/60
  runner(s,street.lamps[0])
  cam.aspect=w/h;cam.fov=43;cam.updateProjectionMatrix()
  const dz=Math.max(3.42,5.88/cam.aspect)
  cam.position.set(.14,1.23+dz*.078,-2.60+dz)
  cam.lookAt(-.14,1,-3.47);cam.updateMatrixWorld()
  fixtures.sync(t);world.update(t,0,cam,1)
  gpu.draw(scene,cam,false,1)
  g.drawImage(surface,0,0)
  return available
 }
 return paint
}
