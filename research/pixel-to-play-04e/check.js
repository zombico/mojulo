async()=>{
 const T=await import('three'),g=study.game
 const {cam,figures,origin,mount,r}=g
 const v=new T.Vector3()
 function audit(i){
  const {root,joints,update}=figures[i]
  function inspect(pose){
   update(2,pose,0);mount.updateMatrixWorld(true)
   const b=new T.Box3().setFromObject(root,true)
   const local=Object.fromEntries(Object.entries(joints).map(([key,j])=>[key,j.matrix.toArray()]))
   return {local,bounds:[b.min.sub(origin).toArray(),b.max.sub(origin).toArray()]}
  }
  const a=inspect(0),b=inspect(1),c=inspect(0)
  function changed(ref){return Object.keys(a.local).filter(k=>a.local[k].some((v,j)=>Math.abs(v-ref.local[k][j])>1e-6))}
  let tris=0,draws=0,invalid=0
  root.traverse(o=>{
   if(!o.isMesh)return
   const geom=o.geometry
   tris+=(geom.index||geom.attributes.position).count/3;draws++
   for(const attr of Object.values(geom.attributes))if(!attr.array.every(Number.isFinite))invalid++
  })
  return {tris,draws,invalid,joints:Object.keys(joints),articulated:changed(b),drift:changed(c),neutral:a.bounds,ready:b.bounds}
 }
 window.audit=()=>[0,1,2,3].map(audit)
 window.snap=(i,key,j)=>{
  const movie=key==='movie',w=movie?448:896,h=movie?336:504
  if(r.domElement.width!==w||r.domElement.height!==h)g.resize(w,h)
  const u=j/89
  const pose=movie?(.5-.5*Math.cos(2*Math.PI*u)):key==='stance'?1:0
  const turn=movie?Math.PI*2*(u-Math.sin(Math.PI*2*u)/Math.PI/2):({back:Math.PI,side:1.46}[key]||0)
  if(key==='gaze'||key==='blink'){g.frame(0,-.033,.69,1.653);cam.fov=23;cam.updateProjectionMatrix()}else if(key==='cloth')g.frame(0,.018,.575,1.485);else if(key==='eyes'||key==='angle')g.frame(0,-.045,.72,1.645);else if(key==='portrait')g.frame(0,.022,1.31,1.47);else if(key==='hand')g.frame(0,.095,1.13,1.015);else g.frame()
  if(!movie)g.resize(w,h);const m=g.draw(i,movie?2+u*5:key==='blink'?4.27:2,pose,key==='angle'?.48:turn)
  const data=r.domElement.toDataURL(movie?'image/jpeg':'image/png',.97)
  const err=r.getContext().getError()
  if(err)throw Error('WebGL '+err)
  return {data,m}
 }
}
