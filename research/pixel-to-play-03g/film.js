async ([w,h])=>{
 const T=await import('three'),{pipeline}=await import('gpu'),{adaptiveGas}=await import('adaptive')
 const {scene,renderer:r,world,cam,watch,advance,demo,memory,street}=study
 const pipe=pipeline(T,r,adaptiveGas)
 demo();r.setSize(w,h,false);cam.aspect=w/h;cam.updateProjectionMatrix();cam.updateMatrixWorld();pipe.resize(w,h)
 let then=0
 window.snap=(t,still=true)=>{
  while(then+1e-7<t){
   const dt=Math.min(1/60,t-then)
   advance(dt);then+=dt
  }
  world.update(t+1.05,.016,cam,1);memory.set(true)
  pipe.draw(scene,cam,true,1)
  const data=r.domElement.toDataURL(still?'image/png':'image/jpeg',.96)
  return {data,mode:watch.mode,lit:street.lamps[0].lit,builds:memory.bakes,events:watch.events}
 }
}
