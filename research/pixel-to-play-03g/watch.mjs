// Only the world has write access to the lamps. A patrol receives local observations.
export const locations=[['Inn',-1.72,-3.37],['Bridge',2.22,-6.46],['Shrine road',-1.18,-9.57]]
const {sin,cos,hypot,atan2,PI,min,abs}=Math
const gap=(a,b)=>hypot(a.x-b.x,a.z-b.z)
const bearing=(a,b)=>atan2(b.x-a.x,b.z-a.z)
const wrap=a=>atan2(sin(a),cos(a))
function point(route,s){const [x,z,yaw]=route(s);return {x,z,yaw}}
function segment(a,b,valid){
 const n=Math.ceil(gap(a,b)/.08)||1
 for(let i=1;i<=n;i++)if(!valid(a.x+(b.x-a.x)*i/n,a.z+(b.z-a.z)*i/n))return false
 return true
}
export function ward(world,sites=locations){
 const lamps=sites.map(([name,x,z],id)=>({id,name,x,z,y:world.floor(x,z)+.99,lit:true}))
 const clear=(x,z)=>!world.blocked(x,z)
 const sight=(a,b)=>segment(a,b,clear)
 const walk=(a,b)=>segment(a,b,(x,z)=>clear(x,z)&&clear(x-.16,z)&&clear(x+.16,z)&&clear(x,z+.16)&&clear(x,z-.16)&&lamps.every(l=>hypot(l.x-x,l.z-z)>.38))
 function observe(p){
  return lamps.filter(l=>gap(p,l)<=2.85&&abs(wrap(bearing(p,l)-p.yaw))<1.29&&sight(p,l))
   .map(({id,name,x,z,lit})=>({id,name,x,z,lit}))
 }
 function kindle(id,p,flame,fuel){
  const l=lamps[id]
  if(l.lit||!fuel||!sight(p,l)||gap(p,l)>1.06||hypot(l.x-flame[0],l.y-flame[1],l.z-flame[2])>.49)return false
  l.lit=true
  return true
 }
 return {lamps,observe,walk,kindle}
}
// Try clear approaches from different sides and a single bend if necessary.
function access(start,lamp,walk){
 const candidates=[]
 for(let i=0;i<16;i++){
  const a=bearing(lamp,start)+i*PI/8
  const stop={x:lamp.x+.965*sin(a),z:lamp.z+.965*cos(a)}
  if(walk(start,stop))candidates.push({path:[stop],cost:gap(start,stop)})
  else for(const side of [-1,1]){
   const m={x:(start.x+stop.x)/2+side*.79*cos(a),z:(start.z+stop.z)/2-side*.79*sin(a)}
   if(walk(start,m)&&walk(m,stop))candidates.push({path:[m,stop],cost:gap(start,m)+gap(m,stop)})
  }
 }
 return candidates.sort((a,b)=>a.cost-b.cost)[0]?.path
}
export function patrol(actor,{observe,walk,kindle},verification=()=>.6){
 const start=2.45,s=actor.state,events=[]
 let cursor,p,time,mode,mark,target,trail,path,pace,stride,clock,reach,scan,lastSeen,checkDelay
 function log(type,extra={}){events.push({type,t:+time.toFixed(3),x:p.x,z:p.z,cursor,id:target?.id,...extra});if(events.length>100)events.shift()}
 function change(name){mode=name;clock=0;log(name)}
 function reset(at=start){
  mark=null;checkDelay=.6;cursor=at;p=point(actor.route,at);stride=at;time=0;target=null;trail=[];path=[];events.length=0
  reach=0;pace=1;scan=0;lastSeen=0;change('Patrol');paint()
 }
 function paint(){
  s.distance=cursor;s.location=p;s.reach=reach
  return actor.pose(stride,time,pace).slice(3)
 }
 function face(yaw,dt){
  const d=wrap(yaw-p.yaw),cap=dt*3.95
  p.yaw+=Math.max(-cap,min(cap,d))
  return abs(d)<.025
 }
 function follow(dt,record){
  if(!path.length)return true
  const q=path[0],d=gap(p,q)
  if(d>.001){
   const angle=bearing(p,q)
   face(angle,dt)
   if(abs(wrap(angle-p.yaw))>.32)return false
   const length=min(1.15*dt,d)
   const next={x:p.x+length*sin(angle),z:p.z+length*cos(angle)}
   if(!walk(p,next))return false
   Object.assign(p,next);stride+=length;pace=min(1,pace+dt*14)
  }
  if(gap(p,q)<.001){path.shift();if(record)trail.push({...q})}
  return !path.length
 }
 function rejoin(why){
  log(why);path=trail.slice().reverse().filter(q=>gap(q,p)>.001)
  change('Returning')
 }
 function advance(dt){
  if(s.paused||!s.present)return
  time+=dt;clock+=dt;scan-=dt
  pace=Math.max(0,pace-dt*7)
  if(mode==='Patrol'){
   cursor=(cursor+dt*1.06)%actor.total
   p=point(actor.route,cursor);stride+=dt*1.06;pace=1
   if(scan<=0){
    scan=.1
    const seen=observe(p).filter(l=>!l.lit).sort((a,b)=>gap(p,a)-gap(p,b))
    for(const l of seen){
     const route=access(p,l,walk)
     if(!route)continue
     target=l;lastSeen=time;mark={...p};trail=[mark];path=route
     change('Noticed');break
    }
   }
  }else if(mode==='Returning'){
   reach=Math.max(0,reach-dt*3)
   if(follow(dt,false)&&face(mark.yaw,dt)){
    log('Rejoined',{error:gap(p,mark)});target=null;change('Patrol')
   }
  }else{
   const view=observe(p).find(l=>l.id===target.id)
   if(view)lastSeen=time
   if(view?.lit){rejoin('Already lit');return}
   if(time-lastSeen>3.5||clock>10){rejoin('Lost sight');return}
   const aim=bearing(p,target)
   if(mode==='Noticed'){
    if(face(aim,dt)&&clock>.44)change('Approaching')
   }else if(mode==='Approaching'){
    if(follow(dt,true))change('Aligning')
   }else if(mode==='Aligning'){
    if(face(aim-.92,dt)&&pace===0)change('Tending')
   }else if(mode==='Tending'){
    if(!s.lit){reach=0;change('Need flame');return}
    reach=min(1,clock/.52)
    if(clock>.85&&view){
     const flame=paint()
     if(kindle(target.id,p,flame,s.lit)){
      checkDelay=verification();log('Relit',{flame,range:gap(p,target)});change('Checking')
     }else rejoin('Out of reach')
    }
   }else if(mode==='Need flame'&&s.lit)change('Tending')
  }
 }
 function step(dt){
  while(dt>1e-9){
   const h=min(dt,1/60)
   if(mode==='Checking'&&!s.paused&&s.present){
    time+=h;clock+=h;reach=Math.max(0,1-clock*2)
    if(clock>checkDelay){
     if(observe(p).some(l=>l.id===target.id&&l.lit))rejoin('Verified')
     else change('Tending')
    }
   }else advance(h)
   dt-=h
  }
  paint()
 }
 // A continuation needs the approach, return trail, scan cadence and any
 // commitment already made. Never serialize the scene or camera with it.
 function snapshot(){
  return JSON.parse(JSON.stringify({cursor,p,time,mode,mark,target,trail,path,pace,
   stride,clock,reach,scan,lastSeen,checkDelay,events}))
 }
 function restore(data){
  const saved=structuredClone(data)
  if(!Array.isArray(saved.events)||!Array.isArray(saved.path)||!Array.isArray(saved.trail)
     ||!Number.isFinite(saved.p?.x)||!Number.isFinite(saved.checkDelay))throw Error('Invalid patrol')
  ;({cursor,p,time,mode,mark,target,trail,path,pace,stride,clock,reach,scan,lastSeen,checkDelay}=saved)
  events.splice(0,events.length,...saved.events)
  paint()
 }
 reset()
 return {step,reset,events,snapshot,restore,get position(){return {...p}},get mode(){return mode},get target(){return target?.name},get time(){return time},get cursor(){return cursor}}
}
