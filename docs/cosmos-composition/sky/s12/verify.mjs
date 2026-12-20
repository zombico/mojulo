import {physical,column} from './physical.mjs'
import fs from 'node:fs'
import assert from 'node:assert/strict'
const save=(file,x)=>fs.writeFileSync(file,JSON.stringify(x))
const close=(a,b)=>assert.ok(Math.abs(a-b)<1e-6,a+' != '+b)
const byId=m=>new Map(m.patches.map(p=>[p.id,p]))
const audit=[]
for(let modules of [2,3,4]){
 const full=physical({modules}),removed=physical({modules,panels:'removed'})
 const kept=full.patches.filter(p=>!p.id.startsWith('ochre/04/roof/'))
 assert.deepEqual(kept,removed.patches)
 assert.equal(full.patches.length-removed.patches.length,12)
 assert.deepEqual(full,physical({modules}))
 for(let m of [full,removed]){
 const map=byId(m)
 assert.equal(map.size,m.patches.length)
 let charge=0
 for(let p of m.patches){
  close(Math.hypot(...p.outward),1)
  close(p.u.reduce((s,u,j)=>s+u*p.outward[j],0),0)
  close(p.v.reduce((s,v,j)=>s+v*p.outward[j],0),0)
  charge+=p.storageChargeM2
  assert(p.areaM2>0)
 }
 close(charge,modules*4)
 close(m.patches.filter(p=>p.parentClaim.endsWith('through-passage')).reduce((s,p)=>s+p.areaM2,0),12)
 const hits=Object.fromEntries(Object.entries(m.probes).map(([k,q])=>[k,column(m,q)]))
 let reversed={...m,patches:[...m.patches].reverse()}
 for(let k in hits)assert.deepEqual(hits[k],column(reversed,m.probes[k]))
 assert.equal(hits.passage.filter(p=>p.height<4).length,1)
 assert.deepEqual(hits.shelfGap.filter(p=>p.id.endsWith('/top')&&p.id.includes('/rack/')).map(p=>p.height),[5.38,4.53,3.68])
 assert.deepEqual(hits.shelfGap.filter(p=>p.id.endsWith('/bottom')&&p.id.includes('/rack/')).map(p=>p.up),[-1,-1,-1])
 for(let k of ['quay','street'])close(hits[k][0].height,3.4)
 if(m===full){
 for(let k of ['passage','crate','shelfGap','coveredBench','clearBench'])assert(hits[k][0].id.includes('/roof/'))
 }else{
 for(let [k,y] of Object.entries({passage:3.412,crate:5.88,shelfGap:5.38,clearBench:4.4}))close(hits[k][0].height,y)
 assert(hits.coveredBench[0].id.includes('fruit-'))
 assert(hits.frame[0].id.includes('/frame/'))
 }
 audit.push({revision:m.physicalRevision,count:map.size,storageM2:charge,columns:hits})
 if(modules===4)save(m===full?'Sky-S12-Intact.json':'Sky-S12-Removed.json',m)
 }
}
const two=byId(physical({modules:2})),four=byId(physical())
for(let [id,p] of two)if(four.has(id))assert.equal(four.get(id).stateKey===p.stateKey,!/^ochre\/04\/(rack|bench)/.test(id))
save('Sky-S12-Probes.json',audit)
console.log('PASS',audit.map(q=>q.count))
