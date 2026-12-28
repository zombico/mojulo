async()=>{
 const T=await import("three"),{pipeline}=await import("gpu"),{adaptiveGas}=await import("adaptive")
 const w=640,h=360,canvas=document.createElement('canvas')
 canvas.width=w*2+60;canvas.height=h*2+178
 const ctx=canvas.getContext('2d')
 function text(str,x,y,size=15,color='#d3e3ec',font='monospace'){
  ctx.font=size+'px '+font;ctx.fillStyle=color;ctx.fillText(str,x,y)
 }
 ctx.fillStyle='#0b121b';ctx.fillRect(0,0,canvas.width,canvas.height)
 text('Kurotani',20,40,32,'#f7e3cb','Georgia')
 text('03E    /    THE COST OF KNOWING                              STEADY RAIN    ·    AFTER A TURN',214,36)
 for(let i=0;i<2;i++){
  if(i)await study.load(1)
  const {scene,world,cam,renderer:r,memory}=study
  const pipe=pipeline(T,r,adaptiveGas)
  r.setSize(w,h,false);cam.aspect=w/h;cam.updateProjectionMatrix();cam.rotation.y+=.035;cam.updateMatrixWorld();pipe.resize(w,h)
  const y=92+i*(h+42)
  for(const j of [0,2]){
   world.update(1.1,.05,cam,1);memory.set(true,j===2)
   pipe.draw(scene,cam,true,1,null,'normal')
   if(j===0)ctx.drawImage(r.domElement,20,y)
   if(j===2){
    ctx.drawImage(r.domElement,w+40,y)
    text((i?'SLATE':'CEDAR')+'     /     LIVE LIGHTING',20,y-12)
    text('LIGHT GRID     /     '+(100*memory.count(cam,w,h)[2]/(w*h)).toFixed(1)+'% OF FRAME',w+40,y-12)
   }
  }
  pipe.dispose()
 }
 const y=canvas.height-16
 for(const [x,label,color] of [[20,'Grid lighting','#65efad'],[292,'Direct calculation','#ffbb68'],[608,'Other surfaces','#9cafd0']]){
  ctx.fillStyle=color;ctx.fillRect(x,y-13,13,13);text(label,x+23,y)
 }
 text('640 × 360    /    WEBGL 2',1050,y)
 return canvas.toDataURL()
}
