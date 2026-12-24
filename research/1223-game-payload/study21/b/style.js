// Hawser. B puts tension on a line. C lets it go.
function act(s,x,y,b,c){
 const k=s.k||(s.k={pull:0,hold:0,time:0,prev:false,label:'Free'}),
       dx=s.foe.x-s.x,dy=s.foe.y-s.y,aim=Math.atan2(dx,dy),
       size=Math.hypot(x,y),moving=size>.17,steer=Math.atan2(x,y),
       speed=Math.hypot(s.vx,s.vy),clamp=(v,m)=>Math.max(-m,Math.min(m,v))
 let travelX=(s.x-(k.x??s.x))*60,travelY=(s.y-(k.y??s.y))*60
 k.x=s.x;k.y=s.y
 let vx=0,vy=0,acc=.71,low=.18,yaw=aim
 s.cover=s.strike=0
 if(c&&!k.prev&&!k.time){
   k.long=k.pull>=.54
   k.angle=moving?steer:k.long?k.line+Math.PI:aim
   k.time=1
   k.pull=k.hold=k.set=0
 }
 k.prev=!!c
 if(k.time){
   // One bearing for the entire drive, including its follow-through.
   let wind=k.long?13:6,t=k.time-1,side=k.long?-1:1
   let power=k.long?6.25:2.95
   if(t<wind+5){
     yaw=k.angle
     if(t<wind){
       let f=t/wind
       k.label=k.long?'Haul':'Coil'
       yaw-=side*.33*Math.sin(Math.PI*f)
       low=.32+.61*Math.sin(Math.PI*(f+.16)/1.25)
       if(t<2)power=0
     }else{
       k.label=k.long?'Harpoon':'Hook'
       yaw+=side*.10
       low=.09
       s.strike=(k.long?1.83:1.49)-.045*Math.abs(t-wind-2)
     }
     vx=power*Math.sin(k.angle)
     vy=power*Math.cos(k.angle)
     acc=.79
   }else{
     k.label='Moor'
     low=.23+.38*Math.min(1,speed/4)
     acc=.79
   }
   if(++k.time>wind+5+10)k.time=0
 }else{
   if(b&&moving){
     k.set=0
     vx=x*5.65;vy=y*5.65
     // Opposing the old heading spends the coil before winding a new one.
     let projection=clamp(travelX*Math.sin(steer)+travelY*Math.cos(steer),speed)
     let align=Math.cos(steer-(k.line??steer))
     k.pull=Math.min(1,Math.max(0,k.pull*align+projection/54))
     k.line=steer
     k.hold=20
     yaw+=.42*Math.sin(steer-aim)
     low=.34+.4*k.pull
     k.label=k.pull>=.54?'Taut':'Draw'
   }else{
     if(k.hold>0)k.hold--
     else k.pull=Math.max(0,k.pull-.06)
     if(b){
       k.set=(k.set||0)+1
       s.cover=+(k.set>=5&&speed<.8)
       k.label=s.cover?'Shield':'Set'
       low=.84
       yaw-=.36
     }else{
       k.set=0
       if(moving){vx=x*3.95;vy=y*3.95}
       k.label=k.pull>=.54?'Taut':moving?'Pace':'Free'
       low+=.64*k.pull
       if(moving)acc=.55
     }
   }
 }
 let gain=Math.min(1,acc/(Math.hypot(vx-s.vx,vy-s.vy)||1))
 s.vx+=(vx-s.vx)*gain
 s.vy+=(vy-s.vy)*gain
 let turn=yaw-s.a
 s.a+=clamp(Math.atan2(Math.sin(turn),Math.cos(turn)),.235)
 let v=Math.hypot(s.vx,s.vy)
 // Faster steps lengthen. At rest complete the last weight transfer.
 let p=s.phase*2
 if(v>.02)p+=v/(60*(.34+.095*v))
 else p=Math.min(Math.ceil(p),p+.105)
 s.phase=(p%2)/2
 s.support=+(s.phase>=.5)
 low+=.08*Math.cos(4*Math.PI*s.phase)*Math.min(v/2,1)
 s.load+=clamp(Math.min(1,low)-s.load,.15)
}
