import {createEarth} from './D09/control/lib/graph/rupa/earth-world.mjs'
import fs from 'node:fs'
import assert from 'node:assert/strict'
function access(n){
 const m=JSON.parse(fs.readFileSync('Sky-S'+n+'-Rain.json'))
 const e=createEarth({models:[m],initial:m.physicalRevision})
 return e.snapshot().surfaces
}
let old=access(18),now=access(19),cells={},totals={samples:0,exposedBefore:0,exposedAfter:0,sheltered:0,opened:0},bins={}
assert.equal(old.length,now.length)
for(let a of old){
 let b=now.find(t=>t.p.id===a.p.id)
 for(let k of ['u','v','origin','outward','role','materialRef'])assert.deepEqual(a.p[k],b.p[k])
 let r=cells[a.p.substrate]??={...Object.fromEntries(Object.keys(totals).map(k=>[k,0]))}
 for(let i=0;i<a.access.length;i++){
  let x=a.access[i],y=b.access[i]
  r.samples++;r.exposedBefore+=x;r.exposedAfter+=y
  if(x===y)continue
  if(x)r.sheltered++;else r.opened++
  let u=(i%a.w+.5)/a.w,v=(Math.floor(i/a.w)+.5)/a.h
  let [X,Y,Z]=a.p.origin.map((n,j)=>n+u*a.p.u[j]+v*a.p.v[j])
  let key=[Math.round(X*4),Math.round(Z*4)]
  let bin=bins[key]??=[...key,0,0];bin[x?2:3]++
 }
}
for(let r of Object.values(cells))for(let k in totals)totals[k]+=r[k]
console.log(cells,totals)
fs.writeFileSync('Sky-S19-Delta.json',JSON.stringify({totals,cells,binSizeM:.25,columns:['xIndex','zIndex','newlySheltered','newlyExposed'],bins:Object.values(bins)}))
