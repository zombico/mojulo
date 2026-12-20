import fs from 'node:fs'
import assert from 'node:assert/strict'
import {dims} from './D09/control/lib/graph/rupa/surface-retention.mjs'
const read=n=>JSON.parse(fs.readFileSync('Sky-S18-'+n+'.json'))
const full=read('Physical'),reduced=read('Rain'),keys=new Set(reduced.patches.map(p=>p.stateKey))
const receivers=full.patches.filter(p=>p.role==='receiver')
let count=0,wet=0
// Batch by receiver instead of retaining separate object graphs for every river and cliff bin.
for(const r of receivers){
 assert(keys.has(r.stateKey))
 const xs=r.corners.map(c=>c[0]),zs=r.corners.map(c=>c[2]),l=Math.min(...xs)-1e-6,h=Math.max(...xs)+1e-6,t=Math.min(...zs)-1e-6,b=Math.max(...zs)+1e-6
 const [w,d]=dims(r),n=w*d,F=new Uint8Array(n),G=new Uint8Array(n)
 const X=new Float64Array(n),Z=new Float64Array(n),Y=new Float64Array(n)
 for(let j=0;j<d;j++)for(let i=0;i<w;i++){
  const u=(i+.5)/w,v=(j+.5)/d
  ;[X,Y,Z].forEach((arr,k)=>arr[j*w+i]=r.origin[k]+u*r.u[k]+v*r.v[k])
 }
 for(let p of full.patches){
  if(p===r||p.corners.every(c=>c[0]<l)||p.corners.every(c=>c[0]>h)||p.corners.every(c=>c[2]<t)||p.corners.every(c=>c[2]>b))continue
  const [x,y,z]=p.origin,[a,e,c]=p.u,[f,g,q]=p.v,D=a*q-f*c
  if(Math.abs(D)<1e-10)continue
  const keep=keys.has(p.stateKey)
  for(let i=0;i<n;i++){
   if(G[i])continue
   let u=((X[i]-x)*q-(Z[i]-z)*f)/D,v=((Z[i]-z)*a-(X[i]-x)*c)/D
   if(u< -1e-8||v< -1e-8||u>1.00000001||v>1.00000001||p.corners.length===3&&u+v>1.00000001)continue
   let gap=y+e*u+g*v-Y[i]
   if(gap>1e-8||Math.abs(gap)<=1e-8&&p.id<r.id){F[i]=1;if(keep)G[i]=1}
  }
 }
 assert.deepEqual(F,G,r.id)
 count+=n;wet+=F.reduce((s,v)=>s+1-v,0)
}
const result={full:full.patches.length,vertical:keys.size,receivers:receivers.length,count,exposed:wet,differences:0}
fs.writeFileSync('Comparison.json',JSON.stringify(result,null,2));console.log(result)
