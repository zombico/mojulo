// Inside coast(), share geometry, lights, rig playback and the renderer.
const seaWorld=world
const vault=world=new T.Scene()
vault.fog=new T.FogExp2(0x184465,.028)
vault.background=new T.Color(0x112942)
put(vault,new T.HemisphereLight(0xc2edff,0x6683c0,1.67))
put(vault,new T.DirectionalLight(0xffedc8,2.05),-19,32,-10)
const stones=group(vault),ink=0x18324a,jade=0x357684,urn=0xd39044,bone=0xe6c891
const aqua='#65fff6',amber='#ffce61',flareRed='#ff6245',frost='#dafefa'
const salt=reefHeight
const tiles=[0x48667b,0x506e7f,0x567689,0x446279,0x577788,0x52798b]
let noise=6181
const roll=()=>((noise=Math.imul(noise,48271)>>>0)/4294967296)
function facet(p,col,x,y,z,r,thick=.055){
 return ring(p,col,x,y,z,r,thick)
}
function torch(p,x,y,z,size=1){
 const b=group(p,x,y,z);b.scale.setScalar(size)
 drum(b,ink,0,.5,0,.22,.37,1,7)
 drum(b,urn,0,1.1,0,.42,.24,.35,8)
 gem(b,amber,0,1.55,0,.33,.68,.33)
 gem(b,'#fff4a7',0,1.53,.18,.18,.46,.2)
}
function shaft(p,x,y,z,tall=5,w=.64){
 const b=group(p,x,y,z)
 drum(b,ink,0,tall*.5,0,w*.79,w,tall,9)
 for(let i=0;i<9;i++){
  const a=i*tau/9
  box(b,jade,Math.sin(a)*w*.83,tall*.5,Math.cos(a)*w*.83,.128,tall*.79,.128)
 }
 for(const k of [.054,.13,.87,.96])drum(b,k===.054||k===.96?jade:urn,0,tall*k,0,w*1.16,w*1.24,.23,9)
 gem(b,aqua,0,tall+.19,0,w*.36,w*.89,w*.36)
}
function colonnade(x,y,z,w,h){
 for(const k of [-1,1])shaft(stones,x+k*w,y,z,h,.65)
 for(let i=0;i<19;i++){
  const a=i*Math.PI/18
  box(stones,i%3?0x356473:0x437e88,x+w*Math.cos(a),y+h+w*Math.sin(a),z,.84,w*.184,1.12).rotation.z=a
  box(stones,i%3?urn:amber,x+(w-.44)*Math.cos(a),y+h+(w-.44)*Math.sin(a),z,.07,w*.156,1.18).rotation.z=a
 }
}
function rose(x,y,z,r){
 const b=group(stones,x,y,z)
 for(const [rad,col,w] of [[1,urn,.044],[.936,amber,.014],[.77,jade,.067],[.69,aqua,.02],[.31,urn,.07],[.28,amber,.055]]){
  ring(b,col,0,0,0,r*rad,w).rotation.x=0
 }
 for(let i=0;i<24;i++){
  const c=group(b);c.rotation.z=i*tau/24
  box(c,i%3?urn:amber,0,r*.85,0,.075,.16*r,.18)
  if(i%3===0)gem(c,i%6?jade:bone,0,.5*r,0,r*.115,r*.256,.19)
 }
 gem(b,aqua,0,0,0,.13*r,.27*r,.21)
}
for(const [i,[x,z,w,l]] of slabs.entries()){
 const cols=Math.ceil(w/1.55),rows=Math.ceil(l/1.55),dx=w/cols,dz=l/rows
 const h=salt(x,z)
 box(stones,ink,x,Math.min(salt(x,z-l/2),salt(x,z+l/2))-2.6,z,w+.16,4.62,l+.16)
 for(let a=0;a<cols;a++)for(let b=0;b<rows;b++){
  const u=x-w/2+(a+.5)*dx,v=z-l/2+(b+.5)*dz,y=salt(u,v)
  const tilt=Math.atan2(salt(u,v-dz*.5)-salt(u,v+dz*.5),dz)
  const tile=box(stones,tiles[Math.floor(roll()*6)],u,y-.17,v,dx-.022,.34,dz/Math.cos(tilt)-.021)
  tile.rotation.x=tilt
  if(!tilt&&i<7&&roll()<.11)box(stones,0x758e93,u,y+.009,v,.23,.035,.23).rotation.y=.785
 }
 const pitch=Math.atan2(salt(x,z-l*.5)-salt(x,z+l*.5),l)
 for(const side of [-1,1]){
  for(let k=0;k<2;k++){
   const off=k?.36:.12
   const border=box(stones,k?urn:ink,x+side*(w/2-off),h+.032,z,k?.056:.25,.07,l/Math.cos(pitch))
   border.rotation.x=pitch
   if(!pitch)box(stones,k?urn:ink,x,h+.033,z+side*(l/2-off),w,.07,k?.056:.25)
  }
 }
 if(i>=7)continue
 for(const side of [-1,1]){
  const u=x+side*(w*.5+.62)
  for(let j=0;j<4;j++){
   const v=z-l*.43+j*.27*l
   if(Math.abs(v-z)<3.3&&[1,2,3,4,5].includes(i))continue
   shaft(stones,u,h-2.7,v,5.1+roll()*3.2,.62+roll()*.25)
   torch(stones,u-side*.89,h,v,.8)
  }
  for(let j=0;j<12;j++){
   const v=z+(roll()-.5)*l
   if(Math.abs(v-z)<2.6)continue
   const q=group(stones,u+side*.32,h-.63,v)
   gem(q,0x1d4458,0,0,0,.9,.9,1.3)
   for(let n=0;n<5;n++)gem(q,n%2?0xd15b51:0xed8a64,roll()-.5,.88,roll()-.5,.13,.35+roll()*.96,.13).rotation.z=roll()-.5
  }
 }
 if([2,3,4,6].includes(i)){
  if(i!==2)colonnade(x,h-1.5,z-l*.5-.74,w*.4,i===6?6.2:4.2)
  if(i!==2)rose(x,h+(i===6?6:3.4),z-l/2-1,i===6?6.4:2.74)
 }
}
for(let i=0;i<180;i++){
 const x=roll()*84-42,z=roll()*93-56
 if(slabs.some(s=>inSlab([x,z],s,4.7)))continue
 const h=roll()*15+2
 gem(stones,i%2?0x163c52:0x24526a,x,-1.45,z,1+roll()*2,h,1+roll()*2)
 if(i%3===1)gem(stones,0x36a9ac,x,h*.8-1,z,.58,1.6,.64)
}
const liquid=new T.ShaderMaterial({uniforms:{time:{value:0}},vertexShader:'varying vec3 wp;void main(){wp=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(wp,1.);}',fragmentShader:`
varying vec3 wp;uniform float time;
void main(){vec2 q=wp.xz;float t=time*.67;
float a=sin(q.x*1.7+t+sin(q.y*2.3-t))+cos(q.y*7.3+cos(q.x*2.-t))+sin(q.y*11.+t*2.);
vec3 c=mix(vec3(.01,.15,.28),vec3(.015,.63,.68),.45+.19*sin(q.y*.68-q.x*.35+t)+a*.077);
c+=smoothstep(2.15,2.82,a)*vec3(.41,.73,.76);
gl_FragColor=vec4(mix(c,vec3(.07,.23,.35),smoothstep(15.,50.,distance(wp,cameraPosition))),1.);}`})
mesh(vault,geom('deep',()=>new T.PlaneGeometry(184,184)),liquid,0,-1.38,0).rotation.x=-Math.PI/2
const haloCanvas=document.createElement('canvas');haloCanvas.width=haloCanvas.height=64
const ctx=haloCanvas.getContext('2d'),rad=ctx.createRadialGradient(32,32,0,32,32,32)
for(const [a,c] of [[0,'#ffffffff'],[.27,'#ffffff78'],[1,'#ffffff00']])rad.addColorStop(a,c)
ctx.fillStyle=rad;ctx.fillRect(0,0,64,64)
const haloTex=new T.CanvasTexture(haloCanvas)
function glow(parent,col,x,y,z,r,opacity=.6){
 const g=put(parent,new T.Sprite(new T.SpriteMaterial({map:haloTex,transparent:true,opacity,color:col,depthWrite:false,blending:T.AdditiveBlending})),x,y,z)
 g.scale.set(r,r,1);return g
}
const bars=locks.map(([x,z,i])=>{
 const y=salt(x,z),w=i===3?2.52:2.03
 const g=group(vault,x,y,z);g.rotation.y=i===4?Math.PI*.5:0
 for(const k of [-1,1])shaft(g,k*(w+.34),-1,0,3.8,.45)
 const lift=group(g)
 for(let j=-4;j<=4;j++){
  box(lift,ink,w*j*.221,1.24,0,.17,2.65,.22)
  gem(lift,gold,w*j*.221,2.66,0,.16,.31,.15)
 }
 for(const y of [.23,1.27,2.29])box(lift,urn,0,y,0,w*2,.15,.31)
 const sig=seal(lift,1.28,1.66);sig.position.z=.22
 return lift
})
const wires=[-1,1].map(k=>{
 const a=group(vault)
 for(const [u,v,x,z] of [[k*17,5,k*2,5],[k*2,5,k*2,-2],[k*2,-2,k*1.54,-3.7]]){
  beam(a,k<0?amber:aqua,[u,salt(u,v)+.094,v],[x,salt(x,z)+.094,z],.11)
 }
 return a
})
const lamps=pads.map(([x,z],index)=>{
 const y=salt(x,z),g=group(stones,x,y+.035,z)
 drum(g,ink,0,.023,0,2.22,2.26,.064,32)
 for(const [r,w,c] of [[2.13,.021,urn],[1.91,.04,bone],[1.61,.018,urn],[.65,.07,urn]])facet(g,c,0,.074,0,r,w)
 for(let i=0;i<16;i++){
  const k=group(g);k.rotation.y=i*tau/16
  gem(k,i%2?urn:bone,0,.081,1.13,i%2?.062:.16,.022,i%2?.3:.54)
 }
 const light=group(vault,x,y+.15,z)
 facet(light,amber,0,0,0,2.21,.036)
 const band=facet(light,frost,0,.025,0,2.13,.032)
 glow(light,'#ffac49',0,.09,0,4.4,.44)
 return {light,band}
})
const font=group(stones,-3.8,0,7)
drum(font,ink,0,.35,0,.94,.65,.71)
drum(font,gold,0,.74,0,1.07,.99,.17)
drum(font,aqua,0,.84,0,.92,.92,.079)
gem(font,frost,0,1.31,0,.23,.6,.23);glow(vault,aqua,-3.8,1.24,7,3)
for(const [x,z] of [[3.8,7],[-16,-11]]){
 const g=group(stones,x,salt(x,z),z)
 box(g,ink,0,.81,0,1.46,1.71,.63)
 for(let n=0;n<4;n++)box(g,bone,0,.38+.25*n,.34,.86-.11*(n%2),.06,.07)
 seal(g,1.48,1).position.z=.34
}
for(const x of [-24.5,-16,-14.8]){
 const g=group(stones,x,1.4,-17.7)
 for(let j=0;j<4;j++){
  box(g,wood,0,.41+j*.56,0,2.5,.11,.62)
  for(let k=0;k<6;k++)drum(g,k%2?jade:bone,k*.37-.96,.7+j*.56,0,.126,.14,.41)
 }
}
const mosaics=shells.map(([x,z],i)=>{
 const y=salt(x,z)
 drum(stones,ink,x,y+.027,z,1.21,1.25,.054,16)
 facet(stones,urn,x,y+.065,z,1.22,.064)
 for(let j=-3;j<=3;j++){
  const a=group(stones,x,y+.084,z+.1);a.rotation.y=j*.36
  gem(a,0x88afa8,0,0,-.58,.13,.047,.49)
 }
 for(let j=0;j<=i;j++)ball(stones,frost,x+(j-i*.5)*.45,y+.16,z+.38,.18)
 const on=group(vault,x,y+.102,z)
 facet(on,aqua,0,0,0,1.16,.09);glow(on,aqua,0,.15,0,2.1)
 return on
})
const coffer=group(vault,-22,1.4,-15)
box(coffer,wood,0,.45,0,1.74,.85,1.12);box(coffer,urn,0,.97,0,1.81,.25,1.15)
for(const k of [-.56,.56])box(coffer,gold,k,.64,0,.14,.98,1.2)
gem(coffer,frost,0,.86,.67,.29);glow(coffer,amber,0,1.33,0,3.4)
const mirrors=glass.map(([x,z])=>{
 const g=group(vault,x,0,z)
 drum(g,urn,0,.26,0,.69,.89,.54)
 drum(g,ink,0,.72,0,.25,.37,.64)
 box(g,urn,0,1.25,0,.26,1.24,2.42)
 box(g,'#79e9ef',0,1.28,0,.28,.95,2.18)
 box(g,bone,0,1.9,0,.13,.06,2.36)
 facet(g,amber,0,.07,0,1.16,.044)
 return g
})
for(const [x,z] of [[-26,8],[-14,2]]){
 drum(stones,ink,x,.6,z,.66,.85,1.2)
 gem(stones,gold,x,1.28,z,.74,1.38,.74)
}
const raySegments=[[[-26,8],[-20,8]],[[-20,8],[-20,11.9]],[[-20,8],[-20,2]],[[-20,2],[-26.8,2]],[[-20,2],[-14,2]]].map(([a,b])=>{
 const q=group(vault)
 beam(q,amber,[a[0],1.31,a[1]],[b[0],1.31,b[1]],.117)
 glow(q,amber,b[0],1.31,b[1],2.2)
 return q
})
const bellRig=group(vault,20,0,0)
for(const k of [-1,1])shaft(bellRig,k*1.53,0,0,3.41,.38)
box(bellRig,wood,0,3.18,0,3.71,.3,.35)
const bellLinks=[-1,1].map((k,i)=>beam(vault,amber,[20,1.22,0],[20+3*k,.33,3+i],.068))
const chime=group(bellRig,0,3,0)
drum(chime,urn,0,-1,0,.46,.87,1.67,14);drum(chime,gold,0,-1.85,0,1.03,.97,.17,14)
gem(chime,ink,0,-2.11,0,.29)
const squad=['A','B','C'].map((id,i)=>{
 const a=character(id,true)
 if(i===2)a.root.scale.setScalar(1.38)
 return a
})
const plateArmour=ball(vault,new T.MeshBasicMaterial({color:0x56d5ff,wireframe:true,transparent:true,opacity:.28}),0,0,0,1.32,1.62,1.32)
const champion=character('hero',true),wisp=star(vault)
const tempest=drake('storm'),wyrm=tempest.body
for(const a of tempest.a)a.post.visible=a.tether.visible=a.band.visible=false
wyrm.scale.setScalar(1.31)
for(const a of [-1,1]){
 const head=tempest.heads[0]
 for(let j=0;j<4;j++)gem(head,j%2?bone:gold,a*(.48+.19*j),1.15+j*.12,.94-j*.37,.13,.14,.65).rotation.y=-a*.5
 gem(head,'#fff8ba',a*.43,1.12,1.89,.11,.09,.128)
}
const cords=pads.slice(3).map(([x,z])=>{
 const g=group(vault)
 const start=V(0,6.3,-40.7),end=V(x,2.63,z)
 beam(g,'#dd9948',start.toArray(),end.toArray(),.125)
 for(let i=0;i<16;i++){
  const v=start.clone().lerp(end,i/16)
  gem(g,gold,v.x,v.y,v.z,.17,.22,.18)
 }
 return g
})
const pulse=facet(vault,'#ff8852',0,2.68,-35,1,.053)
const pulse2=facet(vault,'#fff7cc',0,2.67,-35,1,.014)
const knot=tempest.crystal;knot.position.set(0,3.54,-35)
const current=group(vault,0,2.55,-31)
for(let i=0;i<5;i++)facet(current,aqua,0,i*.16,0,1.55-i*.23,.053)
glow(current,aqua,0,.75,0,5)
const lightning=group(vault)
for(let i=0;i<12;i++){
 const f=n=>[Math.sin(n*2.7)*.52,n*.73,.22*Math.sin(n*7.54)]
 beam(lightning,frost,f(i),f(i+1),.14);glow(lightning,aqua,...f(i),2,.47)
}
const glint=trail.clone();vault.add(glint)
const impacts=rings.map(o=>{const q=o.clone();vault.add(q);return q})
const spray=new T.BufferGeometry(),drops=[]
for(let j=0;j<3200;j++)drops.push(roll()*62-31,roll()*8-1,roll()*78-48)
spray.setAttribute('position',new T.Float32BufferAttribute(drops,3))
const dust=put(vault,new T.Points(spray,new T.PointsMaterial({size:.073,transparent:true,opacity:.54,color:0x96faff})))
const waveLight=put(vault,new T.PointLight(0x73f9ff,14,10))
const followLamp=put(vault,new T.PointLight(0xffb864,7,7))
for(const [x,z] of [[-20,5],[20,3],[0,-40],[0,-15],[0,18]])put(vault,new T.PointLight(0x64e9ff,26,12),x,salt(x,z)+4,z)
bake(stones)
world=seaWorld
function renderVault(s,mode,clock,title){
 const r=s.reef,h=s.hero,t=title?Math.floor(clock*60):s.t
 const [x,z]=title?[3,-32.3]:h.p,y=salt(x,z)
 const room=reefRoom([x,z]),amp=Math.min(1.8,Math.max(1,1.1/camera.aspect))
 const inPit=room===6,done=!title&&s.has('storm')
 if(title){
  const wide=camera.aspect>1
  camera.position.set(wide?5:1.5,wide?5.38:6.7,wide?-26.1:-23)
  camera.lookAt(wide?-1.85:0,wide?5.64:4.53,-38.6)
 }else if(mode===1){
  camera.position.set(x+1.53,y+2.33,z+4.38*amp);camera.lookAt(x-.33,y+1.35,z-5.7)
 }else if(mode===2){
  camera.position.set(x+.91,y+1.84,z+2.81*amp);camera.lookAt(x,y+.98,z)
 }else{
  const wide=inPit?1.42:1
  const dz=inPit?Math.min(5.4,Math.max(1.2,(z+39)*.53)):1.3
  const u=inPit?x*.68:x
  camera.position.set(u,y+10.53*amp*wide,z+7.6*amp*wide-dz*.64)
  camera.lookAt(u,y+.67,z-dz)
 }
 camera.updateMatrixWorld()
 liquid.uniforms.time.value=clock
 dust.position.set(.24*Math.sin(clock*.65),.7*Math.cos(clock),0)
 followLamp.position.set(x,y+2,z+1)
 const bossStage=title?0:s.stage('storm')
 const bright=title?3:reefPulse(s)
 const highlight=bright>=0?pads[bright]:[x,z]
 waveLight.position.set(highlight[0],salt(...highlight)+2,highlight[1])
 waveLight.intensity=!title&&s.strike&&s.t-s.strike.t<11?68:13
 const actor=title?{p:[x,z],a:-2.84,hp:20,ready:true}:{...h,ready:true,a:mode===2?-.15:h.a}
 champion.pose(actor,t)
 wisp.position.set(x+.64,y+1.54+.13*Math.sin(clock*2.6),z-.11);wisp.scale.setScalar(.68)
 for(const [i,u] of squad.entries()){
  const e=r.enemies[i]
  if(title||distance(e.p,h.p)>16){u.root.visible=false;continue}
  u.pose(e,t)
 }
 const gaoler=r.enemies[2]
 plateArmour.visible=!title&&!r.brittle&&gaoler.hp>0&&distance(h.p,gaoler.p)<16
 plateArmour.position.set(gaoler.p[0],salt(...gaoler.p)+1.32,gaoler.p[1])
 plateArmour.rotation.y=clock*.6
 wires.forEach((g,i)=>g.children.forEach(o=>o.material=material((i?r.east:r.west)?(i?aqua:amber):(i?0x358398:0x946740))))
 for(const [i,b] of bars.entries())b.visible=!doorOpen(r,i)
 for(const [i,p] of lamps.entries()){
  p.light.visible=i===bright
  p.band.scale.setScalar(2.18-1.66*(r.phase||0))
 }
 coffer.visible=!r.pearl
 mosaics.forEach((m,i)=>m.visible=r.steps>i)
 mirrors.forEach((g,i)=>g.rotation.y=r.mirrors[i]?-.7854:.7854)
 const [a,b]=r.mirrors
 ;[true,!a,!!a,a&&!b,a&&b].forEach((on,i)=>raySegments[i].visible=!!on)
 bellLinks.forEach((o,i)=>{
  const e=r.enemies[i],end=V(e.p[0],1,e.p[1]),base=V(20,1.2,0)
  o.visible=e.hp>0;o.scale.y=base.distanceTo(end)
  o.position.copy(base.clone().lerp(end,.5));o.quaternion.setFromUnitVectors(V(0,1,0),end.sub(base).normalize())
 })
 chime.rotation.z=r.east?.31*Math.sin(clock*3):0
 if(!done||!r.depart)r.flight=null
 if(done&&r.depart&&r.flight==null)r.flight=clock
 const escape=done&&r.flight!=null?Math.min(1,(clock-r.flight)/2.3):0
 wyrm.visible=!done||!!r.depart&&escape<1
 wyrm.position.set(.31*Math.sin(clock),5.91+.36*Math.sin(clock*1.6),-42.35)
 wyrm.position.y+=escape*escape*15;wyrm.position.z-=escape*15;wyrm.rotation.z=escape*.39
 tempest.wings.forEach(g=>g.rotation.z=.24*Math.sin(clock*2.1))
 tempest.heads[0].rotation.x=(title?.22:.43)+.13*Math.sin(clock*1.9)
 tempest.heads[0].rotation.y=title?.28:Math.atan2(x,z+42.35)*.36
 cords.forEach((o,i)=>o.visible=i>=bossStage)
 knot.visible=bossStage===3&&!done;knot.rotation.y=clock*2.5
 current.visible=done
 current.position.y=2.61+.08*Math.sin(clock*3)
 pulse.visible=pulse2.visible=!!r.wave&&r.wave<14&&!done&&inPit&&bright>=3
 pulse.scale.setScalar(r.wave||1);pulse2.scale.setScalar((r.wave||1)+.098)
 lightning.visible=!title&&s.strike!=null&&t-s.strike.t<13
 if(lightning.visible){const [u,v]=s.strike.p;lightning.position.set(u,salt(u,v),v)}
 glint.visible=!title&&h.cd>9&&h.cd<20&&!s.dialog
 if(glint.visible){glint.position.set(x,y+.92,z);glint.rotation.set(-1.4,0,h.a-1.57+(15-h.cd)*.19,'YXZ')}
 impacts.forEach((o,i)=>{
  const q=s.fx[i];o.visible=!!q&&!title
  if(!o.visible)return
  o.position.set(q.p[0],salt(...q.p)+.26+(t-q.t)*.046,q.p[1])
  o.scale.setScalar(.58+(t-q.t)*.067)
 })
 renderer.render(vault,camera)
}
