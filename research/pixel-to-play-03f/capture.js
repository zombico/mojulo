async ([village,w,h])=>{
 const T=await import('three'),{pipeline}=await import('gpu'),{adaptiveGas}=await import('adaptive')
 const {actor,scene,world,cam,renderer:r,memory}=study,pipe=pipeline(T,r,adaptiveGas)
 const gl=r.getContext(),c=r.domElement
 r.setSize(w,h,false);cam.aspect=w/h;cam.updateProjectionMatrix();pipe.resize(w,h)
 const card=document.createElement('canvas');card.width=2*w+36;card.height=h+80
 const ctx=card.getContext('2d')
 function label(t,x,y,color='#eac895',size=14,font='monospace'){
  ctx.fillStyle=color;ctx.font=size+'px '+font;ctx.fillText(t,x,y)
 }
 function draw(d,t,mode,camX=-.01){
  cam.position.set(camX,1.18,-.59);cam.lookAt(-.12,.93,-3.8);cam.updateMatrixWorld()
  Object.assign(actor.state,{lit:mode!=='dark',shadow:mode!=='unblocked',present:mode!=='empty',map:mode==='map'})
  const pose=actor.pose(d,t)
  world.update(t,1/24,cam,1);memory.set(true)
  pipe.draw(scene,cam,true,1,null,'normal')
  return pose
 }
 window.frame=(j,still=false)=>{
  const t=j/24,d=3.15+t*1.06
  ctx.fillStyle='#0b131c';ctx.fillRect(0,0,card.width,card.height)
  label('Kurotani',12,27,'#f6e4ca',23,'Georgia')
  label('03F   /   THE MOVING SHADOW     ·     '+village.toUpperCase(),146,26,'#c6d5df',13)
  for(let i=0;i<2;i++){
   draw(d,t+1.15,i?'map':'lit')
   const x=12+i*(w+12)
   ctx.drawImage(c,x,41)
   label(i?'LANTERN REACH    /    BODY SHADOW    /    WET GLINT':'LIVE 3D    /    NIGHT WATCH',x,h+65,i?'#a8c9dd':'#ebc78f',12)
  }
  return card.toDataURL(still?'image/png':'image/jpeg',.95)
 }
 window.measure=()=>{
  let collisions=0
  for(let i=0;i<720;i++){
   const [x,z]=actor.route(i*actor.total/720)
   if(world.blocked(x,z))collisions++
  }
  const data={},poses={},times={}
  draw(4.72,2,'lit')
  for(const [key,mode,d] of [['before','empty'],['on','lit'],['clear','unblocked'],['off','dark'],['walk','lit',5.57],['restore','lit'],['after','empty']]){
   const start=performance.now()
   poses[key]=draw(d??4.72,2,mode)
   const bytes=data[key]=new Uint8Array(w*h*4)
   gl.readPixels(0,0,w,h,gl.RGBA,gl.UNSIGNED_BYTE,bytes)
   times[key]=Math.round(performance.now()-start)
   if(gl.getError())throw Error('WebGL error')
  }
  function delta(a,b){
   let changed=0,over4=0,max=0,brighter=0
   for(let j=0;j<w*h*4;j+=4){
    const k=data[a],l=data[b],e=Math.max(Math.abs(k[j]-l[j]),Math.abs(k[j+1]-l[j+1]),Math.abs(k[j+2]-l[j+2]))
    if(e>0)changed++
    if(e>4){over4++;if(k[j]>l[j])brighter++}
    max=Math.max(max,e)
   }
   return {changed,over4,max,brighter}
  }
  return {village,w,h,collisions,builds:memory.bakes,poses,times,light:delta('on','off'),occlusionAndContact:delta('clear','on'),walk:delta('walk','on'),restore:delta('restore','on'),removed:delta('after','before')}
 }
 return true
}
