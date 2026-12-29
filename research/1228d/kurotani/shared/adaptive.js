export function adaptiveGas(work,change,cold,previous,area,camera){
  if(!work?.reuse||work.n<64)return Infinity
  if(cold||!previous&&change.reason==='camera')return 512
  // Recheck demand after travelling a full chart period or turning at least
  // half a field of view since the last measurement. Small moves accumulate.
  if(change.reason==='camera'&&camera&&previous?.camera){
    const origin=previous.camera
    const offset=(a,b)=>a.map((x,i)=>x-b[i])
    const a=offset(origin.lookAt,origin.cameraPosition)
    const b=offset(camera.lookAt,camera.cameraPosition)
    const dot=a.reduce((sum,x,i)=>sum+x*b[i],0)
    if(Math.hypot(...offset(origin.cameraPosition,camera.cameraPosition))>=2||
      dot<=Math.hypot(...a)*Math.hypot(...b)*Math.cos(camera.horizontalFov*Math.PI/360))return 512
  }
  return change.reason==='camera'&&previous?.cacheAware&&
    previous.missSamples>previous.hitSamples&&previous.deferredSamples>area/4?512:Infinity
}