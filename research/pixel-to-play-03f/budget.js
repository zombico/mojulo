async()=>{
 const T=await import('three'),{pipeline}=await import('gpu'),{adaptiveGas}=await import('adaptive')
 const {scene,renderer:r,actor,world,cam,memory}=study,pipe=pipeline(T,r,adaptiveGas)
 const w=480,h=270,gl=r.getContext(),pixel=new Uint8Array(4)
 r.setSize(w,h,false);cam.aspect=w/h;cam.updateProjectionMatrix();cam.updateMatrixWorld();pipe.resize(w,h)
 memory.set(true)
 const rows=[]
 for(let j=-1;j<6;j++){
  await new Promise(resolve=>setTimeout(resolve,30))
  const time=1.5+j*.15
  world.update(time,.15,cam,1)
  for(const present of (j%2?[true,false]:[false,true])){
   actor.state.present=present;actor.pose(4.72+j*.15,time)
   const start=performance.now(),result=pipe.draw(scene,cam,true,1)
   gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,pixel)
   if(gl.getError())throw Error('Readback failed')
   if(j>=0)rows.push({j,present,calls:result.calls,tri:result.tri,pages:result.cost,ms:Math.round(performance.now()-start)})
  }
 }
 return rows
}
