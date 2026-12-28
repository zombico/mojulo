// Combine two chosen camera-pass ranges only if no complete terrain draw was saved.
// Same material, same world coordinates, same triangles. One reusable scratch mesh.
let lastJoined=null
function joinGround(restore){
 const groups=new Map()
 for(const {object:o} of terrainPatches){
  if(!o.visible)continue
  if(!groups.has(o.material))groups.set(o.material,[])
  groups.get(o.material).push(o)
 }
 const options=[...groups.values()].filter(g=>g.length>1).map(g=>g.sort((a,b)=>a.geometry.drawRange.count-b.geometry.drawRange.count))
 if(!options.length)return 0
 const size=g=>g[0].geometry.drawRange.count+g[1].geometry.drawRange.count
 const [a,b]=options.sort((x,y)=>size(x)-size(y))[0]
 const A=a.geometry,B=b.geometry,L=A.attributes.position,R=B.attributes.position
 const key=[A.id,B.id,A.drawRange.start,A.drawRange.count,B.drawRange.start,B.drawRange.count].join('/')
 if(lastJoined?.key!==key){
  lastJoined?.merged.dispose()
  const p=new Float32Array(L.array.length+R.array.length)
  p.set(L.array);p.set(R.array,L.array.length)
  const ix=new Uint16Array(A.drawRange.count+B.drawRange.count)
  ix.set(A.index.array.subarray(A.drawRange.start,A.drawRange.start+A.drawRange.count))
  for(let j=0;j<B.drawRange.count;j++)ix[A.drawRange.count+j]=B.index.array[B.drawRange.start+j]+L.count
  const merged=new T.BufferGeometry()
  merged.setAttribute('position',new T.BufferAttribute(p,3));merged.setIndex(new T.BufferAttribute(ix,1))
  lastJoined={key,merged,bytes:p.byteLength+ix.byteLength}
 }
 a.geometry=lastJoined.merged;b.visible=false
 restore.push(()=>{a.geometry=A;b.visible=true})
 return 1
}
let gasMat,sleeveMat,receipt
const issued=[], grant=m=>{issued.push(m);return m}
const bounds=makeRanges(16)
const logPass=[],realRender=renderer.render.bind(renderer)
renderer.render=(s,c)=>{realRender(s,c);logPass.push([renderer.info.render.triangles,renderer.info.render.calls])}
let pair=null,attachments=[]
function bundle(){
 if(issued.length===0)return
 const [l,r]=issued
 if(!r||l.geometry!==r.geometry||l.material!==r.material)throw Error('Expected paired fittings')
 l.material.vertexShader=l.material.vertexShader.replaceAll('modelMatrix','(modelMatrix*instanceMatrix)')
 pair=new T.InstancedMesh(l.geometry,l.material,2)
 pair.frustumCulled=false
 l.visible=r.visible=false
 attachments=[l,r];issued.length=0;issued.push(pair);world.add(pair)
}
function affordable(){
 const stat={blocks:0,planes:0,repeated:0}, restore=[]
 let freed=0,saved=0,spent=0,calls=0,denied=0
 try{
 if(upgraded){
  for(const {object:o} of terrainPatches){
   if(!o.visible)continue
   const g=o.geometry,[lo,n]=bounds.query(g,frustum.planes,stat)
   const {start,count}=g.drawRange
   restore.push(()=>{g.setDrawRange(start,count);o.visible=true})
   freed+=(g.index.count-n)/3
   if(n)g.setDrawRange(lo,n)
   else {o.visible=false;saved++}
  }
  if(!saved)saved+=joinGround(restore)
  if(pair){
   attachments.forEach((a,i)=>{a.updateWorldMatrix(true,false);pair.setMatrixAt(i,a.matrixWorld)})
   pair.instanceMatrix.needsUpdate=true
  }
  for(const o of issued){
   if(!o.visible)continue
   if(o.layers.mask!==1||Array.isArray(o.material))throw Error('layer')
   const g=o.geometry,cost=Math.min(g.drawRange.count,(g.index||g.attributes.position).count-g.drawRange.start)/3*o.count
   if(calls+1>saved||spent+cost>freed){
    o.visible=false;denied++;restore.push(()=>o.visible=true)
   }else{spent+=cost;calls++}
  }
 }
 renderer.render(world,cam)
 receipt={freed,saved,spent,calls,denied,stat,batchBytes:lastJoined?.bytes??0,cache:bounds.info()}
 }finally{restore.forEach(f=>f())}
}
