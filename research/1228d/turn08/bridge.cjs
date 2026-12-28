// Separate existence proof. The extra information here is the full set of editions.
const fs=require('fs'),worlds=require('./worlds.json'),assert=require('node:assert/strict')
const {original,supply,classes,code,keyOf,operate,mapping}=Function('worlds',fs.readFileSync('engine.js','utf8')+';return {original,supply,classes,code,keyOf,operate,mapping}')(worlds)
const inv=worlds.map(w=>w.jobs.map(j=>j.t)),a=inv[4]
const all=ks=>inv.every(set=>classes(set,ks).length===8)
const bridges=[]
for(let i=0;i<3;i++)for(let [m,k] of supply.entries()){
 const mid=original.slice();mid[i]=k
 for(let j=0;j<3;j++){
  const end=mid.slice();end[j]=0
  if(classes(a,end).some(g=>g.length>2))continue
  let n=0,first
  for(let q=0;q<65536;q++){
   end[j]=q
   if(!all(end))continue
   n++;first??=q
  }
  bridges.push({i,mask:m+1,mid,collision:classes(a,mid).filter(g=>g.length>1),j,n,first})
 }}
const mid=[keyOf(10),keyOf(4),keyOf(9)],end=[mid[0],mid[1],16714]
assert(all(end))
let checked=0
function step(t,inv,rows,left,read,set){
 const [i,k]=rows[0][0]===original[0]?[0,mid[0]]:[2,end[2]]
 const seen=[...rows,[k,set(i,k)]]
 const found=Array.from({length:8},(_,j)=>j).filter(j=>seen.every(([x,y])=>(x>>t&1)===(y>>j&1)))
 assert.equal(found.length,1)
 return found[0]
}
for(const l of require('../gem/out.json').layouts.slice(0,32))for(let h=0;h<6;h++){
 const ports=mapping(l,h)
 for(const t of ports){
  const x=operate(step,ports,t,8),y=operate(step,ports,t,8,mid)
  assert(x.ok&&y.ok&&x.gas===5&&y.gas===6)
  checked+=2
 }
}
const witness={original,mid,end,checked,bridges,steps:inv.map(a=>[original,mid,end].map(ks=>a.map(t=>code(ks,t))))}
console.log(witness.bridges,witness.steps[4],checked)
fs.writeFileSync('bridge.json',JSON.stringify(witness,null,1))
