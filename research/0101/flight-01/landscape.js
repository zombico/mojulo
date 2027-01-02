// The native rules use metres and Z up. Shelf pieces have their nose on +Y.
const $=id=>document.getElementById(id),vec=(...a)=>new T.Vector3(...a)
const renderer=new T.WebGLRenderer({canvas:$('sky'),antialias:true,alpha:false})
const scene=new T.Scene(),camera=new T.PerspectiveCamera(54,1,.25,52000)
const air=new T.Group(),orbit=new T.Group(),plane=new T.Group(),course=new T.Group()
scene.add(air,orbit,plane,course)
let seed=703
const rnd=()=>(seed=seed*16807%2147483647)/2147483647
const sun=new T.DirectionalLight(0xffecd2,2.35),ambient=new T.HemisphereLight(0xcce8ff,0x9fb3ca,1.95)
sun.position.set(7,-5,8);ambient.position.set(0,0,1);scene.add(ambient,sun)
const mesh=(parent,geo,mat,x=0,y=0,z=0)=>{
 const m=new T.Mesh(geo,mat);m.position.set(x,y,z);parent.add(m);return m
}
const basic=color=>new T.MeshBasicMaterial({color,side:T.DoubleSide})
const paint=color=>new T.MeshLambertMaterial({color,flatShading:true,side:T.DoubleSide})
const cube=new T.BoxGeometry()
function boxes(parent,items){
 const m=new T.InstancedMesh(cube,paint(0xffffff),items.length)
 items.forEach(([x,y,z,w,d,h,color,ang=0],i)=>{
  const a=new T.Matrix4().makeRotationZ(ang).scale(vec(w,d,h)).setPosition(x,y,z)
  m.setMatrixAt(i,a);m.setColorAt(i,new T.Color(color))
 })
 parent.add(m)
}
// A small, repeatable noise tile keeps the shared formation view light on software WebGL.
const samples=new Uint8Array(256*256)
let noiseState=369
for(let i=0;i<samples.length;i++){noiseState=noiseState*16807%2147483647;samples[i]=noiseState%256}
const tile=new T.DataTexture(samples,256,256,T.RedFormat)
tile.wrapS=tile.wrapT=T.RepeatWrapping
tile.minFilter=tile.magFilter=T.LinearFilter
tile.needsUpdate=true
const grain={value:tile}
const noise=`uniform sampler2D grain;
float hash(vec2 xy) {
 vec3 p=fract(xy.xyx*vec3(.1031,.11369,.13787));
 p+=dot(p,p.yzx+19.19);return fract((p.x+p.y)*p.z);
}
float noise(vec2 p){return texture2D(grain,(p+.5)/256.).r;}
float fb(vec2 p) {
 float q=0.,a=.54;for(int i=0;i<5;i++){q+=a*noise(p);p=mat2(1.8,1.1,-1.1,1.8)*p+27.;a*=.49;}return q;
}`
const airMotion={value:new T.Vector2()}
const backdrop=new T.ShaderMaterial({depthWrite:false,side:T.BackSide,uniforms:{sector:{value:false},airMotion,grain},vertexShader:`
varying vec3 dir;
void main(){dir=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,fragmentShader:`
uniform bool sector;uniform vec2 airMotion;varying vec3 dir;
${noise}
void main(){
 vec3 d=normalize(dir),col;
 if(!sector){
  float h=max(0.,d.z);
  col=mix(vec3(.94,.91,.77),vec3(.18,.48,.78),pow(min(h*1.8,1.),.44));
  vec2 q=d.xy/(.08+h)*1.3-airMotion/840.;float clouds=smoothstep(.52,.78,fb(q*1.6)+.12*noise(q*9.))*smoothstep(.01,.18,h);
  col=mix(col,vec3(1.,.97,.91),clouds*.91);
  float light=max(0.,dot(d,normalize(vec3(.91,.33,.22))));
  col+=vec3(1.,.75,.4)*(.28*pow(light,18.)+.36*pow(light,150.)+1.2*pow(light,2100.));
 }else{
  vec2 p=vec2(atan(d.y,d.x),asin(d.z));float n=fb(p*3.);
  float dust=exp(-abs(d.z-d.y*.46-.06+.12*n)*5.);
  col=vec3(.015,.027,.077)+dust*(vec3(.12,.22,.45)*n+vec3(.33,.08,.17)*pow(fb(p*7.),3.));
  vec3 a=normalize(vec3(1.0,.38,.24));float radius=.39;float dist=length(d-a)/radius;
  col+=vec3(.16,.52,.98)*exp(-abs(dist-1.)*18.);
  if(dist<1.){
   vec3 normal=normalize(d-a-a*radius*sqrt(1.-dist*dist));
   vec2 v=vec2(dot(normal,normalize(cross(a,vec3(0,0,1)))),normal.z);
   float b=fb(v*6.+fb(v*12.));
   float l=max(0.,dot(normal,normalize(vec3(-.05,-.75,.68))));
   vec3 land=mix(vec3(.06,.23,.47),vec3(.33,.56,.57),smoothstep(.48,.55,b));
   vec3 cloud=mix(land,vec3(.95,.91,.83),smoothstep(.5,.79,fb(v*8.+b*.9)));
   col=vec3(.018,.047,.10)+l*cloud+vec3(.14,.46,.83)*pow(dist,10.)*(.22+l);
  }
 }
 gl_FragColor=vec4(col,1.);
}`})
const dome=mesh(scene,new T.SphereGeometry(38500,48,30),backdrop);dome.renderOrder=-5
const water=new T.ShaderMaterial({uniforms:{airMotion,grain},side:T.DoubleSide,vertexShader:`
 varying vec3 pt;void main(){pt=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
 fragmentShader:`varying vec3 pt;uniform vec2 airMotion;
 ${noise}
 void main(){
 vec3 v=normalize(pt-cameraPosition);vec2 p=pt.xy;
 float r=length(vec2((p.x-1440.)/1990.,(p.y+210.)/825.))+.14*fb(p/380.)+.05*noise(p/70.);
 float k=fb((p-.5*airMotion)*vec2(.035,.17));float m=fb(p/110.);
 vec3 c=mix(vec3(.055,.29,.46),vec3(.1,.72,.71),clamp(1.56-r*.62+.34*m-.46,0.,1.));
 c+=.1*(k-.45)+.12*smoothstep(.68,.83,k);
 c=mix(c,vec3(.89,.95,.83),1.-smoothstep(.005,.028,abs(r-1.007+.018*m)));
 c=mix(c,vec3(.87,.78,.55),1.-smoothstep(.994,1.,r));
 vec2 field=floor(p/vec2(150.,94.));vec2 f=fract(p/vec2(150.,94.));
 vec3 grass=mix(vec3(.19,.39,.25),vec3(.6,.68,.35),.46*hash(field)+.54*fb(p/240.));
 grass*=.95+.05*sin(p.y*.86)+.04*k;
 grass=mix(grass,vec3(.32,.43,.24),step(min(f.x,f.y),.026));
 c=mix(c,grass,1.-smoothstep(.958,.975,r+.009*m));
 float spec=pow(max(0.,dot(v,normalize(vec3(.91,.33,-.22)))),44.);
 c+=vec3(1.,.85,.54)*spec*max(k-.3,0.)*smoothstep(1.,1.1,r);
 c=mix(c,vec3(.89,.91,.84),smoothstep(1600.,7200.,length(pt-cameraPosition)));
 gl_FragColor=vec4(c,1.);
 }`})
mesh(air,new T.PlaneGeometry(44000,44000),water)
const buildings=[[1410,-195,1,2020,82,2,0x3a4550],[1410,-324,1,1950,25,2,0x666a68],[1120,-450,1,1040,236,2,0x808381]]
for(const y of [-231,-159])buildings.push([1410,y,2.5,2015,2,1,0xf5f2cf])
for(let i=0;i<26;i++)buildings.push([430+i*77,-195,2.5,38,3,1,0xf5f2cf])
for(const x of [470,2350]){
 for(let j=-4;j<=4;j++)if(j)buildings.push([x,-195+j*7,2.7,55,3.8,1,0xffffff])
 buildings.push([x,-273,1,31,90,2,0x6b7071])
}
for(let j=0;j<9;j++){
 let x=720+104*j;buildings.push([x,-530,15,76,72,30,0xc0c8c4],[x,-530,31,78,76,3,j%3?0x406579:0xb85841],[x,-493,12,62,4,23,0x334456])
}
buildings.push([630,-405,25,16,16,50,0xede7d6],[630,-405,53,26,26,10,0x213849],[630,-405,59,29,29,2,0xf85d32])
const trees=new T.InstancedMesh(new T.ConeGeometry(1,1,6).rotateX(Math.PI/2),paint(0xffffff),1200)
let treeCount=0
for(let j=0;j<780;j++){
 const x=rnd()*2450+150,y=(rnd()-.5)*825-185
 if(y< -135&&y> -595)continue
 const h=rnd()*8+5
 trees.setMatrixAt(treeCount,new T.Matrix4().makeScale(h*.35,h*.35,h).setPosition(x,y,h/2))
 trees.setColorAt(treeCount++,new T.Color(rnd()<.75?0x204835:0x486333))
 buildings.push([x-4,y+2,.6,9,3,1,0x2d502d,-.45])
}
trees.count=treeCount;air.add(trees);boxes(air,buildings)
for(let i=0;i<21;i++){
 const a=i/21*Math.PI*2,r=3100+2000*rnd(),x=1500+Math.cos(a)*r,y=Math.sin(a)*r
 const hill=mesh(air,new T.IcosahedronGeometry(1,2),paint(i%2?0x5e7a71:0x657872),x,y,-100)
 hill.scale.set(700+rnd()*870,500+rnd()*550,265+420*rnd())
}
const stars=[],shade=[]
for(let j=0;j<12000;j++){
 const q=vec(rnd()-.5,rnd()-.5,rnd()-.5).normalize()
 if(q.distanceTo(vec(1,.38,.24).normalize())<.391)continue
 stars.push(...q.multiplyScalar(25500).toArray());const b=.17+.83*rnd();shade.push(b*.87,b*.95,b)
}
const sg=new T.BufferGeometry()
sg.setAttribute('position',new T.Float32BufferAttribute(stars,3));sg.setAttribute('color',new T.Float32BufferAttribute(shade,3))
const starsMesh=new T.Points(sg,new T.PointsMaterial({vertexColors:true,size:1.55,sizeAttenuation:false}));orbit.add(starsMesh)
const port=[]
for(let j=0;j<4;j++){
 const ring=mesh(orbit,new T.TorusGeometry(235,9,8,96),paint(j%2?0x8192ab:0xe89845),2550+j*42,130,-40);ring.rotation.y=Math.PI/2
}
for(let j=0;j<90;j++){
 const a=j*Math.PI/45,r=239+rnd()*9,s=j%6===0?1:0
 port.push([2610,130+Math.sin(a)*r,-40+Math.cos(a)*r,42+115*rnd(),17+20*rnd(),24+35*rnd(),s?0xf28b3b:0x5e7090])
}
for(let i=0;i<140;i++){
 let x=rnd()*4000,y=(rnd()<.5?-1:1)*(470+780*rnd()),z=rnd()*1320-580
 const rock=mesh(orbit,new T.DodecahedronGeometry(6+57*rnd(),0),paint(i%2?0x535368:0x8a7778),x,y,z)
 rock.rotation.set(rnd()*3,rnd()*3,rnd()*3)
}
boxes(orbit,port)
const hardware={},decode=s=>Uint8Array.from(atob(s),c=>c.charCodeAt(0))
const glow=document.createElement('canvas')
glow.width=glow.height=96
const brush=glow.getContext('2d'),gradient=brush.createRadialGradient(48,48,0,48,48,48)
for(const [t,c] of [[0,'#ffffff'],[.28,'#caffff'],[.42,'#63d9ffcb'],[.65,'#269aff42'],[1,'#166cff00']])gradient.addColorStop(t,c)
brush.fillStyle=gradient;brush.fillRect(0,0,96,96)
const halo=new T.CanvasTexture(glow)
function mount(key,single=true){
 if(!hardware[key]){
  const a=art[key],g=new T.BufferGeometry()
  g.setAttribute('position',new T.BufferAttribute(Float32Array.from(new Int16Array(decode(a.pos).buffer),v=>v*a.scale),3))
  g.setAttribute('color',new T.BufferAttribute(Float32Array.from(decode(a.col),v=>(v/255)**2),3))
  g.translate(0,0,-a.height*.5);g.rotateZ(-Math.PI/2);g.computeVertexNormals()
  const group=hardware[key]=new T.Group()
  const mat=single?new T.MeshStandardMaterial({vertexColors:true,roughness:.58,metalness:.13,side:T.DoubleSide}):new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide,flatShading:true})
  const keep=Array(g.attributes.position.count).fill(true)
  for(const m of a.moving){
    if(m.drive){
      const light=new T.Sprite(new T.SpriteMaterial({map:halo,transparent:true,depthWrite:false,blending:T.AdditiveBlending}))
      light.position.set(...m.drive);light.position.x-=.36;light.userData.jet=true;group.add(light);continue
    }
    const part=new T.BufferGeometry()
    for(const k of ['position','color','normal'])part.setAttribute(k,new T.BufferAttribute(g.attributes[k].array.slice(3*m.start,3*(m.start+m.count)),3))
    const [x,y,z]=m.origin;part.translate(-x,-y,-z)
    const prop=mesh(group,part,mat,x,y,z);prop.userData.prop=true
    keep.fill(false,m.start,m.start+m.count)
  }
  g.setIndex(keep.map((_,i)=>i).filter(i=>keep[i]));mesh(group,g,mat)
 }
 if(single){plane.clear();plane.add(hardware[key])}
 return hardware[key]
}
const gates=Array.from({length:3},()=>{
 const group=new T.Group();course.add(group)
 const rim=mesh(group,new T.TorusGeometry(1,.026,6,96),basic(0xffb33b))
 const edge=mesh(group,new T.TorusGeometry(1.045,.007,5,96),basic(0x181f24))
 for(let j=0;j<12;j++){
  const a=j*Math.PI/6
  const m=mesh(group,cube,basic(0xffffff),Math.cos(a),Math.sin(a),0)
  m.scale.set(.10,.045,.044);m.rotation.z=a
 }
 return {group,rim,edge}
})
function layout(spec,space){
 mount(spec.craft.frame);air.visible=!space;orbit.visible=space;backdrop.uniforms.sector.value=space
 scene.fog=space?null:new T.FogExp2(0xc3d5de,.00031)
 ambient.intensity=space?1.38:1.95;sun.intensity=space?3.8:2.35
 gates.forEach(({group},i)=>{
  const [x,y,z,r]=spec.targets[i],prev=i?spec.targets[i-1]:spec.pos
  group.position.set(x,y,z);group.scale.setScalar(r)
  group.lookAt(vec(2*x-prev[0],2*y-prev[1],2*z-prev[2]))
 })
}
