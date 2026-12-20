// Adapted from the D09 surface sampler shipped with Sky S19. Frame: metres, +Y up.
import {mountRetention,prepareRetention} from './retention.js'
// Conservative receiver bounds from S19 rain.mjs. Only direct vertical rain.
function bounds(p) {
  const xs=p.corners.map(c=>c[0]),ys=p.corners.map(c=>c[1]),zs=p.corners.map(c=>c[2])
  return [Math.min(...xs),Math.max(...xs),Math.min(...zs),Math.max(...zs),Math.min(...ys),Math.max(...ys)]
}
export function vertical(patches) {
  const receivers=patches.filter(p=>p.role==='receiver').map(bounds)
  return patches.filter(p=>{
    if(p.role==='receiver')return true
    if(Math.abs(p.u[0]*p.v[2]-p.u[2]*p.v[0])<1e-10)return false
    const [l,r,t,b,,h]=bounds(p)
    return receivers.some(([L,R,T,B,Y])=>h>=Y-1e-6&&l<=R+1e-6&&r>=L-1e-6&&t<=B+1e-6&&b>=T-1e-6)
  })
}
const size=v=>Math.max(1,Math.ceil(Math.hypot(...v)*40-1e-7))
export const dims=p=>[size(p.u),size(p.v)]
const index=(x,z)=>Math.floor(x*4)*4096+Math.floor(z*4)
export function intersections(patches){
 const bins=new Map()
 for(const p of patches){
  const [x,y,z]=p.origin,[a,b,c]=p.u,[d,e,f]=p.v,D=a*f-c*d
  if(Math.abs(D)<1e-10)continue
  const X=p.corners.map(v=>v[0]*4),Z=p.corners.map(v=>v[2]*4)
  for(let i=Math.floor(Math.min(...X));i<=Math.floor(Math.max(...X));i++)
   for(let j=Math.floor(Math.min(...Z));j<=Math.floor(Math.max(...Z));j++){
    const key=i*4096+j
    if(!bins.has(key))bins.set(key,[])
    bins.get(key).push({p,x,y,z,a,b,c,d,e,f,D})
   }
 }
 return (X,Z)=>{
  let max=-Infinity,hit=null
  for(const {p,x,y,z,a,b,c,d,e,f,D} of bins.get(index(X,Z))||[]){
   const u=((X-x)*f-(Z-z)*d)/D,v=((Z-z)*a-(X-x)*c)/D
   if(u< -1e-8||v< -1e-8||u>1.00000001||v>1.00000001||p.corners.length===3&&u+v>1.00000001)continue
   const h=y+b*u+e*v
   if(h>max+1e-8||Math.abs(h-max)<1e-8&&p.id<hit.id){max=h;hit=p}
  }
  return hit
 }
}
const retention=prepareRetention({strips:[{matter:'sandstone',capacity:.003}],uptake:.0005,evaporation:.00005},1)
// Each trial begins with a dry receiver. Do not reuse moisture across forks.
export function receiver(p, access) {
  const [w,h]=dims(p)
  if (!(p.areaM2>0 && Number.isFinite(p.areaM2)) || access.length!==w*h)
    throw Error('Invalid receiver dimensions')
  const depth=new Float64Array(w*h)
  const store=mountRetention({nx:w,ny:h,cell:Math.sqrt(p.areaM2/(w*h)),retention},depth)
  return {p,depth,access,store,w,h}
}
export function mount(patches){
 const column=intersections(vertical(patches)),stores=new Map()
 for(const p of patches){
  if(p.role!=='receiver'||p.outward[1]<=1e-8)continue
  const [w,h]=dims(p),access=new Uint8Array(w*h)
  if(!p.stateKey||stores.has(p.stateKey))throw Error('Invalid receiver key')
  for(let j=0;j<h;j++)for(let i=0;i<w;i++){
   const s=(i+.5)/w,t=(j+.5)/h
   access[i+j*w]=+(column(p.origin[0]+p.u[0]*s+p.v[0]*t,p.origin[2]+p.u[2]*s+p.v[2]*t)===p)
  }
  stores.set(p.stateKey,receiver(p,access))
 }
 return stores
}
export function step(stores){
 for(const {store,depth,access} of stores.values()){
  for(let i=0;i<depth.length;i++)depth[i]=access[i]*.001
  store.step(20)
 }
}
