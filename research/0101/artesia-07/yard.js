// Coordinates stay in the simulation's Z-up space through projection.
function yard9(renderer,A){
 const {V,Q,turn,hinge,along,vec,unit,ease}=A
 const scene=new T.Scene(),cam=new T.PerspectiveCamera(34,1,.025,118)
 cam.up.set(0,0,1)
 const navy=0x212036,gold=0xeaa342,brass=0x99552d,cream=0xffedb0,plum=0x502239,
  jade=0x16737c,wood=0x824135,ruby=0xc93835,tau=2*Math.PI,up=V(0,0,1),yAxis=V(0,1,0),xAxis=V(1,0,0)
 const group=(o=scene)=>{const g=new T.Group();o.add(g);return g}
 const mat=new Map()
 function mesh(o,g,c){
  if(!c.isMaterial&&!mat.has(c))mat.set(c,new T.MeshBasicMaterial({color:c,side:T.DoubleSide}))
  const m=new T.Mesh(g,c.isMaterial?c:mat.get(c));o.add(m);return m
 }
 const sphere=new T.SphereGeometry(1,16,12),bud=new T.SphereGeometry(1,8,6),cube=new T.BoxGeometry(1,1,1)
 function oval(o,c,p,w,d=w,h=w){
  const m=mesh(o,o.userData.botany?bud:sphere,c);m.position.copy(p);m.scale.set(w,d,h);return m
 }
 function box(o,c,p,w,d,h){
  const m=mesh(o,cube,c);m.position.copy(p);m.scale.set(w,d,h);return m
 }
 function rod(o,c,r,R=r,n=10){
  const m=mesh(o,new T.CylinderGeometry(R,r,1,n),c)
  return (a,b)=>{
   const v=b.clone().sub(a)
   m.position.lerpVectors(a,b,.5);m.scale.y=Math.max(.00001,v.length())
   m.quaternion.setFromUnitVectors(yAxis,v.normalize());return m
  }
 }
 function pin(o,c,r,a,b,R=r,n=10){return rod(o,c,r,R,n)(a,b)}
 function line(o,c,points,r){
  return mesh(o,new T.TubeGeometry(new T.CatmullRomCurve3(points),18,r,6),c)
 }
 function tri(o,c,points){
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(points.flatMap(p=>p.toArray()),3))
  return mesh(o,g,c)
 }
 // One vertex-colour buffer per rigid assembly.
 function pack(g){
  let vc=0,ic=0,vi=0,ii=0
  g.traverse(m=>{
   if(!m.isMesh)return
   const geo=m.geometry,n=geo.attributes.position.count;vc+=n;ic+=geo.index?geo.index.count:n
  })
  const vertices=new Float32Array(vc*3),colors=new Float32Array(vc*3)
  const indices=vc>65535?new Uint32Array(ic):new Uint16Array(ic),inv=g.matrixWorld.clone()
  g.updateWorldMatrix(true,true);inv.copy(g.matrixWorld).invert()
  g.traverse(m=>{
   if(!m.isMesh)return
   const geo=m.geometry,attr=geo.attributes.position,index=geo.index
   const start=vi,local=inv.clone().multiply(m.matrixWorld),v=V()
   for(let i=0;i<attr.count;i++){
    v.fromBufferAttribute(attr,i).applyMatrix4(local);v.toArray(vertices,vi*3)
    m.material.color.toArray(colors,vi*3);vi++
   }
   for(let i=0;i<(index?index.count:attr.count);i++)indices[ii++]=start+(index?index.getX(i):i)
  })
  g.clear()
  const geo=new T.BufferGeometry()
  for(const [name,arr] of [['position',vertices],['color',colors]])geo.setAttribute(name,new T.BufferAttribute(arr,3))
  geo.setIndex(new T.BufferAttribute(indices,1));mesh(g,geo,new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide}))
  return g
 }
 const align=(g,p,dir)=>{g.position.copy(p);g.quaternion.setFromUnitVectors(up,dir)}
 const actor=figurePlayer(scene,'artesia'),wardrobe=dress8(actor),joint=actor.at
 actor.root.rotation.x=0
 const geometry=actor.skin.geometry,attr=geometry.attributes.skinIndex,kept=[]
 const body=castCache.get('artesia').bones
 // The old blade and open hands share the hand channels. Keep both sleeves.
 for(let i=0;i<geometry.index.count;i+=3){
  const a=geometry.index.getX(i)
  if(!/^(hand|thumb|index|middle|ring|little)/.test(body[attr.getX(a)].id))
   kept.push(a,geometry.index.getX(i+1),geometry.index.getX(i+2))
 }
 geometry.setIndex(kept)
 const sword=group(),scabbard=group(),quiver=group()
 pin(sword,navy,.019,V(0,0,-.115),V(0,0,.116))
 for(let i=0;i<8;i++)pin(sword,i%2?gold:brass,.020,V(0,0,i*.022-.084),V(0,0,i*.022-.077))
 oval(sword,gold,V(0,0,-.114),.037,.037,.045)
 oval(sword,jade,V(0,0,-.139),.024)
 for(let i of [-1,1]){
  line(sword,gold,[V(0,0,.103),V(i*.11,0,.121),V(i*.176,0,.077)],.018)
  oval(sword,cream,V(i*.176,0,.077),.021)
  for(let j of [-1,1]){
   const a=V(0,j*.013,.116),b=V(.048*i,0,.116),c=V(.032*i,0,.772),d=V(0,j*.009,.772),end=V(0,0,.894)
   tri(sword,i===j?0xf5ffff:0x7799ba,[a,b,c,a,c,d,d,c,end])
   pin(sword,0xecffff,.0035,b,c);pin(sword,cream,.003,c,end,.0003)
  }
 }
 oval(sword,brass,V(0,0,.105),.064,.043,.061)
 oval(sword,gold,V(0,0,.116),.053,.047,.05)
 oval(sword,0x169aaa,V(0,0,.119),.03,.054,.031)
 pin(scabbard,navy,.043,V(),V(0,0,-.81),.028)
 for(let z of [0,-.066,-.728,-.769])pin(scabbard,gold,z<-.5?.034:.05,V(0,0,z),V(0,0,z-.026))
 pin(scabbard,brass,.034,V(0,0,-.79),V(0,0,-.837),.006)
 pin(quiver,plum,.074,V(0,0,-.61),V(0,0,-.16),.098)
 for(let z of [-.59,-.24,-.173])pin(quiver,gold,z<-.5?.081:.103,V(0,0,z),V(0,0,z+.018))
 function shaft(o,stock=false){
  const g=group(o);pin(g,0xd89c52,.010,V(),V(0,0,.755))
  pin(g,cream,.012,V(0,0,.718),V(0,0,.751))
  pin(g,0x2d4358,.027,V(0,0,.746),V(0,0,.807),0,5)
  for(let i of [-1,1]){
   tri(g,i===1?ruby:cream,[V(0,0,.03),V(i*.043,0,.012),V(i*.018,0,.155),V(0,0,.03),V(i*.018,0,.155),V(0,0,.168)])
  }
  if(stock)g.rotation.x=Math.PI
  return pack(g)
 }
 for(let i=0;i<3;i++){
  const g=shaft(quiver,true);g.position.set(.035*(i-1),0,.023*i);g.rotation.y=.074*(1-i)
 }
 // Keep the separately batched arrows' colours by batching the case first at render time.
 pack(sword);pack(scabbard)
 const onString=shaft(scene),arrows=Array.from({length:10},()=>shaft(scene))
 const bow=group(),limbs=[]
 pin(bow,plum,.021,V(0,0,-.134),V(0,0,.124))
 for(const k of [-1,1]){
  pin(bow,gold,.031,V(0,0,k*.069),V(0,0,k*.134),.024)
  const sections=Array.from({length:17},(_,i)=>rod(bow,i===0||i===7||i===14?gold:i>14?cream:i<7?0x6f2635:navy,.026-.00096*i,.025-.00096*i))
  const inlay=sections.map(()=>rod(bow,0xfac668,.005))
  const string=rod(bow,0xffefc4,.003)
  limbs.push(p=>{
   let prev=V(0,0,k*.12)
   for(let i=0;i<sections.length;i++){
    const u=(i+1)/17
    const y=.068*Math.sin(u*4.46)-.064*u*u-.171*p.pull*u*u+.047*ease((u-.83)/.17)
    const z=k*(.12+u*(.645-.075*p.pull))
    const end=V(0,y,z);sections[i](prev,end)
    inlay[i](along(prev,yAxis,.021-.00085*i),along(end,yAxis,.021-.00085*i));prev=end
   }
   string(prev,p.string.clone().sub(bow.position).applyQuaternion(bow.quaternion.clone().invert()))
  })
 }
 const hands={}
 for(const side of ['L','R']){
  const hand=group(),cuff=rod(scene,0x492239,.038,.043),trim=rod(scene,gold,.043)
  oval(hand,0x502031,V(0,-.012,0),.048,.047,.063)
  const digits=[]
  for(let i=0;i<4;i++){
   const z=.037-.024*i,g=group(hand)
   g.position.set(side==='L'?-.028:.028,.016,z)
   const sign=side==='L'?1:-1
   line(g,0x652338,[V(),V(.02*sign,.022,0),V(.052*sign,.02,0),V(.064*sign,-.005,0)],.0118)
   digits.push(g)
  }
  oval(hand,0x792f39,V(side==='L'?.042:-.042,.003,.027),.019,.042,.02)
  hands[side]=(s,p,arm)=>{
   const {grip,wrist,elbow}=arm
   cuff(along(wrist,elbow.clone().sub(wrist).normalize(),.025),grip)
   trim(wrist,vec(wrist,grip,.18))
   align(hand,grip,side==='R'&&p.inHand?p.blade:side==='L'?p.bowUp:up)
   digits.forEach((g,i)=>g.rotation.z=side==='R'&&p.shot?-(.87+i*.12)*p.loose:0)
  }
 }
 function rig(s,p){
  const set=(name,x,q)=>{const a=joint(name);a.p.copy(x);a.q.copy(q)}
  const direct=(name,x,y)=>{
   const a=joint(name);a.p.copy(x);a.q.setFromUnitVectors(a.axis.clone().normalize(),y.clone().sub(x).normalize());return a.q
  }
  const lower=turn(p.yaw*.28)
  for(const {id} of body){
   const a=joint(id),upper=/^(torso|neck|head|clavicle|cloak_)/.test(id)
   const q=upper?p.spine:id==='lumbar'?lower.clone().slerp(p.spine,.7):lower
   set(id,a.head.clone().sub(V(0,0,.949)).applyQuaternion(q).add(p.hip),q)
  }
  const look=-Math.atan2(p.sight.x,p.sight.y)*p.focus
  const nod=.087-(s.bowHead||0)+p.focus*(Math.asin(p.sight.z)-.035)-.089*p.impact
  const watch=turn(look+p.torque*(s.k?.085:.17)).multiply(Q().setFromAxisAngle(xAxis,nod))
  set('head',p.head,watch);joint('neck').q.slerp(watch,.6)
  for(const side of ['L','R']){
   const k=side==='R'?1:-1,arm=k>0?p.r:p.l
   const u=direct('upperArm'+side,arm.start,arm.elbow),l=direct('foreArm'+side,arm.elbow,arm.wrist)
   set('shoulderFold'+side,arm.start,u);set('elbowFold'+side,arm.elbow,u.clone().slerp(l,.5))
   set('hand'+side,arm.wrist,l);hands[side](s,p,arm)
   const thigh=joint('thigh'+side),ankle=s.fight?ankle9(s,k):V(k*.218,-k*.194+.057+(k<0?p.draw*.094:0),.048)
   const [knee]=hinge(thigh.p,ankle,V(k*.46,1,0),.446,.47)
   const qa=direct('thigh'+side,thigh.p,knee),qb=direct('shank'+side,knee,ankle)
   set('hipFold'+side,thigh.p,qa);set('kneeFold'+side,knee,qa.clone().slerp(qb,.5))
   const foot=joint('foot'+side),qf=turn(-k*(k>0?.67:.16))
   set('foot'+side,ankle,qf);set('toes'+side,ankle.clone().add(foot.axis.clone().applyQuaternion(qf)),qf)
  }
  for(const {id} of body)if(id.startsWith('cloak_')){
   const j=joint(id),w=cap((1.33-j.head.z)*2.2)
   j.p.x+=w*(p.torque*.17+.022*A.wind(s.t)[0]);j.p.y-=w*(.09+.105*p.impact);j.p.z+=w*.08*p.impact
  }
  wardrobe.act(s.k,s.t/60,{mode:'guard',hit:s.move==='hurt',clock:30,step:0,vx:0,vz:0},'idle')
  align(sword,p.pommel,p.blade);align(scabbard,p.mouth,p.scab)
  align(quiver,p.quiver,V(.32,-.06,.945).normalize())
  const x=p.bowDir.clone().cross(p.bowUp).normalize()
  bow.position.copy(p.bowGrip)
  bow.quaternion.setFromRotationMatrix(new T.Matrix4().makeBasis(x,p.bowUp.clone().cross(x),p.bowUp))
  limbs.forEach(fn=>fn(p))
  onString.visible=p.hasArrow
  if(p.hasArrow)align(onString,p.r.grip,p.shaftDir)
  arrows.forEach((g,i)=>{
   const h=s.shots[i];g.visible=!!h&&(h.stuck||h.live)
   if(g.visible){
    const d=h.v.clone().normalize(),pos=h.stuck?along(A.target(s.t).add(h.offset),d,-.742):h.pos
    align(g,pos,d)
   }
  })
 }
 const troupe=group();for(const m of [...scene.children])if(m!==troupe)troupe.add(m)
 // SCENERY
 // SPARRING
 lighting9.bind(scene)
 function lightYard9(s){
  const flash=s.flash
  const impact=flash?Math.max(0,1-(s.frame-flash.frame)/15):0
  scene.fog.color.setHex(lighting9.enabled.value?0xc28894:0xffefc9)
  lighting9.focus(cam,[-.91,.31,.42],[1.49,1.03,.63],[.53,.44,.68],
   impact?flash.at.toArray():[0,0,0],[.69,.92,1.28],.56*impact)
  lighting9.pass9(renderer,scene,cam,[1.08,.974,.93],.29,.24)
 }
 function draw(s,view={}){
  show9(false)
  const p=A.solve(s);rig(s,p);update(s,p)
  const w=innerWidth,h=innerHeight,ratio=view.film?1:Math.min(devicePixelRatio||1,1.45,1680/w)
  if(renderer.domElement.width!==Math.round(w*ratio)||renderer.domElement.height!==Math.round(h*ratio))renderer.setSize(Math.round(w*ratio),Math.round(h*ratio),false)
  const portrait=w/h<.85
  const t=s.t,mode=view.mode||'director'
  const loose=s.action==='loose',follow=loose?ease((s.age-4)/17)*(1-ease((s.age-31)/17)):0
  const blend=s.demo?ease((t-471)/84)*(1-ease((t-609)/94)):p.focus
  const forward=mode==='aim'?1:mode==='director'?blend:0
  const baseAngle=s.demo?.72+.43*ease(t/68)-.49*ease((t-90)/185)+.65*ease((t-305)/135):1.04
  const theta=(mode==='orbit'?view.yaw:baseAngle)*(1-forward)+forward*2.928
  const close=mode==='director'&&s.demo?ease((t-300)/110)*(1-ease((t-469)/66)):0
  const focus=mode==='orbit'?0:follow
  const scale=(view.zoom||1)*(portrait?Math.max(1.3,.87*h/w):1)
  const d=(4.93-.92*close-2.34*forward)*scale
  const eye=V(d*Math.sin(theta),.47+d*Math.cos(theta),1.42+.37*forward+.29*close+(view.pitch||0))
  const aim=V(.065,.45,1.006+.187*close).lerp(V(.14,5.35,1.41),ease((forward-.79)/.21))
  if(focus){
   const dest=A.target(t)
   eye.lerp(V(-.73,5.88,1.94),focus);aim.lerp(dest,focus)
  }
  cam.aspect=w/h;cam.fov=34;cam.updateProjectionMatrix()
  cam.position.copy(eye);cam.lookAt(aim)
  lightYard9(s)
  const spot=s.aim.clone().project(cam)
  return {x:(1+spot.x)*.5*w,y:(1-spot.y)*.5*h,front:forward>.94&&focus<.05&&spot.z<1,draw:p.pull}
 }
 return {draw,duel9}
}
