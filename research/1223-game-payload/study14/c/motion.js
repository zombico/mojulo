// The lock tender. Hold the pedal to put the teeth down.
function move(s,x,y,b,currentX){
 const dt=1/60, tau=2*Math.PI
 const speed=Math.hypot(s.vx,s.vy)
 if(currentX) s.vx+=(currentX-s.vx)*2.8/60

 const clamp=(v,n=1)=>Math.min(n,Math.max(-n,v))
 const effort=Math.hypot(x,y)
 // The sole unfolds under weight and comes off quickly on release.
 let tooth=s.tooth??0
 tooth+=clamp((b?1:0)-tooth,b?.105:.16)
 s.tooth=tooth

 // Shorter steps when edging. Finish the swing even after a stop.
 const pace=speed/(.39+.127*speed-.136*tooth)
 let p=s.phase*2
 const active=Math.min(1,5*speed+3*effort)
 let next=p+Math.max(pace,2)*dt
 if(!active || speed<.06 && effort<.02){
   next=Math.min(next,Math.ceil(p))
 }
 s.phase=(next%2)*.5
 s.support=Math.floor(s.phase*2)
 const u=s.phase*2-s.support, side=s.support?1:-1
 // Yield just after heel strike. Push longest through midstance.
 const bend=.5-.5*Math.cos(tau*(u+.21))
 const pressure=Math.sin(Math.PI*u)**2
 let bite=(.7+.60*pressure)
 const top=4.02-1.64*tooth
 let dx=x*top-s.vx, dy=y*top-s.vy
 const gap=Math.hypot(dx,dy)
 // A hard change of mind sinks the hips, even on the flat soles.
 const demand=Math.min(1,gap/2.8)
 const target=.04+.37*tooth+.25*demand+active*(.065+.255*bend)
 s.load+=.34*(target-s.load)

 // Push diagonally away from the stance foot. Both soles take
 // lateral shear, with the teeth engaged even during handover.
 let gain=5.4*bite+tooth*10.8
 let push=Math.min(gain, (10.4*bite+6*tooth)/Math.max(.001,gap))
 const roll=-Math.sin(tau*u)*(2.35+tooth)*Math.min(1,speed)*effort
 const shift=-side*pressure*effort*(1.96+tooth)
 s.vx+=dt*(dx*push+roll*x+shift*Math.cos(s.a))
 s.vy+=dt*(dy*push+roll*y-shift*Math.sin(s.a))
 const v=Math.hypot(s.vx,s.vy)
 if(v>7){s.vx*=7/v;s.vy*=7/v}

 // Turn toward the next push. Knees open with the incoming foot.
 if(effort>.06){
   const aim=Math.atan2(x,y)+.066*Math.sin(tau*s.phase)
   const d=aim-s.a
   s.a+=clamp(.24*Math.atan2(Math.sin(d),Math.cos(d)),.155)
 }
}
