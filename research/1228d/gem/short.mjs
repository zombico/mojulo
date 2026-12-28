// Post-hoc fixed ternary vocabulary. Each cut costs one 10-bit layout rank.
import fs from 'node:fs'
import assert from 'node:assert/strict'
let {jobs}=JSON.parse(fs.readFileSync('out.json','utf8'))
const bucket=t=>t.toString(2).replaceAll("0","").length%3
const signatures=jobs.map(j=>j.t)
function *generate(a,p=[]){if(!a.length){yield p;return}
 for(const x of new Set(a)){const b=a.slice();b.splice(b.indexOf(x),1);yield*generate(b,p.concat(x))}}
const words=[...generate([0,0,1,1,1,2,2,2])].map(a=>a.join(''))
const code=new Map(words.map((w,i)=>[w,i]))
assert.equal(words.length,560)
let layouts=0,hist=[0,0,0],count=0,raw=0
for(const layout of generate(signatures)){
 const rank=code.get(layout.map(bucket).join(''))
 const packet=[rank>>8,rank&255]
 const row=words[((packet[0]&3)<<8)|packet[1]]
 assert(row);layouts++
 for(const t of signatures){
 const possible=Array.from(row).flatMap((v,i)=>Number(v)===bucket(t)?[i]:[])
 let used=0
 while(possible.length>1){used++;if(layout[possible[0]]===t)break;possible.shift()}
 assert.equal(layout[possible[0]],t);assert(used<=2);hist[used]++;count++
 const atlas=layout.reduce((s,n)=>(s<<4)|n,0)>>>0
 const index=layout.findIndex((_,i)=>((atlas>>>(28-4*i))&15)===t)
 assert.equal(layout[index],t);raw++
 }}
console.log({layouts,count,raw,hist})
fs.writeFileSync('packing.json',JSON.stringify({layouts,count,raw,hist,labels:words.length,first:words[0],last:words.at(-1)}))
