 // The brass companion shares Artesia's reach and timing. Its plates ride
 // rigid links, while the face, pennants and skirt follow the torso.
 const ringStage=group(),guardModel=group(ringStage)
 const pearl=0xffefd0,ice=0x9aece1,blue=0x18364f,lagoon=0x075368,teal=0x0b898b,
  black=0x112336,metal=0xc8823b,mint=0x53d5bd
 const oval9=(g,c,x,y,z,a,b,d)=>oval(g,c,V(x,y,z),a,b,d)
 const section=(g,c,z,h,w,d,w2=w)=>{
  const m=pin(g,c,w,V(0,0,z),V(0,0,z+h),w2,16)
  m.scale.z=d/w;return m
 }
 const helm=group(guardModel),chest=group(guardModel),belt=group(guardModel)
 oval9(helm,blue,0,0,.073,.146,.135,.156)
 oval9(helm,black,0,.052,.082,.15,.114,.139)
 oval9(helm,gold,0,-.003,.13,.167,.176,.118)
 oval9(helm,pearl,0,-.005,.14,.162,.173,.12)
 oval9(helm,lagoon,0,-.066,.067,.161,.104,.137)
 line(helm,metal,[V(-.159,.053,.128),V(0,.182,.147),V(.159,.053,.128)],.012)
 line(helm,mint,[V(-.12,.101,.098),V(0,.17,.086),V(.12,.101,.098)],.009)
 oval9(helm,0xf9ffff,0,.173,.09,.013,.008,.031)
 for(let k of [-1,1]){
  oval9(helm,gold,k*.146,0,.077,.033,.063,.063)
  oval9(helm,jade,k*.16,.003,.077,.026,.043,.043)
  for(let i=0;i<3;i++){
   const tip=V(k*(.202+i*.024),-.138-.066*i,.334-i*.065)
   pin(helm,i===0?cream:gold,.035,V(k*.14,-.02,.099-i*.009),tip,.002,6)
  }
  tri(helm,pearl,[V(k*.153,.076,.12),V(k*.131,.043,-.013),V(k*.067,.152,-.04)])
  tri(helm,metal,[V(k*.153,.076,.12),V(k*.067,.152,-.04),V(k*.084,.148,.063)])
 }
 pin(helm,metal,.018,V(0,.184,.13),V(0,.061,.26),.012)
 pin(helm,teal,.046,V(0,-.041,.239),V(0,-.18,.315),.079)
 line(helm,teal,[V(0,-.12,.30),V(0,-.275,.29),V(.02,-.33,.219),V(.03,-.44,.17)],.042)
 line(helm,mint,[V(0,-.12,.337),V(0,-.28,.333),V(.02,-.353,.25),V(.03,-.447,.174)],.009)
 pack(helm)
 section(chest,blue,.04,.37,.13,.126,.209)
 section(chest,navy,.32,.22,.102,.106,.079)
 for(let j=0;j<3;j++){
  section(chest,j===2?teal:lagoon,.144+j*.061,.087,.143+j*.014,.138,.194+j*.012)
  section(chest,gold,.14+j*.061,.013,.149+j*.014,.142)
 }
 oval9(chest,lagoon,0,.012,.331,.233,.158,.145)
 oval9(chest,blue,0,0,.42,.207,.174,.086)
 for(const k of [-1,1]){
  for(let i=0;i<3;i++){
   line(chest,i?metal:cream,[V(0,.185,.306-i*.027),V(k*.096,.165,.327-i*.026),V(k*(.211-i*.025),.079,.375-i*.031)],.008)
  }
  for(const [c,r,y] of [[metal,.062,.164],[gold,.051,.18],[black,.039,.191],[ice,.027,.197]])
   oval9(chest,c,0,k*y,.321,r,.017,r)
 }
 pack(chest)
 section(belt,navy,-.178,.301,.233,.168,.125)
 section(belt,black,.021,.081,.164,.143);section(belt,gold,.071,.015,.165,.144)
 for(let i=0;i<10;i++){
  const a=i*tau/10,root=group(belt)
  root.rotation.z=a
  const l=.227+.048*Math.cos(2*a)
  box(root,i%2?lagoon:blue,V(0,.174,-l/2),.118,.025,l).rotation.x=.36
  box(root,metal,V(0,.216,-l+.016),.124,.029,.017).rotation.x=.36
 }
 oval9(belt,gold,0,.142,.062,.061,.029,.066);oval9(belt,jade,0,.171,.061,.03,.012,.04);pack(belt)
 const extensions=[]
 for(let i=0;i<2;i++){
  const pieces=Array.from({length:10},()=>box(guardModel,i?teal:lagoon,V(),.076,.108,.014))
  extensions.push((f,p)=>{
   let root=p.point(.053-i*.091,-.115,1.385)
   for(const [j,m] of pieces.entries()){
    const x=.022*Math.cos(f.t*.09+i+j*.56),v=V(x,-.062,.025*Math.sin(f.t*.105-j*.58+i)-.016+i*.006)
    m.position.copy(root).addScaledVector(v,.52);m.quaternion.setFromUnitVectors(yAxis,v.clone().normalize())
    m.scale.x=.088*(1-j*.077)
    root.add(v)
   }
  })
 }
 const setLink=(o,a,b)=>{o.position.copy(a);o.quaternion.setFromUnitVectors(up,b.clone().sub(a).normalize());o.scale.z=a.distanceTo(b)}
 const parts=[]
 for(const side of [-1,1]){
  const pauldron=group(guardModel),elbow=group(guardModel),shin=group(guardModel)
  const thigh=group(guardModel),boot=group(guardModel),hand=group(guardModel),knee=group(guardModel)
  section(pauldron,black,0,1,.071,.071,.055)
  oval9(pauldron,teal,0,0,.065,.132,.142,.383)
  section(pauldron,gold,.183,.049,.145,.147)
  section(pauldron,pearl,-.146,.319,.095,.103,.143)
  section(pauldron,blue,.232,.108,.128,.133)
  section(pauldron,metal,.334,.031,.129,.133)
  oval9(elbow,black,0,0,0,.071,.071,.206)
  section(elbow,lagoon,.07,.93,.091,.08,.041)
  for(const z of [.106,.69,.84])section(elbow,z<.7?gold:cream,z,.061,.098-z*.049,.096-z*.036)
  oval9(hand,black,0,0,0,.062,.063,.078)
  section(thigh,blue,0,1,.103,.097,.07)
  oval9(knee,black,0,0,0,.079,.079,.079)
  oval9(knee,metal,0,.054,0,.062,.035,.092)
  section(shin,lagoon,0,1,.072,.085,.056)
  section(shin,teal,.134,.56,.09,.087,.062)
  section(shin,pearl,.028,.184,.093,.099,.091)
  for(const z of [.18,.74,.88])section(shin,gold,z,.044,.102-z*.044,.103-z*.044)
  oval9(boot,black,0,.043,.022,.084,.153,.066)
  oval9(boot,blue,0,.103,.036,.079,.117,.055)
  oval9(boot,metal,0,.175,.02,.075,.055,.042)
  for(const g of [pauldron,elbow,boot,thigh,shin,knee,hand])pack(g)
  parts.push((f,p)=>{
   const a=side>0?p.r:p.l
   setLink(pauldron,a.start,a.elbow);setLink(elbow,a.elbow,a.grip);hand.position.copy(a.grip)
   const hip=along(p.hip,xAxis,side*.107)
   const foot=ankle9(f,side)
   const [mid]=hinge(hip,foot,V(side*.48,1,0),.448,.468)
   setLink(thigh,hip,mid);setLink(shin,mid,foot);knee.position.copy(mid)
   boot.position.copy(foot);boot.rotation.z=-.36*side
  })
 }
 const buckler=group(guardModel),sabre=group(guardModel)
 for(const [r,y,c] of [[.274,.001,metal],[.265,.022,gold],[.242,.032,blue],[.215,.044,lagoon],[.146,.051,teal],[.104,.057,gold],[.082,.063,black],[.053,.069,mint]]){
  pin(buckler,c,r,V(0,y-.034,0),V(0,y,0),r*.99,28)
 }
 for(let i=0;i<8;i++){
  const g=group(buckler);g.rotation.y=tau*i/8
  tri(g,cream,[V(-.032,.062,.095),V(.032,.062,.095),V(0,.047,.207)])
  oval9(g,cream,0,.032,.252,.011,.012,.011)
 }
 pack(buckler)
 pin(sabre,black,.024,V(0,0,-.168),V(0,0,.13))
 oval9(sabre,gold,0,0,-.154,.036,.036,.056)
 oval9(sabre,metal,0,0,.118,.159,.052,.03)
 for(const k of [-1,1]){
  const a=V(k*.058,0,.13),b=V(k*.036,0,.693),c=V(0,0,.894)
  for(const j of [-1,1]){
   const u=V(0,j*.018,.13),v=V(0,j*.011,.71)
   tri(sabre,k*j>0?0x417993:0xb3fff1,[a,b,v,a,v,u,v,b,c])
  }
  pin(sabre,cream,.006,a,b);pin(sabre,ice,.006,b,c,.001)
 }
 pack(sabre)
 const rearShade=ao(.2,0,.01,.68,.245,.19),guards=[ao(0,0,.011,.113,.175,.35),ao(0,0,.011,.113,.175,.35)]
 const radiance=ring(ringStage,0xfff2a4,V(),.3,.035)
 const dust9=Array.from({length:22},(_,i)=>pin(ringStage,[0xafffff,0xfff4b2,0xe39736][i%3],.019,V(),V(0,1,0),0,5))
 const traces=[0,1].map(k=>Array.from({length:5},(_,i)=>{
  const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(new Float32Array(12),3));g.setIndex([0,1,2,1,3,2])
  const m=mesh(ringStage,g,new T.MeshBasicMaterial({color:k?0x6fffea:0xffd874,transparent:true,opacity:.12+.088*i,depthWrite:false,side:T.DoubleSide}))
  m.frustumCulled=false;return m
 }))
 function ankle9(f,k){
  const x=f.steps[k>0?1:0]
  return x.at.clone().sub(f.pos).applyQuaternion(turn(-f.yaw)).setZ(.048+x.rise)
 }
 function renderGuard(f){
  const p=f.pose
  guardModel.position.copy(f.pos);guardModel.rotation.z=f.yaw
  for(const fn of parts)fn(f,p)
  for(const fn of extensions)fn(f,p)
  helm.position.copy(p.head);helm.rotation.x=-f.bowHead+.105*f.recoil
  chest.position.copy(p.hip);chest.quaternion.copy(p.spine)
  belt.position.copy(p.hip);belt.rotation.z=p.yaw*.33
  buckler.position.copy(p.l.grip);buckler.rotation.z=p.yaw-.17-.76*f.load
  align(sabre,p.pommel,p.blade)
 }
 function show9(on){
  ringStage.visible=rearShade.visible=on;guards.forEach(m=>m.visible=on)
  for(const m of [rail,rope9,cord9,bob,weightShade,boss,boss9])m.visible=!on
  if(!on){
   troupe.position.set(0,0,0);troupe.rotation.z=0
   shade9.position.set(.23,-.036,.009)
   feet.forEach((m,i)=>m.position.set((i*2-1)*.218,.068-(i*2-1)*.194,.011))
  }
 }
 function duel9(s,view){
  const {h,e,flash}=s
  show9(true);rig(h,h.pose);update(h,h.pose)
  for(const m of [rope9,cord9,boss9,...after])m.visible=false
  troupe.position.copy(h.pos);troupe.rotation.z=h.yaw
  renderGuard(e)
  for(const [k,f] of [h,e].entries()){
   const shadow=k?rearShade:shade9
   shadow.position.copy(f.pos).add(V(.235,-.012,.009))
   for(const [j,step] of f.steps.entries())(k?guards:feet)[j].position.copy(step.at).setZ(.012)
   traces[k].forEach((m,i)=>{
    const a=f.trail[i],b=f.trail[i+1];m.visible=!!b
    if(b){
     const v=m.geometry.attributes.position
     for(const [j,x] of [vec(...a,.18),a[1],vec(...b,.18),b[1]].entries())v.setXYZ(j,x.x,x.y,x.z)
     v.needsUpdate=true
    }
   })
  }
  const age=flash?s.frame-flash.frame:500,u=age/23
  dust9.forEach((m,i)=>{
   m.visible=u<1
   if(!m.visible)return
   const n=V(Math.cos(i*1.61),Math.sin(i*2.68),Math.sin(i*.86)).normalize()
   m.position.copy(flash.at).addScaledVector(n,(.12+u)*(.25+(i%7)*.063));m.position.z-=u*u*.28
   m.scale.y=(1-u)*.194;m.quaternion.setFromUnitVectors(yAxis,n)
  })
  const w=innerWidth,H=innerHeight,ratio=view.film?1:Math.min(devicePixelRatio||1,1.45,1680/w)
  if(renderer.domElement.width!==Math.round(w*ratio)||renderer.domElement.height!==Math.round(H*ratio))renderer.setSize(Math.round(w*ratio),Math.round(H*ratio),false)
  const center=vec(h.pos,e.pos,.5).setZ(.945)
  const r=h.pos.distanceTo(e.pos)
  const side= Math.atan2(e.pos.y-h.pos.y,-(e.pos.x-h.pos.x))
  const angle=side+(view.yaw||0)+.29*Math.sin(.012*s.t-.86)
  const size=Math.max(4.91,(r+2.24)*1.75/(w/H))
  const focus=Math.min(5.65,size)
  const distance=(view.zoom||1)*focus*(1-Math.max(0,1-age/24)*.092)
  cam.aspect=w/H;cam.fov=360/Math.PI*Math.atan(Math.tan(17*Math.PI/180)*size/focus);cam.updateProjectionMatrix()
  cam.position.copy(center).add(V(Math.sin(angle)*distance,Math.cos(angle)*distance,(view.pitch||0)+.75+.29*Math.sin(.021*s.t)))
  cam.lookAt(center)
  radiance.visible=u<.72
  if(radiance.visible){radiance.position.copy(flash.at);radiance.quaternion.copy(cam.quaternion);radiance.scale.setScalar(.23+u*1.16)}
  renderer.render(scene,cam)
 }
