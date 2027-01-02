function coast(canvas){
 const renderer=new T.WebGLRenderer({canvas,antialias:true,alpha:false,preserveDrawingBuffer:true})
 const camera=new T.PerspectiveCamera(48,1,.11,320)
 let ramba,world,seed,artesia,folk,actors,items,light,water,props
 const tau=Math.PI*2,rnd=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
 const mat=new Map(),geo=new Map()
 function material(c){
  if(!mat.has(c))mat.set(c,typeof c==='number'?new T.MeshLambertMaterial({color:c,flatShading:true}):new T.MeshBasicMaterial({color:c,side:T.DoubleSide}))
  return mat.get(c)
 }
 function geom(id,create){if(!geo.has(id))geo.set(id,create());return geo.get(id)}
 function put(p,o,x=0,y=0,z=0){p.add(o);o.position.set(x,y,z);return o}
 const group=(p,...xyz)=>put(p,new T.Group(),...xyz)
 function mesh(p,g,c,x,y,z,w=1,h=1,d=1){
  const o=put(p,new T.Mesh(g,c.isMaterial?c:material(c)),x,y,z);o.scale.set(w,h,d);return o
 }
 const box=(p,c,x,y,z,w,h,d)=>mesh(p,geom('box',()=>new T.BoxGeometry()),c,x,y,z,w,h,d)
 const gem=(p,c,x,y,z,w,h=w,d=w)=>mesh(p,geom('gem',()=>new T.IcosahedronGeometry(1,0)),c,x,y,z,w,h,d)
 const ball=(p,c,x,y,z,w,h=w,d=w)=>mesh(p,geom('ball',()=>new T.SphereGeometry(1,12,9)),c,x,y,z,w,h,d)
 function drum(p,c,x,y,z,top,base,h,n=10){
  let ratio=top/base
  return mesh(p,geom('d'+ratio+'/'+n,()=>new T.CylinderGeometry(ratio,1,1,n)),c,x,y,z,base,h,base)
 }
 const ring=(p,c,x,y,z,r,w)=>{let o=mesh(p,geom('r'+w,()=>new T.RingGeometry(1-w,1,48)),c,x,y,z,r,r,r);o.rotation.x=-Math.PI/2;return o}
 const gold=0xf7b643,ivory=0xffebbc,stone=0xe3d2ad,gray=0x83757a,red=0xce3726,navy=0x263252,wood=0x955331,roof=0xe15a32
 // Batch static objects by shape and material. All world matrices are in metres.
 function bake(g){
  g.updateMatrixWorld(true);const batches=new Map()
  g.traverse(o=>{if(!o.isMesh)return
   const k=o.geometry.uuid+o.material.uuid
   if(!batches.has(k))batches.set(k,[])
   batches.get(k).push(o)
  })
  for(const parts of batches.values()){
   const b=new T.InstancedMesh(parts[0].geometry,parts[0].material,parts.length)
   parts.forEach((o,i)=>b.setMatrixAt(i,o.matrixWorld));world.add(b)
  }
 }
 const shade=new T.MeshBasicMaterial({color:0x283344,transparent:true,opacity:.24,depthWrite:false})
 function shadow(p,x,z,r,y=.073){return drum(p,shade,x,y,z,r,r,.005,14)}
 function prop(p,[kind,x,z,scale]){
  const g=group(p,x,0,z);g.scale.setScalar(scale)
  if(kind!=='boat'&&kind!=='flowers')shadow(g,.22,.06,kind==='house'?1.84:.7,.078/scale)
  if(kind==='palm'){
   drum(g,wood,0,1.45,0,.105,.23,2.9,7).rotation.z=-.14
   for(let i=0;i<10;i++){
    const q=group(g,.2,2.85,0);q.rotation.y=i*2.4
    const h=rnd()*.55
    gem(q,i%2?0x40904a:0x77b53c,.65,h,0,1.05,.15,.47).rotation.z=.1+h*.72
    gem(q,i%2?0x31895a:0x68a92f,1.45,h-.1,0,.82,.13,.29).rotation.z=-.65
   }
   for(const dx of [-.19,.17])gem(g,wood,.16+dx,2.61,.14,.24)
  }else if(kind==='house'||kind==='tower'){
   if(kind==='house'){
    box(g,0xffedcd,0,1.17,0,3.1,2.36,2.45)
    box(g,0xb18566,0,.21,0,3.2,.42,2.54)
    for(let i of [-1,1]){
     box(g,roof,.82*i,2.65,0,2,.2,2.96).rotation.z=-i*.48
     box(g,0x345267,1.02*i,1.43,1.24,.55,.7,.08)
     box(g,0x286677,1.02*i,1,1.31,.77,.13,.25)
     for(let j=0;j<5;j++)gem(g,j%2?red:gold,1.02*i+j*.14-.28,1.14,1.41,.105)
    }
    drum(g,ivory,0,2.55,0,1.1,1.1,2.45,3).rotation.x=Math.PI/2
    box(g,0x2e7988,0,.86,1.25,.77,1.72,.1)
    box(g,stone,.84,2.96,-.41,.47,1.4,.47)
    box(g,red,.84,3.64,-.41,.57,.19,.57)
   }else{
    drum(g,ivory,0,2.5,0,.77,1.15,5,12)
    drum(g,roof,0,3.6,0,.88,.95,.75,12)
    drum(g,navy,0,4.97,0,1.19,1,.28,12)
    drum(g,'#fff3a0',0,5.59,0,.67,.67,1.05)
    for(const a of [-1,1])box(g,navy,.57*a,5.6,.4,.1,1.12,.1)
    drum(g,red,0,6.67,0,.05,1.14,1.2);gem(g,gold,0,7.32,0,.18)
    for(const y of [1.75,3.6])box(g,navy,0,y,1.15-y*.074,.32,.68,.04)
   }
  }else if(kind==='ruin'||kind==='arch'){
   for(const dx of kind==='arch'?[-1.7,1.7]:[0]){
    box(g,gray,dx,.16,0,1.15,.32,1.15)
    for(let j=0;j<4;j++)drum(g,j%2?stone:ivory,dx,.65+j*.68,0,.4,.435,.66,9)
    box(g,stone,dx,3.12,0,1.13,.32,1.13)
    for(let j=0;j<7;j++)gem(g,0x548a55,dx+.43*Math.sin(j),.12,.45*Math.cos(j),.24,.29,.21)
   }
   if(kind==='arch'){
    box(g,stone,0,3.55,0,4.68,.64,1.19)
    box(g,ivory,0,3.91,0,4.97,.21,1.4)
    for(let j=0;j<11;j++)gem(g,0x4e9653,rnd()*4-2,4,.4,.44,rnd()*.6,.46)
    for(const dx of [-1,1])box(g,stone,1.05*dx,3,0,1.28,.45,.76).rotation.z=dx*.78
    box(g,gold,0,3.56,.63,.56,.56,.13).rotation.z=Math.PI/4
   }
  }else if(kind==='boat'){
   g.position.y=-.15;g.rotation.y=rnd()*2
   gem(g,wood,0,.1,0,1.92,.58,.84)
   box(g,wood,0,1.34,0,.1,3,.1)
   drum(g,ivory,.32,1.78,0,.02,.84,2,3).scale.z=.12
   box(g,red,-.28,2.88,0,.62,.29,.07)
  }else if(kind==='cypress'){
   drum(g,wood,0,.8,0,.12,.21,1.6)
   gem(g,0x21685b,0,2.6,0,.78,2.62,.81)
   gem(g,0x4f924c,-.18,3.5,.05,.5,1.9,.55)
  }else if(kind==='flag'){
   box(g,wood,0,1.65,0,.085,3.3,.085);gem(g,gold,0,3.35,0,.14)
   box(g,red,.58,2.61,0,1.16,.79,.06);box(g,ivory,.53,2.61,.04,.34,.34,.03).rotation.z=.78
  }else if(kind==='market'){
   box(g,wood,0,.48,0,2.6,.96,1.32)
   for(let j=0;j<7;j++)box(g,j%2?ivory:red,(j-3)*.42,2.14,0,.42,.14,2.15).rotation.x=.25
   for(let j of [-1,1])box(g,wood,j*1.16,1.48,0,.12,1.45,.12)
   for(let i=0;i<15;i++)gem(g,i%3?gold:red,rnd()*2.2-1.1,1.08,rnd()*.72-.36,.15)
  }else if(kind==='flowers'){
   for(let j=0;j<23;j++){
    const u=rnd()*1.38-.69,v=rnd()-.5,h=rnd()*.27+.16
    gem(g,0x579848,u,h*.43,v,.09,h*.8,.09)
    gem(g,[0xffc431,0xfffbe2,0xf68a46][j%3],u,h,v,.11,.085,.11)
   }
  }else if(kind==='crate'){
   box(g,wood,0,.5,0,1,1,1)
   for(const i of [-1,1])box(g,0xd9964c,0,.5,.51,1.27,.14,.05).rotation.z=i*.77
  }else if(kind==='brazier'){
   drum(g,gray,0,.67,0,.34,.52,1.34)
   drum(g,navy,0,1.36,0,.58,.28,.39)
   gem(g,'#ff9146',0,1.8,0,.33,.59,.33);gem(g,'#fff1a1',0,1.8,.16,.25,.42,.2)
  }else gem(g,gray,0,.37,0,.95,.91,.74)
  return g
 }
 function star(p){
  const g=group(p)
  for(let j=0;j<3;j++)ball(g,new T.MeshBasicMaterial({color:0x68d7ff,transparent:true,opacity:[.24,.16,.08][j],depthWrite:false}),0,0,0,.25+j*.12)
  gem(g,'#efffff',0,0,0,.12,.33,.12);gem(g,'#ffffff',0,0,0,.29,.086,.08)
  return g
 }
 function character(type,below=false){
  const root=group(world),spin=group(root),main=type==='hero',villager=type==='folk',cap=type==='C'
  const players=new Map()
  const base=shadow(root,0,0,main?.44:cap?.48:.37,.033);base.scale.z*=.72
  const warn=ring(root,villager?'#ffe184':'#ff4f29',0,.071,0,1,.056)
  const shield=ball(spin,new T.MeshBasicMaterial({color:0x73dafa,transparent:true,opacity:.35,depthWrite:false}),0,1.13,.54,.57,.66,.15)
  const rim=ring(spin,'#b6fbff',0,1.13,.56,.62,.033);rim.rotation.x=0
  const cage=cap&&!below?group(spin):null
  if(cage){
   const flame=star(cage);flame.scale.setScalar(.62)
   for(const sign of [-1,1]){
    drum(cage,gold,0,.195*sign,0,.148,.168,.063,8)
    box(cage,wood,.125*sign,0,0,.023,.35,.032)
   }
   drum(cage,navy,0,.258,0,.054,.185,.088,8)
  }
  function pose(o,t,preview=false){
   const dead=o.hp<=0,fall=dead?(main?1:(t-o.down)/34):0
   root.visible=preview||main||!dead||fall<1
   if(!root.visible)return
   const draw=main&&!o.talking&&(dead||o.cd||o.guard||o.ready||o.roll||(o.last!=null&&t-o.last<72))
   const key=main?outfitsFor[uniform][draw?0:1]:villager?'carys':cap?'captain':'escort'
   if(!players.has(key))players.set(key,figurePlayer(spin,key))
   const player=players.get(key)
   for(const other of players.values())other.root.visible=other===player
   const {play,at}=player
   root.position.set(o.p[0],(below?reefHeight(...o.p):footing(...o.p,road.visible))+.025,o.p[1]);spin.rotation.y=o.a+Math.PI
   warn.visible=!preview&&!dead&&(!!o.wind||villager)
   warn.scale.setScalar(villager?.63:1.89-(o.wind||0)*.036)
   shield.visible=rim.visible=!!o.guard||!!o.glow
   if(dead)play('topple',Math.min(1,fall*1.5),false,t,0)
   else if(o.roll)play('dodge_roll',(21-o.roll)/20,false,t,0)
   else if(o.guard)play('mv_guard_sword',1,false,t,0)
   else if(o.cd)play(['mv_sword_cut-1','mv_sword_cut-2','mv_sword_cleave'][o.combo],(23-o.cd)/22,false,t,0)
   else if(o.flash)play('hitHigh',1-o.flash/16,false,t,o.flash)
   else if(o.wind||o.swung&&o.delay>32&&o.delay<=47)play('swing_neutral',o.wind?.55*(1-o.wind/(cap?26:31)):.55+(47-o.delay)*.03,false,t,0)
   else if(o.run)play('forward',t/(main?motion.frames.length:cap?39:30),true,t,0)
   else if(draw)play('mv_sword_ready',t/60,true,t,0)
   else play('idle',t/150,true,t,0)
   if(cage){
    const hand=at('handL')
    cage.visible=!dead
    cage.position.set(hand.p.x,hand.p.z-.39,-hand.p.y)
   }
  }
  return {pose,root,players}
 }
 world=new T.Scene();seed=89386
 world.fog=new T.FogExp2(0xb2dbf3,.0073)
 world.background=new T.Color(0x79c7f4)
 const sun=put(world,new T.DirectionalLight(0xffedce,2.08),-50,65,34)
 put(world,new T.HemisphereLight(0xfff8ec,0xe0ceef,1.65))
 const fixed=new T.Group(),tall=[],moves=[]
 const V=(x,y,z)=>new T.Vector3(x,y,z)
 function beam(p,c,a,b,w){
  const u=V(...a),v=V(...b),d=v.clone().sub(u)
  const m=box(p,c,...u.lerp(v,.5).toArray(),w,d.length(),w)
  m.quaternion.setFromUnitVectors(V(0,1,0),d.normalize());return m
 }
 function landProp(kind,x,z,size=1,up=false){
  const g=prop(up?world:fixed,[kind,x,z,size]);if(kind!=='boat')g.position.y=height(x,z)
  if(up)tall.push(g)
  return g
 }
 const sky=new T.Mesh(new T.SphereGeometry(240,36,22),new T.ShaderMaterial({side:T.BackSide,depthWrite:false,vertexShader:'varying vec3 v;void main(){v=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:'varying vec3 v;void main(){float h=clamp(normalize(v).y*2.,0.,1.);gl_FragColor=vec4(mix(vec3(.92,.955,1.),vec3(.14,.54,.91),sqrt(h)),1.);}' }))
 world.add(sky)
 for(let j=0;j<95;j++){
  let a=j*2.4,d=99+rnd()*29,h=6+rnd()*29,x=d*Math.sin(a),z=d*Math.cos(a)
  gem(fixed,j%2?0x4d7b9e:0x467397,x,-6,z,19,h,17)
  if(h>26)gem(fixed,0xe5f4ff,x,h*.68-6,z,6.4,h*.34,5.9)
  if(j%4===0)for(let q=0;q<8;q++)ball(fixed,0xfffdfa,x+q*2,20+h*.36+rnd()*3,z,6,rnd()*4+1,4.4)
 }
 function soil(x,z){
  const m=field(x,z),h=m.h,r=m.rim
  const n=Math.sin(x*1.1+z*.45)+Math.cos(z*.91-x*.6)
  const snow=z<-48+Math.sin(x*.32)*2+Math.abs(x)*.4
  const salt=z<3&&x>23+Math.cos(z*.3)*2
  const floor=distance([x,z],points.ruins)<8||distance([x,z],points.city)<10||distance([x,z],points.reef)<7.2
  const path=m.d<1.35+n*.15
  let col=h<-.46?0x3c96a3:h<.12?0xa2e2c4:r<1.04?0xebce95:floor?0xd6b987:snow?path?0xabc9db:0xe1eff6:salt?path?0xf4c87c:0xca714b:path?0xe7bb7a:z>47||r<2.6?0xf5d490:z<1?0x76aa54:0x92b743
  if(floor&&r>1.05){
   const tile=Math.sin(x*2.23)+Math.cos(z*2.09)
   col=distance([x,z],points.city)<10?tile>1.2?0xa198b0:0xc8b8ab:tile>1.22?0xe5c798:0xd6b987
  }
  if(h>.1&&r<1.1&&z<4)col=salt?0xc37053:0x817375
  return [h,new T.Color(col).multiplyScalar(.92+.048*n+rnd()*.07)]
 }
 // Local terrain patches can be culled independently by the adventure camera.
 for(let X=-75;X<75;X+=15)for(let Z=-90;Z<75;Z+=15){
  const g=new T.BufferGeometry(),p=[],rgb=[],tri=[],N=20
  for(let v=0;v<=N;v++)for(let u=0;u<=N;u++){
   const x=X+u*.75,z=Z+v*.75,[h,c]=soil(x,z)
   p.push(x,h,z);rgb.push(c.r,c.g,c.b)
   if(u&&v){const i=v*(N+1)+u;tri.push(i-N-2,i-1,i,i-N-2,i,i-N-1)}
  }
  g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('color',new T.Float32BufferAttribute(rgb,3))
  g.setIndex(tri);g.computeVertexNormals()
  world.add(new T.Mesh(g,new T.MeshLambertMaterial({vertexColors:true,flatShading:true})))
 }
 const uni={clock:{value:0}}
 water=uni
 const sea=new T.ShaderMaterial({uniforms:uni,vertexShader:'varying vec3 v;void main(){v=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(v,1.);}',fragmentShader:`
 uniform float clock;varying vec3 v;
 void main(){vec2 p=v.xz; float t=clock*.8;
 float w=sin(p.y*2.9+sin(p.x*.78+t)*1.9+t)+sin(p.x*1.9+p.y*8.-t)+sin(p.y*14.+p.x*.4+sin(p.x*2.+t));
 float b=sin(p.x*.17+sin(p.y*.32+t))*.5+.5;
 vec3 c=mix(vec3(.024,.35,.63),vec3(.02,.84,.8),.25+.56*b+.072*w);
 float across=abs((p.x+32.-.41558*(57.-p.y))*.924+.068*w);
 float blocks=mod((52.4-p.y+.04*w)*1.082+.837,1.677);
 float flood=1.-smoothstep(.78,1.13,across);
 if(p.y<53.&&p.y>5.&&blocks>.075&&blocks<1.59)c=mix(c,vec3(.39,.76,.74),flood*(.27+.15*sin(p.y*.79+t)+.11*w));
 c+=vec3(.84,.85,.76)*smoothstep(2.31,2.79,w);
 c=mix(c,vec3(.65,.86,.96),smoothstep(25.,125.,distance(cameraPosition,v)));gl_FragColor=vec4(c,1.);}`})
 mesh(world,geom('sea',()=>new T.PlaneGeometry(420,420)),sea,0,0,0).rotation.x=-Math.PI/2
 for(let i=0;i<6800;i++){
  const x=rnd()*136-68,z=rnd()*143-80,m=field(x,z)
  if(m.rim<.22||m.d<1.85||Object.values(points).some(p=>distance(p,[x,z])<6.5))continue
  const high=z<-45,hot=x>23&&z<2
  if(i%18===1&&m.rim<3){
   if(high){
    const p=group(fixed,x,m.h,z);for(let l=0;l<3;l++)drum(p,l===2?0xf9fcff:0x286069,0,1+l*.8,0,.02,1.2-l*.24,2,7)
   }else if(!hot)landProp(z>9?'palm':'cypress',x,z,.65+rnd()*.5)
  }else if(hot||m.rim<1.3||high){
   let r=rnd()*.85+.15;gem(fixed,hot?0x8e4633:high?ivory:0x938e80,x,m.h,z,r,r*(hot?1.7:.7),r*.74)
  }else if(i%13===1)landProp('flowers',x,z,.58)
  else gem(fixed,i%2?0x729c40:0xb7cc54,x,m.h+.06,z,.12,.19,.065)
 }
 for(const [x,z] of houses)landProp('house',x,z,1,true)
 for(const [kind,x,z,scale] of [['tower',-33,27,1.5],['market',-45,28,.9],['market',25,16,1],['arch',-4,34,1],['palm',-36,52,1.17],['palm',-25,58,.9],['flag',-40,25,1],['ruin',-10,38,1.32],['ruin',2,42,.78],['ruin',-8,46,.48],['ruin',-5,47,.33],['ruin',-3,48,.89],['brazier',-11,-17,1],['brazier',11,-17,1]])landProp(kind,x,z,scale,true)
 for(const [x,z] of [[-34,54],[-29,56],[-36,59],[-35,53],[-27,54],[-35,56],[-44,25],[-33,28],[21,16],[36,22],[-48,-39]])landProp('flowers',x,z,1.04)
 for(let i=0;i<20;i++){
  const x=-41+rnd()*12,z=13+rnd()*6;if(height(x,z)<0)landProp('boat',x,z,.53)
 }
 // The palace is the same object on the horizon and at journey's end.
 function spire(x,z,h,r){
  const g=group(fixed,x,height(x,z)-.5,z)
  drum(g,ivory,0,h/2,0,r*.84,r,h,10)
  for(let k=0;k<3;k++)drum(g,k===2?gold:stone,0,h*(.24+.365*k),0,r*1.05,r,.38)
  drum(g,0x244067,0,h+r*1.43,0,.09,r*1.28,r*3.1,9)
  for(let j=0;j<9;j++){let a=j*tau/9;box(g,navy,Math.sin(a)*r*.92,h*.81,Math.cos(a)*r*.92,.42,1.64,.34).rotation.y=a}
  ball(g,gold,0,h+3*r,0,.28)
  box(g,red,.74,h+3*r+.41,0,1.53,.68,.07)
 }
 for(let i=-3;i<=3;i++)spire(i*3.5,-31-Math.abs(i)*.65,18-Math.abs(i)*3.45,Math.abs(i)===0?2.65:1.6)
 box(fixed,stone,0,7.7,-32,22,13,4)
 for(const x of [-14,14])spire(x,-31,7,1.28)
 for(let j=0;j<13;j++){
  const x=-56+j*1.88,z=-46
  box(fixed,stone,x,5,z,.76,5.4,1)
  box(fixed,ivory,x,8,z,1.94,.91,1.22)
 }
 for(let j=0;j<10;j++){
  const x=38+rnd()*22,z=-52-rnd()*6
  drum(fixed,0x95452c,x,4,z,rnd()*3+1,5,rnd()*12+6,7)
 }
 for(const side of [-1,1]){
  for(let i=0;i<6;i++)gem(fixed,0x67768a,51+side*(8+i*.6),1,33+i*1.6,2,4+rnd()*8,2.2)
  for(let j=0;j<4;j++)gem(fixed,0xe8f9ff,side*(8+j*2),8,-66-j,3,5+j*1.35,3)
 }
 for(let i=0;i<5;i++){const x=47+i*2;gem(fixed,0x445570,x,4+Math.sin(i*.785)*3,28,2,4.2,2.2)}
 function seal(g,y,size){
  const q=group(g,0,y,0);q.scale.setScalar(size)
  for(const b of [-1,1]){
   for(let i=0;i<3;i++)box(q,'#ffdf82',b*(.27-i*.038),.065-i*.067,0,.28-i*.035,.046,.044).rotation.z=b*.29
  }
  ring(q,'#ffda72',0,0,0,.154,.122).rotation.x=0
  gem(q,'#ffda72',0,0,0,.095,.31,.08)
  gem(q,'#ffda72',0,0,0,.24,.078,.08)
  return q
 }
 const stonepost=group(world,-29.6,height(-29.6,54.6),54.6)
 box(stonepost,gray,0,.78,0,1.13,1.55,.55);box(stonepost,ivory,0,1.59,0,1.26,.22,.78)
 seal(stonepost,1,1.05).position.z=.304
 // The old causeway runs out under the water on the palace bearing.
 for(let i=0;i<31;i++){
  const z=52.4-i*1.55,x=32*(-20-z)/77
  const y=height(x,z)
  if(y<.95&&y>.01){
   const slab=box(fixed,y<.01?0x509795:0xc0ad87,x,Math.max(.015,y+.024),z,2.25,.044,1.42)
   slab.rotation.y=-.395+.025*Math.sin(i)
   if(i%4===0&&i<22){
    const worn=group(fixed,x,.044,z)
    worn.rotation.y=-.395
    seal(worn,0,1.25).rotation.x=-Math.PI/2
   }
  }
 }
 const road=group(world)
 for(let n=0;n<64;n++){
  const z=51.5-n,x=roadX(z),y=deckHeight(z)
  const span=group(road,x,y,z);span.rotation.y=-.394
  const slope=z<30?.163:0
  const slab=box(span,n%5===0?0xd59a55:stone,0,-.155,0,3.14,.31,1.13)
  slab.rotation.x=slope
  if(n%5===0){
   const wing=seal(span,.046,1.67);wing.rotation.x=-Math.PI/2+slope
   for(const side of [-1,1]){
    drum(span,gray,side*1.58,-y/2,0,.18,.32,y+1)
    gem(span,'#ffda72',side*1.58,.54,0,.22,.28,.22)
   }
  }
 }
 const skiff=group(world,-34.8,height(-34.8,56),56)
 skiff.rotation.y=-.51
 gem(skiff,wood,0,.33,0,1.86,.56,.81);box(skiff,0xb7612f,0,.58,0,2.38,.12,1.18)
 box(skiff,wood,0,1.32,0,.084,1.84,.084)
 const sail=drum(skiff,ivory,.42,1.56,0,.02,1,1.41,3);sail.scale.z=.13
 const chest=landProp('crate',-21,32,1,true)
 const wheel=group(world,33,height(33,22)+1.3,22)
 ring(wheel,wood,0,0,0,1.17,.12).rotation.x=0
 for(let i=0;i<6;i++)box(wheel,wood,0,0,0,.11,2.31,.15).rotation.z=i*.5236
 const bell=group(fixed,49,height(49,43),43)
 drum(bell,gold,0,1,0,.25,.65,.91);gem(bell,navy,0,.48,0,.178)
 const rope=landProp('flag',-10,41,.79,true)
 const mail=landProp('crate',-10,-10,.76,true)
 const heroine=character('hero'),carys=character('folk'),morwen=character('folk')
 const foes=['C','A','B','G'].map(character)
 const fairy=figurePlayer(world,'ramba'),orb=star(world)
 const lowPosts=[[-41,5],[34,5]].map(([x,z])=>{
  const g=group(world,x,height(x,z),z)
  for(const side of [-1,1]){
   box(g,stone,side*5,2,0,.86,5,.95);gem(g,'#91faff',5*side,5,0,.65)
  }
  for(let n=0;n<3;n++)box(g,'#74d7ed',0,.42+n*.64,0,11,.075,.08)
  return g
 })
 const veil=drum(world,new T.MeshBasicMaterial({color:0x94458c,transparent:true,opacity:.25,depthWrite:false,side:T.DoubleSide}),0,8,-20,13.2,13.2,10,48)
 function drake(id){
  const d=shrines[id],pos=points[d.where],[x,z]=pos,y=height(x,z)
  const body=group(world,x,y+2.65,z-6.9),coat=d.color,back=0x263450
  const belly=id==='crown'?0xd884bf:0xffdb8f
  const wings=[],heads=[]
  const scale=id==='crown'?1.25:1
  body.scale.setScalar(scale)
  gem(body,back,0,0,0,1.26,1.21,2.24)
  gem(body,belly,0,-.37,.5,.86,.9,1.46)
  for(let j=0;j<10;j++){
   const u=j/10
   gem(body,j%2?back:coat,Math.sin(j*.52)*.9,-u*.6,-1-j*.48,.84-u*.71,.74-u*.6,.87-u*.41)
   gem(body,coat,Math.sin(j*.52)*.9,.67-u*1.19,-1-j*.48,.19,.76-.48*u,.33).rotation.x=-.42
  }
  for(const side of [-1,1]){
   const wing=group(body,side*.73,.32,-.32)
   wing.scale.x=side;wings.push(wing)
   const verts=[[0,0,0],[2.15,2.05,-.2],[5.05,1.72,-.72],[4.45,.71,-1.58],[4.49,.25,-2.96],[3.4,.17,-2.68],[2.9,-.42,-3.32],[2,-.12,-2.94],[1.43,-.72,-3.41],[0,0,-1.51]]
   for(let j=2;j<9;j++){
    const tri=new T.BufferGeometry()
    tri.setAttribute('position',new T.Float32BufferAttribute([verts[1],verts[j],verts[j+1]].flat(),3));tri.computeVertexNormals()
    mesh(wing,tri,new T.MeshLambertMaterial({color:j%2?coat:back,side:T.DoubleSide}),0,0,0)
   }
   for(const j of [0,2,4,6,8,9])beam(wing,j===2?gold:back,verts[1],verts[j],j<3?.22:.08)
   for(const k of [-1,1]){
    const g=group(body,side*.72,-.58,k*.92)
    gem(g,coat,side*.36,-.12,0,.42,.7,.51)
    gem(g,back,side*.37,-.64,.2,.27,.52,.53)
    for(let m=-1;m<2;m++)gem(g,ivory,side*.37+m*.17,-.98,.64,.11,.12,.31)
   }
  }
  for(const offset of id==='crown'?[-1,0,1]:[0]){
   const head=group(body,offset*.52,.34,.76);heads.push(head)
   head.rotation.y=offset*.85
   gem(head,coat,0,.45,.56,.55,.76,1.02).rotation.x=-.4
   gem(head,back,0,.92,1.27,.74,.63,.88)
   gem(head,coat,0,.81,1.9,.6,.37,.71)
   gem(head,ivory,0,.57,1.93,.51,.2,.67)
   for(const a of [-1,1]){
    gem(head,ivory,.44*a,1.44,.91,.165,.18,.9).rotation.x=.72
    gem(head,coat,.53*a,1.25,1.38,.22,.24,.61).rotation.z=a*.3
    gem(head,'#ffce69',.47*a,1.02,1.8,.13,.125,.19)
    gem(head,navy,.22*a,1.04,2.31,.06,.06,.14)
   }
  }
  const collar=ring(body,'#fff09d',0,.53,1,.95,.135)
  const crystal=gem(world,'#fff0a5',x,y+1.3,z,.46,.91,.46)
  const a=anchors(id).map(([u,v],i)=>{
   const h=height(u,v),post=group(world,u,h,v)
   drum(post,navy,0,.52,0,.37,.55,1,8);drum(post,gold,0,1,0,.48,.48,.12)
   if(id==='letzo'){
    drum(post,ivory,0,1.28,0,.27,.63,.51+i*.091)
    gem(post,gold,0,.87,.45,.16)
   }else if(id==='khabar'){
    for(let j=0;j<4;j++){
     const fan=group(post,0,1.5,0);fan.rotation.z=j*Math.PI*.5+.38
     box(fan,gold,.49,.092,0,.84,.23,.08).rotation.z=.3
    }
   }else if(id==='athlan'){
    ring(post,wood,0,1.1,.04,.85,.145).rotation.x=0
    for(let j=0;j<4;j++)box(post,wood,0,1.1,.04,1.79,.135,.09).rotation.z=j*Math.PI/4
   }
   const flare=gem(post,'#ffe9a2',0,1.52,0,.29,.52,.29)
   const band=ring(post,'#ffd676',0,.07,0,1.64,.05)
   const tether=beam(world,0xbc8144,[x,y+2.95,z-5.8],[u,h+1,v],.095)
   return {post,flare,band,tether,i,loc:[u,v]}
  })
  return {id,body,wings,heads,collar,crystal,a,y,z,pos}
 }
 const dragons=Object.keys(shrines).filter(k=>k!=='storm').map(drake)
 const mouth=group(world,51,height(51,36),36)
 for(let n=0;n<15;n++){
  const a=n*Math.PI/14
  box(mouth,n%2?stone:gray,Math.cos(a)*2.7,1+Math.sin(a)*2.7,0,.72,.64,1.1).rotation.z=a
 }
 for(const side of [-1,1])drum(mouth,gray,side*2.7,.55,0,.48,.62,1.2)
 for(let n=0;n<5;n++)box(mouth,navy,0,.11*n,1.7-.55*n,3.82,.22,.57)
 seal(mouth,3.76,1.48).position.z=.62
 const portal=ring(mouth,'#7af5fc',0,.15,0,2.28,.055)

 const flash=group(world)
 const bolt=group(world)
 for(let n=0;n<5;n++)beam(bolt,'#e4fcff',[.48*(n%2),n*1.5,0],[.48*((n+1)%2),n*1.5+1.5,0],.19)
 const trail=mesh(world,geom('arc',()=>new T.RingGeometry(1.65,1.93,24,1,-1.32,2.64)),new T.MeshBasicMaterial({color:0xffedb0,side:T.DoubleSide,transparent:true,opacity:.82}),0,0,0)
 const rings=Array.from({length:5},()=>ring(world,'#ffca66',0,0,0,.48,.14))
 const hintRing=ring(world,'#fff0ad',0,0,0,.78,.058)
 const tide=ring(world,'#85efff',33,height(33,22)+.09,22,2.4,.068)
 const lens=star(world);lens.position.set(-33,height(-33,27)+8.6,27)
 const secret=seal(world,0,.99);secret.position.set(-4,height(-4,34)+3.52,34.85)
 const pennant=landProp('flag',-38,28,.92,true)
 const boat=landProp('boat',-30,21,1.2,true)
 bake(fixed)
 /*REEF_VIEW*/
 const aim=V(0,0,0)
 let previous=null,blend=0
 function draw(s,mode,clock,opening){
  const w=canvas.clientWidth,h=canvas.clientHeight,k=Math.min(1.6,devicePixelRatio||1)
  if(canvas.width!==Math.round(w*k)||canvas.height!==Math.round(h*k))renderer.setSize(Math.round(w*k),Math.round(h*k),false)
  camera.aspect=w/h;camera.updateProjectionMatrix()
  const hero=s.hero,[x,z]=hero.p,y=footing(x,z,s.has('crown')),t=s.t,ct=clock/1000
  if(opening||s.reef.inside){previous=null;renderVault(s,mode,ct,opening);return}
  portal.scale.setScalar(2.1+.13*Math.sin(ct*2));portal.visible=!s.has('storm')
  stonepost.scale.y=!mode&&!opening&&z<54.6&&z>52.3&&Math.abs(x+29.6)<1.1?.29:1
  road.visible=s.has("crown")
  const D=p=>distance(hero.p,p)
  const fight=s.arena(),danger=s.foes.some(e=>e.hp>0&&D(e.p)<6.7)
  const talking=s.dialog?.who==='Ramba',end=s.dialog?.who==='Casval'
  const portrait=mode===2,view=mode===1||opening
  const narrow=Math.max(1,Math.min(1.78,1.18/camera.aspect))
  const next=V(0,0,0),focus=V(x,y+1,z)
  if(talking){
   next.set(x+.53,y+1.67,z+3.31*narrow);focus.set(x+.47,y+1.05,z)
  }else if(portrait){
   next.set(x+1.15,y+1.43,z+2.81*narrow);focus.set(x,y+.98,z)
  }else if(view){
   const a=Math.atan2(-x,-20-z),v=opening?3.7:4.7
   next.set(x-Math.sin(a)*v,y+(opening?1.7:2),z-Math.cos(a)*v)
   focus.set(x+Math.sin(a)*4.3,y+1.21,z+Math.cos(a)*4.3)
  }else{
   const d=fight?1.48:danger?1.08:1
   next.set(x,y+9.7*d*narrow,z+7.54*d*narrow)
   focus.set(x,y+.63,z-(fight?3.68:1.15))
  }
  const stamp=[opening,mode,talking,!!fight,!!danger].join()
  const amount=previous===null||camera.position.distanceTo(next)>16||stamp!==previous&&(talking||opening||previous.startsWith("true"))?1:1-Math.exp(-Math.min(.12,Math.max(.004,(clock-blend)/1000))*9)
  camera.position.lerp(next,amount);aim.lerp(focus,amount);previous=stamp;blend=clock
  camera.lookAt(aim);camera.updateMatrixWorld();sky.position.copy(camera.position);water.clock.value=ct
  const night=s.has('crown')?0:Math.max(0,1-D(points.city)/24)
  world.fog.color.set(0xb2dbf3).lerp(new T.Color(0x554365),night)
  world.fog.density=view?.0069:.016+night*.023
  sun.intensity=2.06-1.05*night
  for(const g of tall){
   const dx=g.position.x-x,dz=g.position.z-z
   g.visible=dz<.1||dz>10||Math.abs(dx)>2.04*g.scale.x
  }
  // A close-up uses the actor and equipment already in play.
  const facing=talking?1.61:portrait?-.22:hero.a
  heroine.pose({...hero,a:facing,talking,ready:!talking&&(danger||!!fight||portrait),run:portrait?0:hero.run},portrait||opening?Math.floor(ct*30):t)
  const sailor=s.has('storm')?[31,19]:[-38,28]
  carys.pose({p:sailor,a:bearing(sailor,hero.p),hp:1},t)
  morwen.pose({p:[27,18],a:bearing([27,18],hero.p),hp:1},t)
  carys.root.visible=D(sailor)<22;morwen.root.visible=D([27,18])<20
  foes.forEach((g,i)=>{const e=s.foes[i];if(talking||D(e.p)>26)g.root.visible=false;else g.pose(e,t)})
  fairy.root.visible=talking
  if(talking){fairy.root.position.set(x+1.16,y+1.09+Math.sin(ct*3)*.07,z-.12);fairy.root.rotation.set(-Math.PI/2,0,Math.PI*.59);fairy.root.scale.setScalar(1.31);fairy.play('idle',ct*.4,true,t,0)}
  orb.visible=s.has('ramba')
  orb.position.set(x+.55,y+1.59+.124*Math.sin(ct*3.1),z+.04)
  orb.scale.setScalar(.58)
  for(const g of lowPosts)g.visible=!s.has('storm')
  veil.visible=!s.all();sail.visible=s.flags.skiff===true
  chest.visible=!s.flags.chest;rope.visible=!s.flags.rope&&!s.has('ramba')
  wheel.rotation.z=s.flags.gate?ct:.1*Math.sin(ct*4)
  lens.visible=!!s.flags.bell;secret.visible=!!s.flags.arch
  pennant.visible=boat.visible=s.has('storm')
  boat.position.set(-5+22*Math.sin(ct*.24),-.19+.084*Math.sin(ct*2),9.5+2*Math.sin(ct*.48))
  tide.visible=!s.flags.gate;tide.scale.setScalar(1.2-.98*(t%100)/100)
  for(const d of dragons){
   const gone=s.has(d.id),near=D(d.pos)<32,n=s.stage(d.id)
   d.body.visible=!gone&&(near||view)&&!(z<d.z-4.45&&Math.abs(x-d.pos[0])<6.5&&!view)
   d.body.position.y=d.y+2.65+.27*Math.sin(ct*2)
   d.wings.forEach(g=>g.rotation.z=.27*Math.sin(ct*2.7))
   d.heads.forEach((g,i)=>g.rotation.x=.21*Math.sin(ct*2+i))
   d.crystal.visible=!gone&&n===3;d.crystal.rotation.y=ct*2
   d.collar.visible=n<3
   d.a.forEach(({tether,band,flare,i,post,loc})=>{
    const lit=shrines[d.id].key.slice(0,n).includes(i)
    post.visible=near;tether.visible=!gone&&!lit&&near;band.visible=near&&!gone&&!lit
    flare.material=material(lit?'#7cffe6':'#ffd479')
    flare.rotation.y=ct
    if(lit&&d.id==='khabar')post.rotation.z=0,post.rotation.y=ct*2
    if(d.id==='storm'){band.visible=band.visible&&i===n;band.scale.setScalar(1.28-.7*(s.phase||0))}
    else post.position.y=height(...loc)
   })
  }
  const hit=s.strike
  bolt.visible=!!hit&&t-hit.t<10
  if(bolt.visible)bolt.position.set(hit.p[0],height(...hit.p),hit.p[1])
  trail.visible=hero.cd>9&&hero.cd<20&&!s.dialog
  if(trail.visible){trail.position.set(x,y+.8,z);trail.rotation.set(-1.4,0,hero.a-1.57+(15-hero.cd)*.19,'YXZ')}
  rings.forEach((g,i)=>{const q=s.fx[i];g.visible=!!q;if(!q)return
   g.position.set(q.p[0],height(...q.p)+.16+(t-q.t)*.041,q.p[1]);g.material=material(q.c===0xff6842?'#ff674d':'#ffdd79');g.scale.setScalar(.5+(t-q.t)*.072)})
  const q=s.prompt(),a=assets.find(k=>k[0]===q?.[0])
  hintRing.visible=!!a&&!s.dialog
  if(a){const p=a[0]==='Carys'?sailor:a.slice(1);hintRing.position.set(p[0],height(...p)+.065,p[1])}
  renderer.render(world,camera)
 }
 function xy(p,h=2.1,below=false){
  const v=V(p[0],(below?reefHeight(...p):height(...p))+h,p[1]).project(camera)
  return [(1+v.x)*50,(1-v.y)*50,v.z<1&&Math.abs(v.x)<.98&&Math.abs(v.y)<.99]
 }
 return {draw,xy}
}
