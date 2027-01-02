// AR09C. One local clock for contact, recovery, footfall and the replay.
function spar9(A){
 const {V,turn,vec,ease,along}=A
 const F=a=>V(-Math.sin(a),Math.cos(a),0),R=a=>V(Math.cos(a),Math.sin(a),0)
 const diff=(a,b)=>Math.atan2(Math.sin(a-b),Math.cos(a-b))
 function fighter(k,foe){
  const f=Object.assign(A.newState(k,false),{foe,action:'ready',pos:V(0,foe?1.34:-1.34,0),yaw:foe?Math.PI:0,
   move:'ready',n:0,points:0,guard:0,parry:0,dash:0,steps:[],lastHit:-999,lock:0,seq:0,delay:45,run:0,trail:[],fight:true})
  f.steps=[-1,1].map(side=>({side,at:foot(f,side),rise:0}))
  return f
 }
 function create(k=0){
  return {h:fighter(k,false),e:fighter(1,true),t:0,frame:0,freeze:0,log:[],flash:null,win:'',finish:0,slow:0}
 }
 function change(f,move){
  f.caught=move==='open'||move==='hurt'?{grip:f.pose.r.grip.clone(),blade:f.pose.blade.clone()}:null
  f.move=move;f.n=0;f.spent=false
  if(['cut','thrust','chop'].includes(move)){f.trail=[];f.old=null}
 }
 function foot(f,side){return f.pos.clone().addScaledVector(R(f.yaw),side*.218).addScaledVector(F(f.yaw),side>0?-.14:.345).setZ(.048)}
 function steps(f){
  let active=f.steps.find(x=>x.to)
  if(!active){
   const a=f.steps.map(x=>x.at.distanceTo(foot(f,x.side)))
   active=f.steps[+(a[1]>a[0])]
   if(Math.max(...a)<.115)return
   active.start=active.at.clone();active.to=foot(f,active.side)
   active.to.addScaledVector(f.velocity,3);active.age=0
  }
  const u=++active.age/(f.move==='dodge'?6:9)
  active.at.lerpVectors(active.start,active.to,ease(u))
  active.rise=Math.sin(Math.PI*cap(u))*.085
  if(u>=1)active.to=null
  for(const x of f.steps){
   const offset=x.at.clone().sub(f.pos);offset.z=0
   if(offset.length()>.55)x.at.copy(f.pos).addScaledVector(offset.normalize(),.55).setZ(.048)
  }
 }
 function steer(f,to,rate){
  const d=to.pos.clone().sub(f.pos)
  f.yaw+=cap(diff(Math.atan2(-d.x,d.y),f.yaw),-rate,rate)
 }
 function shift(f,u,v=0){f.pos.addScaledVector(F(f.yaw),u).addScaledVector(R(f.yaw),v)}
 function choose(s,i){
  const {h,e}=s,reach=e.pos.distanceTo(h.pos)
  if(i.cut)h.buffer=10
  if(i.dodge)h.escape=7
  if(h.move==='ready'){
   steer(h,e,.23)
   if(h.escape&&!h.dash){
    h.side=i.side||1;h.dash=47;h.escape=0;change(h,'dodge')
   }else if(h.buffer){
    h.buffer=0;h.index=s.t-h.last<73?(h.index+1)%3:0;h.last=s.t
    h.counter=h.parry>0;h.parry=0
    change(h,h.counter?'thrust':'cut')
   }else{
    const speed=i.guard?.019:.04
    shift(h,speed*(i.walk||0),speed*(i.side||0))
   }
  }
  if(!h.guard||e.move==="thrust"||e.move==="chop")h.high=e.move==="chop"
  h.guard=i.guard&&h.move==='ready'?h.guard+1:0
  h.block=cap((h.block||0)+(h.guard?.27:-.19))
  if(h.move==='dodge'){
   shift(h,-.008,h.side*.089*Math.sin(Math.PI*h.n/21))
   if(h.n>11)steer(h,e,.15)
   if(h.n>=21)change(h,'ready')
  }
  if(h.move==='cut'||h.move==='thrust'){
   const fast=h.move==='thrust',n=h.n
   if(n<=(fast?9:13))steer(h,e,.2)
   if(n<=(fast?13:19)&&reach>1.37)shift(h,fast?.041:.032)
   if(n>=(fast?34:45))change(h,'ready')
  }
  if(h.move==='hurt'){
   if(h.n<11)shift(h,-.046*(1-h.n/11))
   if(h.n>=30)change(h,'ready')
  }
  for(const name of ['buffer','escape','dash','parry'])if(h[name])h[name]--
 }
 function opponent(s){
  const {h,e}=s,d=e.pos.distanceTo(h.pos)
  if(e.move==='ready'){
   steer(e,h,.14)
   if(d>2.01)shift(e,.031)
   else if(d<1.73)shift(e,-.017)
   else if(e.delay>8)shift(e,0,.007*(e.seq%2?1:-1))
   e.delay--
   if(d<2.16&&e.delay<=0){
    e.seq++;e.wind=e.answer?23:e.seq%2?49:57;e.answer=false
    change(e,e.seq%2?'thrust':'chop')
   }
  }else if(e.move==='hurt'||e.move==='open'){
   if(e.n<12)shift(e,e.move==='hurt'?-.041:-.008)
   if(e.n>=e.wait){e.delay=e.move==='hurt'?35:22;change(e,'ready')}
  }else{
   const age=e.n-e.wind
   if(age< -14)steer(e,h,.11)
   if(age<=-14&&d>2.01)shift(e,.022)
   if(age<13&&age>=0&&d>1.37)shift(e,.052)
   if(age>23&&!e.spent){e.spent=true;s.log.push([s.t,'miss']);e.wait=45;change(e,'open')}
   else if(age>43){e.delay=29;change(e,'ready')}
  }
 }
 function prepare(f,s){
  f.t=s.t;f.action=f.move==='cut'?'cut':'ready';f.age=f.n
  const n=f.n-(f.foe?f.wind||0:0)
  const hit=f.move==='thrust'||f.move==='chop'
  f.load=hit?(f.foe?ease(f.n/(f.wind-9)):ease(f.n/5))*(1-ease((n-17)/16)):0
  f.extend=hit?ease((n-2)/12)*(1-ease((n-16)/17)):0
  f.duck=f.move==='dodge'?Math.sin(f.n*Math.PI/21):0
  f.recoil=f.move==='hurt'||f.move==='open'?
   ease((f.n+1)/6)*(1-ease((f.n-11)/19))*(f.move==='hurt'?1:.64):0
  f.salute=s.win?ease((s.finish-10)/36):0
  f.bowHead=f.salute*(f.points===3?.24:.53)
  f.pose=A.solve(f)
 }
 const world=(f,x)=>x.clone().applyQuaternion(turn(f.yaw)).add(f.pos)
 function edge(f){return [world(f,f.pose.edge),world(f,f.pose.tip)]}
 // Closest points of two finite line segments. Handle parallel and point cases.
 function closest(a,b,c,d){
  const u=b.clone().sub(a),v=d.clone().sub(c),w=a.clone().sub(c)
  const x=u.lengthSq(),y=v.lengthSq(),z=u.dot(v),m=u.dot(w),n=v.dot(w)
  const den=x*y-z*z
  let t=den>1e-9?cap((z*n-y*m)/den):0
  const q=cap((n+z*t)/(y||1))
  t=cap((z*q-m)/(x||1))
  const pt=along(a,u,t),other=along(c,v,q)
  return {gap:pt.distanceTo(other),at:pt.lerp(other,.5)}
 }
 function note(s,key,at){
  s.log.push([s.t,key]);s.flash={key,at,frame:s.frame};s.freeze=key==='parry'?7:key==='block'?3:5
 }
 function touch(s,a,b){
  const attack=a.foe?a.n-a.wind:a.n
  if(a.spent||!['cut','thrust','chop'].includes(a.move)||attack<(a.move==='cut'?14:4)||attack>(a.move==='cut'?32:21))return
  const last=a.old||a.edge
  const guard=b.old||b.edge
  const c=world(b,b.pose.hip).setZ(.766),d=world(b,b.pose.head).setZ(1.535)
  const shield=world(b,b.pose.l.grip)
  for(let i=0;i<=6;i++){
   const t=i/6,x=vec(last[0],a.edge[0],t),y=vec(last[1],a.edge[1],t)
   if(!b.foe&&b.guard&&b.block>.5){
    const meet=closest(x,y,vec(guard[0],b.edge[0],t),vec(guard[1],b.edge[1],t))
    if(meet.gap<.088){
     const clean=b.guard<=18
     note(s,clean?'parry':'block',meet.at)
     if(clean){b.parry=46;a.wait=57;change(a,'open')}
     else{shift(b,-.138);a.wait=12;change(a,'open')}
     return
    }
   }
   if(b.foe&&b.move==='ready'){
    const meet=closest(x,y,shield,shield)
    if(meet.gap<.277){note(s,'shield',meet.at);change(a,'hurt');b.delay=1;b.answer=true;return}
   }
   const body=closest(x,y,c,d)
   if(body.gap<.254){
    a.spent=true;a.points++
    note(s,a.foe?'taken':a.counter?'riposte':'touch',body.at)
    b.wait=33;change(b,'hurt');b.guard=0;b.parry=0
    if(a.points===3)s.win=a.foe?'Tideguard':'Artesia'
    return
   }
  }
 }
 function tick(s,i={}){
  s.frame++
  if(s.freeze>0){s.freeze--;return}
  const {h,e}=s
  s.t++
  for(const f of [h,e]){f.n++;f.before=f.pos.clone()}
  if(!s.win){choose(s,i);opponent(s)}
  else{
   s.finish++
   for(const f of [h,e]){
    if(s.finish<21)shift(f,-.012)
    if(s.finish===20){change(f,'ready');f.guard=f.block=0}
   }
  }
  const delta=h.pos.clone().sub(e.pos),d=delta.length()
  if(d<1.19){
   delta.normalize().multiplyScalar(.5*(1.19-d));h.pos.add(delta);e.pos.sub(delta)
  }
  for(const f of [h,e]){
   f.pos.clampLength(0,3.12)
   f.velocity=f.pos.clone().sub(f.before);steps(f);prepare(f,s);f.edge=edge(f)
   if(f.pose.impact>.06||f.extend>.04)f.trail.push(f.edge)
   else f.trail.shift()
   if(f.trail.length>6)f.trail.shift()
  }
  if(!s.win){touch(s,e,h);if(!s.win)touch(s,h,e)}
  for(const f of [h,e])f.old=f.edge
 }
 function demo(s){
  const {h,e}=s
  if(s.win)return {}
  if(h.parry&&h.parry<37)return {cut:true}
  if(e.move==='open'&&e.wait===45&&e.n===5)return {cut:true,walk:1}
  if(e.move==='thrust'||e.move==='chop'){
   const t=e.n-e.wind
   if(e.seq===1)return {guard:t>-30}
   if(e.seq===3)return {dodge:t===-5,side:t>=-5?1:0}
   return {guard:t>=1}
  }
  return {}
 }
 function state(k=0){
  const s=create(k)
  for(const f of [s.h,s.e]){prepare(f,s);f.edge=edge(f)}
  return s
 }
 return {state,tick,demo,world,edge,closest,prepare}
}
