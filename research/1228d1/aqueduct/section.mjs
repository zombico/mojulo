import {bearing} from '../../../control/lib/graph/rupa/bearing.js'
export const menu={lock:2,shore:2,sleeve:3,lift:3,east:1,west:2}
export const deckZ=4.50,baseZ=.92,halfSpan=5.12
export const seat=(id,x,kN,half=.4)=>({id,x,half,limit:kN*1000})
export function assess(commands=[],travel=2.4){
 const has=k=>commands.includes(k)
 const cost=commands.reduce((s,k)=>s+menu[k],0)
 if(!Number.isInteger(cost)||cost>5||commands.some(k=>!Object.hasOwn(menu,k))||new Set(commands).size!==commands.length||has('lift')&&has('lock')||has('east')&&has('sleeve')||!Number.isFinite(travel)||Math.abs(travel)>2.4)throw RangeError('Unavailable work order')
 const cart=has('lift')?null:has('lock')?0:travel
 const loads=[{mass:6200,x:0,z:.42}]
 if(cart!==null)loads.push({mass:3400,x:cart,z:1.47})
 const seats=[seat('west',-3,75),seat('east',3,has('sleeve')?80:48),seat('shore',1.8,62,.15)]
   .filter(s=>s.id==='shore'?has('shore'):!has(s.id))
 const history=[],crushed=[]
 let live=seats
 for(;;){
  const stage=bearing(loads,live)
  history.push(stage)
  if(stage.mode!=='overload')break
  crushed.push(...stage.over)
  live=live.filter(s=>!stage.over.includes(s.id))
 }
 const end=history.at(-1),mode=end.mode
 const gone=['west','east'].filter(k=>!live.some(s=>s.id===k))
 // A failed pier leaves the bottom of its drum stack. A recovered pier leaves a low bed.
 const stops=gone.map(k=>({id:k+' bed',x:(k==='east'?3:-3),half:.52,top:has(k)?.39:baseZ,limit:150000}))
 return {commands,cost,cart,loads,seats,history,crushed,live,gone,stops,mode,end}
}
// The trip finishes before a weakened joint gives way. Work orders are simultaneous at release.
export const releaseAt=1.25,gravity=9.81
export function run(commands=[],travel=2.4,clear=false){
 const s=assess(commands,travel),e=s.end
 const p=e.pivot??0,dir=e.sign??0
 const total=s.loads.reduce((a,l)=>a+l.mass,0)
 const cgZ=s.loads.reduce((a,l)=>a+l.mass*l.z,0)/total
 const inertia=s.loads.reduce((a,l,i)=>a+l.mass*((l.x-p)**2+l.z*l.z+(i? .22:halfSpan**2/3+.84**2/12)),0)
 if(clear)for(const q of s.stops)q.top=.39
 const knots=[[0,0,0]]
 let duration=0,speed=0,angle=0,dz=0,target=null
 if(s.mode==='tip'){
  const edges=s.stops.map(stop=>{
   const x=stop.x+dir*stop.half,h=deckZ-stop.top,b=(x-p)*dir
   // The bottom line hits the outer rim if reachable, otherwise its toe meets the flat top.
   const reach=halfSpan-dir*p
   if(b<=0||reach<=h)return null
   const rim=Math.hypot(b,h)<=reach
   const ang=rim?Math.atan2(h,b):Math.asin(h/reach)
   const at=rim?x:p+dir*reach*Math.cos(ang)
   if(Math.abs(at-stop.x)>stop.half+.0001)throw RangeError('Missed landing')
   return {...stop,at,ang}
  }).filter(Boolean).sort((a,b)=>a.ang-b.ang)
  target=edges[0]
  const reach=dir*(e.x-p),dt=1/480
  while(angle<target.ang&&duration<6){
   const accel=total*gravity*(reach*Math.cos(angle)+cgZ*Math.sin(angle))/inertia
   const step=Math.min(dt,2*(target.ang-angle)/(speed+Math.sqrt(speed*speed+2*accel*(target.ang-angle))))
   angle+=step*(speed+.5*accel*step)
   const endAccel=total*gravity*(reach*Math.cos(angle)+cgZ*Math.sin(angle))/inertia
   speed+=.5*(accel+endAccel)*step
   duration+=step
   if(target.ang-angle<1e-12)angle=target.ang
   knots.push([duration,dir*angle,speed])
  }
  angle*=dir
 }else if(s.mode==='drop'){
  dz=deckZ-s.stops[0].top
  duration=Math.sqrt(2*dz/gravity)
  speed=gravity*duration
 }
 const impact=releaseAt+duration
 const joules=.5*(s.mode==='tip'?inertia:total)*speed**2
 function pose(t){
  const age=Math.max(0,t-releaseAt)
  if(age>=duration)return {p,a:angle,z:deckZ-dz}
  if(!dir)return {p,a:0,z:deckZ-.5*gravity*age*age}
  const i=Math.min(knots.length-2,Math.floor(age*480)),u=knots[i],v=knots[i+1]
  return {p,a:u[1]+(v[1]-u[1])*(age-u[0])/(v[0]-u[0]),z:deckZ}
 }
 const feet=dir?[{...s.live.find(q=>Math.abs(q.x-p)<=q.half+1e-6),x:p,half:0},{...target,x:target.at,half:0}]:s.mode==='drop'?s.stops:s.live
 const transform=(x,z)=>p+Math.cos(angle)*(x-p)+z*Math.sin(angle)
 function reload(mass=0,x=0){
  const loads=s.loads.map(l=>({...l,x:transform(l.x,l.z)}))
  if(mass>0)loads.push({mass,x:transform(x,1.1)})
  return bearing(loads,feet)
 }
 const phases=[],initial=reload()
 // A tipped deck can lose its remaining seat on landing. Pin the landed toe while
 // the other side descends. Check any unloaded intermediate seat on that side first.
 let rest=initial,at=impact,phi=angle,nextPose=pose,nextLoad=reload
 const standing=s.live.slice()
 if(dir&&rest.mode==='overload'){
  const local=p+(target.at-p)/Math.cos(angle)
  const J=s.loads.reduce((a,l,i)=>a+l.mass*((l.x-local)**2+l.z*l.z+(i?.22:halfSpan**2/3+.84**2/12)),0)
  const stops=s.stops.slice()
  while(rest.mode==='overload'&&phases.length<3){
   const lost=rest.over[0],idx=standing.findIndex(q=>q.id===lost)
   if(idx<0)break
   const removed=standing.splice(idx,1)[0]
   if(lost!=='shore')stops.push({id:lost+' bed',x:removed.x,half:.52,top:clear?.39:baseZ,limit:150000})
   const list=[...standing.map(c=>({...c,top:deckZ})),...stops].filter(c=>c.id!==target.id)
   const fixed=target.at
   const q=list.map(c=>{
    const rise=target.top-c.top
    const x=c.x+Math.sign(rise||1)*c.half
    return {...c,x,half:0,a:Math.atan(rise/(x-fixed))}
   }).sort((a,b)=>(a.a-b.a)*(-dir))[0]
   if(!q)break
   const begin=at+.19,from=phi,to=q.a
   const arm=e.x-local
   const drop=arm*(Math.sin(to)-Math.sin(from))+cgZ*(Math.cos(from)-Math.cos(to))
   const energy=Math.max(0,total*gravity*drop)
   const dt=Math.sqrt(2*J*(to-from)**2/Math.max(energy,1))
   at=begin+dt
   const oldPose=nextPose
   nextPose=t=>t<begin?oldPose(t):{p:fixed,local,z:target.top,a:from+(to-from)*Math.min(1,(t-begin)/dt)**2}
   const mapX=(x,z)=>fixed+(x-local)*Math.cos(to)+z*Math.sin(to)
   nextLoad=(mass=0,x=0)=>bearing([...s.loads.map(l=>({...l,x:mapX(l.x,l.z)})),...(mass>0?[{mass,x:mapX(x,1.1)}]:[])],[{...target,x:fixed,half:0},q])
   rest=nextLoad();phi=to
   phases.push({lost,begin,at,energy,landing:q,rest})
  }
 }
 return {...s,clear,angle,dz,target,duration,impact,joules,pose:nextPose,reload:nextLoad,initial,rest,inertia,phases,settled:at,finalAngle:phi}
}
