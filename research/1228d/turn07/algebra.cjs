const fs=require('fs'), assert=require('node:assert/strict'), r=require('./results.json')
const [a,,b]=require('./worlds.json').map(w=>w.jobs.map(j=>j.t))
function bit(m,t){return (0x6996>>(m&t))&1}
function sep(inventory,masks){return new Set(inventory.map(t=>masks.map(m=>bit(m,t)).join(''))).size===8}
const witnesses=Array.from({length:15},(_,i)=>{let d=i+1,u=b.find(v=>b.includes(v^d));assert(Number.isInteger(u));return [d,u,u^d]})
let sets=0,passA=0,passB=0
for(let x=1;x<=15;x++)for(let y=1;y<x;y++)for(let z=1;z<y;z++){
 sets++;passA+=+sep(a,[x,y,z]);passB+=+sep(b,[x,y,z])
}
assert.equal(passA,56);assert.equal(passB,0)
const designs=require('./proposals.json')
const trials=designs.map(proposal=>{
 const {slot,mask,question}=proposal
 if(mask===0&&slot>=0)assert(/^[01]{16}$/.test(question))
 const cuts=[2,4,9];if(slot>=0)cuts[slot]=mask
 function code(t){return cuts.map(m=>m?bit(m,t):Number(question[t])).join('')}
 const words=[a,b].map(s=>s.map(code)),stable=words[0].join('')===words[1].join('')
 const sizes=words.map(w=>new Set(w).size)
 let jobs=0,ok=0,reads=0
 for(const prior of [a,b])for(const active of [a,b])for(const layout of r.layouts){
  const priorCodes=layout.map(t=>code(prior[a.indexOf(t)])),live=layout.map(t=>active[a.indexOf(t)])
  for(const t of active){
   let p=priorCodes.map((v,i)=>v===code(t)?i:-1).filter(i=>i>=0)
   let n=0
   while(n<2&&p.length>1){n++;if(live[p[0]]===t)break;p.shift()}
   reads+=n;jobs++;ok+=+(live[p[0]]===t)
  }
 }
 return {proposal,words,sizes,stable,jobs,ok,reads}
})
const usable=[]
for(let q=0;q<65536;q++){
 const code=t=>((t&6)|((q>>t)&1))
 if(code(4)!==code(5))continue
 if(new Set(a.map(code)).size===8)usable.push(q)
}
const out={witnesses,sets,passA,passB,stableThird:usable.length,trials}
console.log(out,JSON.stringify(trials))
fs.writeFileSync('extension.json',JSON.stringify(out,null,1))
