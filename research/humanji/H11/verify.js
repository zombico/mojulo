import fs from 'node:fs'
import assert from 'node:assert/strict'
import {kernel,read} from './kernel.js'
eval(kernel+`const coarse=all.map(p=>sample(p,60)),fine=all.map(p=>sample(p,600)),err={arm:0,leg:0,cell:0,force:0}
for(let p of all){
 p.stat=coarse[p.id]
 for(let side of ['L','R']){
 const j=p.body
 err.leg=Math.max(err.leg,Math.abs(dist(j['hip'+side],j['knee'+side])-thigh),Math.abs(dist(j['knee'+side],j['ankle'+side])-calf))
 }
 if(!Number.isFinite(fine[p.id].peak))continue
 for(let i=0;i<=600;i++){
 const f=pose(p,i/600),a=material(f)
 err.arm=Math.max(err.arm,Math.abs(dist(f.shoulder,f.elbow)-U),Math.abs(dist(f.elbow,f.wrist)-V))
 cells(a.L,a.r).forEach((v,k)=>err.cell=Math.max(err.cell,Math.abs(v/volumes[k]-1)))
 let F=mul(add(f.acc,[0,0,setup.g]),10/p.hands)
 err.force=Math.max(err.force,norm(sub(sub(mul(F,p.hands),[0,0,10*setup.g]),mul(f.acc,10))))
 }
}
const outcomes=()=>{let rows=[]
for(let m=1;m<=15;m+=.5)for(let room of [0,1,2])for(let both of [false,true])for(let travel of [0,.18])for(let scale of [.75,1,1.25]){
 let opt={room,both,travel,scale},r=rank(m,opt),s=r.winner
 rows.push({m,...opt,id:s?s.p.id:null,count:r.count,peak:(s||r.nearest).peak,plan:s?name(s.p):'none',limit:names[(s||r.nearest).k]})
}
return rows}
const low=outcomes()
for(let p of all)p.stat=fine[p.id]
const rows=outcomes()
let different=rows.filter((r,i)=>r.id!==low[i].id).length,counts=rows.filter((r,i)=>r.count!==low[i].count).length
console.log(err,rows.length,different,counts)
console.log(rows.filter(r=>r.m===12&&r.both&&r.scale===1))
for(let value of Object.values(err))assert(value<1e-9)

const baseline=JSON.parse(read('baseline.json')).rows,old=JSON.parse(read('old.json'))
for(let p of all){p.old=old[p.id];p.old.max=p.old.max.map(x=>x??Infinity)}
let changed=0,failed=0,stop=0,gained=0
for(let [i,r] of rows.entries()){
 const a=baseline[i],prev=rank(r.m,{...r,legacy:true})
 assert.equal(prev.winner?.p.id??null,a.id);assert.equal(prev.count,a.count)
 if(a.id!==r.id)changed++
 if(a.id!==null){
 let p=all[a.id]
 if(p.stat.max.some((v,k)=>v*r.m>(k<3?r.scale:1)))failed++
 if(r.id===null)stop++
 }else if(r.id!==null)gained++
}
const report={changed,failed,stop,gained,different,counts}
console.log(report)
for(let m of [10,12])for(let room of [0,1,2]){
let p=rank(m,{room,travel:0,legacy:true}).winner.p,q=rank(m,{room,travel:0}).winner?.p
console.log(m,room,name(p),margin(p,m,true).mm,margin(p,m).mm,q&&name(q),q&&margin(q,m).mm)
}
fs.writeFileSync('audit.json',JSON.stringify({err,report,rows}))
fs.writeFileSync('stats.json',JSON.stringify(fine))
`)
