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
function show(i,t,angle,v,override){
 models.forEach((a,k)=>a.root.visible=k===i)
 const f=models[i],d=3.27*Math.pow(.72/3.27,v),u=(3.27-d)/2.55
 f.root.rotation.y=angle;f.update(t,0,0,1,override??(1-T.MathUtils.smoothstep(d,.72,2.1)))
 cam.position.set(0,1.08+.52*u,d);cam.lookAt(0,.95+.695*u,0)
 r.setRenderTarget(rt);r.render(scene,cam)
 const stats=[r.info.render.triangles,r.info.render.calls]
 r.setRenderTarget(null);r.render(screen,eye)
 return stats
}
size(528,396)
window.record=j=>{
 const u=j/167,t=2+7*u,v=.5-.5*Math.cos(Math.PI*Math.min(1,u*1.5))
 const angle=.37*Math.sin(Math.PI*2*u)*Math.sin(Math.PI*u)
 ctx.fillStyle='#0a1018';ctx.fillRect(0,0,canvas.width,canvas.height)
 for(const k of [0,1]){
  show(k,t,angle,v)
  const x=12+k*536
  ctx.drawImage(r.domElement,x,59)
  ctx.fillStyle='#f7cd90';ctx.font='25px Georgia';ctx.fillText(k?'Flint':'Reed',x+8,38)
 }
 ctx.fillStyle='#a6b5c6';ctx.font='14px monospace';ctx.fillText('KUROTANI    /    04C     ·     THE DISTANCE OF BELIEF        /        STUDIO    ·    24 FPS PLAYBACK',18,484)
 ctx.fillStyle='#f7cd90';ctx.fillRect(12,455,1064*v,2)
 return canvas.toDataURL('image/jpeg',.96)
}
window.inspect=i=>{
 size(288,162)
 const gl=r.getContext(),out={steps:[],budget:[]}
 function sample(id,v,l){
  const stats=show(id,2,0,v,l),pixels=new Uint8Array(288*162*4)
  gl.readPixels(0,0,288,162,gl.RGBA,gl.UNSIGNED_BYTE,pixels)
  return {stats,pixels}
 }
 function delta(a,b){
  let n=0,s=0,max=0
  for(let j=0;j<a.length;j+=4){
   const e=Math.max(Math.abs(a[j]-b[j]),Math.abs(a[j+1]-b[j+1]),Math.abs(a[j+2]-b[j+2]))
   s+=e;n+=e>4;max=Math.max(max,e)
  }
  return {over4:n,max,mean:s/(288*162)}
 }
 function budget(){
  let tri=0,calls=0
  models[i].root.traverseVisible(m=>{if(m.isMesh){calls++;tri+=(m.geometry.index||m.geometry.attributes.position).count/3}})
  return [tri,calls]
 }
 const base=sample(i+2,0),far=sample(i,0)
 out.gameplay=delta(base.pixels,far.pixels)
 let prev
 for(let j=0;j<=40;j++){
  const b=sample(i,1,j/40)
  out.budget.push(budget())
  if(j)out.steps.push(delta(prev,b.pixels))
  prev=b.pixels
 }
 out.close=delta(prev,sample(i+2,1).pixels)
 out.return=delta(far.pixels,sample(i,0).pixels)
 out.reapproach=delta(prev,sample(i,1).pixels)
 if(gl.getError())throw Error('readback')
 return out
}
