const fs=require('fs'),{render,make,conditions,N,limit,valid}=require('./world')
const count=(m,n)=>[...m.values()].filter(v=>v===n).length
const diff=(a,b)=>a.reduce((n,v,k)=>n+(b[k]!==v),0)
let lots=0
for(let a=0;a<320;a++)for(let b=0;b<313;b++)lots+=valid(a,b)
if(lots!==100000)throw Error(lots)
const rows=[],steps=[],ever=new Set(),present=new Set()
let last=new Set()
for(let i=0;i<36;i++){
 const s=conditions(i),w=make(s),pool=new Map(),visible=new Set()
 for(let id=0;id<(i>=18?4:3);id++){
  const start=performance.now(),a=render(w,s,id,pool),end=performance.now(),b=render(w,s,id,new Map(),true,Infinity),stop=performance.now()
  const changed=diff(a.pix,b.pix)
  const row={moment:i+1,id,gas:a.gas,opened:a.requests.size,seen:a.seen.size,reflectionOnly:count(a.seen,2),selectedMirrorOnly:count(a.requests,2),leafTests:a.leafTests,branches:a.branches,depthChecks:a.query,ms:end-start,refMS:stop-end,refHouses:b.requests.size,refGas:b.gas,changed}
  rows.push(row)
  for(const k of a.seen.keys()){visible.add(k);present.add(k)}
  if(changed)console.log('difference',row)
 }
 const ids=[...pool.keys()]
 steps.push({moment:i+1,opened:pool.size,seen:visible.size,first:ids.filter(k=>!ever.has(k)).length,departed:[...last].filter(k=>!pool.has(k)).length,active:ids})
 for(const k of ids)ever.add(k)
 last=new Set(ids)
 console.log(i+1,pool.size,visible.size,ever.size)
 fs.writeFileSync('results.json',JSON.stringify({lots,limit,N,rows,steps,ever:ever.size,present:present.size}))
}
