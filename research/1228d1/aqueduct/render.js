let W,H,view=0,angleX=.251,alt=.202,zoom=1,focus=3.73,radius=16.9
let plan=run(),t=0,study=false,water,old='',uploads=0
const smooth=(a,b,x)=>{let q=clamp((x-a)/(b-a));return q*q*(3-2*q)}
const deckMesh=deck()
function mesh(data){
 const vao=gl.createVertexArray(),b=gl.createBuffer()
 gl.bindVertexArray(vao);gl.bindBuffer(gl.ARRAY_BUFFER,b)
 for(let j=0;j<4;j++){gl.enableVertexAttribArray(j);gl.vertexAttribPointer(j,j===3?1:3,gl.FLOAT,false,52,j*12)}
 if(data)gl.bufferData(gl.ARRAY_BUFFER,data,gl.STATIC_DRAW)
 return {vao,b,n:data?data.length/13:0}
}
const land=mesh(landscape()),motion=mesh(null)
const cloud=gl.createVertexArray(),dustBuffer=gl.createBuffer()
gl.bindVertexArray(cloud);gl.bindBuffer(gl.ARRAY_BUFFER,dustBuffer)
for(let j=0;j<2;j++){gl.enableVertexAttribArray(j);gl.vertexAttribPointer(j,3+j,gl.FLOAT,false,28,j*12);gl.vertexAttribDivisor(j,1)}
gl.bindVertexArray(null)
function texture(){
 const q=tex();gl.bindTexture(gl.TEXTURE_2D,q)
 for(let f of [gl.TEXTURE_MAG_FILTER,gl.TEXTURE_MIN_FILTER])gl.texParameteri(gl.TEXTURE_2D,f,gl.LINEAR)
 return q
}
const speck=texture();gl.texImage2D(gl.TEXTURE_2D,0,gl.R8,256,256,0,gl.RED,gl.UNSIGNED_BYTE,Uint8Array.from({length:65536},()=>rand()*256))
function target(w,h,color=false){
 const fb=gl.createFramebuffer(),z=texture()
 gl.bindFramebuffer(gl.FRAMEBUFFER,fb)
 gl.texImage2D(gl.TEXTURE_2D,0,gl.DEPTH_COMPONENT24,w,h,0,gl.DEPTH_COMPONENT,gl.UNSIGNED_INT,null)
 gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,gl.TEXTURE_2D,z,0)
 let q=z
 if(color){
  q=texture();gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA8,w,h,0,gl.RGBA,gl.UNSIGNED_BYTE,null)
  gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,q,0)
 }else{
  gl.drawBuffers([gl.NONE]);gl.readBuffer(gl.NONE)
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_COMPARE_MODE,gl.COMPARE_REF_TO_TEXTURE)
 }
 for(let axis of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(gl.TEXTURE_2D,axis,gl.CLAMP_TO_EDGE)
 if(gl.checkFramebufferStatus(gl.FRAMEBUFFER)!==gl.FRAMEBUFFER_COMPLETE)fail('Missing WebGL target')
 return {fb,w,h,q,z}
}
const fixed=target(2048,2048),actors=target(1536,1536)
function resize(){
 let scale=min(devicePixelRatio,1728/innerWidth,1080/innerHeight)
 W=$('c').width=max(8,floor(innerWidth*scale));H=$('c').height=max(8,floor(innerHeight*scale))
 if(water){gl.deleteFramebuffer(water.fb);gl.deleteTexture(water.q);gl.deleteTexture(water.z)}
 water=target(W>>1,H>>1,true)
}
function submit(m){gl.bindVertexArray(m.vao);gl.drawArrays(gl.TRIANGLES,0,m.n)}
function shadow(f,m){
 gl.bindFramebuffer(gl.FRAMEBUFFER,f.fb);gl.viewport(0,0,f.w,f.h)
 gl.enable(gl.DEPTH_TEST);gl.depthMask(true);gl.clear(gl.DEPTH_BUFFER_BIT)
 gl.useProgram(depthShader);submit(m)
}
resize();shadow(fixed,land)
function camera(i){
 view=i;[angleX,alt,radius,focus,zoom]=[[.251,.202,16.9,3.73,1],[-.589,.347,14,3.21,1],[.26,.033,12.88,2.6,1],[.022,1.09,18,2,1]][i]
}
let projection
function draw(force=false){
 const s=plan,age=t-releaseAt,latest=s.phases.filter(p=>p.at<=t).at(-1)
 const state=JSON.stringify([s.commands,s.cart,s.clear,min(t,s.settled+1.2)])
 if(state!==old||force){
  const a=moving(s,t)
  gl.bindBuffer(gl.ARRAY_BUFFER,motion.b);gl.bufferData(gl.ARRAY_BUFFER,a,gl.DYNAMIC_DRAW)
  motion.n=a.length/13;shadow(actors,motion);old=state;uploads++
 }
 if(force)shadow(fixed,land)
 const cp=cos(alt),sn=sin(angleX),cs=cos(angleX),F=[sn*cp,cs*cp,-sin(alt)],R=[cs,-sn,0],B=cross(R,F)
 const eye=add([0,0,focus],F,-radius)
 const lens=zoom*min(1.8,3.1*H/W),ratio=W/H
 projection=p=>{
  const q=sub(p,eye),dot=a=>q[0]*a[0]+q[1]*a[1]+q[2]*a[2]
  return [(1+lens*dot(R)/dot(F))*.5*innerWidth,(1-lens*ratio*dot(B)/dot(F))*.5*innerHeight]
 }
 for(let flip of [-1,1]){
  const ref=flip===-1
  gl.bindFramebuffer(gl.FRAMEBUFFER,ref?water.fb:null);gl.viewport(0,0,ref?water.w:W,ref?water.h:H)
  function uniforms(p){
   gl.useProgram(p)
   for(let [key,a] of [['eye',eye],['forward',F],['right',R],['up',B]])gl.uniform3f(U(p,key),a[0],a[1],flip*a[2])
   gl.uniform2f(U(p,'lens'),lens,lens*ratio)
   gl.uniform1f(U(p,'reflecting'),ref?1:0);gl.uniform1f(U(p,'time'),t)
   bind(p,'landscapeMap',0,fixed.q);bind(p,'spanMap',1,actors.q);bind(p,'noiseTex',2,speck);bind(p,'waterTex',3,ref?speck:water.q)
  }
  gl.clear(gl.DEPTH_BUFFER_BIT);gl.disable(gl.DEPTH_TEST);gl.bindVertexArray(null)
  uniforms(vista);gl.uniform4f(U(vista,'ripple'),latest?.landing.x??s.target?.at??0,0,t-(latest?.at??s.impact),s.mode==='hold'||t<s.impact?0:1)
  gl.drawArrays(gl.TRIANGLES,0,3)
  gl.enable(gl.DEPTH_TEST);uniforms(sceneShader);gl.uniform1i(U(sceneShader,'study'),+study)
  submit(land);submit(motion)
 }
 const buffs=[];seed=223
 function puff(pos,r,a,k){buffs.push(...pos,r,a,k,rand()*117)}
 for(let j=0;j<210;j++)puff([rand()*17-8.5,rand()*10-7,(11*rand()+t*.26)%11],.007+.016*rand(),.97,2)
 const events=[...s.crushed.map(k=>[releaseAt,k==='shore'?1.8:3,2.78,1]),...s.phases.flatMap(q=>[[q.begin,q.lost==='east'?3:1.8,2.2,1],[q.at,q.landing.x,q.landing.top,.74]])]
 if(s.mode!=='hold')events.push([s.impact,s.target?.at??3,s.target?.top??.39,clamp(s.joules/150000,.57,1.5)])
 if(s.mode==='drop')events.push([s.impact,-3,.39,1])
 for(const [start,x,z,power] of events){
  const u=t-start;if(u<0||u>3.7)continue
  seed=423+floor(x*29)
  for(let i=0;i<108;i++){
   const a=T*rand(),r=(.16+rand()*.84)*power*(1-exp(-2.4*u))*2
   const v=rand()
   const p=[x+r*cos(a)+.34*u,-.43+r*sin(a),z+u*(.23+v*.56)]
   puff(p,.19+.94*min(u,1.8)*v+.31*r,.156*(1-smooth(.26,2.62,u)),0)
  }
  if(z<1)for(let i=0;i<480;i++){
   const a=T*rand(),r=.32+u*(rand()*2.5+.24),h=.11+u*(rand()*4.6+.64)-gravity*u*u*.5
   if(h>.02)puff([x+r*cos(a),r*sin(a),h],.029+.097*rand(),.89,1)
  }
 }
 gl.bindBuffer(gl.ARRAY_BUFFER,dustBuffer);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(buffs),gl.DYNAMIC_DRAW)
 gl.useProgram(clouds)
 for(let [key,a] of [['eye',eye],['forward',F],['right',R],['up',B]])gl.uniform3fv(U(clouds,key),a)
 gl.uniform2f(U(clouds,'lens'),lens,lens*ratio);gl.uniform1f(U(clouds,'time'),t);bind(clouds,'noiseTex',2,speck)
 gl.enable(gl.BLEND);gl.depthMask(false);gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA)
 gl.bindVertexArray(cloud);gl.drawArraysInstanced(gl.TRIANGLES,0,6,buffs.length/7)
 gl.bindVertexArray(null);gl.disable(gl.BLEND);gl.depthMask(true)
}
