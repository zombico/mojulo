// One continuous 12 s Rhino engagement with a 60 Hz pilot. Exhaust the
// generator on the first pass. Give it time to recover before dodging again.
if(capture){
 window.special=function(t,overlay){
  if(!run||run.phase>=4&&run.time-run.born>t+1e-6){
   run=mission.newRun();mode='play'
  }
  for(let i=0;i<7200&&mode==='play';i++){
   const s=run,a=s.phase,u=s.age
   if(a>=4&&(a===4?u:s.time-s.born)>=t)break
   let x=0,z=-1,fire=false,boost=false
   if(a===0&&s.p.z<174||a===3&&s.p.z< -94)z=0
   if(a===2){fire=true;z=0;x=sin(u*1.2)*.9}
   if(a===4){
    fire=s.cycle>=2.25&&s.cycle<5.58
    if(u<4.1){
     boost=u>.38
     x=u<2.26?-1:1
     z=u<1.95?-.17:0
    }else{
     x=u<6.38?-.67:u<8.45?.76:u<10.18?-1:.92
     z=u<6.38?-.25:0
     boost=u>9.12&&u<10.18
    }
   }
   update(1/60,{x,z,fire,boost})
  }
  if(mode!=='play'||run.phase<4)throw Error('Missed the Rhino encounter')
  inCab=t>=2.46&&t<7.4
  live()
  const out=document.createElement('canvas');out.width=W;out.height=H
  const c=out.getContext('2d')
  c.drawImage(canvas,0,0);c.drawImage(hud,0,0)
  if(overlay)overlay(c)
  return out.toDataURL('image/jpeg',.965).split(',')[1]
 }
}
