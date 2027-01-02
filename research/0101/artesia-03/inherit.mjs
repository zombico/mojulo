// Compare the compiled appearances in their own coordinate system.
// Sample a steady Groundfall cycle at the coast's normal running speed.
import {createMotion,advanceMotion} from './prior/shrine/motion.mjs'
import {pose} from './prior/shrine/mesh.mjs'
import {readFileSync,writeFileSync} from 'node:fs'
import assert from 'node:assert/strict'
const model=JSON.parse(readFileSync('prior/return/shapes.json')).find(m=>m.name==='athletic')
const g=createMotion(model),[plain,cel]=model.forms
function radius(view,ids){
 const points=ids.map(i=>[0,1,2].map(j=>view.v[i*10+j]/4))
 const c=points.reduce((a,p)=>a.map((v,k)=>v+p[k]/ids.length),[0,0,0])
 return Math.sqrt(points.reduce((a,p)=>a+p.reduce((q,v,k)=>q+(v-c[k])**2,0),0)/ids.length)
}
const rings=Object.fromEntries(['arm','leg'].map(region=>[region,model.joints[0][region].map(({r,ids})=>{
 const a=radius(plain,ids),b=radius(cel,ids)
 assert.ok(a>0&&b>0)
 return [r,a,b,b/a].map(x=>+x.toFixed(5))
})]))
const frames=[]
let last=0,collect=false
for(let t=1;t<240;t++){
 advanceMotion(g,{x:0,y:t*.092,yaw:0})
 if(t>87&&last>g.phase){if(collect)break;collect=true}
 last=g.phase
 if(!collect)continue
 const v=pose(cel,model,g.p,true,true)
 assert(v.every(Number.isFinite))
 const sample={phase:g.phase}
 for(const s of ['L','R']){
  for(const id of ['hip','knee','ankle','toe'])sample[id+s]=g.p[id+s].map(n=>+(n/1000).toFixed(6))
  sample[s]=g.feet[s].down
  const rows=model.joints.find(j=>j.s===s).leg
  const ids=rows.find(r=>r.r===6).ids
  sample['hinge'+s]=[0,1,2].map(k=>+(ids.reduce((a,i)=>a+v[i*10+k],0)/ids.length/1000).toFixed(6))
 }
 frames.push(sample)
}
assert(frames.length>15)
console.log(frames.length,'frames',rings.leg.slice(0,4))
writeFileSync('motion.json',JSON.stringify({height:model.height,profile:model.name,track:model.plan.track,rings,frames}))
