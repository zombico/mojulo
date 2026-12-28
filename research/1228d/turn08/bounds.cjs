const fs=require('node:fs'),worlds=require('./worlds.json'),assert=require('node:assert/strict')
const {original,supply,classes,code}=Function(fs.readFileSync('engine.js','utf8')+';return {original,supply,classes,code}')()
const bank=[]
for(let i=0;i<65536;i++){
 const bits=[]
 for(let t=0;t<16;t++)bits.push((i>>t)&1)
 if(bits.every((f,t)=>t===0?!f:f===((bits[t&(t-1)]^bits[t&(-t)]))))bank.push(i)
}
assert.deepEqual(bank.sort((a,b)=>a-b),[0,...supply].sort((a,b)=>a-b))
const cmp=(a,b)=>a.cost-b.cost||a.extra-b.extra||a.writes-b.writes
let results=[]
for(const w of worlds){
 const a=w.jobs.map(j=>j.t),n=a.length
 const m=classes(a,original)
 const initial=m.map(q=>q.slice().sort((a,b)=>a-b))
 // For a group of size d a complete relief sweep needs 1+2+...+(d-1)+(d-1) reads.
 const cost=groups=>groups.reduce((s,g)=>s+(g.length-1)*(g.length+2)/2,0)
 const minStock=[],minAll=[]
 const variants=[]
 let all=0,sep=0
 for(let i=0;i<15;i++)for(let j=i+1;j<15;j++)for(let k=j+1;k<15;k++){
  const ks=[supply[i],supply[j],supply[k]],groups=classes(a,ks),writes=ks.filter(x=>!original.includes(x)).length
  all++;if(groups.length===8)sep++
  if(writes<=2&&groups.every(x=>x.length<=3))variants.push({ks,writes,groups,extra:0})
 }
 const good=Array(3).fill(0),max=Array(3).fill(0),examples=Array(3).fill(null)
 // Nonstandard tables implementing the same partition on the inventory are equivalent for this check.
 const local=new Set()
 for(let i=0;i<3;i++)for(let q=0;q<65536;q++){
  if(supply.includes(q))continue
  const ks=original.slice();ks[i]=q
  const groups=classes(a,ks)
  if(groups.length===8)good[i]++
  if(groups.length>max[i]){max[i]=groups.length;examples[i]=q}
  const id=JSON.stringify(groups)
  if(!local.has(id)&&groups.every(g=>g.length<=3)){
    variants.push({ks,writes:1,groups,extra:16});local.add(id)
  }
 }
 for(const t of a){
  const candidates=[]
  for(const v of variants){
   const head=v.groups.find(g=>g.includes(t)).length-1
   const required=v.writes+head+Number(v.extra>0)
   if(required>2)continue
   candidates.push({writes:v.writes,extra:v.extra,ks:v.ks,cost:36+required+cost(v.groups)})
  }
  candidates.sort(cmp)
  minStock.push(candidates.find(x=>x.extra===0))
  minAll.push(candidates[0])
 }
 const checks={name:w.name,initial,originalReads:cost(m),all,sep,good,max,examples,minStock,minAll}
 results.push(checks)
 console.log(w.name,'separating triples',sep,'new per slot',good,'max',max,'stock',minStock.map(o=>o.cost),'all',minAll.map(o=>o.cost))
}
fs.writeFileSync('bounds.json',JSON.stringify(results,null,1))
