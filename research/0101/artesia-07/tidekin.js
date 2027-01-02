// A ring can lean along a curved spine. Carry its left axis into the next
// tangent plane so the throat and the stripe stay on the same side at a bend.
function tidekin(id,body,coat){
 const storm=id==='storm',hydra=id==='crown',pi=Math.PI
 const vec=(...a)=>new T.Vector3(...a),rgb=c=>new T.Color(c)
 const sea=rgb(coat),deep=rgb(0x122045).lerp(sea,.039),blue=rgb(0x10305d).lerp(sea,.235)
 const pearl=rgb(hydra?0xf3bdda:0xffe5b2),brass=rgb(0xf6aa43),foam=rgb(0xb4fff4).lerp(sea,.31)
 const ink=rgb(0x091431),iv=rgb(0xffefc3),mix=(a,b,t)=>a.clone().lerp(b,t)
 const skin=new T.MeshPhongMaterial({vertexColors:true,side:T.DoubleSide,shininess:29,specular:0x29313e})
 // Protect pigment in shadow and keep the moving strike from bleaching the iris.
 skin.onBeforeCompile=s=>{
  s.fragmentShader=s.fragmentShader.replace('#include <opaque_fragment>',`
   float grazing=pow(1.-clamp(dot(normal,normalize(vViewPosition)),0.,1.),3.);
   vec3 underpaint=diffuseColor.rgb;
   vec3 soft=outgoingLight/(1.+.78*outgoingLight);
   outgoingLight=soft*.86+underpaint*vec3(.36,.39,.46)+grazing*(underpaint*.37+vec3(.019,.045,.067));
   #include <opaque_fragment>`)
 }
 const eyes=[],wings=[],heads=[],limbs=[],tendrils=[]
 const glowMat=c=>new T.MeshBasicMaterial({color:c})
 const iris=glowMat(0xffc254),inner=glowMat(0xc8691a)
 const white=glowMat(0xfff8d4),black=glowMat(0x070c24),spark=glowMat(0x94fffb)
 const parts=new Map()
 // Bake coloured surfaces in each joint's own coordinates. Only the joint moves.
 function draw(p,pts,colors,indices){
  if(!parts.has(p))parts.set(p,{v:[],c:[],f:[]})
  const {v,c,f}=parts.get(p),offset=v.length/3
  for(let i=0;i<pts.length;i++){
   const q=pts[i],b=colors[i]
   v.push(q.x,q.y,q.z);c.push(b.r,b.g,b.b)
  }
  for(const i of indices)f.push(offset+i)
 }
 function loft(p,path,tint,steps=20,sides=14,axis=[1,0,0]){
  const spine=new T.CatmullRomCurve3(path.map(a=>vec(...a.slice(0,3))),false,'catmullrom',.5)
  const size=new T.CatmullRomCurve3(path.map(a=>vec(a[3],a[4]??a[3],0)),false,'catmullrom',.42)
  const points=[],colors=[],faces=[]
  // Start at the throat and transport back to the tail. Starting at the
  // tail lets its first bend rotate the markings across the chest.
  const frames=[]
  let across=vec(...axis)
  for(let k=0;k<=steps;k++){
   const i=tint===hide?steps-k:k,dir=spine.getTangent(i/steps)
   across.addScaledVector(dir,-dir.dot(across))
   if(across.lengthSq()<.001)across.crossVectors(dir,Math.abs(dir.y)<.9?vec(0,1,0):vec(0,0,1))
   across.normalize()
   frames[i]=[across.clone(),vec().crossVectors(dir,across).normalize()]
  }
  for(let i=0;i<=steps;i++){
   const u=i/steps,center=spine.getPoint(u),r=size.getPoint(u)
   const [across,up]=frames[i]
   for(let j=0;j<sides;j++){
    const a=tau*j/sides,x=Math.cos(a),y=Math.sin(a)
    points.push(center.clone().addScaledVector(across,x*Math.max(.0006,r.x)).addScaledVector(up,y*Math.max(.0006,r.y)))
    colors.push(typeof tint==='function'?tint(u,x,y):tint)
    const k=i*sides+j,l=i*sides+(j+1)%sides
    if(i)faces.push(k-sides,l-sides,k,l-sides,l,k)
   }
  }
  draw(p,points,colors,faces)
 }
 function oval(p,col,x,y,z,w,h,d,yaw=0,tilt=0){
  const q=new T.Quaternion().setFromEuler(new T.Euler(tilt,yaw,0,'YXZ'))
  if(col.isMaterial){
   const o=mesh(p,geom('tide-eye',()=>new T.SphereGeometry(1,22,16)),col,x,y,z,w,h,d)
   o.quaternion.copy(q);return o
  }
  const line=[]
  for(let k=0;k<=8;k++){
   const a=k*pi/8,b=vec(0,0,-d*Math.cos(a)).applyQuaternion(q).add(vec(x,y,z))
   line.push([...b.toArray(),w*Math.sin(a),h*Math.sin(a)])
  }
  loft(p,line,col,storm?18:12,storm?24:14,vec(1,0,0).applyQuaternion(q).toArray())
 }
 const point=(p,path,c,n=14)=>loft(p,path,c,n,storm?10:7,[0,0,1])
 const gild=(u)=>mix(brass,iv,Math.min(1,u*1.32))
 const tide=(u,x,y)=>mix(blue,sea,Math.max(0,.15+.6*u+.28*y))
 // Underside in warm nacre, a two-tone lateral line, indigo along the spine.
 function hide(u,x,y){
  if(y<-.69){
   const nacre=mix(pearl,iv,Math.min(1,u+.1))
   return nacre.multiplyScalar(.9+.09*Math.cos(2*pi*(u*14-y*.26)))
  }
  if(y<-.55)return mix(sea,foam,.48)
  return mix(deep,blue,Math.max(.025,.84-y*.79))
 }
 loft(body,[[-1.59,.73,-5.35,.005],[-1.88,.31,-4.95,.113],[-1.55,-.22,-4.48,.203],[-.72,-.43,-4.12,.25],[.09,-.48,-3.42,.32],[.31,-.32,-2.52,.55],[.13,-.06,-1.71,.75],[0,-.05,-1,.93,.86],[0,-.04,-.37,1.03,1],[0,0,.41,1.09,1.05],[0,.11,.98,.93,.97],[0,.32,1.31,.74,.71],[0,.7,1.54,.583,.59],[0,1.05,1.75,.54,.54],[0,1.27,2.06,.49,.46],[0,1.37,2.36,.07]],hide,storm?88:48,storm?40:22)
 const crest=(p,x,y,z,l,w=.14)=>loft(p,[[x,y,z,w*.83,.13],[x,y+.25*l,z-.16*l,w,.21*l],[x,y+.6*l,z-.47*l,.59*w,.14*l],[x,y+.74*l,z-.89*l,.001]],tide,12,9)
 for(const [x,y,z,l] of [[0,.91,.75,1.14],[0,.88,.13,1],[0,.8,-.52,.9],[.06,.72,-1.15,.76],[.18,.55,-1.8,.61],[.29,.31,-2.39,.49],[.23,.02,-2.98,.37]])crest(body,x,y,z,l)
 for(const a of [-1,1]){
  point(body,[[-1.73,.14,-4.86,.07],[-1.87+a*.19,.45,-5,.19,.086],[-1.61+a*.42,.86,-5.27,.12,.054],[-1.31+a*.62,1.05,-5.64,.001]],tide)
  for(let j=0;j<5;j++){
   const t=j/4
   oval(body,j===0?brass:sea,a*(1.036-.265*t),.09+.21*t,.51-1.97*t,.055,.068-.03*t,.125-.066*t)
  }
  for(const b of [-1,1]){
   const leg=group(body,a*.65,-.26,b*.94)
   leg.scale.x=a;limbs.push(leg)
   const front=b===1
   loft(leg,[[.03,.38,0,.13],[.24,.13,.03,.425,.49],[.38,-.3,-.036,.39,.42],[.44,-.63,-.24,.24,.26],[.48,-.91,-.11,.215,.26],[.48,-1.12,.09,.199,.23],[.47,-1.23,.27,.28,.17],[.47,-1.22,.49,.01]],(u,x,y)=>mix(blue,deep,.3+.65*u),30,18)
   for(let k=0;k<2;k++)point(leg,[[.42,-.27-k*.22,.15,.16],[.65,-.26-k*.22,.05,.21,.095],[.72,-.23-k*.22,-.32,.1,.077],[.71,-.09-k*.22,-.61,.001]],tide)
   for(let j=-1;j<2;j++){
    const z=.395-.04*Math.abs(j)
    oval(leg,blue,.47+.166*j,-1.21,z,.119,.12,.218)
    loft(leg,[[.47+.166*j,-1.20,z+.082,.089],[.47+.178*j,-1.23,z+.22,.074],[.47+.196*j,-1.308,z+.357,.002]],gild,9,9)
   }
   leg.userData.front=front
  }
 }
 // The membrane has a bowed leading edge, curved fingers and a scalloped hem.
 for(const a of [-1,1]){
  const wing=group(body,a*.72,.43,-.47);wings.push(wing);wing.scale.x=a
  const wrist=vec(2.1,2.17,.31)
  oval(wing,brass,2.1,2.17,.31,.21,.19,.19)
  oval(wing,sea,2.1,2.17,.461,.127,.117,.079)
  const tips=[[5.57,1.25,-.91],[5.13,.28,-1.36],[4.28,-.39,-1.86],[3.02,-.88,-2.37],[1.64,-1.02,-2.61],[.07,-.57,-1.42],[0,0,0]].map(q=>vec(...q))
  function rib(i,t){
   const rise=[.72,.51,.29,.12,-.1,-.43,-.36][i]*Math.sin(pi*t)
   return wrist.clone().lerp(tips[i],t).add(vec(.09*Math.sin(pi*t),rise,.24*Math.sin(pi*t)))
  }
  for(let i=0;i<6;i++){
   function fan(u,v){
    const q=rib(i,u).lerp(rib(i+1,u),v)
    const c=Math.sin(pi*v)
    q.lerp(wrist,.138*c*u*u*u)
    q.z-=.21*c*Math.sin(pi*u);return q
   }
   const vs=[],cs=[],fs=[],m=storm?10:6,n=storm?22:14
   for(let j=0;j<=n;j++)for(let k=0;k<=m;k++){
    const u=.001+.999*j/n,v=k/m
    vs.push(fan(u,v))
    let color=mix(deep,sea,.04+.45*u*u+.08*Math.sin(v*pi))
    if(j>=n-2)color=mix(color,foam,(j-n+2)*.34)
    cs.push(color)
    const h=vs.length-1
    if(k&&j)fs.push(h-m-2,h-1,h,h-m-2,h,h-m-1)
   }
   draw(wing,vs,cs,fs)
   const path=Array.from({length:9},(_,j)=>[...rib(i,j/8).toArray(),(.007+.108*(1-j/8))*(i===0?1.5:1)])
   point(wing,path,i===0?gild:blue,22)
   const hem=Array.from({length:11},(_,j)=>[...fan(1,j/10).toArray(),.02])
   point(wing,hem,foam,18)
   if(i<5)for(let j=-1;j<=1;j++){
    const [x,y,z]=fan(j===0?.81:.73,.5+j*.23).toArray()
    const r=j===0?.056:.027
    oval(wing,j===0?iv:foam,x,y,z,r,r*1.23,r)
   }
  }
  point(wing,Array.from({length:9},(_,j)=>[...rib(6,j/8).toArray(),.137+j*.014]),blue,24)
  point(wing,[[1.86,1.8,.35,.118],[2.11,2.17,.31,.144],[2.09,2.5,.19,.092],[2.35,2.87,.1,.001]],gild)
 }
 // A broad forehead tapers into one long muzzle. The eye and upper lid sit
 // together on an oblique plane so the expression survives a three-quarter view.
 for(const o of hydra?[-1,0,1]:[0]){
  const head=group(body,o*1.03,1.27-Math.abs(o)*.17,1.92-Math.abs(o)*.34)
  head.rotation.y=o*.82;heads.push(head)
  if(hydra){
   head.scale.setScalar(.72)
   if(o)loft(body,[[0,.41,.91,.52],[.81*o,.78,1.29,.43],[1.08*o,1.12,1.68,.38],[1.14*o,1.22,1.79,.14]],hide,19,15)
  }
  loft(head,[[0,.02,-.69,.02],[0,.07,-.48,.53,.45],[0,.087,-.08,.756,.708],[0,.048,.27,.803,.674],[0,-.02,.57,.695,.536],[0,-.078,.81,.529,.35],[0,-.091,1.115,.53,.282],[0,-.075,1.328,.433,.247],[0,-.089,1.464,.23,.149],[0,-.13,1.51,.018,.023]],
   (u,x,y)=>mix(deep,sea,Math.min(.93,.17+.62*u+.115*y)),38,36)
  const jaw=group(head,0,-.19,.34);head.userData.jaw=jaw
  loft(jaw,[[0,-.03,-.42,.16],[0,-.094,-.063,.612,.343],[0,-.123,.38,.55,.204],[0,-.137,.863,.457,.157],[0,-.105,1.057,.25,.114],[0,-.058,1.104,.01]],(u,x,y)=>y>.24?ink:pearl,27,24)
  for(const a of [-1,1]){
   const side=group(head);side.scale.x=a
   // Bladed pinnae behind each cheek, narrowing towards the swept tip.
   for(let j=0;j<3;j++){
    const h=.24-.225*j
    loft(side,[[.41,h,.27,.156],[.69,h,.106,.17,.223],[.93,h+.13-j*.096,-.18,.14,.197],[1.22-j*.098,h+.362-j*.21,-.54,.091,.122],[1.33-j*.12,h+.58-j*.245,-.996,.003]],tide,20,12,[0,1,0])
    point(side,[[.568,h,.442,.033],[.834,h+.055-j*.075,.189,.041],[1.07-j*.068,h+.204-j*.149,-.158,.023],[1.26-j*.1,h+.458-j*.23,-.74,.002]],foam)
   }
   // Paired golden, ivory-tipped horns echo the points of the brass wheel.
   const horn=group(side,.399,.493,-.147)
   loft(horn,[[0,-.18,.118,.191],[0,0,0,.184],[.127,.274,-.247,.131],[.369,.479,-.548,.098],[.577,.643,-.83,.061],[.64,.91,-1.13,.002]],gild,26,15)
   point(horn,[[.211,.366,-.33,.085],[.293,.637,-.47,.058],[.25,.853,-.58,.003]],gild)
   loft(side,[[.35,.33,.636,.094],[.57,.42,.45,.145],[.71,.61,.12,.11],[.77,.91,-.24,.001]],tide,17,10)
   const eye=group(side,.492,.113,.669)
   eye.rotation.y=.71
   eyes.push(eye)
   oval(eye,ink,.013,.012,0,.249,.204,.116)
   oval(eye,iris,0,0,.042,.204,.159,.106)
   oval(eye,inner,-.018,.01,.092,.145,.143,.077)
   oval(eye,black,-.038,.029,.131,.079,.129,.052)
   oval(eye,white,-.089,.083,.169,.044,.046,.019)
   oval(eye,spark,.071,-.069,.158,.022,.022,.01)
   point(eye,[[-.216,.009,.066,.012],[-.135,.143,.107,.03],[.027,.19,.104,.04],[.191,.15,.08,.047],[.332,.231,.024,.001]],ink)
   point(eye,[[-.235,.16,.01,.017],[-.096,.234,.06,.071],[.104,.299,.016,.088],[.383,.409,-.101,.001]],foam)
   point(side,[[.137,-.225,1.442,.009],[.36,-.22,1.365,.018],[.494,-.23,1.156,.021],[.53,-.198,.832,.021],[.634,-.147,.57,.004]],ink)
   oval(side,ink,.253,.075,1.346,.073,.042,.069,.44,-.35)
   for(let j=0;j<3;j++)oval(side,foam,.592+.071*j,-.108+.046*j,.715-.122*j,.034-.005*j,.031-.005*j,.046)
   const whisker=group(side,.511,-.153,.864);tendrils.push(whisker)
   point(whisker,[[0,0,0,.039],[.38,-.048,.121,.032],[.788,-.229,.027,.026],[1.162,-.421,-.44,.022],[1.379,-.391,-1.005,.016],[1.51,-.148,-1.464,.001]],gild,32)
  }
  crest(head,0,.608,-.139,.74,.149)
  loft(head,[[0,.717,.014,.032],[0,.709,.25,.142,.079],[0,.605,.482,.102,.057],[0,.386,.718,.005]],gild,20,12)
  oval(head,spark,0,.66,.45,.064,.087,.059)
 }
 for(const [joint,{v,c,f}] of parts){
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(v,3))
  g.setAttribute('color',new T.Float32BufferAttribute(c,3))
  g.setIndex(f);g.computeVertexNormals()
  mesh(joint,g,skin,0,0,0)
 }
 parts.clear()
 const collar=group(body,0,.435,1.36)
 collar.rotation.x=-.79
 for(const y of [-.105,0,.105]){
  const torus=mesh(collar,new T.TorusGeometry(.781,y?.047:.096,9,48),y?gold:navy,0,y,0)
  torus.rotation.x=pi/2
 }
 function breathe(t,rise=0,pulse=0){
  const phase=t*2.1+rise*10
  const blink=Math.exp(-Math.pow((t%3.86-1.62)/.074,2))
  for(const e of eyes)e.scale.y=1-.924*blink
  for(const h of heads)h.userData.jaw.rotation.x=.02+.034*Math.sin(t*2.37)+.103*pulse+.115*Math.sin(pi*rise)
  for(let i=0;i<tendrils.length;i++)tendrils[i].rotation.x=.104*Math.sin(phase*.84+i*.41)+.21*rise
  for(const l of limbs)l.rotation.x=(l.userData.front?1:.73)*(.065*Math.sin(phase)+.89*rise)
  for(const w of wings){
   w.rotation.z=w.scale.x*(-.125+.178*Math.sin(phase)+rise*(.24+.43*Math.sin(phase)))
   w.rotation.y=w.scale.x*(.109*Math.sin(phase-.85)+.27*rise)
  }
 }
 return {wings,heads,collar,breathe}
}
