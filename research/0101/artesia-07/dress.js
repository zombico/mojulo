// AR08. Coordinates on the tailoring table are bind-space millimetres, Z up.
// Keep the shared rig and the other casts immutable.
function dress8(actor,role='artesia'){
 const joint=actor.at,head=joint('head').bone,torso=joint('torso').bone
 const P=(x,y,z)=>new T.Vector3(x,y,z),color=n=>new T.Color(n)
 actor.skin.geometry=tailor9(T,actor.record,role)
 const ship=role==='morwen',local=role!=='artesia'
 for(const m of head.children)if(m.isMesh)m.visible=false
 const metal=[],locks=[],gold=0xffcf66,light=0xffedab,rust=0x9c4823,ink=0x572538
 function group(parent,armour=false){
  const o=new T.Group();parent.add(o);if(armour)metal.push(o);return o
 }
 const basic=(c)=>new T.MeshBasicMaterial({color:c,side:T.DoubleSide})
 function mesh(o,g,m){const a=new T.Mesh(g,m);o.add(a);return a}
 function bead(o,c,x,y,z,w,d,h){
  const a=mesh(o,new T.SphereGeometry(1,28,18),basic(c))
  a.scale.set(w*.001,d*.001,h*.001);a.position.set(x*.001,y*.001,z*.001);return a
 }
 function surface(o,u,v,fn,mat){
  const g=new T.BufferGeometry(),pt=[],col=[],uv=[],ix=[]
  for(let i=0;i<=v;i++)for(let j=0;j<=u;j++){
   const [x,y,z,c,s,t]=fn(j/u,i/v,j,i),a=pt.length/3
   pt.push(x*.001,y*.001,z*.001)
   if(c!=null)col.push(...color(c).toArray())
   if(s!=null)uv.push(s,t)
   if(i*j)ix.push(a-u-2,a-u-1,a,a-u-2,a,a-1)
  }
  g.setAttribute('position',new T.Float32BufferAttribute(pt,3));g.setIndex(ix)
  if(col.length)g.setAttribute('color',new T.Float32BufferAttribute(col,3))
  if(uv.length)g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  return mesh(o,g,mat||new T.MeshBasicMaterial({side:T.DoubleSide,vertexColors:true}))
 }
 function cord(o,c,r,ps){
  return mesh(o,new T.TubeGeometry(new T.CatmullRomCurve3(ps.map(p=>P(...p).multiplyScalar(.001))),24,r*.001,10,false),basic(c))
 }
 const paper=document.createElement('canvas');paper.width=paper.height=768
 const ctx=paper.getContext('2d'),map=new T.CanvasTexture(paper);map.colorSpace=T.SRGBColorSpace
 let prev=''
 function portrait(blink,gaze,smile,focus){
  const code=[blink,gaze,smile,focus].join('/')
  if(prev===code)return
  prev=code
  const a=ctx
  function line(c,w,path){a.strokeStyle=c;a.lineWidth=w;a.stroke(new Path2D(path))}
  function fill(c,path){a.fillStyle=c;a.fill(new Path2D(path))}
  function oval(c,x,y,w,h){a.fillStyle=c;a.beginPath();a.ellipse(x,y,w,h,0,0,7);a.fill()}
  function glow(x,y,w,c){const g=a.createRadialGradient(x,y,0,x,y,w);g.addColorStop(0,c);g.addColorStop(1,'#f3696000');oval(g,x,y,w,w)}
  a.lineCap='round';a.lineJoin='round'
  const g=a.createLinearGradient(0,200,0,768)
  for(const [t,c] of ship?[[0,'#783731'],[.4,'#d08b64'],[.8,'#d8916d'],[1,'#a35440']]:local?[[0,'#c26a52'],[.4,'#f6b688'],[.82,'#ffca9a'],[1,'#d16e5a']]:[[0,'#dc8062'],[.30,'#ffd2a6'],[.64,'#ffdab4'],[.93,'#ffd4ac'],[1,'#ed916d']])g.addColorStop(t,c)
  a.fillStyle=g;a.fillRect(0,0,768,768)
  for(const side of [-1,1]){
   a.save();a.translate(384,0);a.scale(side*(ship?1.045:local?.94:1),1)
   glow(197,514,108,'#f168635e');glow(158,389,103,'#c553323f')
   for(let k=0;k<3;k++)line('#d068574d',2,'M'+(184+13*k)+' 518 l9 -12')
   a.save();a.translate(0,focus?13:side*6)
   fill(ship?'#713030':local?'#27182c':'#823b28','M61 378 Q87 369 115 351 Q173 317 239 353 Q184 336 148 352 Q90 386 61 378')
   line(local?'#491d29':'#ad582e',ship?6:3,'M81 373 Q154 320 211 344');a.restore()
   a.translate(0,439);a.scale(1,blink?.1:focus?.71:ship?.72:local?.94:.86);a.translate(0,-439)
   const aperture='M68 452 Q110 373 216 406 Q208 478 146 482 Q91 483 68 452'
   fill('#fffaf2',aperture);a.save();a.clip(new Path2D(aperture))
   const x=136+side*gaze*8
   oval('#281c36',x,432,46,54)
   const iris=a.createLinearGradient(0,400,0,485);iris.addColorStop(.1,'#242143');iris.addColorStop(.68,ship?'#a45528':local?'#197675':'#2368a2');iris.addColorStop(1,ship?'#ffca58':local?'#88e8b5':'#7cefe5')
   oval(iris,x,433,40,49);oval('#172037',x,426,23,34)
   fill('#43244231','M60 380H228V438 Q163 402 66 453Z')
   oval('white',x+side*19,417,11,10);oval('#dcffff',x-side*25,452,5,5)
   oval('#b7fff3',x+side*7,470,9,3);a.restore()
   line('#643141',4,'M114 480 Q166 492 193 462')
   line('#ce7050',3,'M70 426 Q109 366 208 384')
   a.restore()
   a.save();a.translate(384,0);a.scale(side*(ship?1.045:local?.94:1),1)
   if(!blink){a.translate(0,439);a.scale(1,focus?.71:ship?.72:local?.94:.86);a.translate(0,-439)}
   fill('#29192d',blink?'M65 441 Q151 462 237 410 Q175 476 65 441':'M66 459 Q93 363 218 391 L244 381 L226 400 L242 397 L214 420 L205 438 L206 412 Q115 378 66 459')
   a.restore()
  }
  if(ship)for(const side of [-1,1])for(let i=0;i<9;i++)oval('#924734a8',384+side*(69+i*14),509+Math.sin(i*7)*11,3,3)
  glow(382,530,34,'#e16d5b88')
  fill('#cf7759','M388 494 L374 533 L394 543 L385 531Z');oval('#fff1d2',383,522,6,3)
  glow(379,618,38,'#ee695439')
  line('#8d3d3e',4.8,smile?'M328 596 Q374 623 449 590':focus?'M343 610 Q381 602 424 607':'M339 602 Q376 612 432 598')
  line('#fff0d8',5,'M367 620 q12 3 21 0')
  map.needsUpdate=true
 }
 const rows=[[1468,2,4,77],[1476,25,34,57],[1498,63,76,35],[1526,92,103,18],[1556,110,115,13],[1598,118,118,11],[1632,119,115,11],[1682,99,102,7],[1715,58,69,4],[1726,1,1,1]]
 const profile=new T.CatmullRomCurve3(rows.map(([z,x,d,y])=>P(x,d,z)))
 surface(head,88,64,(u,t)=>{
  const angle=(u-.5)*Math.PI*2,b=profile.getPoint(t),x=b.x*Math.sin(angle)*(ship?1.065:local?.953:1),z=b.z,k=Math.cos(angle)
  const r=t*(rows.length-1),i=Math.min(Math.floor(r),rows.length-2),o=rows[i][3]+(r-i)*(rows[i+1][3]-rows[i][3])
  const y=o+b.y*k+(k>0?13*Math.exp(-(x*x/250+(z-1543)**2/435))+4*Math.exp(-((z-1512)**2/380+x*x/900)):0)
  return [x,y,z,null,k>0?.5+x/270:u<.5?0:1,(z-1460)/270]
 },new T.MeshBasicMaterial({map,side:T.DoubleSide}))
 // A lock is a cambered ribbon with a crease, a band of reflected sky and an ink edge.
 function lock(o,ps,w,normal,kind=0){
  const curve=new T.CatmullRomCurve3(ps.map(p=>P(...p))),n=P(...normal).normalize()
  const pal=ship?[0x441b2a,0x672030,0x94302a,0xb4452e,0xe68144]:local?[0x100f25,0x231635,0x2e2543,0x423053,0x695574]:kind===2?[0x672a26,0xac4822,0xe1832c,0xffb443,0xffce73]:kind===1?[0x8d4026,0xe79233,0xffbe4d,0xffdb75,0xfff5cb]:[0x7d3526,0xd87429,0xfaa635,0xffcb57,0xffeba0]
  return surface(o,10,27,(u,t,j,i)=>{
   const mid=curve.getPoint(t),a=curve.getTangent(t).cross(n).normalize(),v=2*u-1
   const width=w*(.03+Math.pow(Math.sin(Math.PI*(.07+.93*t)),.71))*(1-.35*t*t)
   mid.addScaledVector(a,width*v).addScaledVector(n,width*.42*(1-v*v))
   const glint=Math.abs(t-.35+.04*v+.012*Math.cos(j*.8))<.052&&j>1&&j<9
   return [...mid.toArray(),pal[j===0?0:j===1||j===10?1:glint?4:j>5?2:3]]
  })
 }
 if(local)return harbour9({actor,role,head,torso,bead,cord,lock,portrait,group})
 bead(head,0xdf8b32,0,-12,1638,142,135,114)
 bead(head,0x9e4528,0,-73,1577,138,99,125)
 for(let i=-8;i<=8;i++){
  const a=i*.21,b=a+.24*Math.sin(i*8),z=1437+22*Math.sin(i*1.74)
  const point=(ar,r,z)=>[Math.sin(ar)*r,-Math.cos(ar)*r-12,z]
  const g=group(head);g.position.z=1.69
  const l=lock(g,[[3,0,1744],point(a-.2,105,1721),point(a,151,1631),point(b,160,1514),point(b+.24,178+21*Math.sin(i*4),z)],43,[Math.sin(a),-Math.cos(a),.22],i%3?0:1)
  l.position.z=-1.69;locks.push(g)
 }
 for(const k of [-1,1]){
  bead(head,0xf7b089,113*k,24,1544,19,17,31)
  bead(head,gold,123*k,40,1527,7,7,7);bead(head,0x109797,123*k,40,1510,6,7,13)
  for(let i=0;i<3;i++){
   const x=(n)=>k*n
   lock(head,[[22,36,1741],[x(98+i*6),64,1702],[x(128+i*8),66-i*18,1617],[x(140+i*6),39-i*8,1527],[x(157+i*10),18-i*6,1480],[x(124+i*22),39,1454+i*15]],27,[k,.82,.18],i===0?1:0)
  }
 }
 for(const [ps,w,k] of [
  [[[34,51,1729],[25,105,1738],[-48,148,1702],[-118,109,1644],[-153,72,1560]],38,0],
  [[[29,84,1717],[-29,144,1678],[-93,137,1622],[-132,98,1603]],29,1],
  [[[37,91,1711],[14,130,1683],[-24,155,1644],[-64,151,1617],[-81,135,1593]],24,0],
  [[[40,100,1708],[82,124,1716],[121,98,1662],[156,46,1625]],36,1],
  [[[36,102,1705],[77,136,1667],[113,113,1638],[145,87,1624]],26,0],
  [[[33,118,1702],[46,145,1667],[78,143,1638],[115,112,1629]],16,1],
  [[[41,114,1713],[41,146,1667],[16,159,1622],[-6,152,1584]],12,1],
  [[[31,88,1722],[4,130,1751],[-83,139,1724],[-157,77,1658]],9,1],
  [[[37,91,1723],[62,85,1763],[115,58,1741],[139,33,1704]],6,1],
  [[[-76,133,1650],[-112,107,1594],[-104,97,1540],[-130,84,1496]],11,0],
  [[[106,111,1645],[115,92,1607],[102,88,1548],[120,67,1527]],9,1]
 ])lock(head,ps,w,[0,1,.34],k)
 for(const dz of [0,12])cord(head,gold,4,[[89,144,1641+dz],[125,122,1636+dz],[150,82,1633+dz]])
 bead(head,ink,117,134,1641,13,7,15);bead(head,light,117,140,1641,9,4,11)
 function badge(o,y,z,w){
  for(const [c,d,r] of [[rust,0,1],[gold,4,.93],[0x722e2c,7,.77],[0x173c58,9,.65],[0x52f0e1,12,.24]])bead(o,c,0,y+d,z,w*r,5,w*r)
  for(const k of [-1,1]){
   cord(o,light,2.4,[[0,y+17,z+27*k],[0,y+17,z]])
   for(let i=0;i<3;i++)cord(o,i?gold:light,3.4,[[k*7,y+15,z-i*6],[k*25,y+11,z+4-i*6],[k*(56-9*i),y,z+18-i*9]])
  }
 }
 badge(torso,151,1361,32)
 for(const k of [-1,1])for(const z of [1207,1260])bead(torso,gold,k*87,z===1207?118:139,z,12,9,11)
 const armour=group(torso,true)
 // ARMOUR
 // Take the Jigsaw steel samples in ring order. Join their edges once, then
 // shade in broad cel bands so the rolled lip survives the field camera.
 function plate(o,rows,arc=Math.PI,limb=null,dark=false){
  const cols=Math.ceil(2*arc*Math.max(...rows.map(r=>r[1]))/4),data=[]
  sweepMold((p,n,c,size,tag)=>data.push({p,n,tag}),rows,{arc,steel:true})
  const count=data.length/(cols+1)-1
  surface(o,cols,count,(s,t,j,i)=>{
   const {p:[x,z,y],n:[a,b,c],tag}=data[i*(cols+1)+j]
   const d=.52*Math.sin((s-.5)*2*arc)+.55*Math.cos((s-.5)*2*arc)+.24*Math.cos(t*4)
   const edge=i<=2||count-i<2||tag||arc<Math.PI&&(j<2||j>cols-2)
   const shadow=i===3||count-i===2||i===8
   const porcelain=dark?[0x1d1d3c,0x333655,0x4e577b,0x6f86a9,0x9aafc9]:[0x515274,0x828ba8,0xb0c3d8,0xe3eced,0xffffed]
   const v=edge?(d>.45?light:d>0?gold:0xbe7325):shadow?0x53354a:porcelain[d<-.28?0:d<.02?1:d<.36?2:d<.76?3:4]
   const r=limb?(z-1000*limb.head.z)/limb.axis.z:0
   return [x+(limb?limb.head.x*1000+limb.axis.x*r:0),y+(limb?limb.head.y*1000+limb.axis.y*r:0),z,v]
  })
 }
 plate(armour,[[1134,126,121,16],[1178,142,140,24],[1288,177,154,34],[1348,164,139,20]],1.88)
 plate(armour,[[1166,146,145,15],[1196,150,146,20],[1215,152,149,20]],1.75,null,true)
 for(const k of [-1,1]){
  const side=k>0?'R':'L'
  for(let i=0;i<3;i++){
   const y=204-i*5,z=1298-21*i
   cord(armour,i===0?gold:0xbb792f,4,[[0,y,z-24],[52*k,y-19,z-9],[95*k,y-30,z+1],[146*k,y-88,z+12]])
  }
  const arm=joint('upperArm'+side),shin=joint('shank'+side),wrist=joint('foreArm'+side)
  const cap=group(arm.bone,true)
  plate(cap,[[1218,89,91,0],[1279,86,96,0],[1342,68,75,0]],Math.PI,arm,true)
  plate(cap,[[1260,107,113,0],[1326,115,112,0],[1386,82,88,0],[1415,35,46,0],[1422,3,3,0]],Math.PI,arm)
  plate(group(shin.bone,true),[[94,53,61,10],[214,68,75,6],[341,83,81,1],[432,85,82,3],[486,89,84,4]],2.17,shin)
  plate(group(wrist.bone,true),[[776,52,56,0],[853,60,61,0],[954,73,74,0],[996,74,78,0]],Math.PI,wrist)
  const wings=group(head,true)
  for(let i=0;i<3;i++){
   const ps=[[k*120,130,1608-i*10],[k*151,101,1627-i*12],[k*(191-i*10),51,1717-i*36]]
   lock(wings,ps,13,[k*.65,1,0],1)
  }
  bead(wings,ink,k*132,128,1610,18,11,21);bead(wings,gold,k*132,136,1610,16,9,18)
  bead(wings,0x146b8e,k*132,144,1610,11,6,13);bead(wings,0x75e5de,k*134,149,1613,6,3,8)
  cord(wings,gold,4,[[0,164,1623],[k*55,166,1655],[k*91,151,1650],[k*129,137,1613]])
  // Bound cloak folds and the cuffs stay with both interpretations.
  cord(torso,0x542042,18,[[k*12,129,1360],[k*90,105,1379],[k*129,42,1399],[k*111,-64,1397],[k*30,-114,1399]])
  cord(torso,0x792d53,10,[[k*12,139,1357],[k*78,130,1362],[k*126,66,1383],[k*129,11,1395]])
  cord(torso,0xf5bc5a,2,[[k*12,148,1353],[k*78,139,1359],[k*126,75,1381],[k*129,19,1393]])
  for(const z of [814,836]){
   const x=k*(277-(z-762)*.27)
   cord(wrist.bone,z===814?gold:rust,6,Array.from({length:21},(_,i)=>[x+46*Math.cos(i*Math.PI/10),47*Math.sin(i*Math.PI/10),z]))
  }
 }
 bead(armour,0xaf6823,0,213,1278,26,8,32);bead(armour,light,0,219,1278,21,6,25)
 bead(armour,0x156188,0,224,1278,15,6,20);bead(armour,0x7ffff4,4,229,1282,7,3,9)
 return {act:perform8(actor,metal,locks,portrait)}
}
