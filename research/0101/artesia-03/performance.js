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
