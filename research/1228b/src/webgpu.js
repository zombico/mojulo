// Two native paths share the director, actor hierarchy, terrain budget and
// Visit. This adapter consumes geometry, never a picture of the GL canvas.
async function surveyGPU(canvas,sources,readScene){
 if(!navigator.gpu)return null
 const adapter=await navigator.gpu.requestAdapter({powerPreference:'high-performance'})
 if(!adapter)return null
 const device=await adapter.requestDevice()
 const {queue}=device,format=navigator.gpu.getPreferredCanvasFormat()
 const F=GPUShaderStage.FRAGMENT,V=GPUShaderStage.VERTEX
 const HDR='rgba16float',depthFormat='depth24plus'
 const faults=[]
 const stats={api:'WebGPU',adapter:adapter.info?.architecture||'unreported',software:!!adapter.info?.isFallbackAdapter,
    frames:0,depth:0,triangles:0,cabins:0,draws:0,faults}
 let shown=false
 function failure(error){
  const reason=String(error.message||error)
  faults.push(reason);console.error(reason)
  if(shown){
   const el=document.querySelector('#loading')
   el.style.display='grid';el.textContent='WebGPU interrupted. '
   const a=document.createElement('a'),u=new URL(location.href)
   u.searchParams.delete('webgpu');u.searchParams.set('gl','')
   a.href=u.href;a.textContent='Reopen in WebGL 2';a.style.color='#f6bf84';el.appendChild(a)
  }
 }
 device.addEventListener('uncapturederror',e=>failure(e.error))
 device.lost.then(info=>{if(info.reason!=='destroyed')failure(info.message||'GPU device lost')})
 device.pushErrorScope('validation')
 const module=device.createShaderModule({label:'Survey · surfaces',code:sources.world})
 const finish=device.createShaderModule({label:'Survey · glass',code:sources.resolve})
 for(const mod of [module,finish]){
  const {messages}=await mod.getCompilationInfo()
  for(const m of messages)if(m.type==='error'){device.destroy();throw Error(m.lineNum+' '+m.message)}
 }
 const layout=entries=>device.createBindGroupLayout({entries:entries.map((entry,binding)=>({visibility:F,binding,...entry}))})
 const group=(layout,list)=>device.createBindGroup({layout,entries:list.map((resource,binding)=>({binding,resource}))})
 const views=layout([{buffer:{},visibility:V|F},{buffer:{type:'read-only-storage'},visibility:V|F}])
 const maps=layout([{sampler:{}},{sampler:{}},{sampler:{type:'comparison'}},...Array(7).fill({texture:{}}),
                    {texture:{sampleType:'depth'}},{texture:{sampleType:'depth'}}])
 const decals=layout([{texture:{}}])
 const link=bindGroupLayouts=>device.createPipelineLayout({bindGroupLayouts})
 const mainLayout=link([views,maps,decals]),sunLayout=link([views])
 const stride=64
 const attributes=['float32x3','float32x3','float32x3','float32','float32x3','float32x2','float32']
  .map((format,shaderLocation)=>({shaderLocation,format,offset:[0,12,24,36,40,52,60][shaderLocation]}))
 const pipe={},tasks=[]
 function pipeline(name,kind,options={}){
  const depth=name==='depth',blend=options.mix
  const blending=blend?{color:{srcFactor:'src-alpha',dstFactor:blend==='add'?'one':'one-minus-src-alpha'},
    alpha:{srcFactor:'one',dstFactor:'one-minus-src-alpha'}}:undefined
  const desc={label:name,layout:depth?sunLayout:mainLayout,
   vertex:{module,entryPoint:depth?'depthOnly':'frame',buffers:[{arrayStride:stride,attributes:depth?attributes.slice(0,1):attributes}]},
   primitive:{topology:kind==='stars'?'point-list':'triangle-list',cullMode:depth||blend?'none':kind==='sky'?'front':'back'},
   depthStencil:{format:depthFormat,depthWriteEnabled:!(blend||kind==='sky'),depthCompare:'less-equal',
    depthBias:options.bias||0,depthBiasSlopeScale:options.bias||0}}
  if(!depth)desc.fragment={module,entryPoint:kind,targets:[{format:HDR,blend:blending}]}
  tasks.push(device.createRenderPipelineAsync(desc).then(p=>pipe[name]=p))
 }
 for(const name of ['depth','terrain','armour','alloy','cockpit','sky'])pipeline(name,name)
 pipeline('stars','stars',{mix:'alpha'})
 pipeline('add','effects',{mix:'add'});pipeline('wash','effects',{mix:'alpha'})
 pipeline('imprint','effects',{mix:'alpha',bias:-1})
 const linear={magFilter:'linear',minFilter:'linear'},edge=device.createSampler(linear)
 const border=device.createSampler({...linear,mipmapFilter:'linear'})
 const tile=device.createSampler({...linear,mipmapFilter:'linear',addressModeU:'repeat',addressModeV:'repeat'})
 const compare=device.createSampler({...linear,compare:'less-equal'})
 const passes={}
 for(const name of ['mip','bright','blur','resolve']){
  const target=name==='resolve'?format:name==='mip'?'rgba8unorm':HDR
  const desc={label:name,layout:'auto',vertex:{module:finish,entryPoint:'quad'},
   fragment:{module:finish,entryPoint:name,targets:[{format:target}]}}
  tasks.push(device.createRenderPipelineAsync(desc).then(p=>passes[name]=p))
 }
 try{await Promise.all(tasks)}catch(error){device.destroy();throw error}
 const error=await device.popErrorScope()
 if(error){device.destroy();throw error}
 const context=canvas.getContext('webgpu')
 if(!context){device.destroy();throw Error('No WebGPU canvas')}
 context.configure({device,format,alphaMode:'opaque'})
 shown=true
 const usage=GPUTextureUsage.TEXTURE_BINDING|GPUTextureUsage.RENDER_ATTACHMENT
 const make=(w,h,format=HDR,extra=0,mipLevelCount=1)=>device.createTexture({
  size:[w,h],format,usage:usage|extra,mipLevelCount})
 function quad(cmd,pass,view,...input){
  const step=cmd.beginRenderPass({colorAttachments:[{view,loadOp:'clear',clearValue:[0,0,0,1],storeOp:'store'}]})
  step.setPipeline(pass);step.setBindGroup(0,group(pass.getBindGroupLayout(0),[edge,...input]))
  step.draw(3);step.end()
 }
 const cache=new WeakMap()
 function upload(texture,mips=true){
  if(cache.has(texture))return cache.get(texture)
  const im=texture.image,w=im.width,h=im.height
  const levels=mips?1+Math.floor(Math.log2(Math.max(w,h))):1
  const map=make(w,h,'rgba8unorm',GPUTextureUsage.COPY_DST,levels)
  // Canvas readback is limited to original art sources, never a rendered frame.
  const bitmap=document.createElement('canvas')
  bitmap.width=w;bitmap.height=h
  const g=bitmap.getContext('2d',{willReadFrequently:true})
  g.drawImage(im,0,0)
  const rgba=g.getImageData(0,0,w,h)
  queue.writeTexture({texture:map},rgba.data,{bytesPerRow:w*4},[w,h])
  bitmap.width=bitmap.height=1
  if(levels>1){
   const cmd=device.createCommandEncoder()
   const at=i=>map.createView({baseMipLevel:i,mipLevelCount:1})
   for(let i=1;i<levels;i++)quad(cmd,passes.mip,at(i),at(i-1))
   queue.submit([cmd.finish()])
  }
  const view=map.createView()
  cache.set(texture,view);return view
 }
 const gpuBuffer=(size,usage)=>device.createBuffer({size,usage:usage|GPUBufferUsage.COPY_DST})
 const camera=gpuBuffer(1024,GPUBufferUsage.UNIFORM)
 const bodies=gpuBuffer(2048*128,GPUBufferUsage.STORAGE)
 const sceneGroup=group(views,[{buffer:camera},{buffer:bodies}])
 const storage=new Float32Array(2048*32),frame=new Float32Array(256)
 const matrix=new T.Matrix4(),frustum=new T.Frustum(),scratch=new T.Vector3()
 const streams=new WeakMap(),badges=new WeakMap(),lights=new WeakMap()
 const empty=make(2,2,depthFormat).createView()
 let lastMap=null,small=null,rig=null,plain=null
 function textureSet(u){
  const near=lights.get(u.ridgeDepth.value)||empty,local=lights.get(u.sunTex.value)||empty
  if(lastMap&&near===small&&local===rig)return lastMap
  small=near;rig=local
  const art=['ore','slopeMap','stone','field','mars','land','darks'].map(k=>upload(u[k].value))
  if(!plain)plain=group(decals,[art[0]])
  return lastMap=group(maps,[tile,border,compare,...art,near,local])
 }
 function decal(m){
  const t=m.uniforms?.badge?.value
  if(!t)return plain
  if(!badges.has(t))badges.set(t,group(decals,[upload(t,false)]))
  return badges.get(t)
 }
 function stream(g){
  const a=g.attributes,index=g.index,n=a.position.count
  let rec=streams.get(g)
  if(rec&&rec.version===a.position.version&&rec.aux===a.track?.version)return rec
  if(!rec){
   rec={count:index?.count??n,vertex:gpuBuffer(stride*n,GPUBufferUsage.VERTEX)}
   if(index){
    const data=index.array,sz=(data.byteLength+3)&~3
    rec.index=gpuBuffer(sz,GPUBufferUsage.INDEX)
    rec.format=data.BYTES_PER_ELEMENT===4?'uint32':'uint16'
    if(sz===data.byteLength)queue.writeBuffer(rec.index,0,data)
    else {const padded=new Uint16Array(sz/2);padded.set(data);queue.writeBuffer(rec.index,0,padded)}
   }
   g.addEventListener('dispose',()=>{rec.vertex.destroy();rec.index?.destroy();streams.delete(g)})
   streams.set(g,rec)
  }
  const data=new Float32Array(n*16)
  for(const [attr,off] of [[a.position,0],[a.normal,3],[a.tint,6],[a.mat,9],[a.track||a.stamp,10],[a.shelter||a.uv,13],[a.weight,15]]){
   if(!attr)continue
   for(let i=0,j=off;i<n;i++,j+=16){
    data[j]=attr.getX(i)
    if(attr.itemSize>=2)data[j+1]=attr.getY(i)
    if(attr.itemSize>=3)data[j+2]=attr.getZ(i)
   }
  }
  queue.writeBuffer(rec.vertex,0,data)
  rec.version=a.position.version;rec.aux=a.track?.version
  return rec
 }
 let target=null,clear=false,images=[]
 function setSize(w,h){
  if(canvas.width===w&&canvas.height===h&&images.length)return
  canvas.width=w;canvas.height=h
  for(const texture of images)texture.destroy()
  const at=n=>make(Math.max(1,w>>n),Math.max(1,h>>n))
  images=[at(0),make(w,h,depthFormat),at(2),at(2),at(4),at(4)]
 }
 function setRenderTarget(t){
  target=t
  if(t&&!lights.has(t.depthTexture)){
   const image=make(t.width,t.height,depthFormat)
   lights.set(t.depthTexture,image.createView())
   t.addEventListener('dispose',()=>{image.destroy();lights.delete(t.depthTexture)})
  }
 }
 function resolve(){
  const cmd=device.createCommandEncoder()
  const [colour,,bright,sheen,haze,wide]=images.map(tex=>tex.createView())
  quad(cmd,passes.bright,bright,colour)
  quad(cmd,passes.blur,sheen,bright)
  quad(cmd,passes.blur,haze,sheen)
  quad(cmd,passes.blur,wide,haze)
  quad(cmd,passes.resolve,context.getCurrentTexture().createView(),colour,sheen,wide)
  queue.submit([cmd.finish()]);stats.frames++
 }

 function uniforms(cam,u,cab){
  const store=(i,v,w)=>{v.toArray(frame,i*4);if(w!==undefined)frame[i*4+3]=w}
  store(0,matrix)
  if(!target){
   const right=cam.matrixWorld.elements
   frame.set(right.slice(0,8),16)
   store(6,cam.position,u.clock.value);store(7,u.keyDir.value,u.lightMode.value)
   store(8,u.keyRgb.value,u.exposureScale.value)
   store(9,u.softRgb.value,u.workPower.value);store(10,u.dustRgb.value,u.mist.value)
   store(11,u.hotspot.value);store(12,u.headUnit.value);store(13,u.pilotAxis.value)
   frame[54]=u.exhaust.value;frame[55]=u.px.value
   const many=(i,vs,step=1)=>vs.forEach((v,j)=>store(i+j*step,v))
   many(14,u.fixedLamps.value);many(17,u.padsAt.value)
   store(19,u.caster.value);many(20,u.feet.value);many(26,u.axles.value)
   frame.set(u.load.value,116)
   store(32,u.wideVP.value);store(36,u.smallVP.value);many(40,u.lightVP.value,4)
   if(cab){
    const g=cab.material.uniforms
    store(52,g.cockpitAt.value,g.flood.value);store(53,g.sunEye.value,g.power.value)
    stats.cabins++
   }
  }
  queue.writeBuffer(camera,0,frame)
 }
 function surface(o,m,index){
  const base=index*32
  o.matrixWorld.toArray(storage,base)
  if(target)return 'depth'
  const name=m.name,kind=m.defines||{}
  if(name==='armour'){
   const u=m.uniforms
   u.anchor.value.toArray(storage,base+24)
   storage.set([u.warning.value,u.charge.value,u.dirt.value,u.jets.value],base+28)
  }
  const tag=name==='sky'||o.isPoints?1:o.isSprite?(m.blending===T.AdditiveBlending?2:3):
    m.map?4:name==='plume'?5:name==='ion'?6:name==='track'?7:0
  const tint=m.color
  if(tint){
   scratch.set(tint.r,tint.g,tint.b)
   for(let j=0;j<3;j++){
    const v=scratch.getComponent(j)
    storage[base+16+j]=v<.0031308?12.92*v:1.055*Math.pow(v,1/2.4)-.055
   }
  }else storage.fill(1,base+16,base+19)
  storage[base+19]=m.opacity
  storage.set([tag,name==='terrain'?+(kind.BASE_SURFACE!==1):+(kind.SURFACE===1),
   kind.SLOT??+(name==='gravel'),+(name==='screened')],base+20)
  if(o.isPoints)return 'stars'
  if(name==='gravel'||name==='screened')return 'alloy'
  if(m.polygonOffset)return 'imprint'
  if(m.transparent)return m.blending===T.AdditiveBlending?'add':'wash'
  if(!pipe[name])throw Error('Missing native Survey surface '+name)
  return name
 }
 function render(scene,cam){
  scene.updateMatrixWorld();cam.updateMatrixWorld()
  matrix.multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse)
  frustum.setFromProjectionMatrix(matrix)
  const draws=[]
  scene.traverseVisible(o=>{
   if(!(o.isMesh||o.isPoints||o.isSprite)||!cam.layers.test(o.layers)||!o.material.visible)return
   const g=o.geometry
   if(!g.attributes.position.count||!g.drawRange.count)return
   if(o.frustumCulled&&!(o.isSprite?frustum.intersectsSprite(o):frustum.intersectsObject(o)))return
   const material=o.material
   const distance=material.transparent?scratch.setFromMatrixPosition(o.matrixWorld).distanceToSquared(cam.position):0
   draws.push({o,g,material,distance})
  })
  if(draws.length>2048)throw Error('Survey draw limit')
  if(!target){
   draws.sort((a,b)=>Number(a.material.transparent)-Number(b.material.transparent)||a.o.renderOrder-b.o.renderOrder||
    b.distance-a.distance||a.material.id-b.material.id)
  }
  const u=readScene()
  uniforms(cam,u,!target&&draws.find(d=>d.material.name==='cockpit')?.o)
  const cmd=device.createCommandEncoder()
  const attachments=target?[]:[{view:images[0].createView(),loadOp:api.autoClear?'clear':'load',
    clearValue:[0,0,0,1],storeOp:'store'}]
  const pass=cmd.beginRenderPass({colorAttachments:attachments,depthStencilAttachment:{
   view:target?lights.get(target.depthTexture):images[1].createView(),
   depthClearValue:1,depthLoadOp:(clear||api.autoClear)?'clear':'load',depthStoreOp:'store'}})
  clear=false
  if(target){
   const v=target.viewport
   pass.setViewport(v.x,target.height-v.y-v.w,v.z,v.w,0,1);stats.depth++
  }else pass.setBindGroup(1,textureSet(u))
  pass.setBindGroup(0,sceneGroup)
  let prior,stamp
  if(!target&&api.autoClear){stats.triangles=stats.draws=0}
  for(const [i,{o,g,material:m}] of draws.entries()){
   const pipeline=pipe[surface(o,m,i)]
   if(prior!==pipeline){pass.setPipeline(pipeline);prior=pipeline}
   if(!target){
    const label=decal(m)
    if(stamp!==label){pass.setBindGroup(2,label);stamp=label}
   }
   const rec=stream(g),start=g.drawRange.start,count=Math.min(rec.count-start,g.drawRange.count)
   pass.setVertexBuffer(0,rec.vertex)
   if(rec.index){pass.setIndexBuffer(rec.index,rec.format);pass.drawIndexed(count,1,start,0,i)}
   else pass.draw(count,1,start,i)
   if(!target){stats.draws++;if(!o.isPoints)stats.triangles+=count/3}
  }
  pass.end()
  if(draws.length)queue.writeBuffer(bodies,0,storage,0,draws.length*32)
  queue.submit([cmd.finish()])
 }
 const api={autoClear:true,getRenderTarget:()=>target,setRenderTarget,clearDepth(){clear=true},
  setSize,render,resolve,stats,done:()=>queue.onSubmittedWorkDone()}
 return api
}
