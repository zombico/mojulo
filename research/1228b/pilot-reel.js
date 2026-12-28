// Replay actual pilot inputs in the unmodified mission. The same 60 Hz step
// continues across a seat change. Only the three chapter cuts skip travel.
if(capture){
 window.special=function(t){
  const phase=t<5.5?0:t<10?2:4
  const sec=phase===0?t+.32:phase===2?t-5.5+.18:t-10+.24
  if(!run||run.phase>phase||run.phase===phase&&run.age>sec){
   run=mission.newRun();mode='play'
  }
  for(let i=0;i<7200&&mode==='play';i++){
   const s=run,a=s.phase
   if(a===phase&&s.age>=sec)break
   let x=0,z=-1,fire=false,boost=false
   if(a===0&&s.p.z<174||a===3&&s.p.z< -94)z=0
   if(a===2){fire=true;z=0;x=sin(s.age*1.2)*.9}
   if(a===4){
    z=0
    fire=s.cycle>=2.25&&s.cycle<5.58
    x=s.age<2.05?-.54:.28
    if(s.cycle>3.21&&s.cycle<3.94){boost=true;x=1}
   }
   update(1/60,{x,z,fire,boost})
  }
  if(mode!=='play'||run.phase!==phase)throw Error('Pilot missed the shot')
  inCab=t>=2.83&&t<5.5||t>=7.32&&t<10||t>=11.63
  live()
  const out=document.createElement('canvas');out.width=W;out.height=H
  const c=out.getContext('2d')
  c.drawImage(canvas,0,0);c.drawImage(hud,0,0)
  return out.toDataURL('image/jpeg',.965).split(',')[1]
 }
}
