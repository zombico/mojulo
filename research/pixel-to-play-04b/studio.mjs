import * as T from 'three'
import {build as r1} from 'reed'
import {build as r0} from 'oldreed'
import {build as f1} from 'flint'
import {build as f0} from 'oldflint'
const models=[r1,f1,r0,f0].map(make=>make(T))
const r=new T.WebGLRenderer({canvas:document.querySelector('canvas'),antialias:false})
const scene=new T.Scene(),cam=new T.PerspectiveCamera(38,1,.08,550)
const screen=new T.Scene(),eye=new T.OrthographicCamera(-1,1,1,-1,0,1)
const rt=new T.WebGLRenderTarget(1,1,{type:T.HalfFloatType})
const canvas=document.createElement('canvas'),ctx=canvas.getContext('2d')
models.forEach(a=>scene.add(a.root))
r.setClearColor(0,0)
screen.add(new T.Mesh(new T.PlaneGeometry(2,2),new T.ShaderMaterial({uniforms:{photo:{value:rt.texture}},vertexShader:'varying vec2 q;void main(){q=uv;gl_Position=vec4(position,1.);}',fragmentShader:`varying vec2 q;uniform sampler2D photo;
 void main(){vec4 s=texture2D(photo,q);vec3 ink=mix(vec3(.008,.011,.017),vec3(.18,.19,.22),1.-smoothstep(.0,.74,distance(q,vec2(.5,.58))));
 ink*=1.-.72*exp(-dot((q-vec2(.5,.075))*vec2(4.,30.),(q-vec2(.5,.075))*vec2(4.,30.)));
 gl_FragColor=vec4(mix(ink,s.rgb,s.a),1.);
 #include <colorspace_fragment>
 }`})))
function size(w,h){
 r.setSize(w,h,false);rt.setSize(w,h);cam.aspect=w/h;cam.updateProjectionMatrix()
 canvas.width=2*w+32;canvas.height=h+104
}
function show(i,t,pose,angle,close,wet=1,flash=0){
 models.forEach((a,k)=>a.root.visible=k===i)
 const f=models[i]
 f.root.rotation.y=angle;f.update(t,pose,flash,wet)
 cam.position.set(0,1.08+.41*close,3.28-1.98*close);cam.lookAt(0,.95+.52*close,0)
 r.setRenderTarget(rt);r.render(scene,cam)
 return [r.info.render.triangles,r.info.render.calls]
}
size(528,462)
window.record=j=>{
 const u=j%96/95,i=Math.floor(j/96),t=2+4*u,pose=.5-.5*Math.cos(u*2*Math.PI)
 const close=.5-.5*Math.cos(Math.PI*Math.min(1,u*1.85))
 const angle=Math.sin(u*Math.PI*2)*.56
 const wet=Math.min(1,.2+1.65*u)
 ctx.fillStyle='#0a1018';ctx.fillRect(0,0,canvas.width,canvas.height)
 for(const k of [0,1]){
  show(k?i:i+2,t,pose,angle,close,wet)
  r.setRenderTarget(null);r.render(screen,eye)
  const x=12+k*536
  ctx.drawImage(r.domElement,x,59)
  ctx.fillStyle=k?'#f7cd90':'#dae3e9';ctx.font='25px Georgia';ctx.fillText(i?'Flint':'Reed',x+8,38)
  ctx.font='14px monospace';ctx.fillText(k?'04B    /    CLOTH AND STEEL':'04A    /    ORIGINAL',x+110,36)
 }
 ctx.fillStyle='#a6b5c6';ctx.font='13px monospace';ctx.fillText('KUROTANI    /    MATCHED STUDIO VIEW     ·     24 FPS PLAYBACK',18,550)
 ctx.fillStyle='#f7cd90';ctx.fillText('04B    /    WETNESS    '+Math.round(wet*100)+'%',821,550)
 return canvas.toDataURL('image/jpeg',.96)
}
window.inspect=i=>{
 size(448,336)
 const gl=r.getContext(),out={views:[],frames:[]},pixel=new Float32Array(4)
 function sample(id,angle,pose,wet){
  const stats=show(id,2,pose,angle,.66,wet)
  r.setRenderTarget(null);r.render(screen,eye)
  const bytes=new Uint8Array(448*336*4)
  gl.readPixels(0,0,448,336,gl.RGBA,gl.UNSIGNED_BYTE,bytes)
  return {stats,bytes}
 }
 function delta(a,b){
  let n=0,s=0,max=0
  for(let j=0;j<a.length;j+=4){
   const e=Math.max(Math.abs(a[j]-b[j]),Math.abs(a[j+1]-b[j+1]),Math.abs(a[j+2]-b[j+2]))
   s+=e;n+=e>4;max=Math.max(max,e)
  }
  return {over4:n,max,mean:s/(448*336)}
 }
 for(const [angle,pose] of [[0,0],[.62,1],[-.7,.5]]){
  const a=sample(i+2,angle,pose,1),b=sample(i,angle,pose,1),dry=sample(i,angle,pose,0),again=sample(i,angle,pose,1)
  out.views.push({angle,pose,old:a.stats,current:b.stats,change:delta(a.bytes,b.bytes),wetness:delta(dry.bytes,b.bytes),restore:delta(b.bytes,again.bytes)})
 }
 const sync=()=>gl.readPixels(0,0,1,1,gl.RGBA,gl.FLOAT,pixel)
 for(let j=-2;j<12;j++){
  let times=[]
  for(const k of j%2?[0,1]:[1,0]){
   const start=performance.now()
   show(k?i:i+2,2+j/24,.35,.04*j,.66,1)
   sync()
   times[k]=performance.now()-start
  }
  if(j>=0)out.frames.push(times)
 }
 if(gl.getError())throw Error('webgl read failure')
 return out
}
