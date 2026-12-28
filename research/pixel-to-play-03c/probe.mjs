// Kurotani 03C. Keep the world and source meshes intact. Only opaque
// instanced settlement components use these variants.
export function planner(T,r,scene){
 const tracked=[],variants=new Map(),sphere=new T.Sphere(),matrix=new T.Matrix4(),frustum=new T.Frustum()
 const hidden=[]
 scene.traverse(o=>{
  if(!o.isInstancedMesh||!o.material.isShaderMaterial||o.material.transparent){if(o.isMesh||o.isSprite||o.isLine)hidden.push(o);return}
  const original=o.material
  if(!variants.has(original)){
   const make=fragmentShader=>{
    const m=original.clone();m.uniforms=original.uniforms;m.fragmentShader=fragmentShader;return m
   }
   const flat=make('void main(){gl_FragColor=vec4(.25,.25,.25,1.);}')
   const source=original.fragmentShader
   const dark=source.includes('uniform vec3 lamps')?
    source.replace('for(int i=0;i<14;i++)','for(int i=0;i<0;i++)'):
    source.replace(/float lamp\(vec3 L,vec3 N\)\{[^}]+\}/,'float lamp(vec3 L,vec3 N){return 0.;}').replace(/float streak\([^)]*\)\{[^}]+\}/,'float streak(vec3 L,vec3 v,float wav,float rough){return 0.;}')
   if(dark===source)throw Error('Unexpected lighting program')
   const depth=make(flat.fragmentShader);depth.colorWrite=false
   variants.set(original,{flat,dark:make(dark),depth})
  }
  o.computeBoundingSphere()
  const count=o.count,bounds=new Float32Array(count*4)
  if(!o.geometry.boundingSphere)o.geometry.computeBoundingSphere()
  for(let i=0;i<count;i++){
   o.getMatrixAt(i,matrix);sphere.copy(o.geometry.boundingSphere).applyMatrix4(matrix)
   sphere.center.toArray(bounds,i*4);bounds[i*4+3]=sphere.radius+.025
  }
  tracked.push({o,original,count,bounds,matrix:o.instanceMatrix,color:o.instanceColor,ids:new Int32Array(count).fill(-1)})
 })
 let active=false,last=''
 function compact(camera,enabled){
  if(!enabled){
   if(active)for(const row of tracked){
    const o=row.o;o.count=row.count;o.instanceMatrix=row.matrix;o.instanceColor=row.color
   }
   active=false;last='';return
  }
  const id=camera.matrixWorld.elements.join()+camera.projectionMatrix.elements.join()
  if(id===last)return
  active=true;last=id
  frustum.setFromProjectionMatrix(matrix.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse))
  for(const row of tracked){
   const {o,count,bounds,ids}=row
   if(!o.visible||!frustum.intersectsSphere(o.boundingSphere))continue
   if(!row.temp){
    row.temp=row.matrix.clone().setUsage(T.DynamicDrawUsage)
    row.tint=row.color.clone().setUsage(T.DynamicDrawUsage)
   }
   let k=0,dirty=false
   for(let i=0;i<count;i++){
    sphere.center.fromArray(bounds,4*i);sphere.radius=bounds[4*i+3]
    if(!frustum.intersectsSphere(sphere))continue
    if(ids[k]!==i){
     ids[k]=i;dirty=true
     row.temp.copyAt(k,row.matrix,i);row.tint.copyAt(k,row.color,i)
    }
    k++
   }
   o.count=k;o.instanceMatrix=row.temp;o.instanceColor=row.tint
   if(dirty){row.temp.needsUpdate=true;row.tint.needsUpdate=true}
  }
 }
 function swap(mode){for(const {o,original} of tracked)o.material=variants.get(original)[mode]||original}
 function render(camera,mode){
  compact(camera,mode==='cull'||mode==='both')
  const pre=mode==='depth'||mode==='both'
  if(pre){
   const h=hidden.filter(o=>o.visible)
   for(const o of h)o.visible=false
   swap('depth')
   try{r.render(scene,camera)}finally{for(const o of h)o.visible=true;swap('normal')}
  }
  if(mode==='flat'||mode==='dark')swap(mode)
  const clear=r.autoClear
  try{if(pre)r.autoClear=false;r.render(scene,camera)}
  finally{r.autoClear=clear;if(mode==='flat'||mode==='dark')swap('normal')}
 }
 function dispose(){
  compact(null,false)
  for(const group of variants.values())for(const v of Object.values(group))v.dispose()
 }
 return {render,dispose}
}
export function median(values){
 const a=[...values].sort((a,b)=>a-b),k=Math.floor(a.length/2)
 return a.length%2?a[k]:(a[k-1]+a[k])/2
}
export function decide(rows){
 const names=Object.keys(rows[0].ms)
 const ms=Object.fromEntries(names.map(n=>[n,median(rows.map(row=>row.ms[n]))]))
 const options=['cull','depth','both'].filter(n=>rows.every(row=>row.errors[n]===0)&&ms[n]<ms.normal*.9&&rows.filter(row=>row.ms[n]<row.ms.normal).length>rows.length/2)
 const choice=options.sort((a,b)=>ms[a]-ms[b])[0]||'normal'
 const signal={geometry:Math.max(0,ms.flat-ms.post),materials:Math.max(0,ms.dark-ms.flat),lamps:Math.max(0,ms.normal-ms.dark),post:ms.post}
 const dominant=Object.keys(signal).sort((a,b)=>signal[b]-signal[a])[0]
 return {choice,ms,signal,dominant,rows}
}
// This isolated experiment synchronizes only when explicitly measuring.
// The moving view never reads back pixels or runs a diagnostic shader.
export async function profile(T,r,pipe,plan,scene,cam,world,progress,w=480,h=270,reps=3){
 const target=new T.WebGLRenderTarget(w,h,{colorSpace:T.SRGBColorSpace,depthBuffer:false})
 const image=new Uint8Array(w*h*4),ref=image.slice(),one=new Uint8Array(4)
 const rows=[],original=r.getRenderTarget(),eye=cam.position.clone(),rotation=cam.quaternion.clone(),aspect=cam.aspect
 const modes=['normal','flat','dark','cull','depth','both']
 const read=out=>r.readRenderTargetPixels(target,0,0,out===one?1:w,out===one?1:h,out)
 const gl=r.getContext(),tiny=new Float32Array(4)
 function barrier(raw){
  const format=gl.getParameter(gl.IMPLEMENTATION_COLOR_READ_FORMAT),type=gl.getParameter(gl.IMPLEMENTATION_COLOR_READ_TYPE)
  gl.readPixels(0,0,1,1,format,type,type===gl.FLOAT?tiny:type===gl.HALF_FLOAT?new Uint16Array(4):one)
 }
 try{
  cam.aspect=w/h;cam.updateProjectionMatrix();pipe.resize(w,h)
  for(let i=-1;i<reps;i++){
   const row={ms:{},errors:{},draws:{},triangles:{},submit:{}},photos={}
   cam.position.copy(eye);cam.position.z-=Math.max(i,0)*.2;cam.updateMatrixWorld()
   world.update(1.25,0,cam,1)
   const order=i%2===1?[...modes].reverse():modes
   for(const name of order){
    await progress(i,name)
    pipe.resize(w,h)
    const start=performance.now()
    const data=pipe.draw(scene,cam,true,1,plan,name,target)
    const submitted=performance.now()
    read(one)
    const end=performance.now()
    if(gl.isContextLost()||gl.getError()!==gl.NO_ERROR)throw Error('WebGL probe unavailable')
    row.ms[name]=end-start;row.submit[name]=submitted-start
    row.draws[name]=data.calls;row.triangles[name]=data.tri
    if(i>=0&&!['dark','flat'].includes(name)){read(image);photos[name]=image.slice()}
   }
   // Separate synchronized pass for post cost. Never subtract asynchronous GPU time.
   pipe.resize(w,h)
   let split
   pipe.draw(scene,cam,true,1,plan,'normal',target,raw=>{barrier(raw);split=performance.now()})
   read(one);row.ms.post=performance.now()-split
   if(gl.getError()!==gl.NO_ERROR)throw Error('Readback format unsupported')
   if(i>=0){
    ref.set(photos.normal)
    if(!ref.some((v,j)=>j%4!==3&&v>0))throw Error('Empty reference')
    for(const n of ['cull','depth','both']){
     let changed=0
     for(let j=0;j<ref.length;j+=4)if(ref[j]!==photos[n][j]||ref[j+1]!==photos[n][j+1]||ref[j+2]!==photos[n][j+2])changed++
     row.errors[n]=changed
    }
    rows.push(row)
   }
  }
  return {w,h,...decide(rows)}
 }finally{
  r.setRenderTarget(original);target.dispose();pipe.dispose()
  cam.position.copy(eye);cam.quaternion.copy(rotation);cam.aspect=aspect;cam.updateProjectionMatrix();cam.updateMatrixWorld()
 }
}
