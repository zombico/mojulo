// An additive layer in model space. Never write to route, facing, contacts or saves.
function perform8(actor,metal,locks,portrait){
 const V=(...p)=>new T.Vector3(...p),Q=()=>new T.Quaternion(),unit=V(1,1,1)
 const at=actor.at,joints=castCache.get('road').bones.map(({id})=>at(id))
 const smooth=x=>{x=Math.min(1,Math.max(0,x));return x*x*(3-2*x)}
 const beat=(x,a,b,r)=>smooth((x-a)/r)*smooth((b-x)/r)
 const hand=['hand',...['thumb','index','middle','ring','little'].flatMap(n=>[1,2,3].map(i=>n+i))]
 function arm(side,target,pole,point,mix){
  if(!mix)return
  const u=at('upperArm'+side),l=at('foreArm'+side),h=at('hand'+side)
  const to=target.clone().sub(u.p),a=u.axis.length(),b=l.axis.length()
  const d=Math.max(Math.abs(a-b)+.001,Math.min(a+b-.001,to.length())),n=to.normalize()
  const mid=(a*a-b*b+d*d)/(2*d)
  const elbow=u.p.clone().addScaledVector(n,mid).addScaledVector(pole.addScaledVector(n,-n.dot(pole)).normalize(),Math.sqrt(Math.max(0,a*a-mid*mid)))
  function guide(j,v){j.q.slerp(Q().setFromUnitVectors(j.axis.clone().normalize(),v.normalize()),mix)}
  guide(u,elbow.clone().sub(u.p));guide(l,target.sub(elbow))
  l.p.copy(u.axis).applyQuaternion(u.q).add(u.p)
  const end=l.axis.clone().applyQuaternion(l.q).add(l.p)
  const origin=h.p.clone(),goal=Q().setFromUnitVectors(h.axis.clone().normalize(),point.normalize())
  const shift=h.q.clone().slerp(goal,mix).multiply(h.q.clone().invert())
  for(const name of hand){
   const j=at(name+side);j.p.sub(origin).applyQuaternion(shift).add(end);j.q.premultiply(shift)
  }
  for(const [name,j] of [['shoulderFold',u],['elbowFold',l]]){
   const f=at(name+side);if(f){f.p.copy(j.p);f.q.copy(j.q)}
  }
 }
 return function act(k,t,s,preview,rest=Infinity,response=null){
  for(const o of metal)o.visible=!!k
  const foot=s.mode==='foot',run=foot&&Math.hypot(s.vx,s.vz)>.26
  const cycle=(preview==='salute'?t%4.4:Number.isFinite(rest)?rest%9.6:0),idle=foot&&!run
  const sign=idle&&preview!=='idle'&&Number.isFinite(cycle)?beat(cycle,.24,3.86,k?.85:.68):0
  const phase=s.step*Math.PI*2/2.5,wave=Math.sin(phase)
  const glance=idle?beat(t%6.75,.42,3.8,.9)-.6*beat(t%6.75,4.3,6.7,.7):0
  const settle=foot?Math.sin(Math.PI*s.clock/20)*smooth(1-s.clock/23):0
  const yaw=run?(k?.043:.093)*wave:idle?(k?.12:.36)*glance+sign*(k?-.17:.25*Math.sin(1.8*cycle)):0
  const nod=idle?.082+.029*Math.sin(t*2)+sign*(k?-.29:.11):run?.14+.035*Math.cos(phase*2):0
  const tilt=idle?(k?.024:-.095)*glance:run?wave*(k?.026:.081):0
  at('head').q.premultiply(Q().setFromEuler(new T.Euler(nod-.14*settle,tilt,yaw,'ZXY')))
  const blink=!!s.hit||t%3.87<.12&&t>.18||t%7.74>4.25&&t%7.74<4.34
  const alert=preview==='signal'
  portrait(blink,Math.round(-glance*1.35),!alert&&!k&&(idle||s.mode==='glide'),alert||!!k||run||s.mode==='climb'||s.mode==='guard')
  if(idle){
   // Explorer lifts a visor hand. The former commander answers with a bow.
   if(k)arm('R',V(.042,.286,1.251),V(1,.18,-1),V(-1,-.18,.46),sign)
   else arm('R',V(.146,.238,1.557),V(1,.4,-.5),V(-1,.07,.28),sign)
   arm('L',V(-.273,.148,1.012),V(-1,-.88,-1),V(.25,-.16,-1),(.65+.32*sign)*(preview?1:smooth(rest/.34)))
  }
  if(run)for(const side of ['L','R']){
   const b=side==='R'?1:-1,r=-b*wave
   arm(side,V(b*(k?.26:.236),.135+r*(k?.22:.265),1.065+.174*r),V(b*.21,-1,-1),V(-b*.18,1,.38+.51*r),k?.83:.69)
  }
  if(response&&foot){
   // Bank around the lumbar joint without changing any lower-body anchor.
   const turn=response.bank*(k?.091:.176)
   const land=response.impact*(k?.198:.115)
   const q=Q().setFromEuler(new T.Euler(-land,turn,-turn*.44))
   const pivot=at('lumbar').p
   for(const a of joints){
    if(/^(pelvis|lumbar|thigh|shank|hipFold|kneeFold|foot|toes)/.test(a.id))continue
    a.p.sub(pivot).applyQuaternion(q).add(pivot);a.q.premultiply(q)
   }
   at('head').q.premultiply(Q().setFromAxisAngle(V(0,0,1),-turn*1.8))
  }
  for(const [i,o] of locks.entries()){
   o.rotation.x=(run?-.41:-.08)+.079*Math.sin(t*4+i*.41)+(run?.13*Math.cos(phase*2-i*.18):0)
   o.rotation.y=(k?.055:.114)*Math.sin(3.5*t+i*.27)+yaw*.3
  }
  for(const a of joints){
   if(a.id.startsWith('cloak_')){
    const w=smooth((1.37-a.head.z)/.48)
    a.p.x+=w*(k?.026:.065)*Math.sin(4*t+a.head.z*7)
    a.p.y-=w*(run?(k?.11:.22)+.046*Math.sin(phase*2+a.head.z*4):.044)
    a.p.z+=w*(run?(k?.054:.13)+.05*Math.cos(phase*2):.017*Math.sin(4*t))
   }
   const off=a.p.clone().sub(a.head.clone().applyQuaternion(a.q))
   a.bone.matrix.compose(off,a.q,unit);a.bone.matrixWorldNeedsUpdate=true
  }
 }
}
