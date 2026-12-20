import {briefs,oldHouse,layout,walk,budget,stair,stairPlan,cargo,column,nearRect,RULE} from './physical.mjs'
import assert from 'node:assert/strict'
import fs from 'node:fs'
const close=(a,b)=>assert(Math.abs(a-b)<1e-6,a+' != '+b)
assert.equal(cargo.length,16)
const oldKeys=new Map(cargo.flatMap(g=>g.faces.map(f=>[f.stateKey,f])))
const result=[]
function search(m){
 const encode=(x,z)=>x*1000+z
 let start=[Math.round((m.stairs?.x||0)*100),7865,1],pending=m.stairs?[start]:[],seen=new Set(['1/'+encode(...start)])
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
 if(m.stairs)assert(seen.has('0/'+encode(Math.round((m.stairs?.x||0)*100),8315)))
 assert(seen.has('0/'+encode(11305,7755)))
 return pending.length
}

const frames=[]
for(let side of [-1,1])assert.throws(()=>layout(2,side,10.8),/No compatible/)
for(let index=0;index<3;index++)for(let side of [-1,1])for(let opening of index===2?[3.6,5.4,7.2]:[0]){
 const {model:m}=layout(index,side,opening),b=budget(m),stair=m.stairs
 const isDefault=side===briefs[index].edge&&opening===briefs[index].opening
 if(m.voidRect)assert.equal(walk(m,113,81,1),null)
 let byId=new Map(m.patches.map(p=>[p.id,p]))
 assert.equal(byId.size,m.patches.length)
 assert.equal(new Set(m.patches.map(p=>p.stateKey)).size,m.patches.length)
 assert.equal(m.assignments.length,16)
 assert.equal(m.assignments.filter(q=>!q.level&&q.kind==="crate").length,m.decision.down)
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

  for(let a=0;a<3;a++){
   const sign=q.rotationQuaternionXYZW[1]&&a!==1?-1:1
   for(let key of ['u','v','outward'])close(n[key][a],sign*p[key][a])
   const tr=x=>q.to[a]+sign*(x-q.from[a])
   close(n.origin[a],tr(p.origin[a]))
   for(let [j,c] of p.corners.entries())close(n.corners[j][a],tr(c[a]))
  }
  if(p.id==='ochre/04/rack/tier-3/crate-1/top'){
    const uv=[.55,.37],point=f=>f.origin.map((x,i)=>+(x+.55*f.u[i]+.37*f.v[i]).toFixed(6))
    frames.push({revision:m.physicalRevision,isDefault,stateKey:p.stateKey,uv,before:point(p),after:point(n),...q})
  }
 }
 for(let u of m.assignments.slice(i+1))if(u.support===q.support)assert(Math.abs(u.to[2]-q.to[2])>=item.depth)
 }
 for(let t of b)close(t.deck,t.unallocated+t.structures+t.stairArea+t.crossing)
 if(stair)close(b[1].deck+1.2*stair.run+opening,48)
 close(b.reduce((a,t)=>a+t.items,0),6.88)
 for(let [i,f] of m.floors.entries())for(let g of m.floors.slice(i+1))if(g.level===f.level)assert(Math.min(f.x+f.w,g.x+g.w)-Math.max(f.x,g.x)<1e-7||Math.min(f.z+f.d,g.z+g.d)-Math.max(f.z,g.z)<1e-7)
 for(let f of m.reservations)if(!f.level)assert(f.x+f.w<=112||f.x>=114)
 let samples=0
 for(let j=0;j<=14;j++)for(let k=0;k<=110;k++){
 const x=112.3+j*.1,z=75+k*.1
 assert.equal(walk(m,x,z,0)?.layer,0);samples++
 }
 let headroom=100
 if(stair)for(let direction of [-1,1]){
 let layer=direction===-1?0:1,last=layer?6.4:3.4
 for(let k=0;k<=92;k++){
 const z=direction===-1?83.3-k*.05:78.7+k*.05
 const next=walk(m,stair.x,z,layer)
 assert(next)
 assert(Math.abs(next.y-last)<=.200001)
 if(direction<0){
 const hits=column(m,[stair.x,z])
 assert(hits.some(q=>q.up>0&&Math.abs(q.height-next.y)<.0001),'no tread at '+z)
 for(let t of hits)if(t.height>next.y+.05)headroom=Math.min(headroom,t.height-next.y)
 }
 layer=next.layer;last=next.y
 }
 assert.equal(layer,direction===-1?1:0)
 }
 if(stair){
 assert(headroom>2.1)
 }
 let clear=100
 for(let x of [112,112.3,113,113.7,114])for(let k=0;k<=60;k++){
 let hits=column(m,[x,78+k*.1])
 for(let t of hits)if(t.height>3.41)clear=Math.min(clear,t.height-3.4)
 }
 console.log('min walk clearance',clear,'stair',headroom)

 assert(clear>=2.4)
 if(isDefault)fs.writeFileSync('Sky-S15-'+['Auction','Customs','Court'][index]+'.json',JSON.stringify(m))
 result.push({revision:m.physicalRevision,isDefault,decision:m.decision,budget:b,items:m.assignments.length,samples,reachableCells:search(m),clearance:clear,stairClearance:stair?headroom:null})
}
assert.equal(frames.length,10)
fs.writeFileSync('Sky-S15-Audit.json',JSON.stringify({profile:RULE,keys:oldKeys.size,refusedBothSides:10.8,result},null,2))
fs.writeFileSync('Sky-S15-Frames.json',JSON.stringify({source:'S12 intact',frames},null,2))
console.log('PASS',result.length,oldKeys.size)
