 scene.background=new T.Color(0xfee2ae)
 scene.fog=new T.FogExp2(0xffefc9,.028)
 const sky=new T.Mesh(new T.SphereGeometry(91,48,24),new T.ShaderMaterial({
  side:T.BackSide,depthWrite:false,uniforms:{drama:lighting9.enabled},
  vertexShader:'varying vec3 d;void main(){d=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader:`uniform float drama;varying vec3 d;void main(){
   vec3 v=normalize(d);float h=max(0.,v.z);
   vec3 col=mix(vec3(1.,.924,.74),vec3(.375,.82,.908),smoothstep(-.02,.26,h));
   col=mix(col,vec3(.12,.337,.667),smoothstep(.18,.80,h));
   float glow=max(0.,dot(v,normalize(vec3(-.91,.31,.215))));
   if(drama>.5){
    col=mix(vec3(.98,.66,.52),vec3(.79,.36,.48),smoothstep(.0,.19,h));
    col=mix(col,vec3(.15,.16,.4),smoothstep(.1,.46,h));
    col+=vec3(.6,.26,.078)*pow(glow,9.);
   }
   col+=vec3(1.,.64,.17)*(.8*pow(glow,36.)+.45*pow(glow,150.)+step(.9984,glow));
   gl_FragColor=vec4(col,1.);}`}))
 scene.add(sky)
 let seed=846111
 const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
 const isle=group(),deck=group(),flowers=group()
 flowers.userData.botany=true
 const polar=(r,a,z)=>V(Math.sin(a)*r,Math.cos(a)*r,z)
 // Distant Lagoona. A broken ring of cliffs leaves a navigable sea horizon.
 pin(isle,0x43b9c6,76,V(0,0,-2.6),V(0,0,-1.84),76,80)
 for(let i=0;i<410;i++){
  const p=polar(5+random()*34,random()*tau,-1.827)
  box(isle,[0x88e0d6,0xe4f8d4,0x76d2cd][i%3],p,.38+random()*2,.048,.012).rotation.z=-.32
 }
 for(let i=0;i<36;i++){
  const a=tau*i/36
  const pos=polar(20+random()*17,a,0),h=(2+random()*6)*(.65+.44*Math.sin(a*4))
  const r=1.2+random()*3.3
  pin(isle,i%2?0x506e84:0x577f85,r*1.5,along(pos,up,-2.5),along(pos,up,h),r*.62,7)
  pin(isle,0x6c9e89,r*.74,along(pos,up,h-.43),along(pos,up,h+.4),r*.54,9)
  for(let j=0;j<6;j++){
   const p=pos.clone().add(V(random()*r-r*.5,random()*r-r*.5,h+.21))
   pin(isle,0x377875,.426,p,along(p,up,random()*1.9+.46),.019,8)
  }
  if(i%4===0){
   const p=along(pos,up,h+.3)
   pin(isle,0xffe4ac,.67,p,along(p,up,3),.45)
   pin(isle,0xa5403b,.86,along(p,up,3),along(p,up,4.66),0)
  }
 }
 for(let i=0;i<20;i++){
  const p=polar(28+random()*14,random()*tau,5+random()*9)
  for(let j=0;j<6;j++){
   const q=p.clone().add(V(j*1.43,Math.sin(i)*j*1.27,.7*Math.sin(j*.75)))
   oval(isle,0xfff9df,q,2.39,1.96,random()*1.36+.6)
  }
 }
 pack(isle)
 // Limestone practice roundel.
 const disc=(o,c,p,r,depth=.01,n=80)=>pin(o,c,r,along(p,up,-depth),p,r,n)
 const ring=(o,c,p,r,b)=>{
  const g=new T.RingGeometry(r-b,r,96)
  const m=mesh(o,g,c);m.position.copy(p);return m
 }
 disc(deck,0x80615a,V(0,0,-.16),4.1,2.1)
 disc(deck,0xfbe0a3,V(0,0,-.045),4.13,.13)
 disc(deck,0xe8bc85,V(0,0,-.01),4.02,.08)
 disc(deck,0xc58352,V(),3.95)
 for(let j=0;j<3;j++){
  const n=12+12*j
  for(let i=0;i<n;i++){
   const a=i*tau/n+j*.06,b=(i+1)*tau/n+j*.06
   const m=mesh(deck,new T.RingGeometry(.02+1.29*j,1.295+j*1.29,7,1,a+.003,b-a-.006),[0xf7d6a0,0xf7dba9,0xf6ce98,0xf6d8a4][i%4])
   m.position.z=.002
  }
 }
 for(const r of [1.89,2.025,3.53,3.76,3.9])ring(deck,r===2.025||r===3.76?0xba7752:0x976253,V(0,0,.004),r,r===2.025?.069:.024)
 for(let i=0;i<64;i++){
  const a=i*tau/64
  box(deck,i%4?0xd19257:0x845244,polar(3.64,a,.006),.044,i%4?.068:.18,.003).rotation.z=-a
  if(i%8===0)tri(deck,0xd29b61,[polar(1.8,a,.005),polar(2.14,a-.05,.005),polar(3.13,a,.005),polar(1.8,a,.005),polar(2.14,a+.05,.005),polar(3.13,a,.005)])
 }
 // Pier and the suspended straw target. The rope hangs clear of the rail.
 box(deck,wood,V(0,8.98,-.2),6.7,2.1,.34)
 for(let i=-13;i<=13;i++)box(deck,i%2?0xb35e37:0xc97b4a,V(i*.25,8.98,-.024),.244,2.18,.11)
 for(const k of [-1,1]){
  for(const y of [8.23,9.82])pin(deck,wood,.148,V(k*3.02,y,-2.1),V(k*3.02,y,.69))
  pin(deck,wood,.119,V(k*2.69,9.42,-.5),V(k*2.69,9.42,3.16))
  pin(deck,gold,.139,V(k*2.69,9.42,2.73),V(k*2.69,9.42,2.91))
  pin(deck,plum,.165,V(k*2.69,9.42,3.06),V(k*2.69,9.42,3.51),0)
 }
 box(deck,wood,V(0,9.42,2.98),6.25,.19,.156)
 box(deck,gold,V(0,9.32,2.98),6.12,.022,.029)
 const boss=group()
 for(const [i,r] of [ .872,.804,.729,.56,.405,.334,.188,.162,.052].entries()){
  pin(boss,[wood,cream,0x19485b,cream,navy,0xf7e6ba,brass,0xd62a32,0xffd875][i],r,V(0,-.018*i,0),V(0,.083-.018*i,0),r,64)
 }
 pack(boss)
 const hanger=rod(scene,navy,.023)
 const rail=group()
 // Local training crane and copper plummet.
 const post=V(-2.67,A.rope.y,0)
 pin(rail,wood,.083,post,along(post,up,2.97))
 for(const h of [.01,.22,2.45,2.78,2.94])pin(rail,h===.01?navy:gold,.106,along(post,up,h),along(post,up,h+.07))
 box(rail,wood,V(-1.28,A.rope.y,2.76),3.15,.122,.114)
 box(rail,brass,V(-1.28,A.rope.y-.055,2.74),3.16,.04,.06)
 pin(rail,wood,.055,along(post,up,2.1),V(-2.03,A.rope.y,2.74))
 pin(rail,gold,.057,along(A.rope,up,2.67),along(A.rope,up,2.826))
 pack(rail)
 const topCord=rod(scene,0x98502a,.018),bottomCord=rod(scene,0xaf6e38,.018)
 const rope9=topCord(V(),up),cord9=bottomCord(V(),up),boss9=hanger(V(),up)
 const bob=group()
 oval(bob,0xa33027,V(),.129,.129,.152)
 for(const z of [-.09,0,.09])pin(bob,z?brass:gold,z?.106:.132,V(0,0,z-.012),V(0,0,z+.012))
 pin(bob,navy,.039,V(0,0,-.14),V(0,0,-.27),.069)
 pack(bob)
 // Windbreak, pennants, flowering trees and coastal grasses.
 const flags=[]
 for(let i=0;i<20;i++){
  const a=i*tau/20
  if(i<2||i>18)continue
  const p=polar(3.96,a,0)
  pin(deck,wood,.074,along(p,up,-.03),along(p,up,.63))
  pin(deck,brass,.09,along(p,up,.53),along(p,up,.59))
  oval(deck,gold,along(p,up,.657),.082)
  if(i>2)for(const h of [.21,.49])pin(deck,h>.3?wood:brass,.037,along(p,up,h),polar(3.96,a-tau/20,h))
  if(i%4!==2)continue
  const b=polar(4.49,a,0)
  pin(deck,wood,.052,along(b,up,-2),along(b,up,3.87))
  pin(deck,gold,.111,along(b,up,3.74),along(b,up,4.15),0)
  const flag=group()
  flag.position.copy(along(b,up,3.7))
  for(let n=0;n<2;n++){
   const c=n?gold:i%8===2?ruby:jade,h=n?-.36:0
   tri(flag,c,[V(0,0,h),V(0,0,h-(n?.067:.6)),V(n?.78:1.44,0,-.24)])
  }
  flags.push(flag)
 }
 for(let i=0;i<19;i++){
  const a=.73+i*.26,p=polar(6.5+random()*3,a,-.05)
  pin(flowers,0x517666,2.5,along(p,up,-2.2),p,1.66)
  oval(flowers,0x779c55,p,1.81,2.15,.49)
  for(let j=0;j<36;j++){
   const q=p.clone().add(polar(1.7*random(),random()*tau,.31))
   const u=.025+random()*.105
   oval(flowers,[0xffdb86,0x4a9066,0x91bd5b,0xed8674][j%4],q,u,.085,u)
  }
  if(i%3!==1)continue
  const root=along(p,up,.14),fork=root.clone().add(V(.45,.17,1.58))
  pin(flowers,0x653647,.24,root,fork,.117)
  for(let j=0;j<7;j++){
   const end=along(fork,polar(1.55,tau*j/7,.62+random()*1.49),1)
   pin(flowers,0x6c374b,.083,fork,end,.026)
   for(let n=0;n<10;n++){
    const b=end.clone().add(polar(random()*.96,random()*tau,random()*.74))
    oval(flowers,[0xd46772,0xee8790,0xffb6ad,0xffced1,0xf5948c][Math.floor((b.z-end.z)*6.6)],b,.34+random()*.36,.61,.37)
   }
  }
 }
 for(let i=0;i<520;i++){
  const b=.64+random()*5.02,r=4.14+random()*.66,p=polar(r,b,-.19)
  const c=V(.1*random(),0,.3+.18*random())
  tri(flowers,[0x84b35d,0x97c459,0x3a8863,0x56aa67][i%4],[p,along(p,xAxis,.054),p.clone().add(c)])
  if(i%4===0){
   const top=p.clone().add(c);for(let j=0;j<5;j++)oval(flowers,i%12?0xffefe2:0xffc541,top.clone().add(polar(.037,j*1.257,.01*Math.sin(j))),.032,.031,.021)
   oval(flowers,0xfa9542,top,.028)
  }
 }
 const streak=rod(scene,0xffefab,.006,.022),flare=oval(scene,0xfffee1,V(),.035)
 pack(deck);pack(flowers)
 const dust=Array.from({length:38},(_,i)=>oval(scene,i%2?0xffc2af:0xffe1c3,V(),.033,.012,.018))
 const ao=(x,y,z,w,d,opacity)=>{
  const m=mesh(scene,new T.CircleGeometry(1,32),new T.MeshBasicMaterial({color:0x713447,transparent:true,opacity,depthWrite:false}))
  m.scale.set(w,d,1);m.position.set(x,y,z);return m
 }
 const shade9=ao(.23,-.036,.009,.753,.285,.14);shade9.rotation.z=-.29
 const feet=[-1,1].map(k=>ao(k*.218,-k*.194+.068,.011,.124,.211,.37))
 const weightShade=ao(0,A.rope.y,.011,.16,.092,.22)
 const flecks=Array.from({length:22},(_,i)=>oval(scene,i%3?cream:gold,V(),.029,.019,.017))
 const after=Array.from({length:6},(_,i)=>{
  const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(new Float32Array(12),3));g.setIndex([0,1,2,1,3,2])
  const m=mesh(scene,g,new T.MeshBasicMaterial({color:i%2?0xffffcc:0xfff4a0,transparent:true,opacity:.026+.05*i,depthWrite:false,side:T.DoubleSide}))
  m.frustumCulled=false;return m
 })
 function update(s,p){
  const w=A.wind(s.t),t=s.t/60
  const arrow=s.shots.at(-1)
  flare.visible=!!arrow?.live
  if(flare.visible){
   const n=arrow.v.clone().normalize()
   streak(along(arrow.pos,n,-.62),arrow.pos).visible=true;flare.position.copy(along(arrow.pos,n,.807))
  }else streak(V(),up).visible=false
  const c=s.cut,dt=c?(s.t-c.t)/60:0,broken=c!=null,fall=broken?Math.min(.32,dt*dt*4.905):0
  const top=along(A.rope,up,2.7),end=along(A.rope,up,c?c.z:.51)
  if(c){end.x=.17*Math.sin(dt*6.8)*Math.exp(-dt*1.46);end.z+=Math.min(1.3,dt*.46)}
  topCord(top,end)
  const drop=V(broken?.57*ease(dt/.82):0,A.rope.y,.486-fall)
  bob.position.copy(drop);bob.rotation.y=broken?-1.38*ease(dt/.45):0
  weightShade.position.x=drop.x
  bottomCord(drop,broken?vec(along(A.rope,up,c.z),along(drop,xAxis,-.438),ease(dt/.46)):end).visible=broken
  boss.position.copy(A.target(s.t));hanger(along(boss.position,up,.82),V(boss.position.x,9.42,2.963))
  feet[0].position.y=.278+.094*p.draw
  const flash=s.hit?.score&&s.hit.t>(s.cut?.t||0)?s.hit:null,life=flash?(s.t-flash.t)/60:c?dt:9
  for(const [i,m] of flecks.entries()){
   m.visible=life<.54
   if(!m.visible)continue
   m.position.copy(flash?A.target(s.t):along(A.rope,up,c.z))
   m.position.addScaledVector(V(Math.sin(i*12.3)*1.7,Math.cos(i*7.41)*1.36,Math.sin(i)*2+.87-4*life),life)
   m.scale.setScalar(.032*(1-life/.54))
  }
  for(const [i,m] of after.entries()){
   const [a,b]=s.trail.slice(i,i+2)
   m.visible=!!b&&s.action==='cut'&&s.age>=13&&s.age<36
   if(!m.visible)continue
   const v=m.geometry.attributes.position
   for(const [j,x] of [vec(...a,.18),a[1],vec(...b,.18),b[1]].entries())v.setXYZ(j,x.x,x.y,x.z)
   v.needsUpdate=true
  }
  flags.forEach((g,i)=>{g.rotation.z=.45+.16*Math.sin(t*3+i)+w[0]*.076;g.rotation.x=.22*Math.sin(t*6+i)})
  dust.forEach((m,i)=>{
   m.position.set(((i*3.76+t*w[0]*.32)%11)-5.5,Math.sin(i*636.1)*5+2,3.76-(t*.33+i*1.33)%3.6)
   m.rotation.set(t+i,3*t+i*2,4*t)
  })
 }
