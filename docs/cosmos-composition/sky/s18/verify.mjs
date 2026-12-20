import {route,lower,areas,triangles,step,valid,ceiling,ground,physical} from './model.mjs'
import fs from 'node:fs'
import assert from 'node:assert/strict'
const runs=[]
for(let [name,points] of Object.entries({tower:route,water:lower})){
 for(let reverse of [false,true]){
  let path=reverse?[...points].reverse():points,p=path[0],n=0,minClear=100,maxRise=0,length=0
  assert(valid(p[0],p[2],p[1]))
  for(let i=1;i<path.length;i++){
   let a=path[i-1],b=path[i],len=Math.hypot(b[0]-a[0],b[2]-a[2]),count=Math.ceil(len/.035)
   length+=len
   for(let j=1;j<=count;j++){
    let x=a[0]+(b[0]-a[0])*j/count,z=a[2]+(b[2]-a[2])*j/count,q=step(p,x,z)
    assert(q,'blocked '+[name,i,j,x,z])
    minClear=Math.min(minClear,ceiling(x,z,q[1])-q[1]);maxRise=Math.max(maxRise,Math.abs(q[1]-p[1]))
    p=q;n++
   }
  }
  assert(maxRise<=.20001)
  assert(Math.abs(p[1]-path.at(-1)[1])<.001)
  runs.push({name,reverse,n,length,minClear,maxRise})
 }
}
assert(!valid(12.68,1.03,0));assert(!Number.isFinite(ground(0,3,0)))
const m=physical()
console.log(runs,m.patches.length)
const probes={}
for(let [k,x,z] of [['market',-10.25,-.5],['plaza',17.94,4.18],['under',3,0]]){
 const y=ground(x,z,k==='under'?-4.5:0)
 assert(valid(x,z,y))
 const hits=[]
 for(const p of m.patches){
 const {origin:[a,b,c],u:[d,e,f],v:[g,h,l]}=p,det=d*l-f*g
 if(Math.abs(det)<1e-9)continue
 let u=((x-a)*l-(z-c)*g)/det,v=((z-c)*d-(x-a)*f)/det
 if(u<0||v<0||u>1||v>1||p.corners.length===3&&u+v>1)continue
 hits.push({stateKey:p.stateKey,role:p.role,u,v,height:b+e*u+h*v})
 }
 hits.sort((a,b)=>b.height-a.height)
 const target=hits.find(t=>Math.abs(t.height-y)<1e-5&&t.role==='receiver')
 assert(target,k)
 probes[k]={x,y,z,target,first:hits[0],direct:hits[0]===target}
}
console.log(probes)
assert(probes.plaza.direct&&!probes.market.direct&&!probes.under.direct)
const audit={runs,probes,areas,faces:m.patches.length,receivers:m.patches.filter(p=>p.role==='receiver').length,triangles:triangles.length/9,route,lower}
fs.writeFileSync('Sky-S18-Audit.json',JSON.stringify(audit,null,2))
fs.writeFileSync('Sky-S18-Physical.json',JSON.stringify(m))
