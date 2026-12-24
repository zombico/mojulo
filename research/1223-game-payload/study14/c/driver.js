// Demonstration pilot. Jog the landings, dig in before each channel.
function demo(s,course){
 const i=course.findIndex(r=>r[1]<=s.y && s.y<r[2])
 const r=course[i], next=course[i+1]
 let tx=r[0], vy=2.34, teeth=true
 if(!next){
   tx=0
   vy=Math.min(2.32,3.2*(25-s.y))
 }else if(!r[4]){
   tx=next[0]
   const left=r[2]-s.y
   teeth=left<.87
   vy=Math.min(teeth?2.35:3.88,2.85*left/Math.max(.1,Math.abs(tx-s.x)))
 }
 const top=teeth?2.38:4.02
 let vx=3.4*(tx-s.x)-.16*s.vx-.128*r[4]
 if(!next) vy*=Math.min(1,1.1/Math.max(.1,Math.abs(tx-s.x)))
 vx=Math.max(-.94*top,Math.min(.94*top,vx))
 vy=Math.min(vy,Math.sqrt(top*top-vx*vx))
 const scale=Math.max(top,Math.hypot(vx,vy))
 return [vx/scale,vy/scale,teeth]
}
