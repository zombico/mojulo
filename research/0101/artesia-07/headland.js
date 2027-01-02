function landscape7(renderer,look,prints){
 const scene=new T.Scene(),camera=new T.PerspectiveCamera(53,1,.067,440)
 scene.background=new T.Color(0xb8e8f5)
 scene.fog=new T.FogExp2(0xffdfc6,.0081)
 const V=(x,y,z)=>new T.Vector3(x,y,z)
 const duskSky9={value:0}
 const sky=new T.Mesh(new T.SphereGeometry(338,64,36),new T.ShaderMaterial({side:T.BackSide,depthWrite:false,uniforms:{look,drama:lighting9.enabled,eclipse9:duskSky9},
 vertexShader:'varying vec3 dir; void main(){dir=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
 fragmentShader:`uniform float look,drama,eclipse9; varying vec3 dir;void main(){
  vec3 v=normalize(dir);float h=max(v.y,0.);
  vec3 c=mix(vec3(1.,.817,.628),vec3(.38,.786,.87),smoothstep(.015,.385,h));
  c=mix(c,vec3(.094,.363,.669),smoothstep(.23,.94,h));
  float l=max(0.,dot(v,normalize(vec3(.315,.246,-1.))));
  c+=vec3(.27,.085,.057)*pow(l,10.)+vec3(.47,.31,.12)*pow(l,110.)+vec3(.52,.53,.29)*pow(l,560.);
  c+=vec3(1.,.95,.71)*smoothstep(.99944,.99965,l);
  if(look<.5){
   c=mix(vec3(186.,222.,244.),vec3(120.,176.,236.),smoothstep(.0,.235,h));
   c=mix(c,vec3(40.,108.,220.),smoothstep(.12,.64,h))/255.;
   c+=vec3(.37,.24,.10)*pow(l,17.)+vec3(.25,.28,.11)*pow(l,168.)+vec3(.92,.98,.83)*smoothstep(.99934,.99946,l);
  }else if(look>1.5){
   c=mix(vec3(.55,.42,.79),vec3(.115,.137,.38),smoothstep(-.028,.327,h));
   c=mix(c,vec3(.021,.043,.178),smoothstep(.28,.85,h));
   vec2 grid=vec2(atan(v.x,-v.z),v.y)*97.;
   float rnd=fract(sin(dot(floor(grid),vec2(71.13,33.67)))*1897.42);
   float star=1.-smoothstep(.024,.125,length(fract(grid)-.5));
   c+=star*step(.915,rnd)*vec3(.79,.94,1.);
   c+=vec3(.082,.239,.272)*pow(l,84.)+vec3(.234,.336,.36)*pow(l,550.);
   float eclipse=dot(v,normalize(vec3(.304,.266,-1.)));
   c=mix(c,vec3(1.,.996,.823),smoothstep(.99868,.99887,l)*(1.-smoothstep(.99907,.99925,eclipse)));
  }
  if(drama>.5&&look<1.5){
   float rose=smoothstep(.0,.18,h);
   c=mix(vec3(1.,.77,.56),vec3(.88,.45,.55),rose);
   c=mix(c,vec3(.19,.205,.471),smoothstep(.09,.39,h));
   c=mix(c,vec3(.039,.077,.204),smoothstep(.3,.77,h));
   float fire=max(0.,dot(v,normalize(vec3(.293,.173,-1.))));
   c+=vec3(.79,.41,.098)*pow(fire,14.)+vec3(.42,.43,.18)*pow(fire,144.);
   c+=vec3(1.,1.,.9)*smoothstep(.9993,.9995,fire);
   if(look<.5)c=mix(c,vec3(.017,.19,.381),.23*smoothstep(.11,.44,h));
   c=mix(c,vec3(.28,.19,.44)+vec3(.38,.125,.08)*(1.-smoothstep(.0,.19,h)),eclipse9);
  }
  gl_FragColor=vec4(c,1.);}`}))
 scene.add(sky)
 const hemi=new T.HemisphereLight(0xfff3eb,0x8899c7,1.62);scene.add(hemi)
 const sun=new T.DirectionalLight(0xffdfa8,2.38)
 sun.position.set(43,55,-66)
 // The sun and the stonework are fixed. Keep their light-space depth map across frames.
 renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFShadowMap
 sun.castShadow=true
 Object.assign(sun.shadow.camera,{left:-75,right:75,top:68,bottom:-68,near:.4,far:188})
 sun.shadow.camera.updateProjectionMatrix()
 sun.shadow.mapSize.set(2048,2048);sun.shadow.normalBias=.084;sun.shadow.bias=-.00021
 sun.shadow.autoUpdate=false;sun.shadow.needsUpdate=true;scene.add(sun)
 const TAU=Math.PI*2
 let seed=472
 const rnd=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
 const solid=new Map(),forms=new Map()
 function paint(c){
  if(c.isMaterial)return c
  if(!solid.has(c))solid.set(c,typeof c==='number'?new T.MeshLambertMaterial({color:c,flatShading:false}):new T.MeshBasicMaterial({color:c,side:T.DoubleSide}))
  return solid.get(c)
 }
 const geometry=(key,f)=>{if(!forms.has(key))forms.set(key,f());return forms.get(key)}
 const root=(parent,x=0,y=0,z=0)=>{const g=new T.Group();parent.add(g);g.position.set(x,y,z);return g}
 function put(p,g,c,x,y,z,w=1,h=1,d=1){const o=new T.Mesh(g,paint(c));o.position.set(x,y,z);o.scale.set(w,h,d);p.add(o);return o}
 const box=(p,c,x,y,z,w,h,d)=>put(p,geometry('b',()=>new T.BoxGeometry()),c,x,y,z,w,h,d)
 const nug=(p,c,x,y,z,w,h=w,d=w,level=0)=>put(p,geometry('g'+level,()=>new T.IcosahedronGeometry(1,level+1)),c,x,y,z,w,h,d)
 const cyl=(p,c,x,y,z,u,r,h,n=12)=>put(p,geometry('c'+n+'-'+u/r,()=>new T.CylinderGeometry(u/r,1,1,n)),c,x,y,z,r,h,r)
 function bar(p,c,a,b,r){
  const A=V(...a),B=V(...b),D=B.clone().sub(A),o=cyl(p,c,...A.lerp(B,.5).toArray(),r,r,D.length(),7)
  o.quaternion.setFromUnitVectors(V(0,1,0),D.normalize());return o
 }
 function face(p,c,coords){
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(coords.flat(),3));g.computeVertexNormals()
  return put(p,g,c,0,0,0)
 }
 const staticGroup=new T.Group(),far=new T.Group()
 const chalk=0xf1d7a0,navy=0x233653,wood=0x663b2c,honey=0xf0a441,red=0xb8402a,roof=0x3a6992,oak=0x427f51
 const shadows=new T.MeshBasicMaterial({color:0x263753,transparent:true,opacity:.25,depthWrite:false})
 const shade=(p,x,y,z,w,d)=>{const o=cyl(p,shadows,x,y,z,w,w,.012,14);o.scale.set(w,.012,d);return o}
 // Split by area so unseen geometry can be rejected before it reaches the GPU.
 function batch(p,farAway=false){
  const groups=new Map();p.updateMatrixWorld(true)
  p.traverse(o=>{
   if(!o.isMesh)return
   const t=o.matrixWorld.elements
   const k=o.geometry.uuid+'_'+(o.material.isMeshLambertMaterial?'mat':o.material.uuid)+(farAway?'':'/'+Math.floor(t[12]/34)+'/'+Math.floor(t[14]/34))
   if(!groups.has(k))groups.set(k,[])
   groups.get(k).push(o)
  })
  for(const arr of groups.values()){
   const tinted=arr[0].material.isMeshLambertMaterial
   const m=new T.InstancedMesh(arr[0].geometry,tinted?paint(0xffffff):arr[0].material,arr.length)
   if(tinted)arr.forEach((o,i)=>m.setColorAt(i,o.material.color))
   arr.forEach((o,i)=>m.setMatrixAt(i,o.matrixWorld));m.castShadow=!m.material.transparent;m.receiveShadow=m.castShadow;scene.add(m)
  }
 }
 // Successive ridgelines share the valley cut that frames Crown light.
 const layers=[]
 const colour=(c)=>new T.Color(c)
 function paintedMesh(p,verts,cols,indices){
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(verts,3))
  g.setAttribute('color',new T.Float32BufferAttribute(cols,3))
  if(indices)g.setIndex(indices)
  layers.push([g.attributes.color,g.attributes.color.array.slice()]);return put(p,g,new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide,fog:false}),0,0,0)
 }
 for(let layer=0;layer<3;layer++){
  const v=[],rgb=[],tri=[],N=450,peaks=[]
  const radius=201-54*layer
  const ink=[0x928ab4,0x506b91,0x285b77][layer],haze=[0xffdcb7,0xffdebb,0x92bbc3][layer]
  for(let i=0;i<N;i++){
   const a=i*TAU/N
   const y=.396+.117*Math.sin(a*7+layer*1.26)+.073*Math.cos(a*12+layer*9)+.065*Math.sin(a*21+layer)+.034*Math.cos(a*51)+.029*(rnd()-.5)
   const cut=1-.68*Math.exp(-((Math.atan2(Math.sin(a-.17),Math.cos(a-.17)))**2)/.109)
   peaks.push(Math.max(.054,(y-layer*.115)*cut))
  }
  for(let pass=0;pass<3;pass++){
   const h=peaks.slice()
   for(let i=0;i<N;i++)peaks[i]=.23*h[(i+N-1)%N]+.54*h[i]+.23*h[(i+1)%N]
  }
  for(let i=0;i<=N;i++){
   const a=i*TAU/N,y=peaks[i%N],f=peaks[(i+1)%N]-y
   const lit=cap(f*10+.4)
   for(let j=0;j<6;j++){
    const h=[-.1,.12,.53,.81+.15*rnd(),.95,1][j],r=radius*(.79+h*.21+.045*Math.sin(i*.32+layer)+.008*Math.sin(i*2+j))
    v.push(Math.sin(a)*r,y*radius*h,-Math.cos(a)*r)
    const c=colour(ink).lerp(colour(0xffcca3),lit*.18)
    if(layer===0&&h*y>.352)c.lerp(colour(0xfff6e8),.56+lit*.39)
    c.lerp(colour(haze),cap(.85-h*.62-layer*.132))
    rgb.push(c.r,c.g,c.b)
    const k=i*6+j;if(i&&j)tri.push(k-7,k-1,k,k-7,k,k-6)
   }
  }
  paintedMesh(scene,v,rgb,tri)
 }
 // Layered, scalloped cloud banks. Painterly rims stay on their upper edges.
 const clouds=root(scene)
 for(let j=0;j<35;j++){
  const a=j*2.399,spread=14+rnd()*32,r=248+16*rnd(),y=30+rnd()*104
  const g=root(clouds,Math.sin(a)*r,y,-Math.cos(a)*r);g.rotation.y=-a
  const v=[],rgb=[],tri=[],count=74
  for(let i=0;i<=count;i++){
   const u=i/count,x=2*u-1
   const bulge=(.11+.215*(.5+.5*Math.sin(16*u+j))+.071*Math.sin(u*31+j)+.026*Math.sin(u*87)+.27*(1-x*x))*Math.sqrt(1-x*x)
   for(let k=0;k<4;k++){
    const t=[-.12,.33,.89,1][k],h=spread*bulge
    v.push(x*spread,t*h,0)
    const c=colour([0xf7bb99,0xffdcc2,0xfff3d6,0xfffbe5][k])
    rgb.push(c.r,c.g,c.b)
    const n=i*4+k;if(i&&k)tri.push(n-5,n-1,n,n-5,n,n-4)
   }
  }
  paintedMesh(g,v,rgb,tri)
 }
 // Coordinates of the local paths match the contours underfoot.
 const land=[]
 const pathDist=(x,z)=>Math.min(Math.abs(x-(z>8?Math.sin(z*.216)*1.8:Math.sin(z*.24)*3)),z>11?Math.abs(x-(39-z)*.673):99,z>14?Math.abs(x+(39-z)*.588):99)
 function tint(x,z,h){
  const rock=Math.hypot(earth(x+.3,z)-earth(x-.3,z),earth(x,z+.3)-earth(x,z-.3))/.6
  const n=Math.sin(x*1.47+z*.4)+Math.sin(z*1.3)+.64*Math.sin(x*.28-z*.31)
  let c=h<-.5?0x40bdba:h<1.24+.12*n?0xffdeac:rock>.98?0x715b62:rock>.78?0xae8268:pathDist(x,z)<1.24+n*.16?0xe9b47a:
   h<2?0xa0ba58:n>.87?0xb3c650:n<-.77?0x499347:0x87b745
  if(Math.hypot(x,z+42)<5||Math.hypot(x+15,z-14)<4.2)c=0xe7c582
  return new T.Color(c).multiplyScalar((.9+.041*n+rnd()*.08)*(.96+.055*Math.sin(x*.18-z*.3)))
 }
 for(let X=-60;X<60;X+=15)for(let Z=-75;Z<75;Z+=15){
  const g=new T.BufferGeometry(),v=[],rgb=[],tri=[],N=24
  for(let j=0;j<=N;j++)for(let i=0;i<=N;i++){
   const x=X+i*15/N,z=Z+j*15/N,h=earth(x,z),c=tint(x,z,h)
   v.push(x,h,z);rgb.push(c.r,c.g,c.b)
   const k=v.length/3-1
   if(i&&j)tri.push(k-N-2,k-1,k,k-N-2,k,k-N-1)
  }
  g.setAttribute('position',new T.Float32BufferAttribute(v,3));g.setAttribute('color',new T.Float32BufferAttribute(rgb,3));g.setIndex(tri);g.computeVertexNormals()
  // Sample across tile borders, so the grass bank has no patch seams.
  const normal=g.attributes.normal,pt=g.attributes.position
  for(let i=0;i<pt.count;i++){
   const x=pt.getX(i),z=pt.getZ(i),d=.19
   const n=V(earth(x-d,z)-earth(x+d,z),2*d,earth(x,z-d)-earth(x,z+d)).normalize()
   normal.setXYZ(i,n.x,n.y,n.z)
  }
  land.push([g.attributes.color,g.attributes.color.array.slice()])
  const patch=new T.Mesh(g,new T.MeshLambertMaterial({vertexColors:true,flatShading:false}));patch.receiveShadow=patch.castShadow=true;scene.add(patch)
 }
 // A compact seabed texture pins the translucent shallows and foam line to the actual beach.
 const bedSize=384,depth=new Uint8Array(bedSize*bedSize)
 for(let j=0;j<bedSize;j++)for(let i=0;i<bedSize;i++)
  depth[i+j*bedSize]=Math.round(255*cap((earth((i+.5)*128/bedSize-64,(j+.5)*128/bedSize-64)+4)/5))
 const bed=new T.DataTexture(depth,bedSize,bedSize,T.RedFormat)
 bed.minFilter=bed.magFilter=T.LinearFilter;bed.needsUpdate=true
 const ocean=new T.ShaderMaterial({uniforms:{look,drama:lighting9.enabled,t:{value:0},bed:{value:bed}},vertexShader:'varying vec3 wp;void main(){wp=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(wp,1.);}',
 fragmentShader:`varying vec3 wp; uniform float t,look,drama;uniform sampler2D bed;void main(){
 vec2 p=wp.xz;vec3 ray=normalize(wp-cameraPosition);float d=distance(wp,cameraPosition);
 float z=4.-texture2D(bed,p/128.+.5).r*5.;
 float r=sin(p.y*3.+t*1.36+cos(p.x*.69+t)*1.6)+sin(p.y*10.+cos(p.x*2.2+t)*2.-t*1.18)+sin(p.y*16.2+p.x+sin(p.x*1.7-t)*1.5);
 float s=.5+.5*sin(p.x*.39+p.y*.75+sin(p.y*.68+t*.8)+sin(p.x*.43+t*.3));
 vec3 c=mix(vec3(.038,.29,.49),vec3(.045,.68,.725),.19+.46*s+.064*r);
 c=mix(c,vec3(.179,.8,.752),1.-smoothstep(.5,3.55,z));
 c=mix(c,vec3(.755,.964,.764),1.-smoothstep(-.3,1.,z+.072*r));
 float f=pow(1.-abs(ray.y),4.);
 vec3 air=mix(vec3(.82,.713,.734),vec3(.46,.777,.883),s);
 c=mix(c,air,f*(.50+.102*r));
 float surf=smoothstep(.73,1.,sin(z*9.-t*2.+.61*r+1.1*s));
 c=mix(c,vec3(.94,1.,.948),max(1.-smoothstep(.028,.18,z-.03*r),surf*(1.-smoothstep(0.,.86,z))));
 float glint=pow(max(0.,dot(normalize(ray.xz),normalize(vec2(.315,-1.)))),23.);
 c+=glint*(.11+.66*smoothstep(.81,2.4,r))*vec3(1.,.691,.344);
 c+=smoothstep(2.32,2.85,r)*vec3(.93,.98,.94);
 if(look<.5)c=mix(c*vec3(.92,1.,1.08),vec3(.65,.83,.97),smoothstep(38.,128.,d));
 else if(look>1.5){
   c=c*vec3(.23,.38,.64)+vec3(.029,.045,.145);
   c+=vec3(.4,.67,.79)*glint*smoothstep(1.06,2.67,r);
   c=mix(c,vec3(.36,.33,.62),smoothstep(36.,145.,d));
 }else c=mix(c,vec3(.977,.803,.682),smoothstep(38.,128.,d));
 if(drama>.5&&look<1.5){
   c=c*vec3(.39,.46,.72)+vec3(.05,.014,.075);
   c+=glint*(.25+.66*smoothstep(.68,1.87,r))*vec3(1.,.53,.14);
  }
 gl_FragColor=vec4(c,1.);}`})
 put(scene,new T.PlaneGeometry(430,430),ocean,0,0,0).rotation.x=-Math.PI/2
 seed=62082
 const grove=[],flora=flora7(scene,look)
 function tree(x,z,w,pine){
  flora.tree(x,z,w,pine?'fir':'green',rnd()*6)
  // Preserve the original placement sequence independently of botanical complexity.
  if(!pine)for(let j=0;j<6;j++)rnd()
  grove.push([x,z,w])
 }
 for(let j=0;j<560;j++){
  const x=rnd()*99-49.5,z=rnd()*116-58,h=earth(x,z)
  if(h<1.85||Math.abs(x)<8||Math.hypot(x-14.8,z+32)<6||pathDist(x,z)<3.3||Math.abs(x+29)<4||Math.abs(x+15)<6&&z>0||Math.abs(x-18)<6&&z>0||Math.hypot(x,z+42)<12||grove.some(q=>Math.hypot(q[0]-x,q[1]-z)<5.1))continue
  tree(x,z,.7+rnd()*.68,z<0||x<-22)
 }
 for(const p of [[9,34,.87,1],[-8,46,.92,1],[-8,-40,.83,1],[7,-46,1,1]])tree(...p)
 // Painted clumps of grass, seed heads and clusters of coastal wildflowers.
 const meadow=meadow7(scene,pathDist,grove,look,prints)
 for(let i=0;i<13100;i++){
  const x=rnd()*94-47,z=rnd()*112-56,y=earth(x,z)
  if(y<1.61||pathDist(x,z)<1.6||Math.hypot(x,z+42)<5||Math.abs(earth(x+.3,z)-y)>.18||Math.abs(earth(x,z+.3)-y)>.18)continue
  const flowering=i%22===0,col=flowering?[0xffd763,0xfff5cf,0xef8656,0xc3a3ff][i%4+(i%7===0?1:0)]:0x679331
  for(let n=0;n<4;n++){
   const u=x+rnd()*.65,v=z+rnd()*.64,H=earth(u,v),r=.13+rnd()*.19
   if(Math.abs(earth(u,v+.22)-H)>.15)continue
   rnd() // retain the AR07b seed sequence
   if(flowering)flora.flower(u,H,v,r+.22,col,false)
  }
 }
 for(let i=0;i<620;i++){
  const x=104*rnd()-52,z=114*rnd()-57,y=earth(x,z)
  if(y<-.55||pathDist(x,z)<2.2||Math.abs(x)<7||Math.hypot(x+15,z-14)<5)continue
  const r=.14+rnd()*(Math.abs(x)>33?1.62:.56)
  nug(staticGroup,i%2?0x817c6b:0xb19c78,x,y-.12,z,r,r*.88,r*1.24)
 }
 const pennants=[]
 function pennant(x,y,z,k=1,color=red){
  cyl(staticGroup,wood,x,y+1.42*k,z,.04*k,.07*k,3.1*k)
  nug(staticGroup,honey,x,y+3*k,z,.12*k)
  const g=root(scene,x,y+2.82*k,z);g.scale.setScalar(k)
  face(g,color===red?'#e84f32':'#ffe595',[[0,0,0],[0,-.8,0],[1.91,-.14,0]])
  face(g,'#ffdf72',[[.17,-.11,.012],[.17,-.62,.012],[.34,-.38,.012]])
  pennants.push(g)
 }
 // A broken signal tower with continuous stone courses and gold climbing staples.
 const tower=root(staticGroup,-15,0,14)
 cyl(tower,0x827563,0,16.36,0,3.38,3.48,16,26)
 for(let i=0;i<23;i++){
  const y=9.29+i*.655
  for(let j=0;j<20;j++){
   const a=(j+.5*(i%2))*TAU/20
   box(tower,[0xceb789,0xdbc59f,0xb6a484,0xcaba94][Math.floor(rnd()*4)],3.36*Math.sin(a),y,3.36*Math.cos(a),1.052,.635,.23).rotation.y=a
  }
  if(i%4===1)cyl(tower,i%8===1?0x958268:0xb49b70,0,y,0,3.54,3.54,.13,24)
  for(let j=0;j<5;j++){
   const a=.59+j*TAU/5
   box(tower,0xa26034,3.48*Math.sin(a),y+.08,3.48*Math.cos(a),.78,.072,.16).rotation.y=a
  }
 }
 cyl(tower,0xf1cd8a,0,24.32,0,3.6,3.56,.26,30)
 for(let n=0;n<14;n++){
  if(n<2||n>11||n===7||n===6)continue
  const a=n*TAU/14,h=.32+.25*(n%3)
  box(tower,chalk,3.14*Math.sin(a),24.45+h/2,3.14*Math.cos(a),.72,h,.56).rotation.y=a
 }
 pennant(-17.45,24.44,13,1.24)
 // A keeper's ring of patinated bronze and the old blue enamel pennons.
 for(const y of [10.16,15.15,21.7,24.02]){
  cyl(tower,0x236366,0,y,0,3.54,3.54,.35,32)
  for(const k of [-1,1])cyl(tower,honey,0,y+k*.209,0,3.577,3.577,.085,32)
  for(let j=0;j<30;j++){
   const a=(j+.5)*TAU/30,g=root(tower,3.54*Math.sin(a),y,3.54*Math.cos(a));g.rotation.y=a
   box(g,honey,0,0,.014,.145,.145,.069).rotation.z=.785
  }
 }
 for(let j=0;j<10;j++){
  const a=.59+(j+.5)*TAU/10
  const g=root(tower,3.51*Math.sin(a),0,3.51*Math.cos(a));g.rotation.y=a
  if(j%2){
   box(g,0x1b4b5a,0,19.69,0,1.26,3.46,.09)
   face(g,'#185466',[[-.63,18,.058],[.63,18,.058],[0,17.28,.058]])
   for(const k of [-1,1])box(g,honey,k*.52,19.69,.061,.051,3.45,.047)
   box(g,honey,0,19.72,.07,.65,.65,.06).rotation.z=.785
   box(g,0x0b5763,0,19.72,.112,.41,.41,.05).rotation.z=.785
   box(g,honey,0,19.72,.14,.113,1.77,.036)
   bar(g,wood,[-.87,21.45,.087],[.87,21.45,.087],.083)
  }else{
   box(g,0x253041,0,13.1,0,.39,1.24,.11)
   box(g,0x624733,0,12.42,.05,.74,.15,.21)
   box(g,0xf9aa52,0,13.12,.067,.11,.79,.064)
  }
 }
 for(let j=0;j<49;j++){
  const a=j*TAU/49,high=j%3?21.52:15.13
  if(Math.cos((a-.59)*5)>.76)continue
  for(let k=0;k<4+rnd()*15;k++){
   const v=a+.034*Math.sin(.6*k+j)
   flora.ivy(-15+3.62*Math.sin(v),high-k*.166,14+3.62*Math.cos(v),v,.39)
  }
 }
 const beam7=root(scene,0,8.72,-42)
 for(let j=0;j<3;j++)cyl(beam7,j%2?navy:chalk,0,.16+j*.26,0,1.9-j*.36,2.1-j*.36,.29,12)
 cyl(beam7,navy,0,1.3,0,.68,.9,1.24)
 cyl(beam7,honey,0,2.12,0,1.34,.62,.66)
 const fire=nug(beam7,'#ffcc66',0,3.32,0,.62,1.44,.62)
 const litLamp=nug(beam7,'#fff9ba',0,4.35,0,.99,2.28,.97)
 const shaft=put(beam7,geometry('ray',()=>new T.CylinderGeometry(1.34,.19,44,12)),new T.MeshBasicMaterial({color:0xffdb74,transparent:true,opacity:.27,depthWrite:false}),0,24,0)
 for(const side of [-1,1]){
  const x=side*4.53
  cyl(staticGroup,chalk,x,12.2,-45,.55,.86,7.8,10)
  for(const y of [9.6,14.8,15.6])cyl(staticGroup,honey,x,y,-45,.84,.84,.28)
  pennant(x,16,-45,1.22)
 }
 for(let i=0;i<17;i++){
  const a=i*Math.PI/16
  box(staticGroup,i%3?chalk:0xe3a651,4.53*Math.cos(a),15.6+4.53*Math.sin(a),-45,1,.96,1.1).rotation.z=a
 }
 nug(staticGroup,honey,0,19.92,-45,.9,1.6,.88)
 for(const [x,z] of [[-3,34],[6,23],[14,16],[-11,21],[-29,17],[-27,-14],[3,-28]])pennant(x,earth(x,z),z,.82)
 // Saltmill and keeper's village
 const millX=14.84,millZ=-32.36,millY=earth(millX,millZ)
 const mill=root(staticGroup,millX,millY,millZ)
 cyl(mill,0xfde0b5,0,4.63,0,1.65,2.38,10.34,16)
 for(const y of [1.34,5.6,9.2])cyl(mill,0x753e34,0,y,0,2.43-y*.069,2.47-y*.069,.24,16)
 cyl(mill,0x317385,0,11.38,0,.14,2.25,3.52,12)
 nug(mill,honey,0,13.2,0,.27,.48,.27)
 for(let j=0;j<10;j++){
  const a=j*TAU/10
  const post=root(mill,0,0,0);post.rotation.y=a
  box(post,navy,0,4.19,2.10,.64,1.49,.108)
  box(post,0xffb853,0,4.25,2.16,.46,1.22,.07)
  box(post,wood,0,4.19,2.22,.055,1.3,.064)
 }
 const rotor=root(scene,millX,millY+8.04,millZ+2.44)
 nug(rotor,wood,0,0,0,.63,.63,.93)
 nug(rotor,honey,0,0,.69,.33)
 for(let j=0;j<4;j++){
  const sail=root(rotor);sail.rotation.z=j*Math.PI/2
  box(sail,wood,0,3.15,0,.18,6.3,.16)
  box(sail,chalk,.61,4.01,-.04,1.08,4.48,.074)
  for(let i=0;i<7;i++)box(sail,i===5?red:wood,.52,1.8+i*.732,.03,1.36,i===5?.42:.069,.094)
 }
 for(let i=0;i<17;i++){
  const x=10+(i%5)*4.86+rnd(),z=-30-6*Math.floor(i/5)+rnd(),y=earth(x,z)
  if(Math.hypot(x-millX,z-millZ)<5.2)continue
  const house=root(staticGroup,x,y,z);house.rotation.y=rnd()-.5
  box(house,chalk,0,1,0,3.54,3.81,3.68)
  box(house,wood,0,.8,1.88,.89,1.86,.095)
  for(const k of [-1,1]){
   box(house,navy,1.07*k,1.89,1.876,.57,.79,.094)
   box(house,i%3?red:roof,k*1.05,3.47,0,2.76,.32,4.44).rotation.z=-k*.63
  }
  box(house,0x6c3933,0,2.82,0,3.81,.17,3.88)
  for(const k of [-1,1]){
   box(house,wood,1.75*k,1.02,1.83,.11,3.63,.14)
   box(house,0xffce7d,1.07*k,1.89,1.933,.44,.59,.046)
   box(house,wood,1.07*k,1.89,1.973,.052,.59,.032)
   box(house,0x904b40,1.07*k,1.46,1.996,.77,.16,.21)
   box(house,wood,2.12*k,2.66,0,.14,.17,4.49)
  }
  box(house,0xca7553,-.84,4.1,-.79,.52,1.56,.53)
  box(house,wood,-.84,4.92,-.79,.66,.16,.67)
  cyl(house,0xca7846,0,3.2,0,1.29,2.34,1.49,4).rotation.y=.78
 }
 // Set the rope to the exact sockets of the posts on the causeway edges.
 for(const k of [-1,1]){
  let lastPost=null
  for(let j=0;j<5;j++){
   const z=-2.55+1.19*j,x=-29+1.6*Math.sin(z*.27)+1.67*k,h=earth(x,z)
   cyl(staticGroup,wood,x,h-.14,z,.097,.126,1.94,8)
   cyl(staticGroup,0xd19650,x,h+.738,z,.116,.116,.069,8)
   const next=[x,h+.636,z]
   if(lastPost){
    const mid=lastPost.map((u,i)=>(u+next[i])*.5-(i===1?.115:0))
    bar(staticGroup,0xd4a25b,lastPost,mid,.033);bar(staticGroup,0xd4a25b,mid,next,.033)
   }
   lastPost=next
  }
 }
 // Wind-bent fruit trees, each with branching sprays above darker foliage.
 function blossom(x,z,w){
  flora.tree(x,z,w,'pink',rnd()*6.28)
  for(let i=0;i<206;i++)rnd()
 }
 for(const p of [[6.65,36.4,1.2],[-7.9,34.4,1.04],[-17,19,.75],[-29,18,1.11],[8.2,-23,.73],[-9.2,-26,1.21],[-6.4,-42,1.43],[7.3,-39,1.44],[23,-28,1.03],[-23,-18,1.17],[27,21,1.3]])blossom(...p)
 // Warm clusters of sea thrift and daisies delineate the paths.
 for(let j=0;j<610;j++){
  const z=54-rnd()*105,x=Math.sin(z*(z>8?.216:.24))*(z>8?1.8:3)+(j%2?1:-1)*(1.46+rnd()**2*4.55)
  const y=earth(x,z)
  if(y<1.2||pathDist(x,z)<1.32||Math.abs(earth(x,z+.37)-y)>.234||Math.hypot(x,z+42)<5)continue
  const h=.124+rnd()*.247
  const col=[0xffbd27,0xfff8da,0xff7763,0xfff8da,0xcf94f8][j%5]
  for(let k=0;k<3;k++){
   const a=2.4*k+j,x1=x+Math.sin(a)*.145,z1=z+Math.cos(a)*.145
   const b=earth(x1,z1),t=b+h*(.66+.4*rnd())
   flora.flower(x1,b,z1,t-b+.155,col,true)
  }
 }
 for(let j=2;j<12;j++){
  const z=-3.15+j*.488,x=-29+1.6*Math.sin(z*.27)
  for(let k=-2;k<=2;k++){
   const x1=x+k*.631+.14*(j%2)
   const y=earth(x1,z)
   if(Math.abs(earth(x1,z+.3)-earth(x1,z-.3))>.32)continue
   const slab=box(staticGroup,[0xb59575,0xc6aa8a,0xcaa072][(j+k+3)%3],x1,y-.071,z,.61,.198,.47)
   slab.rotation.z=Math.atan((earth(x1+.24,z)-earth(x1-.24,z))/.48)
   slab.rotation.x=-Math.atan((earth(x1,z+.2)-earth(x1,z-.2))/.4)
  }
 }
 // Old slate on the paths. Each stone follows the tangent of the hillside.
 for(let j=0;j<980;j++){
  const z=54-rnd()*109,x=Math.sin(z*(z>8?.216:.24))*(z>8?1.8:3)+(rnd()-.5)*2.84
  const h=earth(x,z),r=(j%8?.042:.14)*(1+rnd())
  if(h<.36||Math.hypot(x,z+42)<4.3)continue
  const stone=nug(staticGroup,[0xdaa06b,0xe4ba88,0xb98256,0xffdaa2][j%4],x,h+.015,z,r*1.5,.025,r)
  stone.rotation.x=-Math.atan((earth(x,z+.1)-earth(x,z-.1))*5)
  stone.rotation.z=Math.atan((earth(x+.1,z)-earth(x-.1,z))*5)
 }
 // Two silhouettes on the ridge road and layered seams on the rock face.
 for(let j=0;j<46;j++){
  const a=j*TAU/46
  for(let l=0;l<3;l++){
   const r=9.33+l*.97,x=-27+r*Math.cos(a),z=-15+r*Math.sin(a)
   if(earth(x,z)<1.8||Math.abs(x+29)<1.54||z< -16)continue
   const h=earth(x,z),w=.66+rnd()*.39
   const rock=nug(staticGroup,[0x644e5c,0x907161,0xa88468][l],x,h-.75,z,w*1.24,1.43,w)
   rock.rotation.y=-a
   if(l===0)nug(staticGroup,0x749349,x,h+.43,z,w,.36,w)
  }
 }
 // Trailing ivy and shallow ledges mark the climb beyond the paving.
 for(let j=0;j<18;j++){
  const x=-34+j*.52
  if(Math.abs(x+30.45)<1.14)continue
  const z0=-15+Math.sqrt(81-(x+27)**2)
  for(let k=0;k<18+11*Math.sin(j*3.7);k++){
   const z=z0+.105*k,px=x+.093*Math.cos(j+k*.77),h=earth(px,z)
   flora.ivy(px,h+.178,z,.43*j,.43)
  }
 }
 flora.finish()
 batch(staticGroup)
 const hull=root(scene)
 for(let i=0;i<12;i++){
  const t=i/11,w=.24+.77*Math.sin(t*Math.PI)**.59,z=1.91-t*4.11
  box(hull,wood,0,.16,z,2*w,.35,.43)
  box(hull,0xcf8449,0,.386,z,1.92*w,.11,.38)
  for(let k of [-1,1])box(hull,navy,k*w,.42,z,.13,.36,.4)
 }
 bar(hull,wood,[0,.38,-1.03],[0,4.87,-1.03],.072)
 const canvasSail=root(hull,0,.05,-1.03)
 for(let k=0;k<6;k++){
  const y=1.12+k*.58,r=(4.6-y)*.35,r2=r-.203
  const v=[[-r,y,0],[r,y,0],[r2,y+.58,-.04],[-r2,y+.58,-.04]]
  face(canvasSail,k===1||k===4?'#dc5936':'#ffeda5',[v[0],v[1],v[2],v[0],v[2],v[3]])
 }
 bar(canvasSail,wood,[-1.43,1.12,0],[1.43,1.12,0],.054)
 face(hull,'#ffa847',[[0,4.81,-1.03],[0,4.39,-1.03],[1.1,4.66,-1.03]])
 const body=root(scene),pivot=root(body,0,.98,0),base=root(pivot,0,-.98,0)
 const actor=figurePlayer(base,'road')
 const kit=dress8(actor)
 const wing=root(body,0,2.09,0)
 for(const side of [-1,1]){
  const vs=[[0,.38,-1.39],[1.18,.43,-1.13],[2.35,.28,-.65],[3.47,.015,.61],[2.21,.14,.4],[1.57,.19,1.02],[.62,.25,.74],[0,.32,1.46]]
  const ribs=vs.map(([x,y,z])=>[x*side,y,z])
  for(let j=0;j<7;j++){
   const col=['#ffcd67','#fcf0b0','#c63826','#2b525c','#ef7040','#ffe1a3','#a32a21'][j]
   face(wing,col,[[0,0,0],ribs[j],ribs[j+1]])
   bar(wing,wood,ribs[j],ribs[j+1],.04)
   bar(wing,honey,[0,0,0],ribs[j],.028)
  }
  bar(wing,wood,[side*.67,-.38,-.08],[side*2.35,.28,-.65],.032)
  bar(wing,wood,[side*.67,-.38,-.08],[0,.29,1.39],.03)
 }
 bar(wing,honey,[-.79,-.38,-.08],[.79,-.38,-.08],.046)
 const shadow=shade(scene,0,0,0,.48,.38)
 const wakes=Array.from({length:6},()=>put(scene,geometry('foam',()=>new T.RingGeometry(.87,1,36,1,.15,2.84)),new T.MeshBasicMaterial({color:0xecffff,side:T.DoubleSide,transparent:true,depthWrite:false}),0,0,0))
 // Loose petals shed by the fruit trees follow the same air as the wing.
 const petals=new T.InstancedMesh(new T.OctahedronGeometry(1),new T.MeshBasicMaterial({color:0xffead6,side:T.DoubleSide}),252)
 const dummy=new T.Object3D(),blooms=[[6,36],[-7.7,34],[-17,19],[-29,18],[8,-23],[-9,-26],[-6,-42],[7,-39],[23,-28],[-23,-18],[27,21]]
 const fallen=Array.from({length:petals.count},(_,i)=>{
  const [x,z]=blooms[i%blooms.length]
  petals.setColorAt(i,colour([0xffb7c1,0xffede0,0xff84a5,0xfffbca][i%4]))
  return [x+5*rnd()-2.5,z+5*rnd()-2.5,earth(x,z)+3.4+rnd()*2,rnd(),.022+rnd()*.042]
 })
 petals.frustumCulled=false;scene.add(petals)
 function drift(t){
  const breeze=blooms.map(([x,z])=>air7(x,z,t))
  for(let i=0;i<fallen.length;i++){
   const [x,z,y,offset,w]=fallen[i],[u,,v]=breeze[i%blooms.length]
   const f=(offset+t*.136)%1,a=t*2.1+129.47*i
   dummy.position.set(x+.62*f*u+Math.cos(a)*.48,y-5.92*f+Math.sin(a)*.32,z+.54*f*v+.54*Math.sin(a*.63))
   dummy.rotation.set(a,a*1.21,a*1.5)
   dummy.scale.set(w*.72,w*.22,w*1.56).multiplyScalar(Math.min(1,9*f,6*(1-f)))
   dummy.updateMatrix();petals.setMatrixAt(i,dummy.matrix)
  }
  petals.instanceMatrix.needsUpdate=true
 }
 // A hand-painted sail rose and a scalloped wash of gold at the wing tips.
 for(const k of [-1,1]){
  face(canvasSail,'#194960',[[0,2.33,.015],[k*.53,2.72,.015],[k*.085,2.62,.015]])
  face(canvasSail,'#ce5433',[[0,3.38,.016],[k*.13,2.86,.016],[0,2.37,.016]])
  face(canvasSail,'#d79a3d',[[0,3.10,.017],[k*.061,2.83,.017],[0,2.58,.017]])
  bar(hull,honey,[k*.21,.52,1.94],[k*.84,.55,1.21],.034)
  for(let i=1;i<9;i++){
   const rail=t=>[k*(.24+.77*Math.sin(t*Math.PI)**.59),.62,1.91-t*4.11]
   bar(hull,0xffcc73,rail(i/11),rail((i+1)/11),.047)
  }
  for(let j=0;j<4;j++){
   const x=.37+j*.39
   face(wing,'#fff6c6',[[k*x,.132+x*.071,.74-.31*j*.12],[k*(x+.16),.166+x*.063,.68],[k*x,.154+x*.063,.52]])
  }
 }
 const haloTex=document.createElement('canvas');haloTex.width=haloTex.height=96
 const halo2d=haloTex.getContext('2d'),glow=halo2d.createRadialGradient(48,48,0,48,48,48)
 glow.addColorStop(0,'#ffffff');glow.addColorStop(.18,'#ffce74a8');glow.addColorStop(.54,'#ff995030');glow.addColorStop(1,'#ff8e5600')
 halo2d.fillStyle=glow;halo2d.fillRect(0,0,96,96)
 const flare=new T.Sprite(new T.SpriteMaterial({map:new T.CanvasTexture(haloTex),blending:T.AdditiveBlending,depthWrite:false,transparent:true}))
 beam7.add(flare);flare.position.y=4.66
 const birds=Array.from({length:16},(_,i)=>{
  const g=root(scene)
  const wings=[-1,1].map(k=>{
   const w=root(g)
   face(w,'#fff7d4',[[0,0,-.15],[k*.65,.07,.14],[0,0,.18]])
   face(w,'#233c57',[[k*.65,.07,.14],[k*1.06,-.05,.08],[k*.47,.06,.01]])
   return w
  })
  return {g,wings}
 })
 function pose(s,clock){
  const fly=s.mode==='glide',wall=s.mode==='climb',swim=s.mode==='swim',sail=s.mode==='sail',air=s.mode==='air'
  const run=s.mode==='foot'&&Math.hypot(s.vx,s.vz)>.26
  const rhythm=wall?s.step*4.49:clock*5.7
  const angle=swim?-1.26:fly?-.18:wall?-.071:run?-.05:0
  body.position.set(s.x,s.y+(swim?.065+Math.sin(clock*6)*.055:sail?.052*Math.sin(clock*2.42):0),s.z)
  if(wall){body.position.x-=Math.sin(s.a)*.31;body.position.z+=Math.cos(s.a)*.31}
  body.rotation.y=-s.a;pivot.rotation.x=angle
  wing.visible=fly;wing.rotation.z=-.045*Math.sin(clock*2.4)
  const f=Math.floor(s.step*motion.frames.length/2.5)
  actor.play(run?'forward':'idle',run?s.step/2.5:clock/3.1,true,f,0)
  const joint=actor.at
  function direct(name,origin,dir){
   const a=joint(name);a.p.copy(origin)
   const b=V(...dir).normalize();a.q.setFromUnitVectors(a.axis.clone().normalize(),b)
   return origin.clone().addScaledVector(b,a.axis.length())
  }
  function twist(name,q,p){const j=joint(name);if(j){j.q.copy(q);if(p)j.p.copy(p)}}
  for(const [side,k] of [['L',-1],['R',1]]){
   const phase=rhythm+(k===1?Math.PI:0),a=Math.sin(phase),b=Math.cos(phase)
   if(wall||swim||fly||air||sail){
    const u=joint('upperArm'+side),l=joint('foreArm'+side),hand=joint('hand'+side)
    const elbow=direct('upperArm'+side,u.p.clone(),fly?[k*.77,.05,.61]:wall?[k*.41,.52,.11+.93*a]:swim?[k*.52,.9*b,.93*a]:sail?[k*.3,.64,-.72]:[k,.1,-.22])
    const end=direct('foreArm'+side,elbow,fly?[k*.49,.22,.68]:wall?[-k*.2,.56,.71+.16*a]:swim?[k*.36,b+.21,a]:sail?[-k*.26,1,.52]:[k,.51,.08])
    const old=hand.p.clone(),rot=l.q.clone().multiply(hand.q.clone().invert())
    for(const j of ['hand',...['thumb','index','middle','ring','little'].flatMap(n=>[1,2,3].map(i=>n+i))]){
     const bone=joint(j+side);bone.p.sub(old).applyQuaternion(rot).add(end);bone.q.premultiply(rot)
    }
    twist('elbowFold'+side,l.q,elbow);twist('shoulderFold'+side,u.q,u.p)
    if(!sail){
     const upper=joint('thigh'+side),lower=joint('shank'+side),foot=joint('foot'+side),toe=joint('toes'+side)
     const knee=direct('thigh'+side,upper.p.clone(),wall?[k*.21,.58+.32*a,-.69+.35*a]:swim?[k*.07,.36*a,-1]:[k*.17,-.1+.26*k,-.9])
     const ankle=direct('shank'+side,knee,wall?[0,-.12-.22*a,-1]:[0,swim?-.38+.3*b:-.54,-.85])
     toe.p.add(ankle.clone().sub(foot.p));foot.p.copy(ankle)
     twist('kneeFold'+side,lower.q,knee);twist('hipFold'+side,upper.q,upper.p)
    }
   }
  }
  if(swim)joint('head').q.premultiply(new T.Quaternion().setFromAxisAngle(V(1,0,0),.79))
  if(!run){
   for(const {id} of castCache.get('road').bones){
    const a=joint(id)
    if(id.startsWith('cloak_')){
     const weight=cap((1.38-a.head.z)*2.12)
     a.p.x+=weight*(.035+.028*Math.sin(clock*3+a.head.z*5))
     a.p.y-=weight*((fly?.22:swim?.07:.037)+.026*Math.cos(clock*3.11))
    }
    const off=a.head.clone().applyQuaternion(a.q).negate().add(a.p)
    a.bone.matrix.compose(off,a.q,V(1,1,1));a.bone.matrixWorldNeedsUpdate=true
   }
  }
  const cut=story9.shot
  const gesture=cut?(cut.id==='signal'&&cut.n===1?cut.local+.11:cut.id==='answer'?Math.min(4,cut.t+.1):0):suit8.rest/60
  kit.act(suit8.value,clock,s,cut?.id||null,gesture,cut?null:suit8)
  shadow.position.set(s.x,Math.max(.033,floor7(s.x,s.z)+.062),s.z);shadow.visible=!(swim||sail||wall)
 }
 // Repaint the shared geometry only when the player changes register.
 let painted=-1
 const lamps=[]
 staticGroup.traverse(o=>{
  if(!o.isMesh||![0xffce7d,0xffb853,0xf9aa52].includes(o.material.color.getHex()))return
  const p=V();o.getWorldPosition(p)
  const obj=new T.Sprite(flare.material.clone());obj.position.copy(p);obj.scale.set(1.82,1.82,1)
  scene.add(obj);lamps.push(obj)
 })
 const sparks=[]
 for(let i=0;i<180;i++){
  const x=48*rnd()-24,z=93*rnd()-48,y=earth(x,z)
  if(y>1.2)sparks.push([x,y,z])
 }
 const sparkGeo=new T.BufferGeometry()
 sparkGeo.setAttribute('position',new T.Float32BufferAttribute(sparks.flat(),3))
 const flies=new T.Points(sparkGeo,new T.PointsMaterial({color:0x8efff5,transparent:true,opacity:1,blending:T.AdditiveBlending,map:flare.material.map,size:1.24,depthWrite:false}))
 scene.add(flies)
 function shine(t,eye){
  if(!flies.visible)return
  const pos=sparkGeo.attributes.position
  sparks.forEach(([x,y,z],i)=>pos.setXYZ(i,x+.52*Math.sin(t*.79+i*4),y+1.15+.76*Math.sin(i*37+t*1.43),z+.39*Math.cos(t+i)))
  pos.needsUpdate=true
 }
 function recolour(m){
  painted=m
  const dusk=lighting9.enabled.value&&m!==2
  hemi.color.setHex([0xc6ebff,0xfff3eb,0x719eff][m])
  hemi.groundColor.setHex([0x7c99ce,0x8899c7,0x685196][m])
  hemi.intensity=[1.63,1.62,.93][m]
  sun.color.setHex([0xfff4c3,0xffd08a,0x8fb6ff][m])
  sun.intensity=[2.31,2.4,1.24][m]
  scene.fog.color.setHex([0xbadef4,0xffe1b7,0x6561ac][m])
  scene.fog.density=m===2?.0102:.0081
  if(dusk){
   hemi.color.setHex(0x919fff);hemi.groundColor.setHex(0x895687);hemi.intensity=.97
   sun.color.setHex(0xffad61);sun.intensity=3.14
   scene.fog.color.setHex(0xc47b89);scene.fog.density=.0103
  }
  sun.position.set(dusk?34:43,dusk?28:55,dusk?-85:-66);sun.shadow.needsUpdate=true
  for(let i=0;i<layers.length;i++){
   const [attr,original]=layers[i]
   const a=attr.array
   if(dusk){
    const low=colour([0xb4768a,0x665586,0x313768,0x70496f][Math.min(i,3)])
    const high=colour([0xffb688,0xd98781,0x9d6281,0xffbe84][Math.min(i,3)])
    for(let q=0;q<a.length;q+=3){
     const f=i<3?cap((original[q]*.56+original[q+1]*.44-.06)*1.23):((q/3)%4)/3
     for(let n=0;n<3;n++)a[q+n]=mix(low['rgb'[n]],high['rgb'[n]],f)
    }
   }
   else if(m===1)a.set(original)
   else{
    const from=colour((m===0?[0x70a4d2,0x68a8a6,0x437d93,0x84a8d8]:[0x463f88,0x383b79,0x253361,0x393673])[Math.min(i,3)])
    const to=colour((m===0?[0xc4def2,0xa0c8e8,0x91cee0,0xffffff]:[0xb495cc,0x9f7ebd,0x6a6da4,0x967ab9])[Math.min(i,3)])
    for(let q=0;q<a.length;q+=3){
     const v=cap((original[q]*.64+original[q+1]*.36-.065)*1.25)
     const f=i<3?v:((q/3)%4)/3
     a[q]=mix(from.r,to.r,f);a[q+1]=mix(from.g,to.g,f);a[q+2]=mix(from.b,to.b,f)
    }
   }
   attr.needsUpdate=true
  }
  const ramps=[[0x3e8446,0x70b038,0xa4d246],[0xa16037,0xd9993d,0xf1c856],[0x184067,0x207e8a,0x4d94b2]]
  const stops=ramps[m].map(colour)
  for(const [attr,original] of land){
   const a=attr.array;a.set(original)
   for(let q=0;q<a.length;q+=3){
    if(original[q+1]>original[q]&&original[q+1]>original[q+2]){
     const col=stops[original[q+1]<.341?0:original[q+1]<.485?1:2]
     a[q]=col.r;a[q+1]=col.g;a[q+2]=col.b
    }
   }
   attr.needsUpdate=true
  }
  flies.visible=m===2
  lamps.forEach(o=>o.visible=dusk||m===2)
  petals.material.color.setHex([0xffeed4,0xffc987,0x9affff][m])
 }
 let lastLight=-1
 // SIGNAL LENSES
 function render7(s,clock,yaw,pitch,intro=false,close=0){
  const can=renderer.domElement
  const w=can.clientWidth,h=can.clientHeight,k=Math.min(1.42,devicePixelRatio||1)
  if(can.width!==Math.round(w*k)||can.height!==Math.round(h*k))renderer.setSize(Math.round(w*k),Math.round(h*k),false)
  const shot=story9.shot
  camera.fov=53;camera.aspect=w/h;camera.updateProjectionMatrix()
  const swim=s.mode==='swim',sail=s.mode==='sail',fly=s.mode==='glide',wall=s.mode==='climb'
  const scale=cap(1.08/camera.aspect,1,1.68)
  const portrait=intro&&camera.aspect<.86
  const q=intro?(portrait?0:-.19):yaw,dist=(intro?5.05:sail?9.6:fly?10.1:wall?5.2:5.85-close*1.73)*scale
  const focus=V(s.x,Math.max(swim?.43:.6,s.y+(sail?1.68:fly?1.16:1.26-.134*close)),s.z)
  let tilt=intro?(portrait?.14:.093):cap(pitch+(wall?-.25:fly?.06:swim?-.13:sail?-.093:-.087),-.13,.93)
  // Rise above an uphill camera obstruction before shortening the boom.
  if(!intro){
   for(let u=.6;u<dist;u+=.28){
    const h=floor7(focus.x-u*Math.sin(q),focus.z+u*Math.cos(q))
    tilt=Math.max(tilt,Math.min(1.18,Math.atan2(h+.35-focus.y,u)))
   }
  }
  const boom=V(-Math.sin(q)*Math.cos(tilt),Math.sin(tilt),Math.cos(q)*Math.cos(tilt))
  let len=dist
  for(let u=.3;u<dist;u+=.23){
   const v=focus.clone().addScaledVector(boom,u)
   if(floor7(v.x,v.z)>v.y-.26){len=Math.max(.59,u-.32);break}
  }
  const pos=focus.clone().addScaledVector(boom,len)
  pos.y=Math.max(.66,pos.y)
  if(intro&&!portrait)pos.x-=2.32
  camera.position.copy(pos)
  const target=focus.clone().addScaledVector(boom,-2.1)
  target.y+=wall?1.04:swim?.22:.17
  if(intro&&!portrait){target.x-=2.5;target.y+=.16}
  if(shot){compose9(shot,s,pos,target);camera.position.copy(pos);camera.updateProjectionMatrix()}
  camera.lookAt(target);camera.updateMatrixWorld()
  sky.position.copy(pos);clouds.position.copy(pos);clouds.rotation.y=.0014*clock
  if(painted!==look.value||lastLight!==lighting9.enabled.value){lastLight=lighting9.enabled.value;recolour(look.value)}
  ocean.uniforms.t.value=clock;meadow.update(s,clock,pos);shine(clock,pos)
  if(shot){
   const angle=shot.id==='answer'?Math.atan2(-s.x,s.z+42):0
   pose({...s,vx:0,vz:0,clock:40,a:angle},clock)
  }else pose(s,clock)
  flora.clock.value=clock
  drift(clock)
  const lightSize=(s.lit?19:5.6)*(1+.075*Math.sin(clock*4.8))
  flare.scale.set(lightSize,lightSize,1);flare.material.opacity=s.lit?.85:.51
  rotor.rotation.z=clock*.38
  const boat=s.boat,wind=air7(boat.x,boat.z,s.t/60)
  hull.position.set(boat.x,.044*Math.sin(clock*2.42),boat.z)
  hull.rotation.set(.03*Math.sin(clock*1.96),-boat.a,.033*Math.sin(clock*2.3),'YXZ')
  canvasSail.rotation.y=.12+.42*Math.cos(boat.a-Math.atan2(wind[0],-wind[2]))
  litLamp.visible=s.lit;litLamp.scale.y=2.24+.22*Math.sin(clock*4)
  fire.rotation.y=clock*1.42;shaft.material.opacity=(s.lit?.52:.22)+.05*Math.sin(clock*3.3)
  message9(shot,s,clock)
  for(const a of pennants){
   const [u,,v]=air7(a.position.x,a.position.z,s.t/60)
   a.rotation.set(0,Math.atan2(-v,u),Math.sin(clock*3.21+a.position.x)*.109,'YXZ')
  }
  wakes.forEach((o,i)=>{
   o.visible=swim||sail
   if(!o.visible)return
   const u=(clock*1.03+i/6)%1
   o.rotation.set(-Math.PI/2,-s.a,0,'YXZ')
   o.position.set(s.x-s.vx*u*.53,.035,s.z-s.vz*u*.53)
   o.material.opacity=(1-u)*.77;o.scale.setScalar((sail?1.17:.42)+u*1.65)
  })
  birds.forEach(({g,wings},i)=>{
   const a=clock*.29+i*.66,r=12+i*1.87
   g.position.set(Math.sin(a)*r,13+i*.82+Math.sin(clock*.78+i),Math.cos(a)*r-11)
   g.rotation.y=a-1.571
   wings[0].rotation.z=.3*Math.sin(clock*4+i);wings[1].rotation.z=-wings[0].rotation.z
  })
  lighting9.pass9(renderer,scene,camera,look.value===2?[.92,1.02,1.11]:shot?[1.037,.965,.96]:[1.1,.983,.93],shot?.28:.47,shot?.34:.27)
 }
 // Release the coast before allocating the campaign. Cached rig geometry
 // belongs to the shared cast and can be reused by the dungeon.
 render7.release=()=>{
  const keep=new Set([...castCache.values()].map(r=>r.geo)),trash=new Set()
  scene.traverse(o=>{
   if(o.geometry&&!keep.has(o.geometry))trash.add(o.geometry)
   if(o.isInstancedMesh)trash.add(o)
   if(o.skeleton)trash.add(o.skeleton)
   if(o.material){
    for(const m of [].concat(o.material)){
     trash.add(m)
     if(m.map)trash.add(m.map)
     for(const u of Object.values(m.uniforms||{}))if(u?.value?.isTexture)trash.add(u.value)
    }
   }
  })
  for(const resource of trash)resource.dispose()
  sun.shadow.dispose();renderer.renderLists.dispose()
 }
 return render7
}
