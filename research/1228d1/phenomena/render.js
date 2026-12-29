let W,H,real,pool,yaw=.045,elev=.17,zoom=1,view=0,mode=0,t=0,metric={}
const hdr=!!gl.getExtension('EXT_color_buffer_float')
const grads=tex()
gl.bindTexture(gl.TEXTURE_2D,grads);gl.texImage2D(gl.TEXTURE_2D,0,gl.R8,256,256,0,gl.RED,gl.UNSIGNED_BYTE,Uint8Array.from({length:65536},()=>rand()*256));gl.generateMipmap(gl.TEXTURE_2D)
function target(w,h){
 const fb=gl.createFramebuffer(),p=tex(),n=tex(),z=tex(),lit=tex(),stage=gl.createFramebuffer()
 function attachment(a,id,depth=false,bright=false){
  gl.bindTexture(gl.TEXTURE_2D,a)
  gl.texImage2D(gl.TEXTURE_2D,0,depth?gl.DEPTH_COMPONENT24:bright&&hdr?gl.RGBA16F:gl.RGBA8,w,h,0,depth?gl.DEPTH_COMPONENT:gl.RGBA,depth?gl.UNSIGNED_INT:bright&&hdr?gl.HALF_FLOAT:gl.UNSIGNED_BYTE,null)
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,bright?gl.LINEAR:gl.NEAREST)
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,bright?gl.LINEAR_MIPMAP_LINEAR:gl.NEAREST)
  for(let k of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(gl.TEXTURE_2D,k,gl.CLAMP_TO_EDGE)
  if(bright)gl.generateMipmap(gl.TEXTURE_2D)
  gl.framebufferTexture2D(gl.FRAMEBUFFER,id,gl.TEXTURE_2D,a,0)
 }
 gl.bindFramebuffer(gl.FRAMEBUFFER,fb);attachment(p,gl.COLOR_ATTACHMENT0);attachment(n,gl.COLOR_ATTACHMENT1);attachment(z,gl.DEPTH_ATTACHMENT,true)
 gl.drawBuffers([gl.COLOR_ATTACHMENT0,gl.COLOR_ATTACHMENT1])
 if(gl.checkFramebufferStatus(gl.FRAMEBUFFER)!==gl.FRAMEBUFFER_COMPLETE)fail('G-buffer unavailable')
 gl.bindFramebuffer(gl.FRAMEBUFFER,stage);attachment(lit,gl.COLOR_ATTACHMENT0,false,true)
 if(gl.checkFramebufferStatus(gl.FRAMEBUFFER)!==gl.FRAMEBUFFER_COMPLETE)fail('HDR buffer unavailable')
 return {w,h,fb,p,n,z,stage,lit,prev:null}
}
function resize(){
 for(let a of [pool,real])if(a){if(a.moving){for(let x of [a.moving.p,a.moving.n,a.moving.z])gl.deleteTexture(x);gl.deleteFramebuffer(a.moving.fb)}for(let k of [a.p,a.n,a.z,a.lit])gl.deleteTexture(k);gl.deleteFramebuffer(a.fb);gl.deleteFramebuffer(a.stage)}
 let scale=min(devicePixelRatio,1800/innerWidth,1100/innerHeight)
 W=$('c').width=max(8,floor(innerWidth*scale));H=$('c').height=max(8,floor(innerHeight*scale))
 real=target(W,H);pool=target(W>>1,H>>1)
}
const scenery=gl.createVertexArray(),motifs=gl.createVertexArray(),instance=gl.createBuffer()
function attributes(parts,stride,divisor){
 for(let [id,n,offset] of parts){gl.enableVertexAttribArray(id);gl.vertexAttribPointer(id,n,gl.FLOAT,false,stride*4,offset*4);gl.vertexAttribDivisor(id,divisor)}
}
gl.bindVertexArray(scenery);gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer())
let stonework=foundry(),count=stonework.length/13
if(!stonework.every(Number.isFinite))fail('Invalid geometry')
gl.bufferData(gl.ARRAY_BUFFER,stonework,gl.STATIC_DRAW);verts=null;stonework=null
attributes([[0,3,0],[1,3,3],[2,3,6],[3,1,9]],13,0)
gl.bindVertexArray(motifs);gl.bindBuffer(gl.ARRAY_BUFFER,instance)
attributes([[0,3,0],[1,3,3],[2,4,6],[3,1,10]],11,1);gl.bindVertexArray(null)
const gems=gl.createVertexArray(),opaque=gl.createBuffer()
gl.bindVertexArray(gems);gl.bindBuffer(gl.ARRAY_BUFFER,opaque)
attributes([[0,3,0],[1,3,3],[2,3,6],[3,3,9]],12,1)
gl.bindVertexArray(null)
// Preserve a static G-buffer per camera and copy it only before dynamic depth work.
function overlay(a){
 const x=gl.createFramebuffer();gl.bindFramebuffer(gl.FRAMEBUFFER,x)
 const dst={fb:x}
 for(let [label,slot] of [['p',gl.COLOR_ATTACHMENT0],['n',gl.COLOR_ATTACHMENT1],['z',gl.DEPTH_ATTACHMENT]]){
 let obj=dst[label]=tex()
 gl.bindTexture(gl.TEXTURE_2D,obj)
 gl.texStorage2D(gl.TEXTURE_2D,1,label==='z'?gl.DEPTH_COMPONENT24:gl.RGBA8,a.w,a.h)
 for(let key of [gl.TEXTURE_MIN_FILTER,gl.TEXTURE_MAG_FILTER])gl.texParameteri(gl.TEXTURE_2D,key,gl.NEAREST)
 gl.framebufferTexture2D(gl.FRAMEBUFFER,slot,gl.TEXTURE_2D,obj,0)
 }
 gl.drawBuffers([gl.COLOR_ATTACHMENT0,gl.COLOR_ATTACHMENT1])
 if(gl.checkFramebufferStatus(gl.FRAMEBUFFER)!==gl.FRAMEBUFFER_COMPLETE)fail('Effect layer unavailable')
 return dst
}
function copySurface(a,dst){
 const c=gl.COLOR_ATTACHMENT0,n=gl.COLOR_ATTACHMENT1
 gl.bindFramebuffer(gl.READ_FRAMEBUFFER,a.fb);gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER,dst.fb)
 for(let i of [c,n]){
 gl.readBuffer(i);gl.drawBuffers(i===c?[c,gl.NONE]:[gl.NONE,n])
 gl.blitFramebuffer(0,0,a.w,a.h,0,0,a.w,a.h,gl.COLOR_BUFFER_BIT|(i===c?gl.DEPTH_BUFFER_BIT:0),gl.NEAREST)
 }
 gl.readBuffer(c);gl.drawBuffers([c,n])
 gl.bindFramebuffer(gl.FRAMEBUFFER,dst.fb)
}
let mono=false,fly=null
const cameras=[[.045,.17,12.5,2.71,1.33],[-.531,.324,9.15,2.32,1.248],[.275,-.137,12.,2.48,1.52],[-.382,.05,6.38,2.57,1.92]]
function camera(i){fly=null;view=i;[yaw,elev]=cameras[i];zoom=1}
let forceFull=false,saved=null,revision=0
function draw(){
 const plan=active
 const reuse=!forceFull&&saved&&saved.hidden===(mode===2)&&saved.plan===plan&&saved.time===t&&saved.trace===trace
 const o=reuse?saved.output:sampleFrame(plan,t,mode===2,trace)
 metric={extra:0,upload:reuse?0:(o.units.length+o.shapes.length)*4,rebuilt:0,parts:o.units.length/11,triangles:o.shapes.length/12*8,counts:o.counts}
 if(!reuse){
 gl.bindBuffer(gl.ARRAY_BUFFER,instance);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(o.units),gl.DYNAMIC_DRAW)
 if(o.shapes.length){gl.bindBuffer(gl.ARRAY_BUFFER,opaque);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(o.shapes),gl.DYNAMIC_DRAW)}
 saved={plan,time:t,output:o,hidden:mode===2,trace}
 revision++
 }
 let [,,radius,h,f]=cameras[view]
 let cs=cos(yaw),sn=sin(yaw),cp=cos(elev),sp=sin(elev),lens=f*zoom*min(1.85,max(1.,1.22*H/W),1.97*H/W)
 let look=[sn*cp,cs*cp,-sp],eye=add([0,0,h],look,-radius),right=[cs,-sn,0],up=cross(right,look)
 if(fly)eye=fly.slice()
 let state=JSON.stringify([eye,look,lens,W,H])
 let live=JSON.stringify([state,revision])
 for(let a of [pool,real]){
  let flip=a===pool?-1:1
  let hidden=mode===2
  function attach(P){
   gl.useProgram(P)
   for(let [s,v] of [['eye',eye],['F',look],['R',right],['B',up]])gl.uniform3f(U(P,s),v[0],v[1],v[2]*flip)
   gl.uniform2f(U(P,'res'),a.w,a.h);gl.uniform2f(U(P,'lens'),lens,lens*W/H)
   gl.uniform1f(U(P,'mirror'),flip);gl.uniform1f(U(P,'time'),t)
  }
  gl.viewport(0,0,a.w,a.h)
  if(forceFull||mode===1||a.prev!==state){
   gl.bindFramebuffer(gl.FRAMEBUFFER,a.fb);gl.enable(gl.DEPTH_TEST);gl.depthMask(true);gl.clearColor(0,0,0,0)
   gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT)
   attach(surface);bind(surface,'grains',0,grads);gl.bindVertexArray(scenery)
   gl.drawArrays(gl.TRIANGLES,flip>0?0:6,flip>0?count:count-6)

   a.prev=state;metric.rebuilt++
  }
  let g=a
  if(o.shapes.length){
   g=a.moving??=overlay(a)
   if(g.last!==live||forceFull||mode===1){
    copySurface(a,g)
    gl.enable(gl.DEPTH_TEST);gl.depthMask(true)
    attach(jewel);gl.bindVertexArray(gems)
    gl.drawArraysInstanced(gl.TRIANGLES,0,24,o.shapes.length/12)
    g.last=live;metric.extra++
   }
  }
  gl.bindVertexArray(null);gl.bindFramebuffer(gl.FRAMEBUFFER,a.stage)
  gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,gl.TEXTURE_2D,null,0)
  gl.disable(gl.DEPTH_TEST);attach(relight)
  const s=n=>U(relight,n)
  gl.uniform3fv(s('fires[0]'),hearths.flat());gl.uniform3fv(s('hue'),o.hue);gl.uniform3fv(s('lamps[0]'),o.lamps)
  gl.uniform3fv(s('flux[0]'),o.flux)
  gl.uniform1f(s('glow'),plan.r.material.glow)
  gl.uniform1i(s('hidden'),hidden?1:0);gl.uniform1f(s('amp'),o.amp)
  for(let [id,key,b] of [[0,'grains',grads],[1,'paintTex',g.p],[2,'normalTex',g.n],[3,'zTex',g.z],[4,'poolTex',a===real?pool.lit:grads]])bind(relight,key,id,b)
  gl.drawArrays(gl.TRIANGLES,0,3)
  gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,gl.TEXTURE_2D,g.z,0)
  gl.enable(gl.DEPTH_TEST);gl.depthMask(false);gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE)
  attach(flecks);gl.bindVertexArray(motifs)
  gl.drawArraysInstanced(gl.TRIANGLES,0,6,metric.parts)
  gl.bindVertexArray(null);gl.disable(gl.BLEND);gl.disable(gl.DEPTH_TEST);gl.depthMask(true)
  gl.bindFramebuffer(gl.FRAMEBUFFER,null);gl.bindTexture(gl.TEXTURE_2D,a.lit);gl.generateMipmap(gl.TEXTURE_2D)
 }
 gl.useProgram(film);gl.uniform1i(U(film,'mono'),mono?1:0);bind(film,'src',0,real.lit);gl.uniform2f(U(film,'res'),W,H);gl.drawArrays(gl.TRIANGLES,0,3)
}
resize()
