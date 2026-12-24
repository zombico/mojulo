// Split Cane
function act(s,x,y,b,c){
 const k=s.k||(s.k={label:'Watch',spring:0,beat:0,move:'free'})
 const clamp=(n,r)=>Math.min(r,Math.max(-r,n))
 const dx=s.foe.x-s.x,dy=s.foe.y-s.y
 const aim=Math.atan2(dx,dy),fx=Math.sin(aim),fy=Math.cos(aim)
 const mag=Math.hypot(x,y),side=x*fy-y*fx
 const press=b&&!k.b
 k.b=b
 let speed=4.45,tx=x*speed,ty=y*speed,force=.59,bend=.19,twist=.12
 s.cover=s.strike=0

 // Yield the high guard either into a travelling step or into a driving palm.
 if(k.move==='free'){
   if(press){
     k.move=k.spring>=8?'drive':'tap'
     k.beat=0
     k.dx=fx;k.dy=fy
     k.hand=s.support?1:-1
     k.spring=0
   }else if(c){
     k.spring=Math.min(8,k.spring+1)
     k.label=k.spring===8?'Bent cane':'Cross arms'
     tx=x*1.35;ty=y*1.35;force=.77
     bend=.46+.053*k.spring;twist=-.18
     s.cover=1
   }else{
     if(k.spring>=8&&mag>.25){
       k.move='bound';k.beat=0
       k.dx=x/mag;k.dy=y/mag
       k.power=3+3.35*mag
       k.hand=side>0?1:-1
     }
     k.spring=0
     k.label=mag<.09?'Watch':Math.abs(side)>.5?'Wheel':x*fx+y*fy>0?'Close':'Withdraw'
     bend+=.19*mag
   }
 }

 if(k.move!=='free'){
   let t=k.beat++
   let step=k.move==='bound',heavy=k.move==='drive'
   let wind=heavy?14:7,release=wind+(heavy?5:4)
   if(step){
     tx=k.dx*k.power;ty=k.dy*k.power
     force=.775;bend=.62-.047*t;twist=-k.hand*.28
     k.label='Split step'
     if(t>=9) k.move='free'
   }else if(t<release){
     const coil=heavy?2:3
     const pace=t<coil?0:heavy?6.25:3.3
     tx=k.dx*pace;ty=k.dy*pace;force=.78
     const unfold=Math.max(0,Math.min(1,(t-coil)/(wind-coil)))
     bend=(heavy?.90:.65)*(1-unfold)+.09
     twist=k.hand*(.33-.68*unfold)
     k.label=t<wind?(heavy?'Drive':'Chamber'):(heavy?'Long palm':'Tap')
     if(t>=wind)s.strike=heavy?1.8:1.57
   }else{
     const u=t-release
     tx*=.52;ty*=.52;force=.74
     bend=.25+.36*Math.sin(Math.PI*(u+1)/(heavy?15:10))
     twist=-k.hand*.32*Math.max(0,1-u/8)
     k.label='Gather'
     if(u>=(heavy?13:8))k.move='free'
   }
 }
 // Brake as the forward foot runs out of room.
 const inward=tx*fx+ty*fy
 const excess=Math.max(0,inward-Math.max(0,(Math.hypot(dx,dy)-.94)*10))
 tx-=fx*excess;ty-=fy*excess
 let ax=tx-s.vx,ay=ty-s.vy
 let scale=Math.min(1,force/(Math.hypot(ax,ay)||1))
 s.vx+=scale*ax;s.vy+=scale*ay
 s.load+=clamp(bend-s.load,.127)
 let yaw=aim+twist-s.a
 s.a+=clamp(.47*Math.atan2(Math.sin(yaw),Math.cos(yaw)),.31)

 // A half cycle spends one planted foot. Shorten the last step to settle.
 const v=Math.hypot(s.vx,s.vy)
 let stepRate=Math.min(.061,v/(120*(.26+.046*v)))
 if(v<.05&&s.phase%.5>.001)stepRate=Math.min(.061,.5-s.phase%.5)
 s.phase=(s.phase+stepRate)%1
 s.support=s.phase>=.5?1:0
}
