import {kernel} from './kernel.js'
import assert from 'node:assert/strict'
import fs from 'node:fs'
eval(kernel+`
let loops=0,drift=0,bone=0,root=0,settle=0
for(let p of all.filter(p=>p.id<108&&p.id%12===0)){
 for(let cap of [0,.027,.052,.104])for(let slope of [0,.06,-.05]){
 const r=approach(p,cap,(x,y)=>slope*y),d=Math.min(cap,floors[p.stance].base)
 assert.equal(r.calls,1);assert.equal(r.reached,d===floors[p.stance].base)
 let total=0,landed=[]
 for(const [i,f] of r.frames.entries()){
 const prev=r.frames[(i+239)%240],j=f.target
 total+=f.gameplay.delta;root=Math.max(root,Math.abs(total-f.gameplay.forward))
 assert(total>=-1e-8&&total<=d+1e-8)
 assert(f.contacts.L||f.contacts.R)
 for(let s of ['L','R']){
 const toe=j['toe'+s],heel=j['heel'+s]
 for(let q of [toe,heel])assert(q[2]>=q[1]*slope-.01)
 if(f.contacts[s]){
 assert(Math.abs(toe[2]-toe[1]*slope)<.1)
 if(prev.contacts[s])drift=Math.max(drift,dist(toe,prev.target['toe'+s]))
 }
 for(let [a,b,n] of [['hip','knee',thigh*1000],['knee','ankle',calf*1000],['ankle','toe',135]])bone=Math.max(bone,Math.abs(dist(j[a+s],j[b+s])-n))
 if(!slope&&i>=75&&i<=165){
 const expected=s==='R'?floors[p.stance].foot:floors[p.stance].base*.5
 settle=Math.max(settle,Math.abs(j['ankle'+s][1]-1000*(expected-floors[p.stance].base+d)),Math.abs(j.pelvisHub[1]-d*1000))
 assert(f.contacts[s])
 }
 }
 for(let side of f.gameplay.landed)landed.push(i+side)
 }
 assert.deepEqual(landed,d?['60L','70R','180R','190L']:[])
 assert(Math.abs(total)<1e-9)
 loops++
 }
}
assert.throws(()=>approach(all[50],-.1),/Invalid resolved/)
assert.throws(()=>approach(all[50],.1,()=>NaN),/Missing terrain/)
assert.throws(()=>approach(all[50],.1,(x,y)=>y*2),/foothold/)
assert(drift<.1&&bone<.01&&root<1e-6&&settle<1e-6)
const checks={loops,frames:loops*240,drift_mm:drift,bone_mm:bone,root_m:root,settle_mm:settle}
console.log(checks);fs.writeFileSync('checks.json',JSON.stringify(checks))
`)
