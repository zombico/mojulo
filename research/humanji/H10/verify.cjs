const fs=require('fs'),assert=require('node:assert/strict'),{rig,upperRatio,limit}=require('./rig.json')
eval(fs.readFileSync('solve.js','utf8')+`
const coarse=all.map(p=>sample(p,60)),fine=all.map(p=>sample(p,600)),err={arm:0,leg:0,cell:0,force:0}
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
assert.equal(rank(10,{travel:0,room:0}).winner.p.stance,0)
assert.equal(rank(12,{travel:0,room:0}).count,1)
assert(rank(12,{travel:0,room:2}).winner)
assert(!rank(13).winner)
assert(rank(13,{scale:1.25}).winner)
fs.writeFileSync('audit.json',JSON.stringify({err,different,counts,rows}))
fs.writeFileSync('stats.json',JSON.stringify(fine))
`)
