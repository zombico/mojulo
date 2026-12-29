import * as T from 'three'
const {sin,cos,PI,sqrt,max,min,abs}=Math,V=(...x)=>new T.Vector3(...x),up=V(0,1,0),cl=t=>max(0,min(1,t)),smooth=x=>(x=cl(x),x*x*(3-2*x))
const gold=0xe6aa4b,ink=0x111424,coal=0x202334,steel=0x70849b,pale=0xffedc0,leather=0x4f271d
const geo={box:new T.BoxGeometry(),ball:new T.SphereGeometry(.5,16,11),ring:new T.TorusGeometry(.48,.02,5,26),pipe:new T.CylinderGeometry(.5,.5,1,16)}
// Combine the decorative meshes once per moving bone.
function bake(g,mat){
 const groups=[];g.traverse(o=>{if(o.isGroup)groups.push(o)})
 for(const group of groups){
  const pos=[],norm=[],colors=[],uv=[],ids=[]
  for(const o of [...group.children]){
   if(!o.isMesh)continue
   const shape=o.geometry,at=shape.attributes,base=pos.length/3,c=new T.Color(o.userData.col)
   o.updateMatrix()
   const m=new T.Matrix3().getNormalMatrix(o.matrix)
   for(let i=0;i<at.position.count;i++){
    let p=V().fromBufferAttribute(at.position,i).applyMatrix4(o.matrix),n=V().fromBufferAttribute(at.normal,i).applyNormalMatrix(m)
    pos.push(...p);norm.push(...n);colors.push(c.r,c.g,c.b);uv.push(o.userData.m,0)
   }
   if(shape.index)for(let i of shape.index.array)ids.push(base+i)
   else for(let i=0;i<at.position.count;i++)ids.push(base+i)
   group.remove(o)
  }
  if(!pos.length)continue
  const shape=new T.BufferGeometry()
  for(let [k,a] of Object.entries({position:pos,normal:norm,color:colors,uv}))shape.setAttribute(k,new T.Float32BufferAttribute(a,k==='uv'?2:3))
  shape.setIndex(ids);group.add(new T.Mesh(shape,mat))
 }
}
function node(p,x=0,y=0,z=0){let n=new T.Group();p.add(n);n.position.set(x,y,z);return n}
function put(p,g,c,x,y,z,w,h,d,rx=0,ry=0,rz=0,m=0){
 const o=new T.Mesh(g);o.userData={col:c,m:m||([gold,steel].includes(c)?.8:0)};p.add(o);o.position.set(x,y,z);o.scale.set(w,h,d);o.rotation.set(rx,ry,rz,'YXZ');return o
}
const box=(p,...a)=>put(p,geo.box,...a),egg=(p,...a)=>put(p,geo.ball,...a),tube=(p,...a)=>put(p,geo.pipe,...a)
function line(p,c,a,b,r,r2=r,m=0,n=8){
 const start=V(...a),end=V(...b),v=end.clone().sub(start),mid=start.lerp(end,.5),o=put(p,new T.CylinderGeometry(r2,r,1,n),c,...mid,1,v.length(),1,0,0,0,m)
 o.quaternion.setFromUnitVectors(up,v.normalize());return o
}
const band=(p,c,y,w,h,d,x=0,z=0,m=0)=>tube(p,c,x,y,z,w,h,d,0,0,0,m)
export function warrior(scene,red,ground=()=>0){
 const [lacquer,edge,cloth,cord]=[
 [0x214966,0x77bddd,0x162b48,0xffa431],[0x864632,0xed9a51,0x422829,0xdca779],
 [0x216a6a,0x91f8df,0x122837,0x67efcc],[0x696e87,0xe2edf2,0x252540,0xffedc2],
 [0xaa1819,0xff3525,0x380f22,0xf44122]][+red]

 const mat=new T.ShaderMaterial({vertexColors:true,uniforms:{flash:{value:0}},side:T.DoubleSide,vertexShader:`
 varying vec3 pos,N,C;varying float metal;
 void main(){pos=(modelMatrix*vec4(position,1.)).xyz;N=mat3(modelMatrix)*normal;C=color;metal=uv.x;
 gl_Position=projectionMatrix*viewMatrix*vec4(pos,1.);}`,fragmentShader:`
 varying vec3 pos,N,C;varying float metal;uniform float flash;
 void main(){
 vec3 n=normalize(N),v=normalize(cameraPosition-pos),sun=normalize(vec3(.52,.73,-.54));
 vec3 L=normalize(vec3(-.91,.39,.37));
 float nw=dot(n,sun),a=dot(n,L),rim=pow(1.-abs(dot(n,v)),3.);
 vec3 cold=vec3(.47,.71,1.),warm=vec3(1.,.53,.20);
 vec3 c=C*(vec3(.33,.38,.52)+1.42*cold*max(0.,nw)+1.83*warm*max(a,0.)+.29*max(n.y,0.));
 vec3 r=reflect(-v,n);
 c+=metal*(cold*pow(max(0.,dot(r,sun)),20.)+warm*pow(max(0.,dot(r,L)),13.))*1.85;
 c+=rim*(.085+metal*.47)*(cold*(.85+nw*.7)+warm*max(a,0.));
 c+=.045*max(0.,n.y)*cold+vec3(1.,.86,.58)*flash;
 if(metal>1.)c+=C*(metal-1.);
 gl_FragColor=vec4(c,1.);}`})
 const root=node(scene),body=node(root),head=node(body,0,.61,.025),hands=node(root),legs=[],arms=[],pads=[],skirt=[],tails=[]
 const wrap=(p,c,y,w,h,d)=>band(p,c,y,w,h,d,0,0,.32)
 // Obi, lamellar breastplate and crest
 egg(body,cloth,0,.245,0,.48,.64,.336)
 for(let i=0;i<8;i++){
  let w=.394+i*.018,h=.053+i*.053
  wrap(body,i%3?lacquer:cloth,h,w,.059,.332)
  wrap(body,i===7?gold:ink,h+.024,w+.008,.012,.342)
  for(let j of [-1,1])for(let a of [-1,1])for(let k of [.45,.68])egg(body,k>.6?gold:cord,j*w*.5*k,h,a*.17*sqrt(1-k*k),.017,.03,.014)
 }
 for(let j of [-1,1]){
  box(body,ink,j*.158,.42,0,.072,.105,.306)
  for(let z of [-1,1])box(body,gold,j*.158,.423,z*.155,.049,.031,.014)
 }
 for(let z of [-1,1]){
  put(body,geo.ring,gold,0,.311,.175*z,.143,.143,.13)
  for(let i=0;i<5;i++)egg(body,pale,.030*sin(i*1.257),.311+.030*cos(i*1.257),.176*z,.025,.047,.013,0,0,-i*1.257)
 }
 wrap(body,ink,.034,.442,.135,.38)
 for(let j=0;j<3;j++)wrap(body,j===1?cord:leather,.012+j*.028,.448,.021,.394)
 box(body,gold,0,.045,.198,.118,.067,.026);box(body,ink,0,.045,.216,.087,.042,.014)
 // Scabbard on the left
 const sc=node(body,.215,.04,0)
 sc.rotation.x=.21
 line(sc,ink,[0,0,.28],[.08,-.04,-.87],.032,.022,.5)
 for(let k of [.26,.21,-.8,-.85])line(sc,gold,[.019-.07*k,(k-.28)*.035,k],[.019-.07*k,(k-.28)*.035,k+.018],.034)
 for(let i=0;i<8;i++){
  let a=i*PI/4,p=node(body,.185*sin(a),-.021,.154*cos(a));skirt.push(p)
  p.rotation.y=a
  for(let k=0;k<5;k++){
   let h=-.036-k*.071,w=.154+.011*k
   box(p,k===4?cloth:lacquer,0,h,.003*k,w,.077,.026,0,0,0,.33)
   box(p,k===4?gold:ink,0,h-.029,.003*k+.014,w,.013,.014)
   for(let j of [-1,1])box(p,k===4?gold:cord,j*w*.28,h,.003*k+.016,.012,.034,.008)
  }
 }
 // Collar and two loose ends of a travel scarf
 band(body,coal,.486,.225,.19,.212)
 for(let i=0;i<3;i++)tube(body,i===1?cord:red?0xa61612:0xe04c13,0,.454+.038*i,0,.39-i*.029,.063,.38-i*.035,.08,0,sin(i)*.16)
 for(let k=0;k<2;k++){
  let p=node(body,-.07,.52,-.143),links=[]
  for(let i=0;i<6;i++){
   let w=(k?.065:.098)*(1-i*.048)
   box(p,k?0xb93714:cord,0,-.071,0,w,.15,.012)
   box(p,gold,w*.38,-.071,0,.006,.15,.014)
   if(i===5)box(p,ink,0,-.10,0,w,.017,.017)
   links.push(p);p=node(p,0,-.136,0)
  }tails.push(links)
 }
 // Helmet with cheek guards and a swept crest, or woven travelling hat
 egg(head,ink,0,.047,0,.272,.317,.273)
 egg(head,red?0x5a2019:0xbe815c,0,.034,.057,.224,.27,.19)
 egg(head,ink,0,-.013,.096,.246,.157,.176)
 for(let j of [-1,1]){
  box(head,ink,j*.052,.086,.148,.104,.019,.021,0,j*.23,j*.21)
  box(head,red?0xffa336:0xfaf0d1,j*.052,.067,.148,.057,.009,.012,0,j*.23,j*.12,red?2:0)
  for(let i=0;i<3;i++)box(head,red?0xc43718:coal,j*.051,.005-i*.022,.176-i*.003,.085,.011,.013,0,j*.32,j*.27)
 }
 if(red && red!==2){
  egg(head,ink,0,.142,-.012,.344,.305,.353)
  for(let k=0;k<5;k++){
   let w=.17+k*.017
   for(let j=0;j<=10;j++){
    let a=.97+j*.434
    box(head,k%2?lacquer:cloth,w*sin(a),.135-k*.041,w*cos(a),.097,.048,.024,0,a,0,.5)
    box(head,k===4?gold:ink,w*sin(a),.115-k*.041,w*cos(a),.099,.012,.029,0,a)
   }
  }
  band(head,gold,.173,.356,.018,.37)
  box(head,ink,0,.15,.161,.343,.026,.165,.15)
  for(let j of [-1,1]){
   if(red===4)line(head,gold,[0,.18,.202],[.17*j,.291,.181],.041,.032)
   if(red===4)line(head,gold,[.17*j,.291,.181],[.251*j,.476,.144],.032,.001)
   line(head,pale,[.09*j,-.04,.148],[.134*j,.025,.178],.02,.001)
  }
  if(red===3)for(let j of [-1,1])for(let i=0;i<7;i++)
   line(head,i%2?pale:edge,[j*.08,.188,.185],[j*(.345-.032*i),.28+.026*i,.048],.023,.002)
  if(red===4)for(let i=-5;i<=5;i++)
   line(head,i%2?lacquer:cord,[0,.185,.031],[i*.034,.54-.008*i*i,-.17],.056,.003)
  egg(head,cord,0,.218,.219,.076,.085,.039)
 }else{
  const hat=node(head,0,.149,-.018);hat.rotation.x=red?.145:.046
  if(red)hat.scale.set(1.17,.69,1.17)
  if(!red){
   for(let j of [-1,1]){
    egg(head,0x211415,j*.051,.069,.155,.027,.019,.011)
    egg(head,0xfff1ce,j*.049,.072,.162,.005,.005,.005,0,0,0,1.6)
    line(head,0x482923,[j*.016,.058,.152],[j*.098,.069,.132],.004)
    for(let i=0;i<6;i++)line(head,i%2?ink:0x322026,[j*(.094+.005*i),.14,.093-i*.021],[j*(.118+.005*i),-.058-.014*i,.11-i*.027],.014,.001)
   }
   for(let i=0;i<22;i++)line(hat,0xb58246,[0,.006,0],[.397*sin(i*.286),0,.397*cos(i*.286)],.003)
   for(let i=0;i<4;i++)band(hat,i%2?gold:ink,.136+i*.008,.205-i*.034,.009,.205-i*.034)
  }
  put(hat,new T.ConeGeometry(.408,.175,48),red?0x152531:0xb57937,0,.088,0,1,1,1)
  for(let i=0;i<24;i++){
   let r=.404-i*.016
   band(hat,red?i%3?cloth:lacquer:[0x805027,0xa06b31,0x9f713b,0xc29049][i%4],i*.007,r*2,.009,r*2)
  }
  for(let i=0;i<36;i++){
   let a=i*PI/18;line(hat,i%3?0xcd9c58:0x56381f,[0,.174,0],[.407*sin(a),0,.407*cos(a)],.0032,.003,0,4)
  }
  band(hat,ink,-.004,.827,.018,.827);band(hat,gold,.009,.82,.012,.82);band(hat,coal,.166,.102,.026,.102)
  for(let j of [-1,1])line(head,leather,[.195*j,.15,.02],[.053*j,-.109,.121],.009)
 }
 for(let i of [-1,1]){
  const thigh=node(root),shin=node(root),foot=node(root)
  egg(thigh,cloth,0,.50,0,.286,1.23,.311)
  tube(thigh,cloth,0,.42,0,.25,.72,.262)
  for(let k=0;k<6;k++){
   let w=.142+k*.012
   band(shin,k%2?ink:lacquer,.11+k*.15,w,.163,w*.97,0,0,.42)
   band(shin,k%3?leather:gold,.12+k*.15,w+.008,.034,w)
  }
  egg(shin,coal,0,.96,.028,.183,.38,.173)
  egg(foot,ink,0,.065,.051,.172,.147,.326)
  box(foot,leather,0,.023,.049,.155,.036,.288)
  box(foot,gold,0,.107,.085,.151,.036,.027)
  legs.push({i,thigh,shin,foot})
  const upper=node(root),lower=node(root),hand=node(root),pad=node(body,i*.24,.441,0)
  egg(upper,cloth,0,.476,0,.207,1.29,.204)
  tube(upper,cloth,0,.42,0,.185,.918,.182)
  egg(lower,ink,0,.48,0,.154,1.2,.148)
  for(let j=0;j<5;j++){
   let w=.172-j*.012
   wrap(lower,lacquer,.125+j*.161,w,.172,w)
   wrap(lower,j%2?gold:ink,.173+j*.161,w+.005,.045,w+.005)
  }
  egg(hand,leather,0,0,0,.129,.144,.126)
  for(let k=-1;k<=2;k++){
   band(hand,k===-1?ink:0x664137,-.019+k*.029,.132,.026,.125)
   box(hand,k===1?gold:ink,.053*i,-.019+k*.029,.015,.032,.018,.071)
  }
  egg(hand,leather,-.033*i,.037,.042,.072,.096,.054)
  arms.push({i,upper,lower,hand})
  for(let j=0;j<4;j++){
   if(red===4){
    box(pad,cord,.058*i,-j*.058,.03,.024,.049,.334)
    for(let m=-2;m<=2;m++)egg(pad,gold,.072*i,-j*.058,.06*m,.018,.018,.021)
   }
   if(red===3&&j===0)for(let n=0;n<6;n++)line(pad,n%2?pale:edge,[.021*i,.041,.10-n*.043],[i*(.12+n*.014),.155-n*.022,-.16-n*.042],.034,.003)
   box(pad,lacquer,0,-j*.058,0,.095,.071,.31,0,0,0,.42)
   box(pad,j===3?gold:ink,i*.047,-j*.058-.022,0,.014,.014,.305)
   for(let k of [-1,1])egg(pad,gold,i*.049,-j*.058,k*.114,.013,.02,.021)
  }pads.push(pad)
 }
 line(hands,ink,[0,-.187,0],[0,.174,0],.026,.029)
 for(let j=0;j<13;j++)band(hands,j%3?leather:gold,-.18+j*.027,.059,.014,.059)
 band(hands,gold,.177,.158,.016,.158);band(hands,ink,.191,.149,.016,.149)
 band(hands,gold,.22,.055,.055,.055)
 for(let j=0;j<10;j++){
  let y=.239+j*.101,x=j*j*.00067
  box(hands,steel,x,y+.05,0,.046-j*.0017,.105,.014,0,0,-j*.013,1.4)
  box(hands,0xe0faff,x-.019+j*.0008,y+.05,0,.014,.105,.018,0,0,-j*.013,2)
 }
 line(hands,0xc0eeff,[.067,1.246,0],[.09,1.31,0],.014,.001,1.6)
 bake(root,mat)
 // Shadow pools beneath the body and feet
 const shade=new T.ShaderMaterial({transparent:true,depthWrite:false,vertexShader:'varying vec2 q;void main(){q=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:'varying vec2 q;void main(){gl_FragColor=vec4(.003,.004,.013,.80*pow(max(0.,1.-length(q-.5)*2.),1.5));}'})
 const shadows=[[0,2,1.74],[-1,.62,.87],[1,.62,.87]].map(([i,w,d])=>{let o=new T.Mesh(new T.PlaneGeometry(w,d),shade);o.rotation.x=-PI/2;root.add(o);return o})
 const bone=(part,a,b)=>{let d=b.clone().sub(a);part.position.copy(a);part.scale.y=d.length();part.quaternion.setFromUnitVectors(up,d.normalize())}
 const idle=[-.11,1.06,.41,.36,.32,1,0,.04,.04],guard=[-.03,1.28,.45,.86,.68,.11,0,.1,-.17]
 const cock=[-.31,1.62,.22,-.24,1,-.37,0,-.08,-.64],follow=[.43,1.0,.39,.93,-.45,.16,.046,.23,.62],low=[-.37,.962,.19,-.04,.1,1,.102,.21,-.75]
 const mix=(a,b,f)=>a.map((v,i)=>v+(b[i]-v)*smooth(f))
 function pose(a,t,flash=0,fallTime=0,take=null){
  const {x,z,yaw,act,age,duration,strike}=a
  root.position.set(x,ground(x,z)+.012,z);root.rotation.y=yaw
  mat.uniforms.flash.value=flash
  const phase=cl(age/(duration||1)),stride=act==='run'?1:0,walk=a.gait??t*12.5,dead=act==='dead'?smooth(fallTime/.68):0
  let target=idle,reach=0,arc=0
  if(act==='guard')target=guard
  if(act==='parry')target=mix(guard,[.25,1.39,.46,.82,.21,.18,.07,.075,.38],sin(phase*PI))
  if(act==='cut'||act==='return'||act==='attack'||act==='thrust'){
   const u=age-strike,r=act==='return',f=act==='thrust',from=r?follow:f?low:cock,
   at=f?[-.11,1.112,.81,.045,.0,1,.14,.47,-.45]:[0,1.225,.67,0,-.08,1,.08,.26,.02],
   to=f?at:r?[-.42,1.21,.35,-1,.03,.07,.09,.3,-.7]:follow
   target=u< -9?mix(r?follow:idle,from,age/(strike-9)):u<0?mix(from,at,(u+9)/9):u<8?mix(at,to,u/8):mix(to,act==='cut'?follow:idle,(u-8)/max(1,duration-strike-8))
   reach=cl(1-abs(u)*.09);arc=cl(1-abs(u)*.135)
  }
  if(act==='dodge')target=mix(idle,[.26,1.02,.19,.85,-.16,-.71,.26,.54,.48],sin(phase*PI))
  if(act==='open')target=mix([.21,1.02,.43,.78,-.64,.41,.19,.64,.51],idle,(phase-.7)/.3)
  if(act==='hit'||act==='recoil')target=mix([-.45,1.15,.11,-.93,.45,.12,.13,-.36,-.47],idle,phase)
    if(a.showcase){
   target=red===1?[-.25,1.28,.29,-.83,.83,.62,.067,.082,-.27]:red===2?[.11,.88,.33,.72,-.43,.77,.112,.145,.34]:red===3?[-.128,1.17,.38,.24,.12,1,.133,.21,-.26]:red===4?[.126,1.26,.325,.78,.88,.31,.09,.13,.34]:idle
  }
  if(a.roam){
   target=[-.31,1.01,.23,-.38,-.365,-1,.023,.026,-.13]
   if(a.chant>0){let u=sin(PI*a.chant/42);target=mix(target,[0,1.42,.46,0,1,.14,.18,.21,0],u)}
  }
  if(take){target=take.q.slice(0,9);reach=take.q[9];arc=take.q[10]}
  target=mix(target,[-.26,1,.35,-.65,-.4,.65,.47,.88,-.23],dead)
  let [hx,hy,hz,dx,dy,dz,dip,lean,twist]=target
  const y=.911-dip+(take?0:.014*sin(t*2.9))+.032*stride*abs(sin(walk))
  body.position.set(take?twist*.052:0,y,reach*(take?.138:.065));body.rotation.set(lean+stride*.12,twist,.012*sin(t*3),'YXZ')
  head.rotation.set(-lean*(take?.69:.51)+dead*.6,-twist*(take?.9:.76),.046*sin(t*1.4))
  const axis=V(dx,dy,dz).normalize()
  hands.position.set(hx,hy-dip+(y+dip-.911),hz);hands.quaternion.setFromUnitVectors(up,axis)
  const lateral=(a.vx||0)*cos(yaw)-(a.vz||0)*sin(yaw),forward=(a.vx||0)*sin(yaw)+(a.vz||0)*cos(yaw)
  let si=1
  for(let {i,thigh,shin,foot} of legs){
   const slide=take&&act==="dodge"?sin(phase*PI):0, f=sin(walk)*stride*i*.345,hip=V(i*.107,y,reach*.05)
   const toe=V(i*(.177+.064*dip+slide*.115)+lateral*(f-slide*.13),.105+max(0,cos(walk)*i)*stride*.18,-i*(.208+.22*reach)*(1-stride*.62)+forward*f)
   toe.y+=max(-.22,min(.22,ground(x+toe.x*cos(yaw)+toe.z*sin(yaw),z+toe.z*cos(yaw)-toe.x*sin(yaw))-ground(x,z)))
   const knee=hip.clone().lerp(toe,.51),bend=sqrt(max(.005,.432**2-hip.distanceToSquared(toe)*.25))
   knee.add(V(i*bend*.58,-dead*.21,bend*.88))
   bone(thigh,hip,knee);bone(shin,toe,knee);foot.position.set(toe.x,toe.y-.105,toe.z);foot.rotation.y=i*.29
   shadows[si++].position.set(toe.x,toe.y-.100-max(0,cos(walk)*i)*stride*.18,toe.z)
  }
  for(let {i,upper,lower,hand} of arms){
   const shoulder=V(i*.222,.393,0).applyQuaternion(body.quaternion).add(body.position)
   const wrist=hands.position.clone().addScaledVector(axis,-i*.089)
   const diff=wrist.clone().sub(shoulder),elbow=shoulder.clone().lerp(wrist,.5)
   const offset=V(i*.69,-1,-.48).projectOnPlane(diff.normalize()).normalize().multiplyScalar(sqrt(max(.003,.357**2-shoulder.distanceToSquared(wrist)*.25)))
   elbow.add(offset);bone(upper,shoulder,elbow);bone(lower,elbow,wrist);hand.position.copy(wrist);hand.quaternion.copy(hands.quaternion)
   pads[i===1?1:0].rotation.z=i*(.42+max(0,hy-1.22)*.83+reach*.29)
  }
  skirt.forEach((p,i)=>{p.rotation.x=-.31-dip*.84-.11*stride*sin(walk+i)-reach*.16})
  tails.forEach((row,k)=>row.forEach((p,i)=>p.rotation.set(i?.19*sin(7*t-i+k):.67+stride*.56+lean*.29,i?.19*sin(t*5-i):.21,i?.12*cos(6*t-i):-.56+k*.46+.11*sin(t*4))))
  if(take){
   const drag=(take.q[8]-.34*reach),strain=take.q[10]
   tails.forEach((row,k)=>row.forEach((p,i)=>{
    p.rotation.z+=i===0?drag*.49:sin(t*8-i*.69)*.082-.055*drag
    p.rotation.x+=i===0?strain*.36:i<3?.095*reach:0
   }))
  }
  return {arc,tip:axis.clone().multiplyScalar(1.29).add(hands.position).applyQuaternion(root.quaternion).add(root.position),base:hands.position.clone().applyQuaternion(root.quaternion).add(root.position)}
 }
 return {pose,root}
}
