const hairFrag=common+`
varying vec3 tint,flow;
void main(){
 vec3 n=normalize(N),eye=normalize(cameraPosition-P);
 float f=clamp(dot(eye,n),0.,1.), d=dot(sun,n);
 float a=tex.x,b=tex.y;
 float shade=occlusion(.009)*smoothstep(-175.,-80.,L.y);
 float edge=abs(sin(b*6.28318));
 float carved=smoothstep(.61,.67,edge+.12*sin(a*6.+flow.y));
 float ridge=.08*sin(b*23.+2.*a)+.04*cos(47.*b+5.*a);
 float form=d-.42*carved+.32*f+ridge;
 float plane=smoothstep(-.08,-.035,form);
 vec3 c=tint*mix(vec3(.64,.54,.758),vec3(.971,.98,1.),plane);
 c*=.935+.1*d+.046*cos(13.*b+flow.y);
 c*=mix(vec3(1.),vec3(.77,.71,.848),shade*.87);
 c+=vec3(.074,.052,.068)*(1.-smoothstep(-180.,-48.,L.y));
 c+=vec3(.053,.045,.059)*smoothstep(.79,.85,form);
 // Broken highlight painted across the crown in head coordinates.
 float mark=L.y-61.+.13*L.x-14.*keyLocal.x-12.*sin(9.*b+flow.y);
 float tooth=fract(4.*b+flow.y);
 float wedge=1.-abs(tooth-.28)*1.4;
 float band=1.-smoothstep(5.8,6.6,abs(mark+15.*tooth)-17.*max(0.,wedge-.4));
 float crown=smoothstep(10.,60.,L.z)*smoothstep(.03,.56,f);
 vec3 shine=mix(vec3(.965,.70,1.),vec3(1.,.92,1.),max(0.,d));
 c=mix(c,shine,crown*band*(1.-.77*shade)*(.75+.24*max(0.,d)));
 float fine=abs(sin(b*23.+flow.y+a*1.9));
 c+=vec3(.105,.069,.096)*(1.-smoothstep(.04,.15,fine))*smoothstep(.4,.8,form);
 float rim=smoothstep(.07,.52,d)*(1.-smoothstep(.14,.57,f))*(1.-.82*shade);
 float glancing=smoothstep(.49,.75,d)*(1.-smoothstep(.53,.76,f))*(1.-shade);
 c+=vec3(.31,.12,.02)*(glancing+rim*.55)*(1.-lit);
 c+=vec3(.06,.025,.005)*smoothstep(.6,.92,d)*(1.-shade)*(1.-lit);
 gl_FragColor=vec4(finish02(c,d,max(rim,glancing*.95)),1.);
}`
const strands=[]
function addHair(g,col,phase,freedom,kind=0){
 const colors=[],weights=[],tint=new T.Color(col).convertLinearToSRGB().toArray()
 const {position,uv}=g.attributes
 for(let i=0;i<position.count;i++){
  const t=uv.getX(i)
  colors.push(...tint);weights.push(freedom*t*t*(3-2*t),phase,kind)
 }
 g.setAttribute('pigment',new T.Float32BufferAttribute(colors,3))
 g.setAttribute('motion',new T.Float32BufferAttribute(weights,3))
 strands.push(g)
}
// A swept section has a rounded ridge and tapered edges. Carry the last
// transverse axis through extrema so the teeth of the highlight keep order.
function strand(points,widths,col,flex=.12,twist=.24,thick=.43){
 const path=new T.CatmullRomCurve3(points.map(v=>new V(...v)))
 const phase=strands.length*2.399
 let lateral=new V(1,0,0),p,front,radius
 const steps=points.length*6,rings=max(...widths)>6?14:8
 const g=grid(steps,rings,(t,u)=>{
  if(u===0){
   const dir=path.getTangent(t)
   p=path.getPoint(t)
   let h=new V(p.x*.004,0,1).cross(dir)
   if(h.length()<.16)h=lateral.clone().addScaledVector(dir,-lateral.dot(dir))
   if(h.dot(lateral)<0)h.negate()
   lateral=h.normalize()
   front=dir.clone().cross(lateral).normalize()
   const q=t*(widths.length-1),k=min(widths.length-2,Math.floor(q)),s=q-k
   const a=widths[max(k-1,0)],b=widths[k],c=widths[k+1],d=widths[min(widths.length-1,k+2)]
   radius=max(.08,b+.5*s*(c-a+s*(2*a-5*b+4*c-d+s*(3*(b-c)+d-a))))
  }
  const x=sin(TAU*u),z=cos(TAU*u),phi=twist*sin(7*t+phase)
  const height=thick*z*(1-.18*abs(x))
  return p.clone().addScaledVector(lateral,radius*(x*cos(phi)-height*sin(phi))).addScaledVector(front,radius*(height*cos(phi)+x*sin(phi))).toArray()
 })
 const n=g.attributes.normal
 for(let i=0;i<=steps;i++){
  const a=i*(rings+1),b=a+rings,k=new V().fromBufferAttribute(n,a).add(new V().fromBufferAttribute(n,b)).normalize()
  for(const q of [a,b])n.setXYZ(q,k.x,k.y,k.z)
 }
 addHair(g,col,phase,flex)
}
// Skull cap with a widow's peak beneath the part.
addHair(grid(100,26,(t,u)=>{
 const a=t*TAU,b=(1-u)*(2.62-1.47*max(0,cos(a))**1.03+.092*Math.exp(-((sin(a)*8)**2)))
 return [99*sin(b)*sin(a),7+119*cos(b),-9+111*sin(b)*cos(a)]
}),'#72477f',0,0)
for(const s of [-1,1]){
 function pair(pts,w,...rest){strand(pts.map(([x,y,z])=>[s*x,y,z]),w,...rest)}
 // Rear curtains open into long unequal S curves.
 for(let j=0;j<5;j++){
  const a=j/4,x=22+136*a,z=-115+51*a,h=sin(j*8+s)*36
  pair([[24*a,101,-32],[36*a+22,47,z],[x*.65,-58,z-22],[x*.94,-154+h,z-40],[x*1.4,-266+h,z-62],[x*1.02,-369+h,z-85],[x*1.41,-455+h,z-100],[x,-501+h,z-85],[x*.45,-495+h,z-48]],
   [17,40,48,46,42,31,19,8,.1],['#784792','#86589c','#a376b9','#a97ec5','#bd91da'][j],.74+.06*j,.48,.62)
 }
 for(let j=0;j<4;j++){
  const n=j/3
  pair([[5,114-24*n,12-65*n],[55,113-16*n,1-80*n],[96,52-21*n,-12-64*n],[104,-47,-40-71*n],[126,-132-13*j,-60-76*n],[190,-193-28*j,-75-90*n],[201,-253-25*j,-112-75*n],[141,-288-21*j,-151-40*n],[127,-352-20*j,-118-74*n]],
   [7,17,21,27,33,38,24,12,.1],['#aa7acc','#9463b5','#8f5daa','#a875be'][j],.82,.39)
 }
 pair([[92,18,-41],[113,-64,-49],[151,-114,-52],[230,-177,-84],[241,-215,-107],[207,-254,-116],[161,-303,-122],[194,-354,-146],[271,-348,-169]],[9,14,18,17,13,9,14,8,.1],'#bc8bce',.93,.55)
 pair([[93,20,-26],[121,-50,-20],[163,-92,-47],[227,-131,-61],[252,-178,-67],[235,-208,-88],[185,-247,-112]],[3,6,8,7,3,1.7,.05],'#cc9de9',.67,.3)
 // Overlapping crown layers sweep back from a shared part.
 for(let j=0;j<4;j++){
  const f=j/3
  pair([[0,56+63*f,87-70*f],[24,83+46*f,83-65*f],[68,83+26*f,58-85*f],[98,37+25*f,23-70*f],[109,-24+26*f,11-70*f],[133,-74,-6-52*f],[111,-122-34*f,-10-48*f],[79,-172-57*f,-35-56*f]],
   [5,12+4*f,22,23,20,19,11,.1],['#ad7ecf','#bd90e0','#a172c1','#b780cc'][j],.26,.22)
 }
 pair([[2,109,41],[51,129,39],[94,91,9],[117,29,-6],[112,-28,-12],[139,-87,-28],[151,-129,-68],[113,-165,-83]],[1,3.3,3,2.4,3.2,3.5,2,.1],'#eab4fa',.45)
 pair([[59,83,47],[93,22,31],[103,-38,9],[94,-89,37],[86,-124,67],[135,-163,16],[160,-200,-8],[139,-244,-45],[95,-277,-30]],[15,22,22,20,23,19,18,9,.1],'#8953ac',.4,.37)
 pair([[72,52,57],[89,-13,43],[89,-44,52],[57,-85,81],[62,-107,93],[100,-134,106],[98,-157,116],[69,-184,133],[64,-202,143],[86,-213,149]],[8,14,11,7.5,8,11,8,5,3,.1],'#c793de',.17,.48)
 pair([[83,16,62],[92,-38,56],[77,-70,76],[57,-92,89],[65,-113,102],[101,-142,102],[123,-179,98],[106,-205,117]],[3,3.6,3,1.8,1,1.9,1.2,.1],'#ecc1fb',.21,.52)
}
// One broad swept forelock. Narrow flyaways leave daylight at the temple.
strand([[3,61,87],[-14,86,91],[-32,74,96],[-56,37,92],[-79,4,86],[-113,-14,63],[-143,-13,41],[-153,1,32]],[4,15,22,25,21,14,5,.1],'#b789de',.09,.19)
strand([[3,78,86],[-21,108,75],[-58,91,68],[-88,28,66],[-105,8,37],[-134,-1,28],[-147,13,13]],[5,18,19,19,11,5,.1],'#a979d1',.13)
strand([[2,55,91],[-15,80,99],[-25,54,107],[-23,20,106],[-16,3,102],[-12,-15,94]],[3,11,12,7,3.7,.1],'#c799e5',.052)
strand([[-8,89,95],[-29,63,108],[-38,27,108],[-47,18,97],[-62,0,85]],[1.5,3.6,2.8,1.9,.1],'#edbafa',.04)
strand([[-79,9,74],[-87,-31,77],[-73,-52,84],[-55,-59,91],[-50,-65,89]],[10,9,5,1.4,.1],'#bb83db',.08)
strand([[1,94,72],[-47,112,73],[-82,70,47],[-105,10,41],[-131,-4,33],[-140,19,27]],[1,3,3,2.4,1.8,.1],'#c795ed',.12)
strand([[2,70,87],[28,96,91],[56,82,85],[79,49,83],[108,9,69],[138,-16,34],[147,-55,21],[130,-76,18]],[4,16,23,25,21,12,6,.1],'#b581d9',.12)
strand([[3,55,94],[16,74,99],[36,55,101],[54,20,94],[72,3,84],[94,-16,61]],[3,9,13,10,6,.1],'#c797e8',.053)
strand([[19,91,86],[58,84,98],[83,45,93],[122,11,62],[141,-22,50]],[3,5,4,3,.1],'#daadf1',.09)
// Wisps escaping the silhouette are narrower than the interior sections.
strand([[2,92,70],[-24,124,64],[-70,115,46],[-108,77,41],[-134,30,30],[-156,18,12],[-166,31,0]],[1,2.6,2,1.8,1.6,1,.1],'#ecc9f6',.17)
strand([[8,112,40],[45,129,26],[100,85,10],[128,2,5],[158,-29,-12],[151,-69,-48],[123,-82,-47]],[1,2,1.6,2.4,2,1,.1],'#e39cec',.19)
function joinHair(){
 const g=new T.BufferGeometry(),idx=[]
 let base=0
 for(const strand of strands){
  for(const i of strand.index.array)idx.push(i+base)
  base+=strand.attributes.position.count
 }
 for(const name in strands[0].attributes){
  const size=strands[0].attributes[name].itemSize,out=new Float32Array(size*base)
  let offset=0
  for(const s of strands){const v=s.attributes[name].array;out.set(v,offset);offset+=v.length}
  g.setAttribute(name,new T.BufferAttribute(out,size))
 }
 g.setIndex(idx);return g
}
const locks=joinHair(),lockPair=layer(locks,hairFrag,{HAIR:1},.56)
const blocker=new T.Mesh(locks,new T.ShaderMaterial({uniforms:params,defines:{HAIR:1},
 vertexShader:headVertex,fragmentShader:'void main(){gl_FragColor=vec4(1.);}',side:T.DoubleSide}))
shadowScene.add(blocker)

// A continuous gold setting sits over a hidden clasp that crosses the lock.
const adornment=new T.Group()
studio.add(adornment)
function jewel(x,y,z,r,angle){
 const holder=new T.Group()
 adornment.add(holder)
 holder.position.set(x,y,z);holder.rotation.y=angle;holder.rotation.z=.20
 const post=new T.CylinderGeometry(r*.26,r*.29,r*1.08+6,10)
 post.rotateX(PI/2);post.translate(0,0,-r*.51-3)
 object(post,'TRIM','#9d5528',holder,0)
 const palette=['#582742','#b96c39','#ffe7a5','#f3ad50','#431b34','#2da7ad','#2ee2db']
 const rings=[[1,.0],[.96,.025],[.81,.14],[.65,.145],[.6,.11],[.54,.16],[.045,.35]]
 function point(j,i){
  const [scale,h]=rings[j],a=i*PI/2
  return [sin(a)*r*.714*scale,cos(a)*r*scale,h*r]
 }
 for(let i=0;i<4;i++){
  for(let j=0;j<6;j++){
   const g=new T.BufferGeometry()
   const a=point(j,i),b=point(j,i+1),c=point(j+1,i),d=point(j+1,i+1)
   g.setAttribute('position',new T.Float32BufferAttribute([...a,...c,...b,...b,...c,...d],3))
   g.setAttribute('uv',new T.Float32BufferAttribute(Array(12).fill(0),2))
   g.computeVertexNormals()
   const col=j===5?['#29c6ce','#07516d','#17a2ad','#a7fffe'][i]:j===2&&i===3?'#fff8d1':palette[j]
   object(g,'TRIM',col,holder,0)
  }
 }
 const ray=new T.OctahedronGeometry(1)
 ray.scale(r*.027,r*.47,.1);ray.translate(0,0,r*.365)
 object(ray,'TRIM','#fffbd9',holder,0)
}
for(const s of [-1,1]){
 const g=new T.SphereGeometry(1,16,12)
 g.scale(12,21,11);g.translate(80*s,-35,-2);object(g,'TRIM','#ffb9a4',adornment,0)
 jewel(s*88,-61,5,10,s*.5)
}
jewel(77,40,95,24,.41);jewel(97,33,93,7.6,.47);jewel(110,27,85,5.6,.54)
combine(adornment,'TRIM')
