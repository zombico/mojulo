import {oldHouse,layout,walk,budget,stair,stairPlan,cargo,column,nearRect,RULE} from './physical.mjs'
import assert from 'node:assert/strict'
import fs from 'node:fs'
const close=(a,b)=>assert(Math.abs(a-b)<1e-6,a+' != '+b)
const trialHeight=[2.8,3,3.2,3.4].map(h=>{try{return stairPlan(h)}catch(e){return {rise:h,refused:e.message}}})
assert.throws(()=>stairPlan(3.4),/different layout/)
assert.equal(cargo.length,16)
const oldKeys=new Map(cargo.flatMap(g=>g.faces.map(f=>[f.stateKey,f])))
const result=[]
function search(m){
 const encode=(x,z)=>x*1000+z
 let start=[11005,7865,1],pending=[start],seen=new Set(['1/'+encode(...start)])
 // Separate landing and quay components, then require a stair traversal in both directions.
 pending.push([11305,8505,0]);seen.add('0/'+encode(11305,8505))
 let k=0
 for(;k<pending.length;k++){
 let [x,z,l]=pending[k]
 for(let [u,v] of [[x+10,z],[x-10,z],[x,z+10],[x,z-10]]){
 if(u<10905||u>11695||v<7755||v>8505)continue
 const key=l+'/'+encode(u,v)
 if(seen.has(key))continue
 const p=walk(m,u/100,v/100,l)
 if(!p||p.layer!==l)continue
 seen.add(key);pending.push([u,v,l])
 }}
 for(let {stand:[x,z],level:l} of m.assignments){
 assert(walk(m,x,z,l))
 assert(pending.some(([u,v,n])=>l===n&&Math.hypot(x-u/100,z-v/100)<.079),'unreachable '+[x,z,l])
 }
 assert(seen.has('0/'+encode(11005,8315)))
 assert(seen.has('0/'+encode(11305,7755)))
 return pending.length
}
for(let cap=0;cap<=12;cap++){
 let {model:m}=layout(cap),b=budget(m)
 let byId=new Map(m.patches.map(p=>[p.id,p]))
 assert.equal(byId.size,m.patches.length)
 assert.equal(new Set(m.patches.map(p=>p.stateKey)).size,m.patches.length)
 assert.equal(m.assignments.length,16)
 assert.equal(m.assignments.filter(q=>!q.level).length,cap)
 assert.equal(m.patches.filter(p=>oldKeys.has(p.stateKey)).length,oldKeys.size)
 for(let [i,q] of m.assignments.entries()){
 const r=byId.get(q.support),item=cargo.find(a=>a.id===q.id)
 close(r.outward[1],1);close(r.origin[1],q.to[1])
 for(let axis of [0,2]){
  const coords=r.corners.map(p=>p[axis])
  assert(Math.min(...coords)<=q.to[axis]-item.width/2+1e-7 && Math.max(...coords)>=q.to[axis]+item.width/2-1e-7)
 }
 for(let p of item.faces){
  const n=byId.get(p.id);assert.equal(n.stateKey,p.stateKey)
  assert.deepEqual(n.outward,p.outward)
  for(let [j,c] of p.corners.entries())for(let a=0;a<3;a++)close(n.corners[j][a]-c[a],q.delta[a])
 }
 for(let u of m.assignments.slice(i+1))if(u.support===q.support)assert(Math.abs(u.to[2]-q.to[2])>=item.depth)
 }
 for(let i=0;i<2;i++)close(b[i].deck,b[i].unallocated+b[i].structures+b[i].stairArea+b[i].crossing)
 close(b[1].deck+1.2*stair.run,48)
 close(b[0].items+b[1].items,6.88)
 for(let [i,f] of m.floors.entries())for(let g of m.floors.slice(i+1))if(g.level===f.level)assert(Math.min(f.x+f.w,g.x+g.w)-Math.max(f.x,g.x)<1e-7||Math.min(f.z+f.d,g.z+g.d)-Math.max(f.z,g.z)<1e-7)
 for(let f of m.reservations)if(!f.level)assert(f.x+f.w<=112||f.x>=114)
 let samples=0
 for(let j=0;j<=14;j++)for(let k=0;k<=110;k++){
 const x=112.3+j*.1,z=75+k*.1
 assert.equal(walk(m,x,z,0)?.layer,0);samples++
 }
 let headroom=100
 for(let direction of [-1,1]){
 let layer=direction===-1?0:1,last=layer?6.4:3.4
 for(let k=0;k<=92;k++){
 const z=direction===-1?83.3-k*.05:78.7+k*.05
 const next=walk(m,110.05,z,layer)
 assert(next)
 assert(Math.abs(next.y-last)<=.200001)
 if(cap===6&&direction<0){
 const hits=column(m,[110.05,z])
 assert(hits.some(q=>q.up>0&&Math.abs(q.height-next.y)<.0001),'no tread at '+z)
 for(let t of hits)if(t.height>next.y+.05)headroom=Math.min(headroom,t.height-next.y)
 }
 layer=next.layer;last=next.y
 }
 assert.equal(layer,direction===-1?1:0)
 }
 if(cap===6){
 assert(headroom>2.1)
 let clear=100
 for(let x of [112,112.3,113,113.7,114])for(let k=0;k<=60;k++){
 let hits=column(m,[x,78+k*.1])
 for(let t of hits)if(t.height>3.41)clear=Math.min(clear,t.height-3.4)
 }
 console.log('min walk clearance',clear,'stair',headroom)
 assert(clear>=2.4)
 fs.writeFileSync('Sky-S14-Physical.json',JSON.stringify(m))
 }
 result.push({cap,budget:b,items:m.assignments.length,samples,reachableCells:search(m)})
}
fs.writeFileSync('Sky-S14-Audit.json',JSON.stringify({profile:RULE,trialHeight,keys:oldKeys.size,result},null,2))
console.log('PASS',result.length,oldKeys.size,trialHeight)
import {floorPlate,checkClaims} from './physical.mjs'
const parent=[0,0,10,8],holes=[{id:'stair',rect:[1,1,1,5]},{id:'shaft',rect:[6,3,2,2]}]
close(floorPlate(parent,holes).area,71)
assert.throws(()=>checkClaims(parent,[holes[0],{id:'seat',rect:[1,4,1,1]}]),/overlaps/)
assert.throws(()=>floorPlate(parent,[{id:'overrun',rect:[9,1,2,1]}]),/exceeds/)
assert.throws(()=>checkClaims(parent,[holes[0],holes[0]]),/Duplicate/)
close(checkClaims(parent,[{id:'one',rect:[0,0,5,8]},{id:'two',rect:[5,0,5,8]}]),0)
