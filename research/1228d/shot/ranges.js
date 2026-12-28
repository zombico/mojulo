// For Survey world-space indexed terrain only. One cache per observer.
// The caller must replace geometry or invalidate after edits to positions or indices.
function makeRanges(block=32, margin=.25){
 const cache=new WeakMap()
 let bytes=0, buildMs=0, built=0
 function bounds(g){
  let d=cache.get(g)
  if(d)return d
  const start=performance.now(),a=g.attributes.position.array,indices=g.index.array
  const n=Math.ceil(indices.length/(3*block)), boxes=new Float32Array(n*6),hint=new Int8Array(n).fill(-1)
  for(let j=0;j<n;j++){
   const k=6*j
   boxes.fill(Infinity,k,k+3);boxes.fill(-Infinity,k+3,k+6)
   for(let i=j*3*block;i<Math.min(indices.length,(j+1)*3*block);i++){
    for(let c=0;c<3;c++){
     const p=a[3*indices[i]+c]
     boxes[k+c]=Math.min(boxes[k+c],p);boxes[k+c+3]=Math.max(boxes[k+c+3],p)
    }
   }
  }
  d={n,boxes,hint};cache.set(g,d);bytes+=boxes.byteLength+hint.byteLength;built++
  buildMs+=performance.now()-start
  return d
 }
 // Omit the far plane. Keep anything close to a boundary.
 function query(g,planes,stats,useHint=true){
  const {n,boxes:b,hint}=bounds(g)
  function outside(j){
   const k=j*6,prior=useHint?hint[j]:-1
   stats.blocks++
   for(let i=prior>=0?-1:0;i<6;i++){
    if(i===4||i===prior&&i>=0)continue
    const h=i<0?prior:i,p=planes[h],{x,y,z}=p.normal
    stats.planes++
    if(x*b[k+(x>0?3:0)]+y*b[k+(y>0?4:1)]+z*b[k+(z>0?5:2)]+p.constant < -margin){
     if(i<0)stats.repeated++
     if(useHint)hint[j]=h
     return true
    }
   }
   return false
  }
  let lo=0,hi=n-1
  while(lo<n&&outside(lo))lo++
  if(lo===n)return [0,0]
  while(hi>lo&&outside(hi))hi--
  return [lo*block*3,Math.min((hi+1)*block*3,g.index.count)-lo*block*3]
 }
 return {query,invalidate:g=>cache.delete(g),info:()=>({bytes,buildMs,built})}
}
