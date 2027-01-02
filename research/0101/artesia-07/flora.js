// AR07d. Generate the leaf shapes at build-up, then place branches and sprays in world space.
// Independent noise keeps a denser crown from moving any gameplay landmarks.
function flora7(scene,look){
 const tau=2*Math.PI,V=(...v)=>new T.Vector3(...v),c=x=>new T.Color(x)
 let seed=91131
 const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
 const pick=a=>a[Math.floor(rand()*a.length)]
 function foliageMap(kind){
  const canvas=document.createElement('canvas');canvas.width=canvas.height=512
  const a=canvas.getContext('2d')
  function line(x,y,u,v,w,col){
   a.strokeStyle=col;a.lineWidth=w;a.beginPath();a.moveTo(x,y);a.lineTo(u,v);a.stroke()
  }
  function leaf(x,y,angle,len,w,col){
   a.save();a.translate(x,y);a.rotate(angle);a.fillStyle=col
   a.beginPath();a.moveTo(0,0);a.bezierCurveTo(len*.24,-w*.91,len*.63,-w*.53,len,0)
   a.bezierCurveTo(len*.68,w*.29,len*.37,w*.87,0,0);a.fill()
   a.fillStyle='rgba(255,255,206,.17)';a.beginPath();a.moveTo(0,0)
   a.bezierCurveTo(len*.24,-w*.91,len*.63,-w*.53,len,0);a.closePath();a.fill()
   a.restore()
  }
  function floret(x,y,r,palette,n,bite){
   a.save();a.translate(x,y);a.rotate(rand()*tau)
   const col=pick(palette)
   for(let j=0;j<n;j++){
    a.rotate(tau/n);a.fillStyle=j%4===1?palette[palette.length-1]:col
    const w=n>7?r*.198:r*.47,h=r*(.87+.2*rand())
    a.beginPath();a.moveTo(0,0);a.bezierCurveTo(-w,-.29*h,-w*1.32,-h,-w*.25,-h)
    a.lineTo(0,-h*bite);a.lineTo(w*.25,-h)
    a.bezierCurveTo(w*1.32,-h,w,-h*.29,0,0);a.fill()
   }
   a.fillStyle=n>7?'#ef9934':'#da7684';a.beginPath();a.arc(0,0,.245*r,0,tau);a.fill()
   a.fillStyle='#ffe29c';a.beginPath();a.arc(-.02*r,-.043*r,.167*r,0,tau);a.fill();a.restore()
  }
  if(kind==='pink'||kind==='green'){
   const pink=kind==='pink'
   const shades=pink?[['#a3567b','#bd6388','#cc7790'],['#ef869b','#e986a6','#f79fae'],['#ffb9c7','#ffd2d3','#ffe2da']]:
    [['#205451','#2e7146','#437e45'],['#589641','#75b349','#91be4b'],['#91c859','#b1d569','#d0e980']]
   for(let k=0;k<28;k++){
    const t=k*2.399,r=98+rand()*115
    const x=256+Math.cos(t)*r,y=257+Math.sin(t)*r*.91
    line(256,293,x,y,3,pink?'#91445a':'#37512d')
    for(let j=0;j<8;j++)leaf(x-(x-256)*j/15,y-(y-293)*j/15,t+.75*(j%2?1:-1),22+17*rand(),14,pick(shades[0]))
   }
   for(let k=0;k<96;k++){
    const t=k*2.399,r=Math.sqrt(rand())*(145+54*rand())
    const x=256+r*Math.cos(t),y=253+r*Math.sin(t)
    const palette=shades[y>295+70*rand()?0:y>112+146*rand()?1:2]
    for(let j=0;j<14;j++){
     const theta=j*2.399,rad=rand()*44,X=x+rad*Math.cos(theta),Y=y+rad*Math.sin(theta)
     if(pink)floret(X,Y,7+rand()*15,palette,5,.8)
     else leaf(X,Y,theta,17+rand()*35,13+rand()*14,pick(palette))
    }
   }
  }else if(kind==='fir'||kind==='fern'){
   const fern=kind==='fern'
   line(256,510,256,28,fern?5:10,fern?'#b1ce65':'#294850')
   for(let j=0;j<26;j++){
    const f=j/26,y=475-436*f
    for(let k of [-1,1]){
     const x=256+k*(198-164*f)*(.7+rand()*.35),v=y-(52+54*rand())*(1-f*.53)
     if(fern){leaf(256,y,Math.atan2(v-y,x-256),Math.hypot(v-y,x-256),22*(1-.45*f),pick(['#508945','#74ac4a','#98c555']));continue}
     line(256,y,x,v,6,'#254d43')
     for(let l=0;l<21;l++){
      const q=l/21
      leaf(256+q*(x-256),y+q*(v-y),Math.atan2(v-y,x-256)+(l%2?1:-1)*.76,18+rand()*34,6+rand()*9,
       pick(q>.74?['#589867','#75b46d','#95be6b']:q>.35?['#30745a','#3f8557']:['#1e5352','#256453']))
     }
    }
   }
  }else if(kind==='ivy'){
   for(let j=0;j<15;j++){
    const x=250+Math.sin(j*1.32)*112,y=477-j*28
    line(248,510,x,y,4,'#486937')
    for(const k of [-1,1])leaf(x,y,-1.57+k*.94,68+40*rand(),54,pick(['#3d753d','#60a349','#89b84b','#bad36c']))
   }
  }else{
   const cols={daisy:['#fff1c6','#ffffed'],poppy:['#ff6942','#ff8960','#ff9f76'],violet:['#9d73eb','#e8adf9'],gold:['#ffc233','#ffe660']}
   floret(256,256,220,cols[kind],kind==='daisy'?11:kind==='gold'?8:6,.91)
  }
  const tex=new T.CanvasTexture(canvas)
  tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=2
  return tex
 }
 const trees=[]
 const groups=new Map(),materials=new Map(),clock={value:0}
 // Store foliage directly as GPU-sized numbers. A batch has room for at
 // least one whole spray or limb. Finish it before any index can wrap.
 const ready=[]
 function batch(kind,p){
  const key=kind+'|'+Math.floor(p.x/27)+'|'+Math.floor(p.z/27)
  let b=groups.get(key)
  if(!b||b.n>16384-64){
   if(b)ready.push(b)
   b={kind,n:0,count:0,data:new Float32Array(9*128),indices:new Uint16Array(128*6)}
   groups.set(key,b)
  }
  if(b.n+64>b.data.length/9){
   const v=new Float32Array(b.data.length*2),ix=new Uint16Array(b.indices.length*2)
   v.set(b.data);ix.set(b.indices);b.data=v;b.indices=ix
  }
  return b
 }
 function vertex(b,p,u,v,tint,weight){
  let i=b.n++*9
  const d=b.data
  d[i++]=p.x;d[i++]=p.y;d[i++]=p.z
  d[i++]=tint.r;d[i++]=tint.g;d[i++]=tint.b
  d[i++]=u;d[i++]=v;d[i]=weight
 }
 function faces(b,...values){
  b.indices.set(values,b.count)
  b.count+=values.length
 }
 // Each spray bends around a central vein, with its base anchored at the twig.
 function spray(kind,base,axis,width,roll,tint,flex,fold=.13){
  const b=batch(kind,base),offset=b.n
  const d=axis.clone().normalize(),side=V().crossVectors(d,Math.abs(d.y)>.93?V(1,0,0):V(0,1,0)).normalize().applyAxisAngle(d,roll)
  const normal=V().crossVectors(side,d)
  for(let j=0;j<=2;j++)for(let k=0;k<3;k++){
   const u=k*.5,v=j*.5
   const p=base.clone().addScaledVector(axis,v).addScaledVector(side,width*(u-.5))
   p.addScaledVector(normal,width*fold*((k===1?.58:0)+(j===1?.74:0)))
   vertex(b,p,u,v,tint.clone().multiplyScalar(.79+.25*v+(k===1?.06:0)),flex*v)
   const a=offset+j*3+k
   if(j&&k)faces(b,a-4,a-3,a,a-4,a,a-1)
  }
 }
 // Tapered quadratic limbs. Keep bark highlights continuous around a curve.
 function limb(A,M,B,r0,r1,stem=false){
  const b=batch('bark',A),offset=b.n,N=r0>.115?10:6,K=r0>.07?5:3
  const curve=new T.QuadraticBezierCurve3(A,M,B)
  let norm=V(.32,.1,1)
  for(let j=0;j<=K;j++){
   const f=j/K,p=curve.getPoint(f),dir=curve.getTangent(f)
   norm.addScaledVector(dir,-dir.dot(norm)).normalize()
   for(let k=0;k<N;k++){
    const outward=norm.clone().applyAxisAngle(dir,k*tau/N)
    const radius=(r0+(r1-r0)*f)*(1+.058*Math.sin(k*7.3))
    const tint=stem?c(0x75a144):c(0x4f3242).lerp(c(0xb17754),cap(.26+.51*outward.x-.39*outward.z+.13*f))
    vertex(b,p.clone().addScaledVector(outward,radius),0,0,tint,stem?.034*f:0)
    const a=offset+j*N+k,n=k===N-1?a+1-N:a+1
    if(j)faces(b,a-N,n-N,n,a-N,n,a)
   }
  }
 }
 function tree(x,z,w,type,yaw){
  const at=(r,y,t)=>V(x+w*r*Math.cos(yaw+t),earth(x,z)+w*y,z+w*r*Math.sin(yaw+t))
  trees.push({x,z,w,type})
  const pink=type==='pink',fir=type==='fir',lean=fir?.09:.33+rand()*.21
  const root=at(0,-.34,0),fork=at(lean,1.61,0),tip=at(lean*.5,fir?6.85:4.82,.44)
  limb(root,at(.14,1.38,1),fork,w*(fir?.18:.308),w*(fir?.133:.192))
  limb(fork,at(.68,2.88,.84),tip,w*(fir?.145:.208),.021*w)
  for(let j=0;j<5;j++){
   const a=j*2.399
   limb(at(.02,.46,0),at(.26,.07,a),at(.69,-.14,a),w*.131,w*.032)
  }
  if(fir){
   for(let i=0;i<42;i++){
    const f=i/42,a=i*2.399,h=1.48+f*5.22
    const r=(1.86-1.58*f)*(.76+.31*rand()),v=h-.62*(1-f)+.37*f
    const start=at(-.104,h,a),end=at(r,v,a)
    const ink=c(0x97b3c9).lerp(c(0xfff5ad),f)
    for(let k of [-1,1]){
     const axis=end.clone().sub(start)
     axis.y+=k*.23*w
     spray('fir',start,axis,w*(1.54-1.01*f),k*.88,ink,.065)
    }
   }
   for(let i=0;i<5;i++)spray('fir',at(.07,5.71,i),at(.16,6.97,i).sub(at(.07,5.71,i)),.62*w,i*.72,c(0xf1fdbe),.077)
   return
  }
  const count=pink?11:9
  for(let j=0;j<count;j++){
   const a=j*2.399+.26*rand(),f=j/count,spread=(pink?2.22:1.82)*(.74+.42*rand())*(1-.51*f)
   const h=2.92+f*2.16+rand()*.46
   const axil=at(.25,1.23+1.42*f,.18),knee=at(.53*spread,h-.84,a+.18),end=at(spread,h,a)
   limb(axil,at(.69,h-1.35,a-.26),knee,.146*w,.084*w)
   limb(knee,at(spread*.89,h-.73,a),end,.084*w,.032*w)
   for(let k=0;k<4;k++){
    const dir=a+(k-1.5)*.37
    const pos=at(spread*(.81+.39*rand()),h+.07+.49*rand(),dir)
    limb(knee,at(spread*.92,h-.43,dir),pos,.049*w,.014*w)
    const rim=.45+.52*(pos.y-earth(x,z)-3.6)/2+.24*Math.sin(dir+yaw)
    const ink=c(pink?0xa571b6:0x688994).lerp(c(pink?0xfff3e7:0xf4ffbd),cap(rim))
    const size=w*(pink?1.66:2.01)*(.77+rand()*.37)
    for(let l=0;l<5;l++){
     const q=l*2.399+dir+yaw,bias=.24+.23*rand()
     const vec=V(Math.cos(q),l===0?1.96:.23+rand()*.71,Math.sin(q)).normalize().multiplyScalar(size)
     const base=pos.clone().addScaledVector(vec,-bias)
     spray(type,base,vec,size*(.94+.28*rand()),l===0?dir:rand()*2.86-.96,ink,.083,.28)
    }
   }
  }
 }
 function flower(x,y,z,h,col,detail){
  const a=rand()*tau,l=.19*h
  const bottom=V(x,y-.07,z),top=V(x+l*Math.cos(a),y+h,z+l*Math.sin(a))
  limb(bottom,V(x-.12*h,y+h*.69,z+.05),top,.009,.004,true)
  const kind=col===0xfff8da||col===0xfff5cf?'daisy':col===0xff7763||col===0xef8656?'poppy':col===0xcf94f8||col===0xc3a3ff?'violet':'gold'
  const radius=(detail?.18:.154)*(.74+.51*rand())
  const d=V(Math.cos(a),.28+rand()*.73,Math.sin(a)).normalize().multiplyScalar(radius)
  spray(kind,top.clone().addScaledVector(d,-.5),d,radius,.86+rand()*.81,c(0xfff9ef),.013,.19)
  if(detail)for(let k of [-1,1]){
   const p=bottom.clone().lerp(top,.38+k*.14)
   spray('ivy',p,V(.114*k,.078,.076*k),.136,.6,c(0xf1ffc9),.023)
  }
 }
 function ivy(x,y,z,a,w){
  spray('ivy',V(x,y+.083,z),V(.13*Math.cos(a),-.45,.13*Math.sin(a)),w,a,c(0xebffbf),.045)
 }
 function finish(){
  // A finer layer at the trunk. Fronds curve up from a socket and arch outwards.
  for(const {x,z,w,type} of trees){
   const pink=type==='pink'
   for(let j=0;j<(pink?6:2);j++){
    const t=j*2.399+rand(),r=w*(.51+rand()*1.24)
    const X=x+r*Math.cos(t),Z=z+r*Math.sin(t),y=earth(X,Z)
    if(y<1.22||Math.abs(y-earth(x,z))>1.14)continue
    for(let l=0;l<10;l++){
     const a=l*2.4+t,f=.41+rand()*.47
     const d=V(f*Math.sin(a),.24+rand()*.38,f*Math.cos(a))
     spray('fern',V(X,y-.05,Z),d,.32+rand()*.21,Math.PI*.31+rand()*.4,c(0xb5e793),.062,.56)
    }
   }
   if(!pink)continue
   for(let j=0;j<188;j++){
    const a=rand()*tau,r=w*(.55+rand()*3.56)
    const X=x+r*Math.cos(a)+.51,Z=z+r*Math.sin(a)-.74,h=earth(X,Z)
    if(h<1.24||Math.abs(earth(X,Z+.34)-h)>.18)continue
    const b=batch('bark',V(X,h,Z)),o=b.n,ink=c(pick([0xffcbd2,0xffddd6,0xf5abb2,0xff9eb9]))
    const l=.021+.034*rand(),p=V(X,h+.029,Z),u=V(Math.cos(a)*l,.007,Math.sin(a)*l),v=V(-Math.sin(a)*l*.6,.005,Math.cos(a)*l*.6)
    for(const [i,k] of [[-1,0],[.36,-.84],[1,-.26],[.63,0],[1,.38],[.33,.89]]){
     vertex(b,p.clone().addScaledVector(u,i).addScaledVector(v,k),0,0,ink,0)
    }
    faces(b,o,o+1,o+3,o+1,o+2,o+3,o,o+3,o+5,o+3,o+4,o+5)
   }
  }
  for(const b of [...groups.values(),...ready]){
   if(!materials.has(b.kind)){
    const map=b.kind==='bark'?null:foliageMap(b.kind)
    const mat=new T.MeshBasicMaterial({map,vertexColors:true,side:T.DoubleSide,alphaTest:map?.34:0})
    mat.onBeforeCompile=shader=>{
     shader.uniforms.timeF=clock;shader.uniforms.lookF=look;shader.uniforms.duskF=lighting9.enabled
     shader.vertexShader='varying vec3 worldF;uniform float timeF;attribute float spring;\n'+shader.vertexShader.replace('#include <begin_vertex>',`
      #include <begin_vertex>
      float t=timeF;
      worldF=position;vec2 b=position.xz;
      float g=1.+.28*sin(t*.54+b.x*.051)+.13*sin(t*1.37+b.y*.16);
      vec2 breeze=vec2(2.2*g+sin(b.y*.08),-3.65*g);
      float ripple=sin(dot(b,vec2(.54,-.73))-3.35*t+sin(.62*b.x+.31*b.y-.7*t)*1.27);
      transformed.xz+=spring*breeze*(.18+.158*ripple);
      transformed.y+=spring*.38*sin(.8*b.y+timeF*3.4+.75*b.x);
     `)
     shader.fragmentShader='varying vec3 worldF;uniform float lookF,duskF;\n'+shader.fragmentShader.replace('#include <color_fragment>',`
      #include <color_fragment>
      diffuseColor.rgb*=lookF<.5?vec3(1.):lookF<1.5?vec3(1.09,.84,.66):vec3(.198,.286,.60);
      if(duskF>.5&&lookF<1.5){
       float lit=smoothstep(.23,.93,.4+.06*(worldF.y-11.)+.18*sin(.82*worldF.x+.44*worldF.z)+.23*sin(.61*worldF.z-.26*worldF.x));
       diffuseColor.rgb*=mix(vec3(.26,.17,.39),vec3(1.36,.65,.44),lit);
      }
     `)
    }
    materials.set(b.kind,mat)
   }
   const g=new T.BufferGeometry()
   const data=new T.InterleavedBuffer(b.data.subarray(0,b.n*9),9)
   for(const [name,n,offset] of [['position',3,0],['color',3,3],['uv',2,6],['spring',1,8]])
    g.setAttribute(name,new T.InterleavedBufferAttribute(data,n,offset))
   g.setIndex(new T.BufferAttribute(b.indices.subarray(0,b.count),1))
   const mesh=new T.Mesh(g,materials.get(b.kind))
   mesh.castShadow=['fir','green','pink','bark'].includes(b.kind);scene.add(mesh)
  }
  groups.clear();ready.length=0
 }
 return {tree,flower,ivy,finish,clock}
}
