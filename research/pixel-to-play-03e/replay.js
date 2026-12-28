async village=>{
 const T=await import("three"),{pipeline}=await import("gpu"),{adaptiveGas}=await import("adaptive")
 const {scene,world,cam,renderer:r,memory}=study,w=480,h=270,gl=r.getContext(),rows=[]
 const pipes=[0,1].map(()=>pipeline(T,r,adaptiveGas))
 r.setSize(w,h,false);cam.aspect=w/h;cam.updateProjectionMatrix()
 for(const pipe of pipes)pipe.resize(w,h)
 const flash=village==='slate'?9:8.3
 let restored;const cases=[['arrival',1],['rain',1.05],['turn',1.1,.035],['step',1.15,0,.05],['strike',flash],['fade',flash+.3],['clear',flash+.9],['recover',flash+1],['dim',flash+1],['restore',flash+1],['cut',flash+1.1,.7],['rest',flash+1.15]]
 for(const [name,time,angle=0,shift=0] of cases){
  cam.rotation.y+=angle;cam.position.x+=shift;cam.updateMatrixWorld();world.update(time,.05,cam,1)
  const buffers=[],ms=[]
  for(const i of rows.length%2?[1,0]:[0,1]){
   const data=buffers[i]=new Uint8Array(w*h*4),start=performance.now()
   memory.set(!!i,false,name==='dim'?.12:1);pipes[i].draw(scene,cam,true,1,null,'normal')
   gl.readPixels(0,0,w,h,gl.RGBA,gl.UNSIGNED_BYTE,data)
   ms[i]=Math.round(performance.now()-start)
  }
  const [a,b]=buffers
  let changed=0,over4=0,max=0,sum=0
  for(let j=0;j<a.length;j+=4){
   const e=Math.max(...[0,1,2].map(k=>Math.abs(a[j+k]-b[j+k])))
   changed+=+(e>0);over4+=+(e>4);sum+=e;max=Math.max(max,e)
  }
  memory.set(true);const counts=memory.count(cam,w,h)
  if(gl.getError()||counts.reduce((a,b)=>a+b)!==w*h)throw Error('invalid framebuffer')
  if(name==='recover')restored=b;const powerDelta=['dim','restore'].includes(name)?b.reduce((sum,v,i)=>sum+(v!==restored[i]),0):null;rows.push({name,powerDelta,bakes:memory.bakes,bakeMs:memory.bakeMs,counts,changed,over4,max,mean:+(sum/(w*h)).toFixed(4),ms})
 }
 return rows
}
