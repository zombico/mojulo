let W,H,real,pool,yaw=.084,elev=.155,zoom=1,view=0,t=.44,metric={}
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
 let scale=min(devicePixelRatio,1512/innerWidth,945/innerHeight)
 W=$('c').width=max(8,floor(innerWidth*scale));H=$('c').height=max(8,floor(innerHeight*scale))
 real=target(W,H);pool=target(W>>1,H>>1)
}
const scenery=gl.createVertexArray(),motifs=gl.createVertexArray(),instance=gl.createBuffer()
function attributes(parts,stride,divisor){
 for(let [id,n,offset] of parts){gl.enableVertexAttribArray(id);gl.vertexAttribPointer(id,n,gl.FLOAT,false,stride*4,offset*4);gl.vertexAttribDivisor(id,divisor)}
}
const walls=gl.createBuffer();gl.bindVertexArray(scenery);gl.bindBuffer(gl.ARRAY_BUFFER,walls)
let stonework=hall(),count=stonework.length/13
if(!stonework.every(Number.isFinite))fail('Invalid geometry')
gl.bufferData(gl.ARRAY_BUFFER,stonework,gl.STATIC_DRAW);verts=null;stonework=null
attributes([[0,3,0],[1,3,3],[2,3,6],[3,1,9]],13,0)
gl.bindVertexArray(motifs);gl.bindBuffer(gl.ARRAY_BUFFER,instance)
attributes([[0,3,0],[1,3,3],[2,4,6],[3,1,10]],11,1);gl.bindVertexArray(null)
const gems=gl.createVertexArray(),opaque=gl.createBuffer()
gl.bindVertexArray(gems);gl.bindBuffer(gl.ARRAY_BUFFER,opaque)
attributes([[0,3,0],[1,3,3],[2,3,6],[3,1,9]],13,0)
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
const tex3=gl.createTexture()
gl.bindTexture(gl.TEXTURE_3D,tex3)
const fieldData=()=>{
 const r=rng(517),q=new Uint8Array(128**3*4)
 for(let i=0;i<4;i++){
  const n=16<<i,a=Uint8Array.from({length:n**3},()=>floor(256*r())),d=n/128
  for(let z=0;z<128;z++)for(let y=0;y<128;y++){
   const j=(z*128+y)*128*4+i,v=(floor(z*d)*n+floor(y*d))*n,w=(floor(z*d)*n+(floor(y*d)+1)%n)*n
   const u=((floor(z*d)+1)%n*n+floor(y*d))*n,g=((floor(z*d)+1)%n*n+(floor(y*d)+1)%n)*n
   const fy=y*d%1,fz=z*d%1
   let l=-1,left,right
   const value=k=>(a[v+k]*(1-fy)+a[w+k]*fy)*(1-fz)+(a[u+k]*(1-fy)+a[g+k]*fy)*fz
   for(let x=0;x<128;x++){
    const k=floor(x*d)
    if(k!==l){l=k;left=value(k);right=value((k+1)%n)}
    q[j+x*4]=left+(right-left)*(x*d%1)
   }
  }
 }
 return q
}
gl.texImage3D(gl.TEXTURE_3D,0,gl.RGBA8,128,128,128,0,gl.RGBA,gl.UNSIGNED_BYTE,fieldData())
for(const f of [gl.TEXTURE_MIN_FILTER,gl.TEXTURE_MAG_FILTER])gl.texParameteri(gl.TEXTURE_3D,f,gl.LINEAR)
const cube=gl.TEXTURE_CUBE_MAP
function makeMap(n){
 const q=tex(),fb=gl.createFramebuffer()
 gl.bindTexture(cube,q);gl.texStorage2D(cube,1,gl.DEPTH_COMPONENT24,n,n)
 for(const f of [gl.TEXTURE_MIN_FILTER,gl.TEXTURE_MAG_FILTER])gl.texParameteri(cube,f,gl.NEAREST)
 return {q,fb,n}
}
const fixed=makeMap(384),loose=makeMap(192)
function shadows(map,vao,n){
 gl.bindFramebuffer(gl.FRAMEBUFFER,map.fb);gl.viewport(0,0,map.n,map.n);gl.drawBuffers([gl.NONE]);gl.readBuffer(gl.NONE)
 gl.enable(gl.DEPTH_TEST);gl.depthMask(true);gl.useProgram(depth);gl.bindVertexArray(vao)
 gl.uniform3fv(U(depth,'eye'),center);gl.uniform2f(U(depth,'lens'),1,1)
 for(let i=0;i<6;i++){
  const F=mul([X,Y,Z][floor(i/2)],i%2?-1:1),B=i===2?Z:i===3?mul(Z,-1):mul(Y,-1)
  gl.uniform3fv(U(depth,'F'),F);gl.uniform3fv(U(depth,'B'),B);gl.uniform3fv(U(depth,'R'),cross(F,B))
  gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,gl.TEXTURE_CUBE_MAP_POSITIVE_X+i,map.q,0)
  if(gl.checkFramebufferStatus(gl.FRAMEBUFFER)!==gl.FRAMEBUFFER_COMPLETE)fail('Shadow buffer unavailable')
  gl.clear(gl.DEPTH_BUFFER_BIT);submit(vao,vao===scenery?6:0,n)
 }
}
let look=4,mono=false,budget=1,wind=.12,showPieces=true,showHits=true,showTraces=true,fire=true,smoke=true,spill=true,trace=-1
let active=compileEvent(),offset=0,cache=null,revision=0,forced=false,projection
const fog=tex(),plans=new Map()
gl.bindTexture(gl.TEXTURE_3D,fog);gl.texStorage3D(gl.TEXTURE_3D,1,gl.RG8,...grid)
for(let a of [gl.TEXTURE_MAG_FILTER,gl.TEXTURE_MIN_FILTER])gl.texParameteri(gl.TEXTURE_3D,a,gl.LINEAR)
for(let a of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T,gl.TEXTURE_WRAP_R])gl.texParameteri(gl.TEXTURE_3D,a,gl.CLAMP_TO_EDGE)
let airflow=null,airKey='',airUpload=0
function refreshAir(){
 const key=[vents,wind,delay].join('/')
 const stamp=key+'/'+t
 airUpload=0
 if(stamp===airKey&&!forced)return
 if(!plans.has(key)){
  if(plans.size>=4)plans.delete(plans.keys().next().value)
  plans.set(key,plume(vents,wind,delay))
 }
 airflow=atmosphere(plans.get(key),t)
 airKey=stamp;airUpload=airflow.vox.length
 gl.activeTexture(gl.TEXTURE11);gl.bindTexture(gl.TEXTURE_3D,fog)
 gl.texSubImage3D(gl.TEXTURE_3D,0,0,0,0,...grid,gl.RG,gl.UNSIGNED_BYTE,airflow.vox)
}
const cameras=[[.084,.155,7.02,2.42,.884],[-.56,.306,6.84,2.32,.907],[.27,-.049,7.04,1.57,.84],[1.23,.18,4.81,2.56,1.08],[.356,.125,1.8,2.46,1.01],[.048,-.22,6.76,4.47,.707],[-.11,-.222,4.08,5.98,.896],[.14,.52,4.14,2.35,.788],[.02,-1.093,4.5,6.43,.624]]
function camera(i){view=i;[yaw,elev]=cameras[i];zoom=1;offset=0}
function draw(){
 refreshAir()
 const nextGate=gateAt(vents,t,delay),moved=gate!==nextGate
 gate=nextGate
 const bodies=[clamp(t,0,active.last),active.material,active.seed,trace].join('/')
 const sameBody=!forced&&cache?.bodies===bodies
 const stamp=[min(t,active.last+1.56),bodies,budget,showHits,showTraces].join('/')
 const reuse=!forced&&cache?.stamp===stamp
 const o=reuse?cache.o:sceneAt(active,sameBody?cache.o:null)
 metric={airUpload,lighting:0,rebuilds:0,uploads:0,shadowFaces:0,parts:o.units.length/11,triangles:o.body.length/39,counts:o.counts,steps:[14,29,56][budget]}
 if(!reuse){
  if(!sameBody){gl.bindBuffer(gl.ARRAY_BUFFER,opaque);gl.bufferData(gl.ARRAY_BUFFER,o.body,gl.DYNAMIC_DRAW);revision++}
  gl.bindBuffer(gl.ARRAY_BUFFER,instance);gl.bufferData(gl.ARRAY_BUFFER,o.units,gl.DYNAMIC_DRAW)
  cache={o,stamp,bodies,shadows:sameBody&&cache.shadows};metric.uploads+=(sameBody?0:o.body.byteLength)+o.units.byteLength
 }
 if(forced||moved){shadows(fixed,scenery,count);metric.shadowFaces+=6}
 const pulse=spill?(t<0?.07+2.03*exp(11*t):86*exp(-t*21)+41*ramp(0,.22,t)*(1-ramp(.32,1.46,t))):0
 const dynamic=pulse>.03&&t>=.04
 if(dynamic&&!cache.shadows){shadows(loose,gems,o.body.length/13);cache.shadows=true;metric.shadowFaces+=6}
 const [,,d,height,f]=cameras[view],cp=cos(elev),sp=sin(elev),cs=cos(yaw),sn=sin(yaw)
 const lens=f*zoom*min(1.36,1.92*H/W),F=[sn*cp,cs*cp,-sp],R=[cs,-sn,0],B=cross(R,F),eye=add([0,0,height+offset],F,-min(d,4.85/max(.01,abs(sn*cp))))
 const state=JSON.stringify([eye,F,lens,W,H,gate]),live=state+':'+revision
 const age=max(0,t),radius=.026+2.17*(1-exp(-age*5.5))+.23*age
 function attach(p,flip){
  gl.useProgram(p)
  for(const [k,v] of [['F',F],['B',B],['R',R],['eye',eye]])gl.uniform3f(U(p,k),v[0],v[1],k==='eye'&&flip<0?.09-v[2]:v[2]*flip)
  gl.uniform2f(U(p,'lens'),lens,lens*W/H);gl.uniform1f(U(p,'mirror'),flip)
  gl.uniform1f(U(p,'time'),t);gl.uniform1f(U(p,'radius'),radius)
 }
 // Display changes inherit the lit buffers. Any receiver or optical change breaks reuse.
 const lighting=[live,stamp,airKey,shade,wind,fire,smoke,spill,showPieces].join('/')
 for(const a of [pool,real]){
  if(!forced&&lighting===a.lighting)continue
  a.lighting=lighting;metric.lighting++
  const flip=a===pool?-1:1
  gl.viewport(0,0,a.w,a.h)
  function geo(vao,num){
   gl.enable(gl.DEPTH_TEST);gl.depthMask(true);attach(surface,flip);bind(surface,'grains',0,grads)
   gl.bindVertexArray(vao);const start=vao===scenery&&flip<0?6:0
   submit(vao,start,num)
  }
  if(forced||state!==a.prev){
   gl.bindFramebuffer(gl.FRAMEBUFFER,a.fb);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT)
   geo(scenery,count);a.prev=state;metric.rebuilds++
  }
  let g=a
  if(showPieces&&o.body.length){
   g=a.moving??=overlay(a)
   if(forced||g.last!==live){copySurface(a,g);geo(gems,o.body.length/13);g.last=live}
  }
  gl.bindVertexArray(null);gl.bindFramebuffer(gl.FRAMEBUFFER,a.stage)
  gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,gl.TEXTURE_2D,null,0)
  gl.disable(gl.DEPTH_TEST)
  const p=lightShader
  attach(p,flip)
  const set=k=>U(p,k)
  for(const [key,id,q] of [['grains',0,grads],['backSurface',8,a.p],['backNormal',9,a.n],['backDepth',10,a.z],['baseTex',1,g.p],['normalTex',2,g.n],['zTex',3,g.z],['poolTex',4,flip===1?pool.lit:grads]])bind(p,key,id,q)
  for(const [key,id,k,q] of [['fog',11,gl.TEXTURE_3D,fog],['gas',5,gl.TEXTURE_3D,tex3],['fixedMap',6,cube,fixed.q],['looseMap',7,cube,loose.q]]){
   gl.activeTexture(gl.TEXTURE0+id);gl.bindTexture(k,q);gl.uniform1i(set(key),id)
  }
  for(const [key,v] of [['gates',gate],['illumination',+shade],['bodyOn',+fire],['smokeOn',+smoke],['looseOn',+dynamic],['steps',metric.steps]])gl.uniform1i(set(key),v)
  for(const [key,v] of [['wind',wind],['pulse',pulse],['cooling',.13+age*.62],['echo',showHits&&spill&&t>=active.second?10*exp(-9*(t-active.second)):0]])gl.uniform1f(set(key),v)
  gl.uniform3fv(set('relay'),active.trigger?.hit.q??center)
  gl.drawArrays(gl.TRIANGLES,0,3)
  gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,gl.TEXTURE_2D,g.z,0)
  gl.enable(gl.DEPTH_TEST);gl.depthMask(false);gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE)
  attach(flecks,flip);gl.uniform2f(U(flecks,'res'),a.w,a.h);gl.bindVertexArray(motifs)
  gl.drawArraysInstanced(gl.TRIANGLES,0,6,metric.parts)
  gl.bindVertexArray(null);gl.disable(gl.BLEND);gl.disable(gl.DEPTH_TEST);gl.depthMask(true)
  gl.bindFramebuffer(gl.FRAMEBUFFER,null);gl.bindTexture(gl.TEXTURE_2D,a.lit);gl.generateMipmap(gl.TEXTURE_2D)
 }
 gl.viewport(0,0,W,H);attach(finish,1)
 bind(finish,'src',0,real.lit);bind(finish,'zTex',1,showPieces?real.moving.z:real.z)
 gl.uniform2f(U(finish,'res'),W,H)
 for(const [k,val] of [['look',look],['mono',+mono],['visibleBody',+(fire||smoke)]])gl.uniform1i(U(finish,k),val)
 gl.drawArrays(gl.TRIANGLES,0,3)
}
resize();shadows(fixed,scenery,count)
