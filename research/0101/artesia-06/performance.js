// Keep the rig and its wardrobe separate from the actor's story state.
const castCache=new Map()
function bytes(b){
 if(Uint8Array.fromBase64)return Uint8Array.fromBase64(b)
 const raw=atob(b),a=new Uint8Array(raw.length)
 for(let i=0;i<a.length;i++)a[i]=raw.charCodeAt(i)
 return a
}
async function materialize(id){
 if(castCache.has(id))return castCache.get(id)
 const zip=new Blob([bytes(outfits[id])]).stream().pipeThrough(new DecompressionStream('gzip'))
 const row=await new Response(zip).json(),geo=new T.BufferGeometry()
 const p=row.skin
 geo.setAttribute('position',new T.BufferAttribute(new Float32Array(bytes(p.pos).buffer),3))
 geo.setAttribute('color',new T.BufferAttribute(bytes(p.col),3,true))
 geo.setAttribute('skinIndex',new T.BufferAttribute(bytes(p.jnt),4))
 geo.setAttribute('skinWeight',new T.BufferAttribute(bytes(p.wq),4,true))
 const clips={}
 for(const [key,[n,duration,scale,data]] of Object.entries(row.clips)){
  const q=new Int16Array(bytes(data).buffer)
  if(q.length!==row.bones.length*n*7)throw Error(id+' '+key)
  clips[key]={n,duration,scale,q}
 }
 const index=Object.fromEntries(row.bones.map((b,i)=>[b.id,i]))
 const cached={id,geo,bones:row.bones,index,clips,height:row.h}
 castCache.set(id,cached);return cached
}
const outfitsFor={guard:['artesia','road'],parade:['parade','paradeRoad'],tide:['tide','tideRoad']}
let uniform='guard',inspectCast='',angle=0,detail=true
for(const id of ['artesia','road','carys','captain','escort','ramba'])await materialize(id)
function figurePlayer(parent,id){
 const record=castCache.get(id),set=record.bones,root=new T.Group();parent.add(root)
 root.rotation.x=-Math.PI/2
 const ones=new T.Vector3(1,1,1),off=new T.Vector3()
 const states=set.map(({id,head,tail})=>{
  const bone=new T.Bone();bone.matrixAutoUpdate=false;root.add(bone)
  return {id,bone,head:new T.Vector3(...head),axis:new T.Vector3(...tail).sub(new T.Vector3(...head)),q:new T.Quaternion(),p:new T.Vector3()}
 })
 const at=name=>states[record.index[name]]
 const skin=new T.SkinnedMesh(record.geo,new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide}))
 if(id==='road'||id==='artesia'){
  // Swept panels share the head bone, so they follow the actual cut and guard.
  const hair=[],tints=[]
  function strand(a,w,drop,sweep,seed){
   const point=(f,b,r,z)=>[Math.sin(a+b*w+sweep*f)*r+.023*f*f,-Math.cos(a+b*w+sweep*f)*r-.012*f,z]
   const rows=[[0,.045,1.731,.74],[.32,.139,1.684,1],[.55,.17,1.589,1],[.84,.173,1.493,.81],[1,.185,drop,0]]
   const row=rows.map(([f,r,z,m])=>[-1,0,1].map(b=>point(f,b*m,r+(b===0?.013:0),z)))
   for(let j=0;j<4;j++)for(let b=0;b<2;b++){
    const v=[row[j][b],row[j+1][b],row[j+1][b+1],row[j][b],row[j+1][b+1],row[j][b+1]]
    const c=new T.Color(j===1&&seed%3?b?0xffda79:0xe8aa46:j===0?0xffdc80:b?0xe7b045:0xcd8d38)
    for(const p of v){hair.push(...p);tints.push(c.r,c.g,c.b)}
   }
  }
  for(let i=-6;i<=6;i++)strand(i*.278,.173,1.423+.026*Math.sin(i*4.13+2.3),.16+.076*Math.cos(i*1.72),i)
  const locks=new T.BufferGeometry()
  locks.setAttribute('position',new T.Float32BufferAttribute(hair,3))
  locks.setAttribute('color',new T.Float32BufferAttribute(tints,3))
  at('head').bone.add(new T.Mesh(locks,new T.MeshBasicMaterial({side:T.DoubleSide,vertexColors:true})))
  // Rest-space applique. The lining, repaired hem and embroidery bend with the cape bones.
  skin.material.customProgramCacheKey=()=> 'guard-cel-5'
  skin.material.onBeforeCompile=shader=>{
   shader.vertexShader='varying vec3 rest; varying float cape;\n'+shader.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nrest=position;cape=step(58.5,skinIndex.x);')
   shader.fragmentShader='varying vec3 rest; varying float cape;\n'+shader.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
   vec3 ink=diffuseColor.rgb;
   if(cape>.52){
    vec2 q=vec2(abs(rest.x),rest.z-1.196);
    float r=length(q);
    vec3 gilt=vec3(1.,.64,.20);
    bool wing=q.x>.05&&q.x<.208&&abs(q.y-(q.x-.09)*.39)<.039*(1.-q.x*1.9)&&abs(q.y-(q.x-.09)*.39+.005)>.004;
    bool star=pow(q.x/.124,.5)+pow(abs(q.y)/.153,.5)<1.;
    float seam=rest.z-.939-.024*cos(rest.x*17.);
    diffuseColor.rgb=ink.g<.16?mix(ink,vec3(.157,.032,.122),.56):ink;
    if(wing||star||abs(r-.072)<.007||(abs(seam)<.006&&mod(q.x+seam,.032)<.021))diffuseColor.rgb=gilt;
   }else if(rest.z>1.47&&ink.r>ink.g*1.33&&ink.g>ink.b*2.05){
    diffuseColor.rgb=mix(ink,vec3(1.,.54,.079),.28);
   }else if(rest.z<1.47&&ink.r>ink.g*3.0&&ink.b<ink.r*.46)diffuseColor.rgb*=vec3(1.31,1.04,1.27);
   `)
  }
 }
 skin.frustumCulled=false;root.add(skin)
 const skeleton=new T.Skeleton(states.map(x=>x.bone),states.map(()=>new T.Matrix4()))
 skin.bind(skeleton,new T.Matrix4())
 const qa=new T.Quaternion(),qb=new T.Quaternion()
 function sample(body,name,step,loop=true){
  const {n,scale,q}=body.clips[name]
  const time=loop?step%1*n:Math.min(1,Math.max(0,step))*(n-1)
  const left=Math.floor(time),right=loop?(left+1)%n:Math.min(n-1,left+1),u=time-left
  for(const a of states){
   const k=body.index[a.id]
   if(k==null)continue
   const lo=(left*body.bones.length+k)*7,hi=(right*body.bones.length+k)*7
   qa.fromArray(q,lo).normalize();qb.fromArray(q,hi).normalize()
   a.q.copy(qa).slerp(qb,u)
   a.p.fromArray(q,lo+4).lerp(off.fromArray(q,hi+4),u).multiplyScalar(scale)
  }
 }
 function stride(t){
  const frame=motion.frames[t%motion.frames.length],V=a=>new T.Vector3(...a)
  let anchor=-Infinity
  for(const side of ['L','R']){
   const hip=V(frame['hip'+side]),knee=V(frame['hinge'+side]),ankle=V(frame['ankle'+side]),toe=V(frame['toe'+side])
   const upper=at('thigh'+side),lower=at('shank'+side),foot=at('foot'+side),end=at('toes'+side)
   const pre=upper.q.clone(),delta=new T.Quaternion()
   const point=(a,to)=>a.q.setFromUnitVectors(a.axis.clone().normalize(),to.normalize())
   point(upper,knee.sub(hip))
   lower.p.copy(upper.axis).applyQuaternion(upper.q).add(upper.p)
   point(lower,ankle.clone().sub(V(frame['hinge'+side])))
   foot.p.copy(lower.axis).applyQuaternion(lower.q).add(lower.p)
   const pitch=Math.atan2(toe.z-ankle.z,toe.y-ankle.y)-Math.atan2(foot.axis.z,foot.axis.y)
   foot.q.setFromAxisAngle(new T.Vector3(1,0,0),pitch)
   end.p.copy(foot.axis).applyQuaternion(foot.q).add(foot.p);end.q.copy(foot.q)
   const k=at('kneeFold'+side),h=at('hipFold'+side)
   if(k){k.q.copy(upper.q).slerp(lower.q,.5);k.p.copy(lower.p)}
   if(h){delta.copy(upper.q).multiply(pre.invert());h.q.premultiply(new T.Quaternion().slerp(delta,.45));h.p.copy(upper.p)}
   anchor=Math.max(anchor,Math.max(.034,ankle.z-.036)-foot.p.z)
  }
  for(const a of states)a.p.z+=anchor
 }
 function play(key,phase,loop,t,flash){
  let source=record
  if(!record.clips[key]){
   source=castCache.get('artesia')
   sample(record,'idle',t/150)
  }
  if(source.clips[key])sample(source,key,phase,loop)
  else sample(record,'idle',t/150)
  if(key==='forward'&&outfitsFor[uniform].includes(id))stride(t)
  for(const a of states){
   off.copy(a.head).applyQuaternion(a.q).negate().add(a.p)
   a.bone.matrix.compose(off,a.q,ones);a.bone.matrixWorldNeedsUpdate=true
  }
  skin.material.color.setRGB(1+(flash||0)*.08,1,1)
 }
 return {root,play,at,skin,height:record.height}
}
