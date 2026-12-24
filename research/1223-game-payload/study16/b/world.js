// Sparring court. +Y forward, +X right, yaw clockwise from +Y. Positions in metres.
function start(order=['line','arc','line','arc'],tempo=0){
 return {x:0,y:-2.25,z:0,g:true,vx:0,vy:0,a:0,phase:0,load:0,support:0,hp:3,stun:0,t:0,status:'play',
 foe:{x:0,y:0,a:Math.PI,hp:4},order,tempo,round:0,age:0,events:[],history:[],claimed:false}
}
function tell(s){
 const kind=s.order[s.round%s.order.length],hit=(kind==='line'?56:71)+s.tempo
 return {kind,hit,lock:hit-(kind==='line'?22:27),end:hit+(kind==='line'?34:42),open:s.age>hit,until:hit-s.age}
}
function delta(a){return Math.atan2(Math.sin(a),Math.cos(a))}
function threatens(s){
 let e=s.foe,x=s.x-e.x,y=s.y-e.y,d=Math.hypot(x,y),a=delta(Math.atan2(x,y)-e.a)
 return tell(s).kind==='line'?Math.abs(d*Math.sin(a))<=.53&&d*Math.cos(a)>0&&d*Math.cos(a)<=3.4:d<=2.36&&Math.abs(a)<=2.14
}
function advance(s,x,y,b,c,act){
 if(s.status!=='play')return
 let e=s.foe,info=tell(s),{kind,hit,lock,end}=info
 s.events=[]
 function event(type){s.events.push(type);s.history.push([s.t,type,s.round])}
 if(s.age<lock)e.a=Math.atan2(s.x-e.x,s.y-e.y)
 let stunned=s.stun>0
 if(stunned){s.stun--;s.vx*=.78;s.vy*=.78;s.strike=s.cover=0}
 else {s.strike=s.cover=0;act(s,x,y,b,c)}
 s.x+=s.vx/60;s.y+=s.vy/60
 let a=Math.atan2(s.x-e.x,s.y-e.y),r=Math.hypot(s.x-e.x,s.y-e.y)
 if(r<.78||r>5.3){r=Math.max(.78,Math.min(5.3,r));s.x=e.x+Math.sin(a)*r;s.y=e.y+Math.cos(a)*r}
 let face=Math.abs(delta(s.a-a-Math.PI))
 if(s.age===hit){
  if(!threatens(s))event('evade')
  else if(kind==='line'&&s.cover&&face<=1.05)event('caught')
  else{s.hp--;s.stun=19;s.vx=3*Math.sin(a);s.vy=3*Math.cos(a);event('hurt')}
 }
 if(!s.stun&&s.strike&&!s.claimed&&r<=s.strike&&face<=.62){
  if(info.open||Math.abs(delta(a-e.a))>2.14){e.hp--;s.claimed=true;event('score')}
  else event('denied')
 }
 s.t++;s.age++
 if(s.age>=end){s.round++;s.age=0;s.claimed=false}
 if(!s.hp)s.status='lost'
 else if(!e.hp)s.status='won'
 else if(s.round>=7)s.status='late'
}
