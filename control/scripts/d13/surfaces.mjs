// Geometry-derived metadata only. No mutation of the physical model.
import assert from 'node:assert/strict'
const types=['','crate','timber','floor-finish','masonry','roof-panel','tray','fruit']
const seed=id=>{let h=2166136261;for(const c of id)h=Math.imul(h^c.charCodeAt(0),16777619);return (h>>>0)/4294967296}
const clamp=(v,lo,hi)=>Math.max(lo,Math.min(v,hi))
export function compile(faces,all,landing,src){
 const boxes=new Map(),surfaces=[],records=[],maps=[],offset=faces.length*8
 for(const p of [...all,...landing]){
  const name=p.substrate+(landing.includes(p)?'/after':'')
  if(!boxes.has(name))boxes.set(name,{id:p.substrate,lo:[1e4,1e4,1e4],hi:[-1e4,-1e4,-1e4],stage:landing.includes(p)?2:p.substrate===src?1:0})
  const box=boxes.get(name)
  for(const a of p.corners)for(let j=0;j<3;j++){box.lo[j]=Math.min(a[j],box.lo[j]);box.hi[j]=Math.max(a[j],box.hi[j])}
 }
 const cache=new Map()
 function emit(p){
  if(cache.has(p))return cache.get(p)
  const kind=types.indexOf(p.materialRef),w=Math.hypot(...p.u),h=Math.hypot(...p.v)
  assert(kind>0)
  const W=Math.max(2,Math.min(241,Math.ceil(w*28)+1)),H=Math.max(2,Math.min(241,Math.ceil(h*28)+1))
  const record=[kind,w,h,seed(p.substrate),W,H,offset+maps.length,seed(p.id)]
  const low=[0,1,2].map(j=>Math.min(...p.corners.map(q=>q[j])))
  const high=[0,1,2].map(j=>Math.max(...p.corners.map(q=>q[j])))
  const N=p.outward
  const near=[...boxes.values()].filter(b=>{
   if(b.id===p.substrate)return false
   let facing=0
   for(let j=0;j<3;j++){
    if(b.lo[j]>high[j]+.83||b.hi[j]<low[j]-.83)return false
    facing+=N[j]*((N[j]>0?b.hi[j]:b.lo[j])-p.origin[j])
   }
   return facing>.0001
  }).map(b=>({...b,size:Math.min(.42,Math.sqrt((b.hi[0]-b.lo[0])**2+(b.hi[1]-b.lo[1])**2+(b.hi[2]-b.lo[2])**2)*.24)}))
  for(let v=0;v<H;v++)for(let u=0;u<W;u++){
   const [x,y,z]=p.origin.map((a,j)=>a+p.u[j]*u/(W-1)+p.v[j]*v/(H-1))
   let common=0,old=0,moved=0
   for(const {lo,hi,size,stage} of near){
    const dx=clamp(x,lo[0],hi[0])-x,dy=clamp(y,lo[1],hi[1])-y,dz=clamp(z,lo[2],hi[2])-z
    const d=Math.sqrt(dx*dx+dy*dy+dz*dz)
    if(d>.83||dx*N[0]+dy*N[1]+dz*N[2]<-.001)continue
    const occ=.87*Math.exp(-d/.046)+.45*Math.exp(-d/size)
    if(stage===0)common+=occ
    else if(stage===1)old+=occ
    else moved+=occ
   }
   maps.push(.21+.79*Math.exp(-common-old),.21+.79*Math.exp(-common-moved))
  }
  cache.set(p,record);surfaces.push([p.id,kind,w,h,record[3]])
  return record
 }
 for(const p of faces)records.push(...emit(p))
 for(const p of landing){
  const local=r=>[...r.slice(0,4),r[7]]
  assert.deepEqual(local(cache.get(p)),local(cache.get(all.find(q=>q.id===p.id))))
 }
 return {data:new Float32Array(records.concat(maps)),stats:{triangles:faces.length,patches:surfaces.length,contactSamples:maps.length/2,materials:Object.fromEntries(types.slice(1).map((name,i)=>[name,surfaces.filter(r=>r[1]===i+1).length]))}}
}
