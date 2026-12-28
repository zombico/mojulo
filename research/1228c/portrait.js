// Head-local units are millimetres. Positive Z is the nose.
const drawing=document.createElement('canvas');drawing.width=drawing.height=1024
const pen=drawing.getContext('2d'),faceMap=new T.CanvasTexture(drawing)
faceMap.anisotropy=4
let last=''
function drawFace(blink,gaze,smile){
 const key=[blink,gaze,smile].join()
 if(key===last)return;last=key
 const c=pen
 c.setTransform(5,0,0,-5,512,360)
 c.clearRect(-110,-140,220,220)
 const fill=(d,h)=>{c.fillStyle=h;c.fill(new Path2D(d))}
 function oval(x,y,w,h,color){c.fillStyle=color;c.beginPath();c.ellipse(x,y,w,h,0,0,TAU);c.fill()}
 function gradient(x,y,r,a,b){const g=c.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,a);g.addColorStop(1,b);return g}
 for(const side of [-1,1]){
 c.save();c.scale(side,1)
 oval(50,-44,25,21,gradient(50,-44,25,'#ff667b52','#ff969900'))
 for(let i=0;i<7;i++)oval(40+i*2.3,-44+sin(i*.5),.23,1.65,'#d44d683a')
 fill('M13 -7 Q28 7 61 -3 Q30 2 14 -11 Z','#60406e')
 fill('M16 -11 Q35 0 58 -4 Q36 1 16 -12','#895975')
 c.save();c.translate(0,-31);c.scale(1,.89-blink*.88);c.translate(0,31)
 const eye='M14 -33 Q21 -15 53 -16 L59 -16 Q54 -37 29 -36 Q21 -35 14 -33'
 c.save();c.clip(new Path2D(eye))
 fill(eye,'#fff9ef')
 c.translate(gaze*side,0)
 oval(34,-24,12.4,12.6,'#20203f')
 const g=c.createLinearGradient(0,-16,0,-36);g.addColorStop(0,'#151335');g.addColorStop(.49,'#11607b');g.addColorStop(1,'#5dfce9')
 oval(34,-24,11.4,11.9,g)
 for(let i=0;i<16;i++){let a=i*.2;oval(34+8.4*cos(a),-24-8.5*sin(a),.5,1.32,'#aeffe970')}
 oval(34,-24,4.9,7.4,'#112443')
 fill('M34 -24 L35.7 -29 L34 -33 L32.3 -29Z','#b3fff6')
 oval(34-side*6,-20,2.6,2.4,'#fff');oval(34+side*7,-29,1.45,1.3,'#eaffff')
 c.restore()
 fill('M13 -33 Q21 -12 49 -12 Q55 -12 60 -6 L58 -12 L68 -8 Q63 -17 55 -20 L64 -18 Q59 -23 53 -23 Q45 -33 42 -33 L50 -26 L54 -18 Q29 -15 13 -33','#30172f')
 fill('M14 -28 Q22 -14 43 -12 L47 -8 L46 -13 Z','#421b30')
 fill('M23 -35 Q40 -40 52 -26 Q43 -38 23 -35 M45 -33 L49 -35 L46 -32 M49 -30 L53 -31 L50 -29','#722d44')
 fill('M16 -22 Q26 -7 49 -9 Q27 -8 16 -22','#ad605a')
 c.restore()
 if(blink>.55)fill('M13 -32 Q35 -39 63 -26 Q42 -41 13 -32','#30172f')
 c.restore()
 }
 fill('M-2 -50 L3 -57 L-2 -54 Z','#bc6759')
 oval(-1,-50,1.4,2.85,'#fff4dd')
 oval(0,-76,14,5,gradient(0,-76,14,'#ee79846b','#ea858500'))
 fill(smile?'M-18 -70 Q-5 -75 0 -73 Q9 -74 18 -68 Q10 -75 1 -75 Q-9 -76 -18 -70':'M-16 -72 Q-7 -75 0 -73 Q8 -74 16 -70 Q3 -78 -16 -72','#843e4a')
 oval(-2,-77,2.65,.57,'#ffede4')
 faceMap.needsUpdate=true
}
const headV=`varying vec3 P,N,L;varying vec2 st;
uniform float wind,clock,drop;
void main(){
 vec3 v=position;
 #ifdef LOCK
 float f=smoothstep(75.,440.,-v.y);
 v.x+=f*(wind+22.*sin(clock*1.68+v.y*.012+v.z*.03));
 v.z+=f*6.*sin(clock*1.5+v.x*.02);
 if(v.z<0.){v.z+=f*drop;v.y-=f*drop*.23;}
 #endif
 L=v;st=uv;N=mat3(modelMatrix)*normal;P=(modelMatrix*vec4(v,1.)).xyz;
 gl_Position=projectionMatrix*viewMatrix*vec4(P,1.);
}`
const headF=light+`
varying vec3 P,N,L;varying vec2 st;
uniform sampler2D ink;
uniform vec3 base;
void main(){
 vec3 n=normalize(N);
 float d=dot(n,sun);
 vec3 col=base;
 #ifdef FACE
 float shade=smoothstep(-.65,-.57,d);
 col=mix(vec3(.89,.56,.55),vec3(1.,.795,.737),shade);
 col+=vec3(.0,.022,.016)*smoothstep(-85.,-25.,L.y);
 float crest=42.-abs(L.x)*.85+6.*sin(L.x*.1);
 if(L.z>45.) col*=mix(vec3(.99,.83,.85),vec3(1.),smoothstep(crest-2.,crest+1.,L.y)*-1.+1.);
 
 if(L.z>28. && clay<.5){
  vec4 paint=texture2D(ink,vec2(.5+L.x*5./1024.,1.-(360.-L.y*5.)/1024.));
  col=mix(col,paint.rgb,paint.a);
 }
 #endif
 #ifdef LOCK
 float along=st.x, edge=abs(st.y*2.-1.);
 float lightness=smoothstep(-.065,-.025,d-.34*edge);
 col=base*mix(vec3(.63,.52,.72),vec3(1.05,1.055,1.02),lightness);
 col*=1.-.11*edge;
 col*=.87+.13*smoothstep(-90.,60.,L.y);
 float sweep=abs(L.y-67.+.10*L.x+15.*sin(16.*st.y+.039*L.x));
 if(sweep<2.1 && L.z>20. && d>-.06)col+=vec3(.15,.13,.12);
 if(L.y< -48. && abs(st.y-.61)<.025 && d>.32) col+=vec3(.13,.09,.08);
 
 float band=abs(L.y-72.+.14*L.x+11.*sin(13.*st.y+L.x*.037));
 if(band<4.+6.*pow(max(0.,sin(21.*st.y)),4.) && L.z>15. && d>-.08)col=mix(col,vec3(1.,.9,1.),.77);
 if(abs(st.y-.22)<.011 || abs(st.y-.78)<.011)col*=.8;
 #endif
 #ifdef TRIM
 col*=mix(.62,1.18,smoothstep(.03,.05,d));
 #endif
 col=finish(col,n,P);
 #ifdef LOCK
 float r=abs(dot(n,normalize(cameraPosition-P)));
 col+=vec3(.35,.14,.044)*(1.-lit)*smoothstep(.05,.62,d)*(1.-smoothstep(.2,.69,r));
 #endif
 gl_FragColor=vec4(col,1.);
}`
function object(g,type,col,group=skull,width=.6){
 const defines={[type]:1},uniforms={...U,ink:{value:faceMap},base:{value:new T.Color(col).convertLinearToSRGB()}}
 const m=new T.Mesh(g,new T.ShaderMaterial({vertexShader:headV,fragmentShader:headF,defines,uniforms}))
 group.add(m)
 if(width){
 const ink=new T.Mesh(g,new T.ShaderMaterial({vertexShader:headV.replace('v=position;', 'v=position+normal*'+width.toFixed(3)+';'),fragmentShader:'void main(){gl_FragColor=vec4(.212,.105,.24,1.);}',side:T.BackSide,defines,uniforms}))
 m.add(ink)
 }
 return m
}
function grid(u,v,fun,flip=false){
 const g=new T.BufferGeometry(),verts=[],uv=[],ind=[]
 for(let i=0;i<=u;i++)for(let j=0;j<=v;j++){
 const a=i*(v+1)+j,b=a+v+1
 verts.push(...fun(i/u,j/v));uv.push(i/u,j/v)
 if(i<u&&j<v)ind.push(...(flip?[a,a+1,b,b,a+1,b+1]:[a,b,a+1,b,b+1,a+1]))
 }
 g.setIndex(ind);g.setAttribute('position',new T.Float32BufferAttribute(verts,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.computeVertexNormals();return g
}
const profile=[[-115,1,73,69],[-112,10,78,48],[-104,23,81,20],[-89,46,85,-18],[-72,62,89,-44],[-48,74,93,-72],[-28,81,90,-92],[0,85,89,-99],[30,86,88,-101],[57,81,80,-94],[85,65,61,-78],[105,40,36,-51],[116,1,-7,-9]]
function facePoint(t,u){
 const a=t*TAU,p=u*(profile.length-1),i=min(Math.floor(p),profile.length-2)
 const [y,w,z,b]=profile[i].map((x,j)=>x+(profile[i+1][j]-x)*(p-i))
 const x=sin(a)*w,h=cos(a)
 const nose=13*Math.exp(-pow(x/6,2)-pow((y+51)/8,2))+5*Math.exp(-pow(x/7,2)-pow((y+37)/17,2))
 return [x,y,(z+b)/2+(z-b)/2*(h>0?pow(h,.7):h)+(h>0?nose:0)]
}
object(grid(100,72,facePoint),'FACE','#fff',skull,.87)
function orb(x,y,z,w,h,d,col,type='TRIM'){
 const m=object(new T.SphereGeometry(1,24,18),type,col,skull,0);m.scale.set(w,h,d);m.position.set(x,y,z);return m
}
for(const s of [-1,1]){orb(81*s,-36,0,13,23,13,'#ffc6ac');orb(87*s,-36,8,7,15,6,'#dd9185')}
// Lenticular sections on a curved spine. Tangent and support determine the broad face.
function lock(points,radii,color='#ad96dc',side=0){
 const path=new T.CatmullRomCurve3(points.map(p=>new V(...p)))
 let last=new V(1,0,0)
 const g=grid(points.length*7,16,(t,u)=>{
  const p=path.getPoint(t),dir=path.getTangent(t)
  const normal=new V(side,0,1).normalize(),across=dir.clone().cross(normal).normalize()
  if(across.dot(last)<0)across.negate()
  last=across;const front=across.clone().cross(dir).normalize()
  const q=t*(radii.length-1),k=min(Math.floor(q),radii.length-2),r=radii[k]+(radii[k+1]-radii[k])*(q-k)
  const a=(u-.5)*TAU
  return p.addScaledVector(across,r*sin(a)).addScaledVector(front,r*.39*cos(a)).toArray()
 },true)
 object(g,'LOCK',color,skull,.83)
}
// Crown ends above the forehead. The back extends down to the nape.
object(grid(80,24,(u,v)=>{
 const a=u*TAU,b=(1-v)*(2.45-1.32*max(0,cos(a))**2)
 return [102*sin(b)*sin(a),11+122*cos(b),-9+114*sin(b)*cos(a)]
}),'LOCK','#9c85cc',skull,.8)
for(let s of [-1,1]){
 const mirror=(pts,r,c,b=0)=>lock(pts.map(([x,y,z])=>[s*x,y,z]),r,c,s*b)
 for(let i=0;i<6;i++){
  const p=i/5,w=26+150*p,z=-133+62*p,h=sin(i*8+s*2)*54
  mirror([[12+40*p,94,-42],[18+77*p,16,z],[w*.72,-90,z-18],[w*1.09,-165+h,z-38],[w*(1.54-.14*sin(i*2)),-269+h,z-52],[w*.89,-355+h*.6,z-85],[w*1.46,-469+i*6+h,z-62],[w*1.13,-566+14*i+h,z-36],[w*.51,-546+18*i+h,z-43]],[14,35,44,43,34,28,20,10,.1],['#7861a4','#826eb4','#9275bc','#a388d1','#b09adf','#bda3eb'][i])
 }
 mirror([[91,37,-34],[117,-54,-52],[185,-127,-58],[253,-168,-71],[271,-214,-78],[194,-260,-117],[190,-340,-149],[262,-379,-159],[309,-355,-172]],[7,9,13,16,12,10,16,8,.1],'#c6a9f5')
 mirror([[15,111,47],[62,102,52],[89,51,38],[110,-26,27],[148,-80,15],[127,-134,23],[106,-171,20]],[6,26,28,21,15,6,.1],'#aa90db',.34)
 mirror([[54,84,55],[88,24,43],[94,-51,36],[162,-131,-16],[226,-201,-37],[188,-266,-65],[119,-294,-115]],[15,24,24,23,21,9,.1],'#967bc4',.35)
 mirror([[69,41,56],[85,-14,52],[81,-63,73],[54,-105,94],[86,-140,110],[95,-170,119],[61,-215,145],[73,-240,147]],[10,15,13,11,12,8,4,.1],'#baa3e5')
 mirror([[92,14,9],[108,-62,7],[177,-152,-39],[201,-213,-69],[167,-270,-73],[118,-284,-52]],[9,13,12,9,5,.1],'#c5aef1')
}
lock([[-8,94,65],[-43,102,61],[-83,72,42],[-104,16,26],[-99,-39,33],[-71,-73,66]],[8,27,28,23,12,.1])
lock([[5,78,72],[-20,101,77],[-48,85,85],[-65,42,88],[-96,3,91],[-132,-24,72],[-154,-16,57]],[7,20,26,22,14,6,.1],'#c2a8ee')
lock([[5,79,82],[-14,92,94],[-29,68,100],[-32,28,101],[-38,0,100],[-55,-26,97]],[4,14,15,10,5,.1],'#b59ee7')
lock([[-16,97,87],[-32,61,102],[-31,15,107],[-19,-10,99],[-22,-26,98]],[3,4,3,1.8,.1],'#dbc8fc')
lock([[4,84,72],[32,110,67],[72,91,51],[98,46,30],[112,1,30],[131,-46,23],[116,-68,25]],[10,23,27,22,13,6,.1],'#ad95df')
lock([[2,78,78],[23,92,87],[54,70,89],[78,40,83],[100,17,68],[143,-12,31],[147,-31,30]],[5,19,24,20,16,7,.1],'#bca5e5')
lock([[5,78,84],[24,69,97],[42,33,95],[58,2,90],[88,-17,83]],[4,10,7,4,.1],'#cbb5f4')
function gem(parent,x,y,z,r){
 const group=new T.Group();parent.add(group);group.position.set(x,y,z)
 for(const [scale,hue,offset] of [[1,'#b56930',0],[.89,'#ffda79',.18],[.62,'#16647b',.45],[.47,'#42e9e4',.55]]){
  const g=new T.OctahedronGeometry(1);g.scale(r*.73*scale,r*scale,r*.43*scale)
  const m=object(g,'TRIM',hue,group,0);m.position.z=offset*r
 }
 return group
}
const pin=gem(skull,77,34,102,22);pin.rotation.y=.44;pin.rotation.z=.28
gem(skull,98,34,92,6);gem(skull,109,31,87,4)
for(const s of [-1,1])gem(skull,91*s,-62,13,10)
const extras=[]
function attach(b,x,y,z,size){
 const a=new T.Group();extras.push(a);bones[b].add(a);a.rotation.copy(skull.rotation);a.position.set(-x,z,y);a.scale.setScalar(.001);return gem(a,0,0,0,size)
}
const pendant=attach(59,0,1.419,.052,16)
attach(0,0,1.053,.157,34)
function hoop(x,y,z,r,h,angle){
 const m=object(new T.TorusGeometry(r,1.25,7,52),'TRIM','#ffd274',pendant,0)
 m.position.set(x,y,z);m.rotation.x=angle;m.scale.y=h
}
hoop(0,0,0,31,.25,.26);hoop(0,0,0,22,.31,-.22)
const bail=object(new T.CylinderGeometry(1.1,1,33,9),'TRIM','#ffd274',pendant,0)
bail.position.set(0,20,-5);bail.rotation.x=-.45
gem(pendant,0,19,-3,4);gem(pendant,0,-18,2,4)
// Combine rigid decorations once in their attachment frame. The shader can
// still bend individual locks because the spine coordinates live in that frame.
function combine(parent,kind){
 const objects=[]
 parent.updateWorldMatrix(true,true)
 parent.traverse(m=>{if(m.isMesh&&m.material.defines?.[kind]&&m.material.side===T.FrontSide)objects.push(m)})
 if(objects.length<2)return
 const inv=parent.matrixWorld.clone().invert(),p=[],n=[],u=[],indices=[],pigment=[]
 for(const m of objects){
  const geom=m.geometry,attr=geom.attributes,off=p.length/3
  const mat=new T.Matrix4().multiplyMatrices(inv,m.matrixWorld)
  const col=m.material.uniforms.base.value.toArray()
  for(let i=0;i<attr.position.count;i++){
   p.push(...new V().fromBufferAttribute(attr.position,i).applyMatrix4(mat).toArray())
   n.push(...new V().fromBufferAttribute(attr.normal,i).transformDirection(mat).toArray())
   u.push(attr.uv.getX(i),attr.uv.getY(i));pigment.push(...col)
  }
  if(geom.index)for(const i of geom.index.array)indices.push(i+off)
  else for(let i=0;i<attr.position.count;i++)indices.push(i+off)
  m.removeFromParent()
 }
 const g=new T.BufferGeometry()
 for(const [key,data,size] of [['position',p,3],['normal',n,3],['uv',u,2],['pigment',pigment,3]])g.setAttribute(key,new T.Float32BufferAttribute(data,size))
 g.setIndex(indices)
 const batch=object(g,kind,'#fff',parent,kind==='LOCK'?.83:0)
 batch.material.vertexShader='attribute vec3 pigment; varying vec3 tint;\n'+headV.replace('vec3 v=position;', 'tint=pigment; vec3 v=position;')
 batch.material.fragmentShader='varying vec3 tint;\n'+headF.replace('vec3 col=base;', 'vec3 col=tint;').replace('col=base*','col=tint*')
}
combine(skull,'LOCK')
for(const anchor of [skull,...extras])combine(anchor,'TRIM')
