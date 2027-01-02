function coast(canvas){
 const renderer=new T.WebGLRenderer({canvas,antialias:true,alpha:false,preserveDrawingBuffer:true})
 const camera=new T.PerspectiveCamera(49,1,.1,180)
 let world,seed,artesia,folk,actors,items,light,water,props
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
   g.position.y=-.89;g.rotation.y=rnd()*2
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
 function land(s){
  const sunset=s.route.sun==='sunset'
  world.background=new T.Color(sunset?0xffbd8d:0x9adcf7)
  world.fog=new T.FogExp2(sunset?0xffd9a6:0xbcdef4,.018)
  put(world,new T.HemisphereLight(sunset?0xffe3dd:0xfffaff,0xe6c3ba,1.65))
  put(world,new T.DirectionalLight(sunset?0xffbd79:0xfff3d7,1.96),-22,32,15)
  const fixed=new T.Group()
  for(let j=0;j<43;j++){
   const x=(rnd()-.5)*165,z=-58-rnd()*29,h=4+rnd()*19
   gem(fixed,j%2?0x528bb0:0x476c88,x,0,z,5+rnd()*13,h,11)
   if(j%4===0)for(let k=0;k<4;k++)ball(fixed,ivory,x+k*2,13+rnd()*3,z,6,1.8,4)
  }
  for(const sign of [-1,1])for(let j=0;j<14;j++){
   const x=sign*(34+rnd()*23),z=-rnd()*70
   gem(fixed,0x57758c,x,-2,z,5,5+rnd()*9,7)
   gem(fixed,0x628b63,x,1,z,4,3+rnd()*6,6)
  }
  for(const i of s.route.islands){
   const [x,z]=i.at,g=group(fixed,x,0,z),r=i.r,n=32
   drum(g,0x8c796d,0,-.76,0,r,r+.44,1.33,n)
   drum(g,0xcda66f,0,-.175,0,r,r+.09,.3,n)
   drum(g,({sand:0xf7d597,grass:0x94bd58,stone:0xd9c59c})[i.ground],0,-.05,0,r,r,.12,n)
   ring(g,'#b3fff0',0,-.79,0,r+.38,.035)
   ring(g,'#49cfc4',0,-.805,0,r+.74,.07)
   for(let j=0;j<62;j++){
    const a=rnd()*tau,l=r*Math.sqrt(rnd()),u=l*Math.cos(a),v=l*Math.sin(a)
    if(l>r-.75){
     gem(g,0xab947a,r*Math.cos(a),-.52,r*Math.sin(a),.57,.6,.48)
     if(i.ground==='grass')gem(g,0x769840,u,.24,v,.11,.32,.11)
    }
    if(i.ground==='stone')box(g,j%2?0xd1ba91:0xe9d6ae,u,.014+rnd()*.006,v,.63,.01,.4)
    else gem(g,i.ground==='grass'?0xb5ce65:0xffe1a9,u,.014,v,.16,.017,.09)
   }
  }
  for(const {a,c,n,width:w,angle,kind,from,to} of s.bridges){
   const g=group(fixed,...[a[0],0,a[1]]);g.rotation.y=angle
   const [r1,r2]=[from,to].map(id=>s.route.islands.find(i=>i.id===id).r)
   const m=n-r1-r2+1.25,l=kind==='wood',count=Math.ceil(m/(l?.43:.85))
   for(let i=0;i<count;i++)box(g,l?(i%2?0xce8854:0xe0a268):(i%2?0xe4ceab:0xf3dfbf),0,-.07,r1-.6+(i+.5)*m/count,w,.23,m/count-.024)
   for(const j of [-1,1]){
    const x=j*(w/2-.1)
    box(g,l?wood:gray,x,-.32,r1-.58+m/2,.26,.52,m)
    for(let k=0;k<=Math.ceil(m/2);k++){
     const z=r1-.58+m*k/Math.ceil(m/2)
     drum(g,l?wood:stone,x,-.25,z,.14,.16,1.51,7)
     drum(g,l?ivory:gray,x,.42,z,.16,.16,.11,7)
    }
   }
  }
  props=[]
  for(const a of s.route.props){
   if(['tower','house','market','palm','arch','cypress','ruin'].includes(a[0]))props.push(prop(world,a))
   else prop(fixed,a)
  }
  bake(fixed)
  const uni={clock:{value:0},hot:{value:+sunset}}
  water=uni
  const sea=new T.ShaderMaterial({uniforms:uni,vertexShader:'varying vec3 v;void main(){v=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(v,1.);}',fragmentShader:`
   uniform float clock,hot;varying vec3 v;
   void main(){vec2 p=v.xz; float t=clock*.8;
   float w=sin(p.y*2.8+sin(p.x*.7+t)*1.9+t)+sin(p.x*1.8+p.y*8.-t)+sin(p.y*13.+p.x*.4+sin(p.x*2.+t));
   float b=sin(p.x*.21+sin(p.y*.5+t))*.5+.5;
   vec3 c=mix(vec3(.035,.43,.65),vec3(.07,.75,.77),.2+.56*b+.07*w);
   c=mix(c,vec3(.36,.43,.66),hot*.42)+vec3(.76,.78,.7)*smoothstep(2.29,2.76,w);
   c=mix(c,vec3(.73,.85,.95),smoothstep(18.,90.,distance(cameraPosition,v)));gl_FragColor=vec4(c,1.);}`})
  mesh(world,geom('water',()=>new T.PlaneGeometry(270,270)),sea,0,-.83,-25).rotation.x=-Math.PI/2
 }
 function star(p){
  const g=group(p)
  for(let j=0;j<3;j++)ball(g,new T.MeshBasicMaterial({color:0x68d7ff,transparent:true,opacity:[.24,.16,.08][j],depthWrite:false}),0,0,0,.25+j*.12)
  gem(g,'#efffff',0,0,0,.12,.33,.12);gem(g,'#ffffff',0,0,0,.29,.086,.08)
  return g
 }
 function character(type){
  const root=group(world),body=group(root),main=type==='hero',villager=type==='folk',cap=type==='C',foe=!main&&!villager
  const color=main?0xbc2331:villager?0x269699:cap?0x712747:0x613b2d,skin=foe?0x82a348:0xffc191,hair=main?0xffbc34:0x743f32
  const legs=[],arms=[]
  const base=shadow(root,0,0,.56,.095);base.scale.z*=.74
  for(const j of [-1,1]){
   const leg=group(body,j*.15,.81,0);legs.push(leg)
   drum(leg,foe?wood:navy,0,-.23,0,.14,.1,.5,8)
   drum(leg,0x492c32,0,-.53,0,.126,.1,.48,8)
   drum(leg,gold,0,-.4,0,.14,.14,.055,8);box(leg,0x41232b,0,-.69,.05,.21,.19,.34)
   const arm=group(body,.325*j,1.34,0);arms.push(arm)
   ball(arm,cap?gray:color,0,-.16,0,.144,.24,.15)
   drum(arm,foe?skin:wood,0,-.39,0,.096,.115,.28,8)
   drum(arm,gold,0,-.41,0,.119,.119,.06,8)
   ball(arm,foe?skin:navy,0,-.59,0,.117,.134,.121)
  }
  drum(body,color,0,1.16,0,.34,.24,.49)
  drum(body,color,0,villager?.6:.84,0,.25,villager?.49:.42,villager?.94:.38)
  drum(body,gold,0,villager?.15:.669,0,villager?.49:.411,villager?.51:.429,.048)
  drum(body,0x51323c,0,1,0,.302,.294,.125)
  box(body,gold,0,1,.302,.16,.12,.042)
  const head=group(body,0,1.7,0)
  ball(head,skin,0,0,0,.323,.356,.312)
  for(const j of [-1,1]){
   ball(head,foe?'#ffda5a':navy,j*.126,.006,.286,.037,.059,.026)
   if(foe){
    gem(head,skin,j*.339,.098,0,.233,.105,.094).rotation.z=j*.43
    gem(head,ivory,j*.135,-.121,.28,.043,.089,.053)
   }
  }
  if(foe){
   drum(head,cap?navy:color,0,.245,0,.216,.385,.26)
   drum(head,cap?gold:wood,0,.158,0,.385,.402,.09)
   if(cap)gem(head,red,0,.44,-.11,.109,.261,.34)
  }else{
   ball(head,hair,0,.116,-.067,.37,.349,.372)
   for(let j=0;j<11;j++){
    let a=j*2.4
    gem(head,j%2||!main?hair:0xffdc63,.298*Math.sin(a),.114+.09*Math.cos(a),.285*Math.cos(a),.117,.216,.111).rotation.z=.29
   }
   if(main){
    ball(head,gold,0,.251,-.412,.172,.143,.147)
    gem(head,0xffcf4e,-.186,.177,-.563,.33,.154,.181).rotation.z=.49
   }else{drum(head,gold,0,.28,0,.53,.54,.06);drum(head,0xd79848,0,.414,0,.216,.31,.25)}
  }
  const cloak=group(body,0,1.39,-.21)
  if(main||cap){
   drum(body,0x4c2b69,0,1.443,0,.309,.411,.189)
   box(cloak,main?red:0x3b213c,0,-.446,0,.69,.92,.105)
   for(const j of [-1,1])box(cloak,gold,j*.297,-.45,-.059,.032,.89,.021)
   box(cloak,gold,0,-.57,-.058,.194,.194,.024).rotation.z=.785
  }
  const blade=group(arms[0],0,-.59,.027)
  if(!villager){
   box(blade,gold,0,0,.144,.456,.068,.077)
   box(blade,foe?gray:0xd9f6ff,0,0,.689,.112,.058,1.03)
   box(blade,ivory,-.045,0,.699,.022,.06,1.04)
   gem(blade,ivory,0,0,1.207,.076,.05,.165)
   gem(blade,gold,0,0,-.18,.085)
  }
  const lantern=group(arms[1],0,-.72,.19)
  if(cap){
   star(lantern);for(const j of [-1,1])drum(lantern,gold,0,j*.229,0,.161,.189,.1,6)
  }
  const warn=ring(root,foe?'#ff5830':'#ffe693',0,.103,0,1,.068)
  const shield=ball(body,new T.MeshBasicMaterial({color:0x60ddff,transparent:true,opacity:.4,depthWrite:false}),0,1.15,.58,.79,.97,.29)
  const rim=ring(body,'#bbfaff',0,1.13,.62,.84,.058);rim.rotation.x=0
  root.scale.setScalar(cap?1.19:foe?.82:1.04)
  function pose(o,t){
   const dead=o.hp<=0;blade.visible=!o.talking
   root.visible=!dead||t-o.down<25;lantern.visible=!dead
   if(!root.visible)return
   root.position.set(o.p[0],0,o.p[1]);body.rotation.y=o.a
   body.position.y=.058+(o.run?Math.abs(Math.sin(t*.25))*.078:Math.sin(t*.055)*.017)
   legs[0].rotation.x=o.run?Math.sin(t*.25)*.72:.16;legs[1].rotation.x=-legs[0].rotation.x
   cloak.rotation.x=.32+Math.sin(t*.078)*.071+(o.run?.4:0)
   arms[1].rotation.x=o.guard?-1.35:cap?-.76:legs[0].rotation.x*.52
   arms[0].rotation.x=o.cd?-.88:o.wind?-1.32:-.29-legs[0].rotation.x*.36
   arms[0].rotation.y=o.cd?1.6-(o.cd/23)*3.2:o.wind?-1.36:-.45
   arms[0].rotation.z=o.cd?.12:-.18
   blade.rotation.x=o.wind?-.46:.14
   body.rotation.z=dead?Math.min(1.57,(t-o.down)/11):o.flash?.22:0
   body.rotation.x=o.roll?(21-o.roll)/21*tau:0
   if(o.roll)body.position.y+=1.07*(1-Math.cos(body.rotation.x))
   warn.visible=!dead&&(!!o.wind||villager)
   warn.scale.setScalar(villager?.75:1.9-o.wind*.035)
   shield.visible=rim.visible=!!o.guard||!!o.glow
  }
  return {pose,root}
 }
 function make(s){
  if(world)world.traverse(o=>{if(o.isInstancedMesh)o.dispose();if(o.material&&(o.material.isShaderMaterial||o.material.transparent))o.material.dispose()})
  world=new T.Scene();seed=5348;land(s)
  artesia=character('hero');folk=character('folk');actors=s.foes.map(e=>character(e.id))
  items=s.route.tokens.map(o=>{
   const g=group(world,o.at[0],0,o.at[1])
   drum(g,gray,0,.3,0,.42,.51,.61,8)
   ring(g,'#fff2a4',0,.081,0,.82,.067)
   gem(g,o.effect==='heal'?'#ff4769':'#ffdb57',0,1,0,.26,.42,.26)
   return g
  })
  light=star(world)
 }
 function draw(s,wide=false){
  const w=canvas.clientWidth,h=canvas.clientHeight,pixel=Math.min(1.6,window.devicePixelRatio||1)
  if(canvas.width!==Math.round(w*pixel)||canvas.height!==Math.round(h*pixel))renderer.setSize(Math.round(w*pixel),Math.round(h*pixel),false)
  const t=s.time,[x,z]=s.hero.p,scene=s.story.see(),talk=s.lines.length>0
  camera.aspect=w/h
  const k=Math.min(1.65,Math.max(1,1.32/camera.aspect))
  world.fog.density=wide?.005:.018
  if(wide){camera.position.set(-6,53*Math.max(1,.71/camera.aspect),-3);camera.lookAt(-6,0,-16)}
  else if(talk&&s.who==='Carys'){
   const a=bearing(s.hero.p,s.route.carys),cx=(s.hero.p[0]+s.route.carys[0])/2,cz=(s.hero.p[1]+s.route.carys[1])/2
   const side=Math.sin(a)>0?-1:1
   camera.position.set(cx+Math.cos(a)*side*5*k,2.86*k,cz-Math.sin(a)*side*5*k)
   camera.lookAt(cx,.75,cz)
  }
  else{
   const home=scene.ward
   const duel=s.near().some(e=>dist(e.p,s.hero.p)<5)
   const height=talk?4.6:duel?8.2:home?9.6:6.75
   const dolly=talk?6.25:duel?8.5:home?9:10
   const ahead=talk?.93:duel?.44:home?-.68:3.36
   camera.position.set(x,k*height,z+k*dolly)
   camera.lookAt(x,1,z-ahead)
  }
  camera.updateMatrixWorld();camera.updateProjectionMatrix()
  props.forEach(p=>{p.visible=wide||p.position.z<=z||Math.abs(p.position.x-x)>1.82*p.scale.x||p.position.z>z+8})
  water.clock.value=t/60
  const facing=talk&&s.who==='Carys'?s.route.carys:s.lantern
  artesia.pose(talk?{...s.hero,run:0,talking:true,cd:0,roll:0,guard:0,a:bearing(s.hero.p,facing)}:s.hero,t);folk.pose({p:s.route.carys,a:bearing(s.route.carys,s.hero.p),hp:1},t)
  actors.forEach((b,i)=>{
   const e=s.foes[i];b.pose(e,scene.speaking&&e.hp<=0?t+s.frame-s.broke:t)
  })
  items.forEach((g,i)=>{g.visible=!s.tokens.includes(s.route.tokens[i].id);g.children[2].position.y=1.11+Math.sin(t*.058)*.113})
  light.visible=scene.companion||scene.speaking
  light.position.set(x+.81,2.08+.135*Math.sin(s.frame*.096),z-.24)
  if(scene.speaking){
   const d=Math.min(1,(s.frame-s.broke)/35)
   light.position.set((1-d)*s.lantern[0]+d*(x+1.22),1.85+.15*Math.sin(s.frame*.08),(1-d)*s.lantern[1]+d*(z-.8))
  }
  renderer.render(world,camera)
 }
 function xy(p,h){
  const v=new T.Vector3(p[0],h,p[1]).project(camera)
  return [(1+v.x)*50,(1-v.y)*50,v.z<1]
 }
 return {draw,make,xy}
}
