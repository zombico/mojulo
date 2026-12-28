const gcx=renderer.getContext(),readout=new Uint8Array(4)
try {
 const job=await (await fetch('/job')).json()
 for(const [i,t,v,eye,look,n,bench] of job){
  logPass.length=0
  const start=performance.now()
  const row=expose(t,eye,look)
  gcx.readPixels(0,0,1,1,gcx.RGBA,gcx.UNSIGNED_BYTE,readout)
  const elapsed=performance.now()-start
  if(gcx.getError())throw Error('GL error')
  Object.assign(row,{v,n,look,eye,elapsed,passes:logPass.slice(),receipt,samples})
  const img=bench?'':canvas.toDataURL('image/jpeg',.96).split(',')[1]
  await fetch(location.pathname,{method:'POST',body:JSON.stringify({i,row,img})})
  if(i%8===0)window.gc?.()
 }
 await fetch(location.pathname,{method:'POST',body:'{"done":true}'})
}catch(e){await fetch(location.pathname,{method:'POST',body:JSON.stringify({error:String(e),stack:e.stack})})}
