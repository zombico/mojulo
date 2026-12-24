// Shorebird
function act(s,x,y,b,c){
 const k=s.k||(s.k={move:'free',t:0}),
   press=b&&!k.b, cut=c&&!k.c,
   clamp=(n,h)=>Math.max(-h,Math.min(h,n)),
   m=Math.hypot(x,y), aim=Math.atan2(s.foe.x-s.x,s.foe.y-s.y)
 k.b=b;k.c=c
 function enter(move){k.move=move;k.t=0}
 if(k.move==='dart'&&k.t>=k.wind+4+10)enter('free')
 if(k.move==='skip'&&k.t>=27)enter('free')
 if(k.move==='fold'&&!b&&!cut)enter('free')
 if(cut&&(k.move!=='dart'&&(k.move!=='skip'||k.t>=12))){
   k.long=k.move==='skip'
   k.wind=k.long?14:k.move==='fold'?10:7
   // Set the line once. A sideways push cuts across that line.
   const a=aim+.63*(x*Math.cos(aim)-y*Math.sin(aim))
   k.dx=Math.sin(a);k.dy=Math.cos(a)
   enter('dart')
 }else if(press&&k.move==='free'){
   if(m<.26)enter('fold')
   else {enter('skip');k.dx=x/m;k.dy=y/m}
 }
 const t=k.t++, mode=k.move
 let u=4.2*x,v=4.2*y,load=.16,label=m>.1?'Wade':'Watch',turn=.19
 s.cover=0;s.strike=0
 function push(speed){u=k.dx*speed;v=k.dy*speed}
 if(mode==='fold'){
   u*=.24;v*=.24
   load=.83;label=t<3?'Fold':'Shelter'
   if(t>=3)s.cover=1
 }
 if(mode==='skip'){
   push(t<12?6.32:0)
   load=t<4?.88:t<12?.1:t<21?.96:.55
   label=t<4?'Dip':t<12?'Skim':'Spring'
 }
 if(mode==='dart'){
   const i=t-k.wind
   if(i<4){
     push(k.long?6.32:k.wind===10?4.65:3.25)
     load=i< -4?.86:.06
     label=i<0?(k.long?'Return':'Drive'):'Bill'
     if(i>=0)s.strike=[1.55,1.77,1.75,1.5][i]
   }else {
     push(0);load=i<10?.72:.31;label='Settle'
   }
 }
 const ax=u-s.vx,ay=v-s.vy,gain=Math.min(1,.792/(Math.hypot(ax,ay)||1))
 s.vx+=ax*gain;s.vy+=ay*gain
 s.a+=clamp(Math.atan2(Math.sin(aim-s.a),Math.cos(aim-s.a)),turn)
 s.load+=clamp(load-s.load,.17)
 const speed=Math.hypot(s.vx,s.vy)
 if(speed>.05){
   s.phase=(s.phase+speed/(120*(.24+.071*speed)))%1
   k.gather=3
 }else if(k.gather>0){
   const edge=s.phase<.5?.5:1
   s.phase=(s.phase+(edge-s.phase)/k.gather--)%1
 }
 s.support=s.phase<.5?0:1
 k.label=label
}
