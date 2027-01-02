function landscape7(renderer){
 const scene=new T.Scene(),camera=new T.PerspectiveCamera(53,1,.067,440)
 scene.background=new T.Color(0xb8e8f5)
 scene.fog=new T.FogExp2(0xafe0f2,.0089)
 const sky=new T.Mesh(new T.SphereGeometry(325,33,18),new T.ShaderMaterial({side:T.BackSide,depthWrite:false,
 vertexShader:'varying vec3 dir; void main(){dir=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
 fragmentShader:`varying vec3 dir;void main(){
 vec3 v=normalize(dir);float h=clamp(v.y*1.45,0.,1.);
 vec3 c=mix(vec3(.84,.959,.977),vec3(.09,.44,.82),sqrt(h));
 float l=max(0.,dot(v,normalize(vec3(.48,.32,-1.))));
 c+=vec3(.32,.23,.085)*pow(l,14.)+vec3(.58,.54,.43)*pow(l,350.)+vec3(1.)*smoothstep(.9994,.9997,l);
 gl_FragColor=vec4(c,1.);}`}))
 scene.add(sky)
 const V=(x,y,z)=>new T.Vector3(x,y,z)
 scene.add(new T.HemisphereLight(0xfffdf0,0xa8c4ea,1.59))
 const sun=new T.DirectionalLight(0xfff0bd,2.06);sun.position.set(28,36,-17);scene.add(sun)
 const TAU=Math.PI*2
 let seed=472
 const rnd=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
 const solid=new Map(),forms=new Map()
 function paint(c){
  if(c.isMaterial)return c
  if(!solid.has(c))solid.set(c,typeof c==='number'?new T.MeshLambertMaterial({color:c,flatShading:true}):new T.MeshBasicMaterial({color:c,side:T.DoubleSide}))
  return solid.get(c)
 }
 const geometry=(key,f)=>{if(!forms.has(key))forms.set(key,f());return forms.get(key)}
 const root=(parent,x=0,y=0,z=0)=>{const g=new T.Group();parent.add(g);g.position.set(x,y,z);return g}
 function put(p,g,c,x,y,z,w=1,h=1,d=1){const o=new T.Mesh(g,paint(c));o.position.set(x,y,z);o.scale.set(w,h,d);p.add(o);return o}
 const box=(p,c,x,y,z,w,h,d)=>put(p,geometry('b',()=>new T.BoxGeometry()),c,x,y,z,w,h,d)
 const nug=(p,c,x,y,z,w,h=w,d=w,level=0)=>put(p,geometry('g'+level,()=>new T.IcosahedronGeometry(1,level)),c,x,y,z,w,h,d)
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
   const k=o.geometry.uuid+'_'+o.material.uuid+(farAway?'':'/'+Math.floor(t[12]/34)+'/'+Math.floor(t[14]/34))
   if(!groups.has(k))groups.set(k,[])
   groups.get(k).push(o)
  })
  for(const arr of groups.values()){
   const m=new T.InstancedMesh(arr[0].geometry,arr[0].material,arr.length)
   arr.forEach((o,i)=>m.setMatrixAt(i,o.matrixWorld));scene.add(m)
  }
 }
 for(let j=0;j<97;j++){
  const a=j*2.4,d=102+73*rnd(),x=d*Math.sin(a),z=d*Math.cos(a),h=16+47*rnd(),rad=11+17*rnd()
  cyl(far,j%2?0x326583:0x598aaa,x,h*.46-5,z,rad*(.049+.117*(j%4)),rad,h,7)
  nug(far,0x477791,x,h*.94-6,z,rad*.425,h*(.08+.035*(j%5)),rad*.43)
  if(h>47)nug(far,0xe8f2ee,x,h-3,z,rad*.42,h*.13,rad*.37)
 }
 for(let j=0;j<46;j++){
  const a=j*2.4,d=134+rnd()*56,x=d*Math.sin(a),z=d*Math.cos(a),h=33+rnd()*45
  for(let k=0;k<8;k++)nug(far,k%3?'#fffdf3':'#f2fafc',x+k*3,h+Math.sin(k*.5)*4,z,7+rnd()*5,2+rnd()*7,6,1)
 }
 batch(far,true)
 // Coordinates of the local paths match the contours underfoot.
 const pathDist=(x,z)=>Math.min(Math.abs(x-(z>8?Math.sin(z*.216)*1.8:Math.sin(z*.24)*3)),z>11?Math.abs(x-(39-z)*.673):99,z>14?Math.abs(x+(39-z)*.588):99)
 function tint(x,z,h){
  const rock=Math.hypot(earth(x+.3,z)-earth(x-.3,z),earth(x,z+.3)-earth(x,z-.3))/.6
  const n=Math.sin(x*1.47+z*.4)+Math.sin(z*1.3)+.64*Math.sin(x*.28-z*.31)
  let c=h<-.5?0x40bdba:h<1.24+.12*n?0xf8d397:rock>.98?0x81786a:rock>.78?0xa59a74:pathDist(x,z)<1.24+n*.16?0xe7be7b:
   h<2?0xa0ba58:n>.87?0x93bf4b:n<-.77?0x69a746:0x7db748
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
  scene.add(new T.Mesh(g,new T.MeshLambertMaterial({vertexColors:true,flatShading:true})))
 }
 const ocean=new T.ShaderMaterial({uniforms:{t:{value:0}},vertexShader:'varying vec3 wp;void main(){wp=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(wp,1.);}',
 fragmentShader:`varying vec3 wp; uniform float t;void main(){
 vec2 p=wp.xz;float d=distance(wp,cameraPosition);
 float r=sin(p.y*3.+t*1.36+cos(p.x*.69+t)*1.6)+sin(p.y*10.+cos(p.x*2.2+t)*2.-t*1.18)+sin(p.y*16.2+p.x+sin(p.x*1.7-t)*1.5);
 float s=sin(p.x*.19+sin(p.y*.48+t*.8))*.5+.5;
 vec3 c=mix(vec3(.031,.37,.65),vec3(.03,.85,.78),.28+s*.5+r*.053);
 c+=smoothstep(2.17,2.83,r)*vec3(.91,.94,.88);
 c=mix(c,vec3(.72,.885,.96),smoothstep(21.,146.,d));gl_FragColor=vec4(c,1.);}`})
 put(scene,new T.PlaneGeometry(430,430),ocean,0,0,0).rotation.x=-Math.PI/2
 const grove=[]
 function tree(x,z,w,pine){
  const y=earth(x,z),g=root(staticGroup,x,y,z)
  g.scale.setScalar(w);g.rotation.y=rnd()*6
  shade(g,-.4,.075,.25,1.67,1.15)
  cyl(g,wood,0,1.37,0,.11,.25,3.4,7)
  if(pine){
   for(let l=0;l<4;l++)cyl(g,[0x1b5e4c,0x307650,0x449855,0x69a853][l],0,2.28+l*.98,0,.025,1.47-l*.24,2.63,8)
  }else{
   for(let n=0;n<7;n++){
    const a=n*2.39,r=n===6?0:1.06,b=r*Math.cos(a),d=r*Math.sin(a),h=n===6?4.62:3+rnd()
    bar(g,wood,[0,1.76,0],[b,h,d],.096)
    nug(g,n===6?0xa4c64c:n%2?0x3e884c:0x6ba33d,b,h,d,1.65,1.37,1.56,1)
   }
  }
  grove.push([x,z,w])
 }
 for(let j=0;j<560;j++){
  const x=rnd()*99-49.5,z=rnd()*116-58,h=earth(x,z)
  if(h<1.85||Math.abs(x)<8||pathDist(x,z)<3.3||Math.abs(x+29)<4||Math.abs(x+15)<6&&z>0||Math.abs(x-18)<6&&z>0||Math.hypot(x,z+42)<12||grove.some(q=>Math.hypot(q[0]-x,q[1]-z)<5.1))continue
  tree(x,z,.7+rnd()*.68,z<0||x<-22)
 }
 for(const p of [[-9,38,1.0,0],[6.5,38,1,0],[9,34,.87,1],[-8,46,.92,1],[-8,-40,.83,1],[7,-46,1,1]])tree(...p)
 // Painted clumps of grass, seed heads and clusters of coastal wildflowers.
 const blades=[],hues=[]
 function grass(x,z,h,w,y,c){
  const col=new T.Color(c),q=rnd()*.28
  blades.push(x-w,h,z,x+w,h,z+.018,x+q,h+y,z+.06)
  for(let n=0;n<3;n++)hues.push(col.r*(n===2?1.31:.77),col.g*(n===2?1.35:.78),col.b)
 }
 for(let i=0;i<13100;i++){
  const x=rnd()*94-47,z=rnd()*112-56,y=earth(x,z)
  if(y<1.61||pathDist(x,z)<1.6||Math.hypot(x,z+42)<5||Math.abs(earth(x+.2,z)-y)>.17)continue
  const flowering=i%10===0,col=flowering?[0xffd763,0xfff5cf,0xef8656,0xc3a3ff][i%4+(i%7===0?1:0)]:0x679331
  for(let n=0;n<4;n++){
   const u=x+rnd()*.65,v=z+rnd()*.64,H=earth(u,v),r=.14+rnd()*.27
   grass(u,v,H-.042,.086,r,n%2?0x629335:0xa1c947)
   if(flowering)nug(staticGroup,col,u+.07,H+r-.04,v,.088,.092,.087)
  }
 }
 const bg=new T.BufferGeometry()
 bg.setAttribute('position',new T.Float32BufferAttribute(blades,3));bg.setAttribute('color',new T.Float32BufferAttribute(hues,3))
 const meadow=new T.ShaderMaterial({side:T.DoubleSide,vertexColors:true,uniforms:{t:{value:0}},vertexShader:`uniform float t;varying vec3 hue;varying float d;
 void main(){vec3 p=position;float tip=mod(float(gl_VertexID),3.)==2.?1.:0.;p.x+=tip*.124*sin(p.x*.85+p.z*.51+t*2.25);hue=color;d=distance(cameraPosition,p);gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}`,
 fragmentShader:`varying vec3 hue;varying float d;void main(){gl_FragColor=vec4(mix(pow(hue,vec3(.45)),vec3(.69,.88,.95),smoothstep(14.,120.,d)),1.);}`})
 scene.add(new T.Mesh(bg,meadow))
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
 for(let i=0;i<17;i++){
  const x=10+(i%5)*4.86+rnd(),z=-30-6*Math.floor(i/5)+rnd(),y=earth(x,z)
  const house=root(staticGroup,x,y,z);house.rotation.y=rnd()-.5
  box(house,chalk,0,1,0,3.54,3.81,3.68)
  box(house,wood,0,.8,1.88,.89,1.86,.095)
  for(const k of [-1,1]){
   box(house,navy,1.07*k,1.89,1.876,.57,.79,.094)
   box(house,i%3?red:roof,k*1.05,3.47,0,2.76,.32,4.44).rotation.z=-k*.63
  }
  cyl(house,0xca7846,0,3.2,0,1.29,2.34,1.49,4).rotation.y=.78
 }
 for(let j=0;j<10;j++){
  const x=-29.1+1.6*Math.sin(j*.51-1.4),z=j*1.36-6.1
  for(const k of [-1,1])cyl(staticGroup,0xc4a074,x+2*k,earth(x,z)-.36,z,.18,.29,2.33,7)
 }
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
  shadow.position.set(s.x,Math.max(.033,floor7(s.x,s.z)+.062),s.z);shadow.visible=!(swim||sail||wall)
 }
 function render7(s,clock,yaw,pitch,intro=false){
  const can=renderer.domElement
  const w=can.clientWidth,h=can.clientHeight,k=Math.min(1.42,devicePixelRatio||1)
  if(can.width!==Math.round(w*k)||can.height!==Math.round(h*k))renderer.setSize(Math.round(w*k),Math.round(h*k),false)
  camera.aspect=w/h;camera.updateProjectionMatrix()
  const swim=s.mode==='swim',sail=s.mode==='sail',fly=s.mode==='glide',wall=s.mode==='climb'
  const scale=cap(1.08/camera.aspect,1,1.68)
  const portrait=intro&&camera.aspect<.86
  const q=intro?(portrait?0:-.19):yaw,dist=(intro?5.05:sail?9.6:fly?10.1:wall?5.2:5.85)*scale
  const focus=V(s.x,Math.max(swim?.43:.6,s.y+(sail?1.68:fly?1.16:1.26)),s.z)
  let tilt=intro?(portrait?.17:.142):cap(pitch+(wall?-.25:fly?.135:0),-.13,.93)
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
  camera.lookAt(target);camera.updateMatrixWorld()
  sky.position.copy(pos)
  ocean.uniforms.t.value=clock;meadow.uniforms.t.value=clock
  pose(s,clock)
  const boat=s.boat,wind=air7(boat.x,boat.z,s.t/60)
  hull.position.set(boat.x,.044*Math.sin(clock*2.42),boat.z)
  hull.rotation.set(.03*Math.sin(clock*1.96),-boat.a,.033*Math.sin(clock*2.3),'YXZ')
  canvasSail.rotation.y=.12+.42*Math.cos(boat.a-Math.atan2(wind[0],-wind[2]))
  litLamp.visible=s.lit;litLamp.scale.y=2.24+.22*Math.sin(clock*4)
  fire.rotation.y=clock*1.42;shaft.material.opacity=(s.lit?.52:.22)+.05*Math.sin(clock*3.3)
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
  renderer.render(scene,camera)
 }
 return render7
}
