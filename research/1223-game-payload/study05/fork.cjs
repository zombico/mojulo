const fs=require('fs'),assert=require('node:assert/strict')
function comparison(){
 let rows=[]
 for(let i=0;i<128;i++){
 let seed=50001+i*701,s=init(seed),m={}
 while(!s.done){
 const prior=m.focus, before={...m,seen:{...m.seen}},p=observe(view(s),m,0)
 if(prior!=null&&m.focus!=null&&prior!==m.focus&&['distance','stale'].includes(m.reason)){
  function branch(keep){
   const z=structuredClone(s),b=structuredClone(before),end=(Math.floor(s.t/240)+1)*240
   let first;while(z.t<end){let pad=observe(view(z),b,keep&&z.t<s.t+30?2:0);first??=b.focus;tick(z,pad)}
   assert.equal(first,keep?prior:m.focus)
   return z.people[0].score-s.people[0].score
  }
  rows.push({seed,t:s.t,reason:m.reason,prior,next:m.focus,switched:branch(false),held:branch(true)})
 }
 tick(s,p)
 }
 }
 return rows
}
let rows=Function('assert',fs.readFileSync('field.js','utf8')+'\n'+fs.readFileSync('policies.js','utf8')+'\nreturn ('+comparison.toString()+')()')(assert)
console.log(rows.length,rows.filter(x=>x.switched>x.held).length,rows.filter(x=>x.switched<x.held).length,rows.reduce((a,x)=>a+x.switched-x.held,0))
console.log(rows.filter(x=>x.switched-x.held>70).slice(0,2),rows.filter(x=>x.held-x.switched>70).slice(0,2))
fs.writeFileSync('forks.json',JSON.stringify(rows))
