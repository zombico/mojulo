import * as T from 'three'
const {sin,cos,PI,hypot,max,min,abs,atan2}=Math
// Paths are functions of the world clock. A cold arrival needs no missed-frame replay.
export const residents=[
 [-2.61,8.67,.82,1,0],[2.84,10.32,-1.42,0,2],[-2.86,4.15,1.2,0,3],
 [3.44,1.77,2.9,1,1],[2.93,-3.22,1.21,0,4],[-3.68,-2.7,1.36,1,3],
 [-2.18,-9.36,-1.13,0,1],[3.6,-10.26,-.93,1,4],[3.48,-15.4,2,0,3],
 [-12.54,3.89,.7,0,4],
 [12.13,-4.06,-1.4,1,4],[12.41,-2.6,-1.8,0,2],[17.89,-2.1,1.91,1,0],
 [12.46,.6,-1.33,0,1],[17.77,-9.97,1.24,0,2],[17.63,-15.41,1.15,1,3],
 [10.81,-12.31,1.65,0,3],[18.93,-7.34,-1.14,0,1],[14.28,4.16,2.74,0,0],
 [13.94,-11.28,3.1,1,3],[12.2,-15.44,2.14,0,4],[16.39,-12.93,-1.21,1,0],
 [14.34,-7.83,1.6,1,2],[16.22,-4.32,-1.49,0,4],[13.24,-2.2,.19,1,1],
 [1.32,-35.92,1.8,0,2],[11.19,-36.87,-1.19,1,0]
]
export function where(i,g){
 const [x,z,yaw,kind,dye]=residents[i],t=g.clock/60
 let u=x,v=z,a=yaw,walk=0
 if(i>=19&&i<=21&&g.flags.span){
  const age=max(0,(g.clock-g.sent)/60-(i-19)*1.65)
  const right=3.34,goal=1.3+(i-19)*1.86
  const length=x-right,l=goal+13.5
  let r=min(1,age*1.46/length)
  u=x-length*r;v=z+(-13.5-z)*min(1,r*3.3)
  a=-PI/2;walk=age>0?1:0
  if(r===1){
   const d=min(l,age*1.46-length);v=-13.5+d;u-=.35*(i-19)*d/l;a=0
   if(d>=l){a=-1.6;walk=0}
  }
 }else if([1,3,7,22,23,24].includes(i)){
  let range=[0,2.28,0,2.03,0,0,0,1.7][i]||3.6
  let phase=t*1.12/range+i*1.975
  v+=range*sin(phase);a=cos(phase)>0?0:PI;walk=abs(cos(phase))
  if(i===3)u-=.77
 }else if(!g.foe&&hypot(g.s.p.x-x,g.s.p.z-z)<2.6)a=atan2(g.s.p.x-x,g.s.p.z-z)
 if(g.foe&&u<4.69&&u> -4.4&&abs(g.s.p.z-v)<9){
  // Clear the centre of the street and turn to watch the duel.
  u=Math.sign(u)*max(2.72,abs(u));a=atan2(g.s.p.x-u,g.s.p.z-v);walk=0
 }
 return [u,v,a,walk,kind,dye]
}
function person(umbrella){
 const pos=[],norm=[],color=[],joint=[],indices=[]
 const ink=0x171a2b,gold=0xf9be59,skin=0xd99063,black=0x241926
 function put(shape,c,x,y,z,j=0,roll=0,turn=0,tilt=0){
  const start=pos.length/3,rot=new T.Euler(tilt,turn,roll,'YXZ')
  const p=shape.attributes.position,n=shape.attributes.normal
  for(let k=0;k<p.count;k++){
   let q=new T.Vector3().fromBufferAttribute(p,k).applyEuler(rot)
   pos.push(q.x+x,q.y+y,q.z+z);norm.push(...new T.Vector3().fromBufferAttribute(n,k).applyEuler(rot))
   color.push(...(c===0?[-1,0,0]:c===1?[-2,0,0]:new T.Color(c).toArray()));joint.push(j)
  }
  for(let k=0;k<(shape.index?.count??p.count);k++)indices.push(start+(shape.index?shape.index.getX(k):k))
  shape.dispose()
 }
 const box=(c,x,y,z,w,h,d,...p)=>put(new T.BoxGeometry(w,h,d),c,x,y,z,...p)
 const cone=(c,x,y,z,r,b,h,j=0,n=8,...p)=>put(new T.CylinderGeometry(r,b,h,n,1,n<10&&[.143,.069,.021,.032,.417,.36,.105,.43].includes(h)),c,x,y,z,j,...p)
 const egg=(c,x,y,z,w,h,d,j=0)=>put(new T.SphereGeometry(1,w<.1?6:8,w<.1?4:6).scale(w,h,d),c,x,y,z,j)
 const line=(c,a,b,r)=>{let u=new T.Vector3(...a),d=new T.Vector3(...b).sub(u),m=u.addScaledVector(d,.5)
  const q=new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),d.clone().normalize())
  put(new T.BoxGeometry(r,d.length(),r).applyQuaternion(q),c,...m)}
 cone(0,0,.664,0,.151,.283,.574,0,10)
 cone(gold,0,.398,0,.278,.281,.018,0,10)
 cone(1,0,.442,0,.269,.276,.045,0,10)
 cone(0,0,1.126,0,.22,.154,.36)
 cone(1,0,.957,0,.19,.194,.143)
 cone(gold,0,.947,0,.198,.198,.021)
 box(1,0,.979,-.191,.276,.156,.105)
 box(gold,0,.976,-.249,.051,.151,.011)
 cone(ink,0,1.312,0,.14,.228,.105)
 for(let j of [-1,1]){
  box(0xf3d9a1,j*.081,1.202,.159,.047,.312,.04,0,-j*.548)
  cone(0,j*.237,1.081,.035,.099,.143,.417,0,8,j*.248,0,-.22)
  cone(1,j*.287,.892,.078,.143,.146,.032,0,8,j*.248)
  egg(skin,j*.24,.873,.152,.06,.064,.072)
  cone(ink,j*.095,.294,0,.085,.062,.43,j)
  box(0x342825,j*.095,.074,.051,.147,.095,.27,j)
  box(0xbe8757,j*.095,.029,.051,.151,.036,.278,j)
  cone(0xc4baa1,j*.095,.154,0,.069,.067,.069,j)
 }
 egg(black,0,1.494,-.018,.157,.192,.156)
 egg(skin,0,1.474,.043,.135,.167,.137)
 egg(ink,0,1.59,-.013,.161,.108,.162)
 for(let j of [-1,1]){
  box(0xffefc9,j*.054,1.478,.172,.052,.014,.012,0,.05*j,.28*j)
  box(ink,j*.054,1.481,.18,.021,.021,.012,0,.05*j,.28*j)
  box(ink,j*.054,1.486,.177,.062,.009,.01,0,.05*j,.28*j)
  box(black,j*.057,1.505,.161,.064,.012,.015,0,.14*j,.31*j)
  egg(black,.126*j,1.517,.077,.027,.092,.04)
 }
 box(0x762f29,0,1.424,.172,.048,.009,.008)
 cone(0xc48465,0,1.453,.18,.006,.016,.049,0,4)
 for(let j of [-1,1])box(gold,j*.096,.54,.227,.042,.042,.018,0,.785,.35*j)
 if(umbrella){
  egg(ink,0,1.705,-.11,.086,.091,.09)
  line(gold,[-.27,1.691,-.1],[.16,1.74,-.072],.014)
  const x=.244,z=.14
  cone(black,x,1.583,z,.015,.015,1.53)
  cone(0,x,2.126,z,.105,.832,.295,0,18)
  cone(1,x,1.986,z,.823,.84,.043,0,18)
  cone(gold,x,1.966,z,.842,.843,.013,0,18)
  cone(black,x,2.286,z,.082,.118,.058)
  for(let k=0;k<18;k++){
   let a=PI*k/9
   line(k%3?0x7b442b:gold,[x,2.322,z],[x+.836*sin(a),1.987,z+.836*cos(a)],.012)
  }
 }else{
  cone(0xc88a41,0,1.746,0,.062,.353,.188,0,14)
  cone(0x623827,0,1.652,0,.359,.36,.019,0,14)
  cone(gold,0,1.68,0,.321,.33,.009,0,14)
  for(let j of [-1,1])line(black,[j*.214,1.687,.024],[j*.062,1.33,.122],.011)
 }
 const geo=new T.BufferGeometry()
 for(let [k,b] of Object.entries({position:pos,normal:norm,color,joint}))geo.setAttribute(k,new T.Float32BufferAttribute(b,k==='joint'?1:3))
 geo.setIndex(indices);return geo
}
export function ward(view){
 const {world,scene}=view
 let state,stats={residents:residents.length,active:0}
 const material=new T.ShaderMaterial({vertexColors:true,vertexShader:`
 attribute float joint; attribute vec3 phase;
 varying vec3 C,N,P;
 void main(){
 vec3 q=position;
 float step=phase.x;
 if(abs(joint)>.5){
   q.z+=joint*step*.197;q.y+=max(0.,phase.y*joint)*.078;
 }else{
   q.y+=abs(step)*.031+.009*sin(phase.z);
   q.x+=step*.023;
 }
 vec3 shade=instanceColor;
 C=color.r< -1.5?mix(shade,vec3(1.,.46,.12),.54):color.r<0.?shade:color;
 P=(instanceMatrix*vec4(q,1.)).xyz;N=mat3(instanceMatrix)*normal;
 gl_Position=projectionMatrix*viewMatrix*vec4(P,1.);}`,
 fragmentShader:`varying vec3 C,N,P;
 void main(){
 vec3 v=normalize(cameraPosition-P),n=normalize(N);
 float rim=pow(1.-min(1.,abs(dot(n,v))),3.);
 float warm=max(0.,dot(n,normalize(vec3(-.6,.73,.42))));
 float cool=max(0.,dot(n,normalize(vec3(.5,.62,-.55))));
 vec3 c=C*(vec3(.33,.38,.53)+vec3(1.7,1.04,.55)*warm+vec3(.53,.82,1.43)*cool);
 c+=rim*.149*vec3(1.,.73,.45)+max(0.,n.y)*vec3(.081,.053,.035);
 c=mix(c,vec3(.11,.17,.28),smoothstep(10.,36.,length(cameraPosition-P))*.66);
 gl_FragColor=vec4(c,1.);}`})
 const meshes=[0,1].map(k=>{
  const geo=person(k);geo.setAttribute('phase',new T.InstancedBufferAttribute(new Float32Array(residents.length*3),3))
  const o=new T.InstancedMesh(geo,material,residents.length)
  o.frustumCulled=false;scene.add(o);return o
 })
 const shadows=new T.InstancedMesh(new T.PlaneGeometry(1.24,1.02),new T.ShaderMaterial({transparent:true,depthWrite:false,
 vertexShader:`varying vec2 st;void main(){st=uv;gl_Position=projectionMatrix*viewMatrix*instanceMatrix*vec4(position,1.);}`,
 fragmentShader:`varying vec2 st;void main(){gl_FragColor=vec4(.001,.006,.016,.88*max(0.,1.-length(st-.5)*2.));}`}),residents.length)
 shadows.frustumCulled=false;scene.add(shadows)
 const coil=new T.Group();scene.add(coil)
 for(let j=0;j<5;j++){
  let loop=new T.Mesh(new T.TorusGeometry(.299,.038,5,18),new T.MeshBasicMaterial({color:j%2?0xf4b446:0xd78026}))
  loop.rotation.x=PI/2;loop.position.set(15.25,1+.062*j,4.16);coil.add(loop)
 }
 const dummy=new T.Object3D(),sphere=new T.Sphere(new T.Vector3(),1.42),frustum=new T.Frustum(),pm=new T.Matrix4()
 const palette=[0xd03524,0x1a9291,0x444d8f,0xe78429,0x902555].map(c=>new T.Color(c))
 const span=new T.Group();scene.add(span)
 for(let i=0;i<17;i++){
  let o=new T.Mesh(new T.BoxGeometry(.21,.14,1.87),new T.MeshBasicMaterial({color:i%2?0x875444:0x60382a}))
  o.position.set(5.06+i*.209,.053,-13.5);span.add(o)
 }
 for(let j of [-1,1]){
  for(let i=0;i<5;i++){
   let o=new T.Mesh(new T.BoxGeometry(.085,.93,.085),new T.MeshBasicMaterial({color:0x441e24}))
   o.position.set(5.12+i*.82,.45,-13.5+j*.884);span.add(o)
  }
  for(let y of [.33,.76]){
   let o=new T.Mesh(new T.BoxGeometry(3.62,.086,.089),new T.MeshBasicMaterial({color:0xce4325}))
   o.position.set(6.76,y,-13.5+j*.883);span.add(o)
  }
 }
 world.population=(cam,t)=>{
  const g=state
  if(!g)return
  coil.visible=!g.flags.coil&&!g.flags.span&&!g.flags.forged;world.lightsOn(g.flags.bell);span.visible=!!g.flags.span
  frustum.setFromProjectionMatrix(pm.multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse))
  for(let o of meshes)o.count=0
  shadows.count=0
  for(let i=0;i<residents.length;i++){
   let [x,z,a,w,k,c]=where(i,g)
   const d=hypot(x-cam.position.x,z-cam.position.z)
   if(d>29||d<.92)continue
   if(cam.position.x< -5.3&&x> -4&&cam.position.z> -7&&cam.position.z< -1.06)continue
   if(g.foe&&hypot(g.s.p.x-x,g.s.p.z-z)<2.15)continue
   let h=world.floor(x,z)
   sphere.center.set(x,h+1.1,z)
   if(!frustum.intersectsSphere(sphere))continue
   let o=meshes[k],j=o.count++,cycle=g.clock*.129+i*3.16
   const scale=.898+.066*(i%4)
   dummy.position.set(x,h+.003,z);dummy.rotation.set(0,a,0);dummy.scale.setScalar(scale)
   dummy.updateMatrix();o.setMatrixAt(j,dummy.matrix);o.setColorAt(j,palette[c])
   o.geometry.attributes.phase.setXYZ(j,sin(cycle)*w,cos(cycle)*w,t*2.15+i)
   dummy.position.y+=.013;dummy.rotation.set(-PI/2,0,0);dummy.updateMatrix();shadows.setMatrixAt(shadows.count++,dummy.matrix)
  }
  stats.active=shadows.count
  for(let o of [...meshes,shadows]){
   o.visible=o.count>0
   if(!o.visible)continue
   o.instanceMatrix.needsUpdate=true
   if(o!==shadows){o.instanceColor.needsUpdate=true;o.geometry.attributes.phase.needsUpdate=true}
  }
 }
 world.stats=stats
 return g=>state=g
}
