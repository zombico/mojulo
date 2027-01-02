// One indexed surface per garment. Rest coordinates in millimetres.
function tailor9(T,record,role){
 const hero=role==='artesia',ship=role==='morwen',f=hero?1:1.035
 const pos=[],rgb=[],bones=[],weights=[],tri=[]
 const tone=c=>new T.Color(c)
 const smooth=x=>{x=Math.max(0,Math.min(1,x));return x*x*(3-2*x)}
 const blend=(a,b,t)=>[[a,1-t],[b,t]]
 function vertex(x,y,z,c,ws){
  pos.push(x*.001,y*.001,z*.001);rgb.push(...c.toArray())
  for(let i=0;i<4;i++){const [id,w]=ws[i]||[0,0];bones.push(typeof id==='number'?id:record.index[id]);weights.push(w)}
  return pos.length/3-1
 }
 const quad=(a,b,c,d)=>tri.push(a,b,c,a,c,d)
 function shell(rows,skin,tint,n=32){
  const points=rows.map(([z,x,y,v=0,u=0])=>[u,v,z,x,y])
  const curve=new T.CatmullRomCurve3(points.map(a=>new T.Vector3(...a.slice(0,3))))
  const size=new T.CatmullRomCurve3(points.map(a=>new T.Vector3(a[3],a[4],0)))
  const m=(rows.length-1)*4
  for(let i=0;i<=m;i++){
   const {x:u,y:v,z}=curve.getPoint(i/m),r=size.getPoint(i/m)
   for(let j=0;j<n;j++){
    const a=j*2*Math.PI/n,s=Math.sin(a),k=Math.cos(a),x=u+r.x*s,y=v+r.y*k
    const c=tone(tint(z,k,s,x)).multiplyScalar(.66+.26*k+.16*s+.11*Math.exp(-13*(s-.54)**2))
    const id=vertex(x,y,z,c,skin(z,s,k))
    if(i){const next=j===n-1?id-n+1:id+1;quad(id-n,id,next,next-n)}
   }
  }
 }
 const navy=0x202043,boot=ship?0x552e28:0x402236,gold=0xf6b557,cream=0xffedc9
 const coat=hero?0xb62440:ship?0x9c4e2b:0x124761,shirt=hero?0x8f203e:ship?0xd06339:cream
 const seam=hero?0xffb74d:ship?0xffbe70:0x64dcbe
 function body(z,s){
  const t=smooth((z/f-998)/223)
  if(z<1000*f){
   const l=smooth((1000-z/f)/162)
   return [['pelvis',1-l],['thighL',l*smooth(.5-s)],['thighR',l*smooth(.5+s)]]
  }
  return blend('lumbar','torso',t)
 }
 const size=hero?1:ship?1.21:1.12
 const scaled=rows=>rows.map(([z,w,d,y])=>[z*f,w*size,d*(hero?1:1.08),y])
 shell(scaled([[757,224,178,45],[763,229,182,45],[790,224,180,45],[859,208,169,43],[955,173,142,32],[1030,138,115,17],[1085,126,109,15],[1150,122,115,15],[1230,154,133,16],[1294,171,140,13],[1340,177,111,5],[1377,142,85,0],[1401,64,62,0]]),body,(h,k,s)=>{
  const z=h/f
  if(z<779)return z>761?seam:boot
  if(z<808)return hero?0x78203d:navy
  if(ship&&k<.56&&z>1090)return shirt
  if(!hero&&!ship&&z>1110&&k>.83)return cream
  if(Math.abs(s)<.032&&k>0&&hero)return 0x64152f
  return coat
 },64)
 shell(scaled([[1012,140,117,17],[1018,146,121,17],[1030,146,122,17],[1083,136,118,16],[1093,131,114,16]]),body,z=>z/f<1028||z/f>1080?gold:boot)
 shell([[1366,62,65,0],[1410,55,55,0],[1468,46,48,3],[1510,49,46,6],[1530,57,58,9]],z=>blend('neck','head',smooth((z-1430)/94)),()=>ship?0xce7f5a:0xffbf8e)
 shell([[1350,105,104,1],[1381,111,102,0],[1401,102,90,0],[1423,83,83,0],[1443,81,85,0],[1448,69,69,0]],()=>[['torso',1]],z=>z>1436?seam:hero?0x572346:ship?0x922733:0x117977)
 for(const sign of [-1,1]){
  const side=sign>0?'R':'L',up='upperArm'+side,lo='foreArm'+side,thigh='thigh'+side,shin='shank'+side,foot='foot'+side
  const joint=id=>record.bones[record.index[id]].head.map(p=>p*1000)
  function axis(a,b,z){
   const t=(z-a[2])/(b[2]-a[2])
   return [a[1]*(1-t)+b[1]*t,a[0]*(1-t)+b[0]*t]
  }
  const hand=joint('hand'+side),elbow=joint(lo),arm=joint(up)
  const sleeve=rows=>rows.map(([z,w,d])=>{
   const h=z>=1021?elbow[2]+(z-1021)*(arm[2]-elbow[2])/311:hand[2]+(z-762)*(elbow[2]-hand[2])/259
   return [h,w,d,...(h>elbow[2]?axis(elbow,arm,h):axis(hand,elbow,h))]
  })
  const armSkin=z=>blend(lo,up,smooth(.5+(z-elbow[2])/143))
  shell(sleeve([[749,32,30],[773,40,37],[815,40,41],[894,48,49],[957,53,55],[1003,52,50],[1021,57,58],[1086,62,61],[1176,59,65],[1244,75,77],[1310,87,86],[1356,77,77],[1390,46,49],[1399,2,3]]),armSkin,z=>z<elbow[2]-57?boot:shirt)
  shell(sleeve([[786,41,42],[797,47,47],[829,46,46],[934,61,60],[972,61,65],[980,54,58]]),armSkin,z=>{
   const u=(z-hand[2])/(elbow[2]-hand[2])
   return u<.2||u>.76||Math.abs(u-.31)<.025?gold:hero?0x542037:coat
  })
  const hip=joint(thigh),knee=joint(shin),ankle=joint(foot)
  const leg=rows=>rows.map(([z,w,d])=>[z*f,w,d,...(z*f>knee[2]?axis(knee,hip,z*f):axis(ankle,knee,z*f))])
  const legSkin=z=>blend(shin,thigh,smooth(.5+(z-knee[2])/159))
  shell(leg([[72,37,46],[201,50,55],[342,64,66],[429,55,54],[506,53,60],[563,58,61],[671,65,67],[756,62,62],[809,58,55],[847,46,42]]),legSkin,()=>navy)
  shell(leg([[45,42,50],[85,45,51],[146,42,50],[235,55,58],[321,65,70],[398,65,62],[434,70,70],[451,72,74],[463,58,62]]),()=>[[shin,1]],z=>z/f>437||Math.abs(z/f-164)<10?seam:z/f>390?0x723a32:boot)
  shell([[3,43,95,48,ankle[0]],[10,52,113,51,ankle[0]],[24,54,115,52,ankle[0]],[46,53,109,48,ankle[0]],[67,49,91,32,ankle[0]],[94,44,55,6,ankle[0]],[123,35,43,0,ankle[0]]],()=>[[foot,1]],z=>z<23?0x21172c:boot)
 }
 if(hero){
  for(let i=0;i<=34;i++)for(let j=0;j<=60;j++){
   const u=j/60,t=i/34,x=2*u-1,q=u*4.9999,r=t*1.9999,a=Math.floor(q),b=Math.floor(r)
   const id=59+3*a+b,du=q-a,dv=r-b
   const z=1410-504*t+20*t*t*Math.cos(x*5),w=89+204*Math.sin(t*1.45)**.61
   const y=-122-103*Math.sin(t*1.69)+x*x*83*t+9*Math.cos(16*x)*t
   const c=tone(j<2||j>58||i===34?gold:0x681f46).multiplyScalar(.78+.22*Math.cos(16*x))
   const k=vertex(-w*x-24*t,y,z,c,[[id,(1-du)*(1-dv)],[id+3,du*(1-dv)],[id+1,(1-du)*dv],[id+4,du*dv]])
   if(i&&j)quad(k-62,k-61,k,k-1)
  }
 }
 // Keep authored finger weights, including any weapon held by the hand.
 const {position:p,skinIndex:j,skinWeight:w,color:c}=record.geo.attributes
 for(let i=0;i<p.count;i+=3){
  if(!/^(hand|thumb|index|middle|ring|little)/.test(record.bones[j.getX(i)].id))continue
  for(let k=i;k<i+3;k++){
   const old=new T.Color().fromBufferAttribute(c,k)
   const tint=hero&&p.getZ(k)<.806&&Math.abs(p.getX(k))<.4?new T.Color(boot).multiplyScalar(.65+old.r*.63):old
   tri.push(vertex(p.getX(k)*1000,p.getY(k)*1000,p.getZ(k)*1000,tint,[0,1,2,3].map(l=>[j.getComponent(k,l),w.getComponent(k,l)])))
  }
 }
 const g=new T.BufferGeometry()
 for(const [name,arr,n] of [['position',pos,3],['color',rgb,3],['skinWeight',weights,4],['skinIndex',bones,4]])
  g.setAttribute(name,name==='skinIndex'?new T.Uint16BufferAttribute(arr,n):new T.Float32BufferAttribute(arr,n))
 g.setIndex(tri);g.computeVertexNormals()
 return g
}
