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
 text('03D    /    THE MOVING WITNESS                                    STEADY RAIN    ·    FIXED CAMERA',214,36)
 for(let i=0;i<2;i++){
  if(i)await study.load(1)
  const {scene,world,cam,renderer:r,memory}=study
  const pipe=pipeline(T,r,adaptiveGas)
  r.setSize(w,h,false);cam.aspect=w/h;cam.updateProjectionMatrix();cam.updateMatrixWorld();pipe.resize(w,h)
  const y=92+i*(h+42)
  for(let j=0;j<3;j++){
   world.update(j===0?1:1.05,.05,cam,1);memory.show=j===2
   pipe.draw(scene,cam,true,1,null,'normal',null,null,j?memory:null)
   if(j===0)ctx.drawImage(r.domElement,20,y)
   if(j===2){
    ctx.drawImage(r.domElement,w+40,y)
    text((i?'SLATE':'CEDAR')+'     /     FULL REDRAW',20,y-12)
    text('SATI     /     '+(100*memory.counts()[2]/(w*h)).toFixed(1)+'% REUSED',w+40,y-12)
   }
  }
  pipe.dispose()
 }
 const y=canvas.height-16
 for(const [x,label,color] of [[20,'Reused','#65efad'],[208,'Fresh','#ffbb68'],[390,'Dynamic','#9cafd0'],[590,'Checked','#5fdafb'],[795,'Corrected','#ff719a']]){
  ctx.fillStyle=color;ctx.fillRect(x,y-13,13,13);text(label,x+23,y)
 }
 text('640 × 360    /    WEBGL 2',1050,y)
 return canvas.toDataURL()
}
