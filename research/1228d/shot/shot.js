function expose(t){
 const u=((t-3.5)*14-3)/9
 const p=site(16,106,.12)
 beginScene(12+t)
 rose.visible=false
 viewLimit=36
 lens(relative(p,-7.2+1.4*u,3.2+.25*u,17.1-.4*u),relative(p,-.55,9.85,1.5),33,0)
 braceRhino(p,PI,t,2.25,4.04,5.58)
 for(const fn of passes)fn(t,p,t-4.04)
 present(31)
 return {t,triangles:renderer.info.render.triangles,calls:renderer.info.render.calls,spent:report.spent,muzzle:rhino.muzzle('backR').toArray()}
}
try {
 const job=await (await fetch('/job')).json()
 for(const [i,t] of job){
  const row=expose(t)
  const img=canvas.toDataURL('image/jpeg',.96).split(',')[1]
  await fetch(location.pathname,{method:'POST',body:JSON.stringify({i,row,img})})
  if(i%8===0)window.gc?.()
 }
 await fetch(location.pathname,{method:'POST',body:'{"done":true}'})
}catch(e){await fetch(location.pathname,{method:'POST',body:JSON.stringify({error:String(e),stack:e.stack})})}
