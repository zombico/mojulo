// Hindsight control only. The live selector never receives these lists.
const fs=require('fs'),vm=require('vm'),{render,make,conditions}=require('./world')
const code=fs.readFileSync('world.js','utf8').replace('function town(m){if(reference)flat(m);else walk(0,0,320,313,m)}','function town(m){for(const k of allow)unfold(Math.floor(k/313),k%313,m)}')
const replay=vm.runInThisContext('(()=>{'+code.split('if(typeof module')[0]+';let allow;return (s,w,id,ids)=>{allow=ids;return render(w,s,id,new Map(),true,Infinity)}})()')
let rows=[]
for(let i=0;i<36;i++){
 const s=conditions(i),w=make(s),pool=new Map()
 for(let id=0;id<(i>=18?4:3);id++){
  const a=render(w,s,id,pool)
  const diff=b=>a.pix.reduce((n,v,k)=>n+(v!==b.pix[k]),0)
  const owners=[...a.seen.keys()].sort((a,b)=>a-b),direct=owners.filter(k=>a.seen.get(k)&1)
  const changed=diff(replay(s,w,id,owners)),missing=diff(replay(s,w,id,direct))
  rows.push({moment:i+1,id,owners:owners.length,direct:direct.length,changed,missing})
 }
}
fs.writeFileSync('diagnostic.json',JSON.stringify(rows))
console.log(rows.length,rows.filter(r=>r.changed).length,rows.filter(r=>r.missing).length)
