// AR09. Practise in metres, X right, Y downrange, Z up. The renderer uses
// the same solved grip, string and edge that the simulation samples at 60 Hz.
function arms9(){
 const V=(...p)=>new T.Vector3(...p),Q=()=>new T.Quaternion(),rad=Math.PI/180
 const ease=t=>cap(t)**2*(3-2*cap(t)),mix9=(a,b,t)=>a+(b-a)*t
 const turn=a=>Q().setFromAxisAngle(V(0,0,1),a)
 const vec=(a,b,f)=>a.clone().lerp(b,f),unit=(a,b,f)=>vec(a,b,f).normalize()
 const along=(a,b,t)=>a.clone().addScaledVector(b,t)
 const axis=(a,b)=>V(Math.sin(a)*Math.cos(b),Math.cos(a)*Math.cos(b),Math.sin(b))
 const at=(a,z,x,y,h)=>V(x,y,h).applyQuaternion(turn(a)).add(z)
 const D={draw:59,cut:47,sheath:65,equip:58,nock:54,pull:69,loose:48,relax:44,stow:58}
 const length=708,range=9.2,rope=V(0,1.125,0),span=.785
 const target=t=>V(1.77*Math.sin(t/77+.19),range,1.46+.24*Math.cos(t/48))
 const wind=t=>air7(-4,28,t/60)
 const newState=(k=0,demo=true)=>({k,demo,t:0,action:'rest',age:0,index:0,goal:'',held:false,hit:null,cut:null,
   hits:0,cuts:0,fired:0,aim:V(0,range,1.55),assist:true,shots:[],trail:[],events:[]})
 const label={rest:'At ease',draw:'Draw sword',ready:'Guard',sheath:'Sheathe',equip:'Take bow',bow:'Bow ready',nock:'Nock',pull:'Draw',hold:'Anchor',loose:'Release',relax:'Let down',stow:'Return bow'}
 const title=s=>s.action==='cut'?['Crosscut','Return cut','Cleave'][s.index]:label[s.action]
 function go(s,a){
  s.action=a;s.age=0
  if(a==='cut'){s.trail=[];s.edge=null;s.index=s.t-s.last<85?(s.index+1)%3:0;s.last=s.t}
 }
 function command(s,key){
  if(key==='up'){s.held=false;return}
  if(key==='cancel'){
   s.held=false;s.goal=''
   if(['nock','pull','hold'].includes(s.action)){s.old=s.action;s.progress=s.age;go(s,'relax')}
   else if(s.action==='ready')go(s,'sheath')
   else if(s.action==='bow')go(s,'stow')
   return
  }
  if(key==='bow')s.held=true
  if(key==='cut'&&['nock','pull','hold'].includes(s.action))command(s,'cancel')
  s.goal=key
  resolve(s)
 }
 function resolve(s){
  const a=s.action,g=s.goal
  if(!g)return
  if(a==='rest')go(s,g==='cut'?'draw':'equip')
  if(a==='ready'){
   if(g==='cut'){go(s,'cut');s.goal=''}
   else go(s,'sheath')
  }
  if(a==='bow'){
   if(g==='bow'){go(s,'nock');s.goal=''}
   else go(s,'stow')
  }
 }
 // Two-bone solution. Project unreachable targets to the reach sphere first.
 function hinge(start,goal,pole,A,B){
  const v=goal.clone().sub(start),d=cap(v.length(),Math.abs(A-B)+.0002,A+B-.0002),n=v.normalize()
  const h=(A*A-B*B+d*d)/(2*d),mid=along(start,n,h)
  mid.addScaledVector(pole.addScaledVector(n,-pole.dot(n)).normalize(),Math.sqrt(Math.max(0,A*A-h*h)))
  return [mid,along(start,n,d)]
 }
 function arm(start,grip,side,bow,pull){
  const dir=grip.clone().sub(start).normalize()
  const pole=V(side*.68,-.55,-.93)
  if(side===1&&bow)pole.lerp(V(1,-1,.2),pull)
  const [elbow,wrist]=hinge(start,along(grip,dir,-.067),pole,.314,.268)
  return {start,elbow,wrist,grip:along(wrist,dir,.067)}
 }
 // The contact arc has its own angular curve. The left hand counterbalances.
 function solve(s){
  const a=s.action,t=s.age,k=s.k,f=ease(t/(D[a]||1)),time=s.t/60
  const cutting=a==='cut',arch=['nock','hold','pull','loose','relax','bow'].includes(a)
  const bow=arch?1:a==='equip'?f:a==='stow'?1-f:0
  const unsheathed=a==='ready'||cutting,draw=unsheathed?1:a==='draw'?f:a==='sheath'?1-f:0
  const cancel=a==='relax',reverse=cancel?1-ease(t/19):1
  const act=cancel?s.old:a,p=cancel?s.progress:t,shot=a==='loose',hold=act==='hold'
  const initialNock=act==='nock'?p/D.nock:(act==='pull'||hold||shot?1:0)
  const nock=initialNock*(cancel?1-ease((t-19)/25):1)
  const pull=(act==='pull'?ease(p/D.pull):hold?1:shot?1-ease(t/6):0)*reverse
  const focus=shot?1-ease((t-16)/32):pull
  const lift=shot?focus:ease((nock-.53)/.47)
  const u=cutting?t/D.cut:0,sign=s.index===1?-1:1,over=s.index===2
  const fall=ease((u-.29)/.33),windup=ease(u/.29),recover=ease((u-.64)/.36)
  const load=windup*(1-recover),impact=load*Math.sin(fall*Math.PI)
  const torque=sign*load*(1-2*fall)
  const weight=draw*(.022+impact*(k?.084:.111))
  const yaw=-1.07*lift-.31*bow*(1-lift)+draw*.22-torque*(k?.54:.74)*(over?.4:1)
  const dip=.048+.031*draw+.035*bow+.053*impact
  const base=V(-.024*torque,.026+weight,-dip)
  if(s.fight)base.add(V(.112*s.duck*(s.side||1),.102*s.extend-.053*s.recoil,-.136*s.duck-.042*s.recoil-.027*s.extend))
  const hip=V(0,0,.949).add(base)
  const bend=(s.fight?.255*s.recoil-.22*s.duck-.09*s.extend-.4*s.bowHead:0)-.04-.183*impact+.02*Math.sin(time*2.4)-.045*draw
  const spine=turn(yaw).multiply(Q().setFromAxisAngle(V(1,0,0),bend))
  const point=(x,y,h)=>V(x,y,h-.949).applyQuaternion(spine).add(hip)
  const head=point(0,0,1.499),S=point(.164,0,1.332),L=point(-.164,0,1.332)
  const mouth=V(-.213,.06,.979).add(base),scab=V(.503,.776,.382).normalize()
  const hilt=along(mouth,scab,.11),rest=point(.273,.135,.846)
  let grip=vec(rest,hilt,ease(draw/.19)),blade=scab.clone().negate()
  const extend=ease((draw-.19)/.50),ready=ease((draw-.69)/.31)
  grip.addScaledVector(scab,extend*.793)
  // Pass outside the sword arm while the tip clears the scabbard.
  if(ready>0){
   grip.lerp(V(.31,.426,1.015),ready);grip.x+=.21*Math.sin(ready*Math.PI)
   const horizontal=Math.atan2(scab.x,scab.y)+Math.PI
   blade=axis(mix9(horizontal,.08,ready),mix9(-Math.asin(scab.z),.66,ready)-.33*Math.sin(ready*Math.PI))
  }
  if(cutting){
   const start=over?V(.215,.254,1.79):V(.527*sign,.25,sign>0?1.444:.932)
   const end=over?V(-.28,.533,.75):V(-.46*sign,.31,sign>0?.796:1.45)
   const reach=V(.033,.693,over?1.193:1.122)
   const arc=fall<.5?vec(start,reach,fall*2):vec(reach,end,fall*2-1)
   grip.lerp(arc,load)
   const ang=over?.38-1.05*fall:sign*(1.72-3.44*fall)
   const high=over?1.49-2.32*fall:sign*(.68-1.36*fall)
   blade=axis(mix9(.08,ang,load),mix9(.66,high,load))
  }
  const quiver=point(.217,-.185,1.50),rack=point(-.246,-.203,1.15)
  const grab=ease(bow/.44),bring=ease((bow-.44)/.56)
  const reserve=point(-.288,.363,1.07)
  let left=point(-.27,.141,.878).lerp(point(-.23,.185,1.131),draw)
  left.x-=load*(k?.075:.175);left.y-=load*.23
  const back=rack.clone();back.x-=.124*Math.sin(bring*Math.PI)
  left.lerp(back,grab).lerp(reserve,bring);left.x-=.148*Math.sin(bring*Math.PI)
  const goal=s.aim,anchor=head.clone().add(V(.126,.125,-.016))
  const aim=goal.clone().sub(anchor).normalize()
  const forward=unit(V(.38,.9,.14),aim,lift)
  const up=V(0,0,1).addScaledVector(forward,-forward.z).normalize()
  const aligned=along(anchor,aim,.643).addScaledVector(up,-.047)
  left.lerp(aligned,lift)
  if(s.fight){
   const guard=s.block||0
   if(guard){
    grip.lerp(s.high?V(.31,.45,1.412):V(.318,.498,1.04),guard)
    blade=unit(blade,(s.high?V(-.91,.39,.29):V(-.82,.38,.38)).normalize(),guard)
    left.lerp(V(-.21,.29,1.213),guard)
   }
   if(s.load){
    const u=s.extend,chop=s.move==='chop'
    const start=chop?V(.32,.18,1.78):V(.389,.097,1.226)
    grip.lerp(start.lerp(V(.01,.711,1.197),u),s.load)
    blade=unit(blade,axis(.08*(1-u),chop?1.16*(1-u):.21*(1-u)),s.load)
    left.lerp(V(-.37,.19-.35*u,1.178),s.load)
   }
   if(s.foe&&s.move==='ready')left.set(-.078,.487,1.168)
   if(s.duck){
    grip.lerp(V(.49,.117,.811),s.duck)
    blade=unit(blade,V(.72,-.42,-.44),s.duck)
    left.lerp(V(-.557,.227,.983),s.duck)
   }
   if(s.recoil){
    grip.lerp(V(.476,.18,1.34),s.recoil)
    blade=unit(blade,V(.72,.1,.68),s.recoil)
    left.lerp(V(-.429,.122,.91),s.recoil)
   }
   if(s.caught&&s.n<10){
    const keep=1-ease(s.n/10)
    grip.lerp(s.caught.grip,keep);blade=unit(blade,s.caught.blade,keep)
   }
   if(s.salute){
    grip.lerp(V(.216,.327,1.003),s.salute)
    blade=unit(blade,V(.13,.16,.981),s.salute)
    left.lerp(V(.003,.202,1.26),s.salute)
   }
  }
  const l=arm(L,left,-1,arch,pull)
  const bowGrip=grab===1?l.grip:rack
  const bowUp=unit(V(.61,0,.792),up,bring),bowDir=unit(V(0,-1,0),forward,bring)
  const restPoint=along(bowGrip,bowUp,.047)
  const nockPoint=along(restPoint,forward,-.166-.477*pull)
  const take=ease(nock/.34),place=ease((nock-.34)/.40)
  const pickup=vec(rest,quiver,take)
  pickup.x+=.25*Math.sin(take*Math.PI);pickup.z+=.17*Math.sin(place*Math.PI)
  pickup.lerp(nockPoint,place);pickup.x+=.203*Math.sin(place*Math.PI)
  if(shot)pickup.copy(anchor).add(V(.095,-.188,.038).multiplyScalar(ease(t/9))).lerp(rest,ease((t-19)/29))
  if(arch||bow>0)grip=pickup
  const r=arm(S,grip,1,arch,focus)
  const inHand=draw>=.19
  const pommel=inHand?r.grip:hilt
  const edge=along(pommel,blade,.109),tip=along(edge,blade,span)
  const fingers=arch&&!shot&&place>.998
  const string=fingers?r.grip:nockPoint
  const shotDir=restPoint.clone().sub(string).normalize()
  const shaftDir=unit(V(.12,-.39,-.912),shotDir,ease((nock-.32)/.41))
  return {hip,spine,yaw,base,impact,torque,draw,head,focus,point,bow,arch,pull,l,r,blade,edge,tip,mouth,scab,pommel,
    bowGrip,bowUp,bowDir,restPoint,string,shotDir,quiver,shaftDir,hasArrow:take>.99&&!shot,inHand,shot,
    loose:shot?ease(t/9):0,sight:aim,ready}
 }
 function arrow(s){
  const p=solve(s)
  const speed=13+15*p.pull
  s.shots.push({pos:p.string.clone(),v:p.shotDir.clone().multiplyScalar(speed),age:0,live:true})
  if(s.shots.length>10)s.shots.shift()
  s.fired++;go(s,'loose')
 }
 function aimFor(s){
  // Lead the sliding boss with a first estimate of flight time. Wind and
  // gravity still advance the physical shaft on every tick.
  const lead=18.35,t=s.t+lead,f=lead/60,[wx,,wz]=wind(s.t)
  return target(t).add(V(-wx*.40*f*f,0,4.905*f*f))
 }
 function advance(s){
  s.t++;s.age++
  if(s.demo){
   if(s.t===1||s.t===113||s.t===163)command(s,'cut')
   if(s.t===233)command(s,'bow')
   if(s.t===560)command(s,'up')
  }
  if(s.assist)s.aim=aimFor(s)
  const a=s.action
  if(a==='cut'){
   const p=solve(s),old=s.edge||p
   s.trail.push([p.edge,p.tip]);if(s.trail.length>7)s.trail.shift()
   // Test the full swept blade between consecutive samples, even at 1/4 speed.
   for(let i=0;i<=12&&!s.cut;i++){
    const A=vec(old.edge,p.edge,i/12),B=vec(old.tip,p.tip,i/12)
    const dx=B.x-A.x,dy=B.y-A.y,u=cap(((rope.x-A.x)*dx+(rope.y-A.y)*dy)/(dx*dx+dy*dy||1))
    const x=vec(A,B,u)
    if(x.z>.51&&x.z<2.68&&Math.hypot(x.x-rope.x,x.y-rope.y)<.042){
     s.cut={z:x.z,t:s.t,index:s.index};s.cuts++;s.events.push([s.t,'cut',s.index])
    }
   }
   s.edge={tip:p.tip,edge:p.edge}
  }
  if(a==='hold'&&!s.held||a==='pull'&&!s.held&&s.age>=14)arrow(s)
  else if(s.age>=D[a]){
   go(s,({draw:'ready',cut:'ready',sheath:'rest',equip:'bow',nock:'pull',pull:'hold',loose:'bow',relax:'bow',stow:'rest'})[a])
   resolve(s)
  }
  if(s.cut&&s.t-s.cut.t>164&&['rest','ready','draw','cut'].includes(s.action))s.cut=null
  for(const h of s.shots)if(h.live){
   h.age++
   const [wx,,wz]=wind(s.t),dt=1/60
   h.v.addScaledVector(V(wx*.8,-wz*.19,-9.81),dt)
   const end=h.pos.clone().addScaledVector(h.v.clone().normalize(),.807)
   h.pos.addScaledVector(h.v,dt)
   const next=h.pos.clone().addScaledVector(h.v.clone().normalize(),.807)
   if(next.y>=range&&end.y<range){
    const u=(range-end.y)/(next.y-end.y),contact=vec(end,next,u)
    const offset=contact.clone().sub(target(s.t-1+u)),d=offset.length()
    h.live=false;h.offset=offset;h.stuck=d<=.81
    if(h.stuck)s.hits++
    s.hit={t:s.t,dist:d,score:d<.164?10:d<.34?8:d<.565?6:d<=.81?4:0}
    s.events.push([s.t,'shot',s.hit.score])
   }else if(next.z<0||h.age>150){h.live=false;s.hit={t:s.t,score:0}}
  }
 }
 return {newState,solve,command,advance,title,target,range,wind,rope,length,hinge,turn,V,Q,along,vec,unit,ease}
}
