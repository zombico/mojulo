// One walking coordinate drives the skeleton, the carried source and its receivers.
const lightCode=`
uniform vec3 movingLamp,walkerBase,shoeA,shoeB;
uniform float walkPower,walkerOn,shadowOn;
uniform int inspectWalk;
float capsuleGap(vec3 p,vec3 a,vec3 b){
 vec3 ab=b-a;
 return length(p-a-ab*clamp(dot(p-a,ab)/max(.00001,dot(ab,ab)),0.,1.));
}
float blockedRay(vec3 P,vec3 base,float h,float radius){
 vec3 ray=P-movingLamp;
 float t=clamp(dot(base.xz-movingLamp.xz,ray.xz)/max(.0001,dot(ray.xz,ray.xz)),0.,1.);
 vec3 q=movingLamp+t*ray;
 float pen=.025+.12*(1.-t);
 return 1.-smoothstep(radius-pen,radius+pen,capsuleGap(q,base,base+vec3(0.,h,0.)));
}
vec3 visitorLight(vec3 rgb,vec3 P,vec3 N,bool wet,float grain){
 if(walkerOn<.5)return rgb;
 vec3 d=movingLamp-P;
 float h=dot(d,d);
 if(h>=20.25)return inspectWalk==1?rgb*.19:rgb;
 float gate=1.-smoothstep(10.,20.25,h);
 float cover=blockedRay(P,walkerBase+vec3(0.,.52,0.),1.12,.244);
 cover=max(cover,max(blockedRay(P,shoeA,.48,.092),blockedRay(P,shoeB,.48,.092)));
 float contact=(1.-smoothstep(.0,.32,min(distance(P,shoeA),distance(P,shoeB))))*.67;
 float ambient=.17*(1.-smoothstep(.0,.69,length(P-walkerBase)));
 float visibility=1.-shadowOn*cover*.965;
 float incidence=max(0.,dot(N,normalize(d)));
 float diff=(.09+incidence)*1.25/(.42+h);
 float glint=0.;
 if(wet&&N.y>.65){
  vec3 mirror=movingLamp;mirror.y=2.*P.y-mirror.y;
  vec2 viewRay=normalize(mirror.xz-cameraPosition.xz+vec2(.00001));
  vec2 toPoint=P.xz-cameraPosition.xz;
  float lateral=dot(toPoint,vec2(-viewRay.y,viewRay.x))+.115*(grain-.5);
  float along=dot(toPoint,viewRay);
  float focus=length(mirror.xz-cameraPosition.xz)*max(0.,cameraPosition.y-P.y)/max(.1,cameraPosition.y-mirror.y);
  float r=lateral/(.047+.095*grain);
  float dz=(along-focus)/(.57+.29*focus);
  glint=2.65*(.2+grain)*smoothstep(0.,.45,along)/((1.+r*r)*(1.+dz*dz));
 }
 if(inspectWalk==1)return rgb*.19+gate*(mix(vec3(.99,.37,.035),vec3(.16,.075,.51),cover)*(.25+.75*incidence)+vec3(.012,1.45,1.85)*min(glint,1.));
 float warmth=gate*visibility*walkPower;
 return rgb*(1.-shadowOn*(contact+ambient)*gate)+warmth*vec3(1.,.418,.094)*(diff*(.21+rgb*.91)+glint*.54);
}
`
function install(scene,U){
 const done=new Set()
 scene.traverse(o=>{
  const m=o.material
  if(!o.isInstancedMesh||!m.isShaderMaterial||done.has(m))return
  done.add(m)
  const slate=!!m.uniforms.lamps
  const src=m.fragmentShader
  const patched=slate?src.replace('float mist=max(0.,d-4.)','col=visitorLight(col,p,n,road||stream,s);float mist=max(0.,d-4.)'):
   src.replace('float fog=f(p.xz','C=visitorLight(C,p,N,p.y<.233||river,s);float fog=f(p.xz')
  if(patched===src)throw Error('Missing light receiver')
  m.fragmentShader=lightCode+patched;Object.assign(m.uniforms,U)
 })
}
export function keeper(T,scene,world){
 const {PI,sin,cos,abs,sqrt}=Math,V=(...a)=>new T.Vector3(...a)
 const U={movingLamp:{value:V()},walkerBase:{value:V()},shoeA:{value:V()},shoeB:{value:V()},walkPower:{value:1},walkerOn:{value:1},shadowOn:{value:1},inspectWalk:{value:0}}
 install(scene,U)
 function group(parent,x=0,y=0,z=0){const g=new T.Group();parent.add(g);g.position.set(x,y,z);return g}
 const root=group(scene),body=group(root),head=group(body,0,1.53,.032)
 const mat=new T.ShaderMaterial({uniforms:U,vertexShader:`
 attribute vec3 dye;varying vec3 ink,surface,point;
 void main(){ink=dye;surface=mat3(modelMatrix)*normal;point=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(point,1.);}`,
 fragmentShader:`varying vec3 ink,surface,point;uniform vec3 movingLamp;uniform float walkPower;
 void main(){
 vec3 n=normalize(surface);vec3 d=movingLamp-point;
 float rim=pow(1.-abs(dot(n,normalize(cameraPosition-point))),3.);
 float l=max(0.,dot(n,normalize(d)))*walkPower/(.13+dot(d,d));
 vec3 cloth=ink*(vec3(.21,.29,.48)+vec3(.55,.71,.95)*max(0.,dot(n,vec3(.24,.74,-.59)))+vec3(1.,.43,.115)*l*1.22);
 cloth+=vec3(.024,.051,.087)*rim;
 cloth*=.935+.065*sin(dot(point,vec3(219.,275.,131.)));
 if(ink.r>1.5)cloth=ink*(.03+walkPower*.93);
 gl_FragColor=vec4(cloth,1.);}`})
 // Batch small pieces on each articulated link into a single draw.
 const batches=new Map()
 function stamp(g,geo,color,x,y,z,rx=0,ry=0,rz=0){
  if(!batches.has(g))batches.set(g,[[],[],[]])
  const [pos,norm,dye]=batches.get(g)
  const a=geo.index?geo.toNonIndexed():geo
  a.rotateX(rx);a.rotateZ(rz);a.rotateY(ry);a.translate(x,y,z)
  const col=Array.isArray(color)?color:new T.Color(color).toArray()
  pos.push(...a.attributes.position.array);norm.push(...a.attributes.normal.array)
  for(let j=0;j<a.attributes.position.count;j++)dye.push(...col)
  geo.dispose();if(a!==geo)a.dispose()
 }
 const cylinder=(g,c,x,y,z,rt,rb,h,n=14,...angles)=>stamp(g,new T.CylinderGeometry(rt,rb,h,n),c,x,y,z,...angles)
 const ball=(g,c,x,y,z,w,h,d,...angles)=>stamp(g,new T.SphereGeometry(1,16,10).scale(w,h,d),c,x,y,z,...angles)
 const box=(g,c,x,y,z,w,h,d,...angles)=>stamp(g,new T.BoxGeometry(w,h,d),c,x,y,z,...angles)
 const robe=0x23404a,trim=0xb49455,ink=0x161722,red=0xb13224,skin=0xb9805e,straw=0xbe8947
 function rod(g,c,a,b,r,t=r){
  const v=b.clone().sub(a),m=b.clone().lerp(a,.5)
  const geo=new T.CylinderGeometry(t,r,v.length(),9)
  geo.applyQuaternion(new T.Quaternion().setFromUnitVectors(V(0,1,0),v.normalize()))
  stamp(g,geo,c,...m.toArray())
 }
 function garb(g,c,y,rt,rb,h,s=.72){
  stamp(g,new T.CylinderGeometry(rt,rb,h,22).scale(1,1,s),c,0,y,0)
 }
 garb(body,robe,1.13,.245,.169,.48)
 garb(body,robe,.721,.17,.276,.506)
 garb(body,ink,.49,.27,.28,.054)
 garb(body,trim,.523,.264,.268,.012)
 for(let i=0;i<19;i++){
  const a=i*2*PI/19
  rod(body,i%2?0x162b35:0x335663,V(.17*cos(a),.965,.123*sin(a)),V(.272*cos(a+.08),.50,.195*sin(a+.08)),.005,.014)
 }
 garb(body,0x4e2723,.973,.19,.19,.136)
 garb(body,trim,.98,.193,.193,.017)
 box(body,trim,0,.982,.14,.078,.065,.016)
 for(const s of [-1,1])rod(body,0x88816b,V(.132*s,1.377,.078),V(-.073*s,1.052,.137),.023,.025)
 ball(body,robe,0,1.314,-.015,.284,.148,.195)
 garb(body,0x554634,1.305,.17,.321,.228,.74)
 for(let j=0;j<70;j++){
  const a=2*PI*j/70
  rod(body,[0x806038,0x967548,0x57452f,0x654b2d][j%4],V(.148*cos(a),1.423,.112*sin(a)),V(.334*cos(a),1.14+.045*sin(4*a)+.03*cos(33*a),.251*sin(a)),.011,.008)
 }
 ball(head,ink,0,0,0,.136,.17,.136)
 ball(head,skin,0,.002,.065,.106,.14,.088)
 ball(head,skin,0,-.009,.152,.018,.03,.018)
 for(const s of [-1,1]){
  box(head,ink,.044*s,.016,.147,.045,.009,.011,0,0,.12*s)
  rod(head,trim,V(.151*s,.115,.02),V(.065*s,-.122,.09),.004)
 }
 ball(head,0x282128,0,-.081,.083,.11,.066,.095)
 for(let i=0;i<3;i++)ball(body,i===1?0x861f16:red,0,1.39+.037*i,.018,.188-.013*i,.06,.172)
 for(let i=0;i<5;i++){
  const a=.065+i*.053
  rod(body,0x906132,V(-a,1.39-i*.026,.15),V(-a-.037,1.2-i*.019,.188),.014,.009)
 }
 const tail=group(body,-.11,1.427,-.118)
 box(tail,red,0,-.189,-.087,.119,.432,.025,.43)
 box(tail,trim,0,-.362,-.169,.119,.015,.028,.43)
 const hat=group(head,0,.072,.028);hat.rotation.x=.167
 cylinder(hat,0x45311e,0,.076,0,.053,.394,.152,48)
 for(let i=0;i<80;i++){
  const a=i*PI/40
  rod(hat,[0xc09056,0x76532d,0x956c39,0x966538][i%4],V(.04*cos(a),.163,.04*sin(a)),V(.393*cos(a),.001,.393*sin(a)),.0036,.013)
 }
 for(const h of [0,.035,.084,.142]){
  const r=.398-2.2*h;cylinder(hat,h?0x5c4024:trim,0,h,0,r-.011,r+.006,.01,56)
 }
 cylinder(hat,ink,0,.164,0,.041,.063,.028)
 const arm=group(body,.218,1.302,.01),free=group(body,-.224,1.3,0)
 rod(arm,robe,V(),V(.164,-.245,.11),.093,.115)
 rod(arm,robe,V(.16,-.235,.11),V(.361,-.093,.282),.112,.066)
 rod(arm,trim,V(.33,-.114,.26),V(.35,-.10,.275),.073)
 ball(arm,skin,.38,-.081,.307,.05,.055,.055)
 cylinder(free,robe,0,-.225,0,.092,.116,.48)
 cylinder(free,trim,0,-.445,0,.119,.119,.018)
 ball(free,skin,0,-.505,0,.051,.082,.054)
 const lamp=group(arm,.38,-.081,.307)
 for(const s of [-1,1])rod(lamp,ink,V(),V(.104*s,-.136,0),.008)
 const bulb=group(lamp,0,-.311,0)
 ball(bulb,[3.9,1.34,.223],0,0,0,.135,.182,.135)
 for(let j=-6;j<=6;j++){
  const r=.139*sqrt(1-(j*.138)**2)
  cylinder(bulb,j%6?0xa33912:ink,0,j*.025,0,r,r,j%6?.005:.035,28)
 }
 for(let i=0;i<6;i++){
  const a=i*PI/3
  for(const k of [-1,1])rod(bulb,0x6b3517,V(.137*cos(a),0,.137*sin(a)),V(.089*cos(a),k*.15,.089*sin(a)),.005)
 }
 cylinder(bulb,trim,0,-.181,0,.024,.018,.048)
 cylinder(bulb,red,0,-.239,0,.012,.027,.09)
 const legs=[-1,1].map(s=>{
  const shin=group(root),foot=group(root)
  cylinder(shin,ink,0,0,0,.096,.049,.46)
  for(let i=0;i<6;i++)cylinder(shin,i%2?0x5b5852:0x797464,0,-.19+i*.035,0,.059+i*.005,.055+i*.005,.036,12,0,0,s*.09)
  ball(foot,ink,0,.065,.04,.071,.066,.142)
  box(foot,0x73462d,0,.022,.037,.142,.036,.264)
  return {shin,foot,s}
 })
 for(const [bone,[pos,norm,dye]] of batches){
  if(!pos.every(Number.isFinite))throw Error("Invalid keeper geometry");const geo=new T.BufferGeometry()
  for(const [name,data] of [['position',pos],['normal',norm],['dye',dye]])geo.setAttribute(name,new T.Float32BufferAttribute(data,3))
  bone.add(new T.Mesh(geo,mat))
 }
 batches.clear()
 const glowCanvas=document.createElement('canvas');glowCanvas.width=glowCanvas.height=96
 const ctx=glowCanvas.getContext('2d'),gr=ctx.createRadialGradient(48,48,0,48,48,48)
 for(const [t,a] of [[0,.65],[.23,.31],[.55,.072],[1,0]])gr.addColorStop(t,'rgba(255,123,39,'+a+')')
 ctx.fillStyle=gr;ctx.fillRect(0,0,96,96)
 const halo=new T.Sprite(new T.SpriteMaterial({map:new T.CanvasTexture(glowCanvas),transparent:true,depthWrite:false,blending:T.AdditiveBlending}))
 halo.scale.setScalar(1.31);scene.add(halo)
 const R=.94,run=5.7,curve=PI*R,total=2*(run+curve)
 function route(distance){
  let s=((distance%total)+total)%total
  if(s<run)return [-.59,-8.87+s,0]
  s-=run
  if(s<curve)return [.35-R*cos(s/R),-3.17+R*sin(s/R),s/R]
  s-=curve
  if(s<run)return [1.29,-3.17-s,PI]
  s-=run
  return [.35+R*cos(s/R),-8.87-R*sin(s/R),PI+s/R]
 }
 const state={distance:4.72,lit:true,present:true,shadow:true,map:false,paused:false}
 function pose(distance,time,walk=1){
  const [x,z,yaw]=route(distance),y=world.floor(x,z)+.02,phase=distance*2*PI/(total/15)
  root.position.set(x,y,z);root.rotation.y=yaw
  body.position.set(.032*sin(phase)*walk,.018*cos(2*phase)*walk,0)
  body.rotation.z=.027*sin(phase)*walk
  arm.rotation.x=.104*cos(phase)*walk
  free.rotation.x=-.47*cos(phase)*walk
  lamp.rotation.x=-arm.rotation.x+.135*sin(phase+.45)*walk+.036*sin(time*3)
  lamp.rotation.z=.081*cos(phase)*walk
  head.rotation.y=.137*sin(time*.79)
  tail.rotation.x=.19+.13*sin(phase*2)+.04*sin(time*4)
  for(const {shin,foot,s} of legs){
   const k=((phase/(2*PI)+(s===1?.5:0))%1+1)%1
   const u=2*k-1,advance=k<.5?.25-k:-.25+.5*u*u*(3-2*u)
   foot.position.set(.109*s,k<.5?0:.098*sin(PI*u)*walk,advance*total/15*walk)
   const ankle=foot.position.clone().add(V(0,.09,0))
   const knee=V(.112*s,.525+body.position.y,.055+.38*foot.position.z+.61*foot.position.y)
   const dir=knee.clone().sub(ankle)
   shin.position.lerpVectors(ankle,knee,.5);shin.quaternion.setFromUnitVectors(V(0,1,0),dir.normalize())
   shin.scale.y=knee.distanceTo(ankle)/.46
   foot.getWorldPosition(s===1?U.shoeA.value:U.shoeB.value)
  }
  U.walkerBase.value.copy(root.position)
  bulb.getWorldPosition(U.movingLamp.value)
  halo.position.copy(U.movingLamp.value);halo.position.y+=.012
  U.walkPower.value=state.lit?1+.026*sin(time*11)+.021*cos(time*15):0
  halo.material.opacity=U.walkPower.value
  root.visible=state.present;halo.visible=state.present&&state.lit
  U.walkerOn.value=+state.present;U.shadowOn.value=+state.shadow;U.inspectWalk.value=+state.map
  return [x,y,z,...U.movingLamp.value.toArray()]
 }
 function update(dt,time){
  if(!state.paused)state.distance=(state.distance+dt*1.06)%total
  return pose(state.distance,time)
 }
 function frame(camera){
  const [x,z,yaw]=route(state.distance)
  let px=x+2.77*sin(yaw+.28),pz=z+2.77*cos(yaw+.28)
  if(world.blocked(px,pz)||px< -1.85||px>1.95){
   px=.3;pz=z+(z< -6?2.65:-2.65)
  }
  camera.position.set(px,1.19,pz)
  camera.lookAt(x,.98,z)
  camera.updateMatrixWorld()
 }
 return {state,pose,route,total,update,frame}
}
