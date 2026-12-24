import fs from 'node:fs'
const read=f=>fs.readFileSync(f,'utf8')
const {trial,exams,plain}=Function(['world.js','style.js','arena.js','testbed.js'].map(read).join('\n')+';return {trial,exams,plain}')()
let sets=Array.from('abc',n=>JSON.parse(read(n+'/rooms.json')))
let rows=[],maps=[],pool=[]
for(let type of ['time','edge'])for(let i=0;i<20;i++)for(let b of [true,false])for(let tap of [1,5,9]){
 pool.push({type,n:type==='time'?i+6:(i-6)*.04,b,tap})
}
function map(r){
 let a=Array.from({length:28},(_,n)=>trial(r,{type:'time',n,b:true,tap:1}))
 console.log(r.name,'any',a.flatMap((v,i)=>v.won?[i]:[]).join(','),'target',a.flatMap((v,i)=>v.target?[i]:[]).join(','))
 maps.push({r,a})
}
sets.flat().concat(exams).forEach(map)
let cache=new Map()
function outcomes(r){let key=JSON.stringify(r);if(!cache.has(key))cache.set(key,pool.map(p=>trial(r,p)));return cache.get(key)}
function test(name,rooms){
 let won=0,clean=0,learn=0,perfect=0
 for(let n=1;n<=240;n++){
  let seed=n*5393,draw=()=>Math.floor((seed=seed*16807%2147483647)*pool.length/2147483647)
  let k=draw(),history=[]
  for(let r of rooms)for(let i=0;i<6;i++){
    let result=outcomes(r)[k];history.push([k,result.won,result.target]);learn+=result.won
    let next=draw()
    if(!result.won)k=next
  }
  let res=exams.map(r=>outcomes(r)[k])
  let w=res.reduce((s,v)=>s+v.won,0),t=res.reduce((s,v)=>s+v.target,0)
  if(w===12)perfect++
  rows.push({name,n,k,w,t,history});won+=w;clean+=t
 }
 console.log(name,learn,won,clean,perfect)
}
test('none',[]);test('plain',[plain,plain,plain])
sets.forEach((rooms,i)=>{
 test('abc'[i],rooms);test('reverse'+i,[...rooms].reverse());test('clear'+i,rooms.map(r=>({...r,wall:5.3,width:0,rings:[]})))
})
fs.writeFileSync('data.json',JSON.stringify({rows,maps,pool,exams,sets}))
for(let [i,rs] of sets.entries()){
 test('finish'+i,[rs[0],rs[1],plain])
 test('onlyLast'+i,Array(3).fill(rs[2]))
}
let alt=Function(['world.js','style.js','arena.js','testbed.js'].map(read).join('\n').replace('[0,0,false,j===p.tap]','[0,0,j<p.tap,j===p.tap]')+';return trial')()
let same=0
for(let r of sets.flat().concat(exams)){
 for(let n=0;n<=27;n++){
 let p={type:'time',n,b:true,tap:1}
 if(trial(r,p).won===alt(r,p).won)same++
 }
 let ring=r.rings.find(z=>z.r<r.reach&&z.r>r.start+.1)
 if(ring)console.log('midpoint',r.name,trial(r,{type:'edge',n:r.reach-ring.r+ring.width/2,b:true,tap:1}))
}
console.log('identical scores',same)
fs.writeFileSync('data.json',JSON.stringify({rows,maps,pool,exams,sets}))
for(let r of [plain,...sets.flat()]){
 let hits=outcomes(r).map((x,i)=>x.won?i:-1).filter(x=>x>=0)
 console.log('survivors',r.name,hits.length,Math.round(100*hits.reduce((s,k)=>s+exams.reduce((u,t)=>u+outcomes(t)[k].won,0),0)/hits.length/12))
}
for(let name of ['none','plain','a','b','c','reverse0','reverse1','reverse2']){
 let q=rows.filter(r=>r.name===name),sum=0,ec=0,untried=0
 for(let u of q){
 let counts=new Map()
 for(let [k,won] of u.history)if(won)counts.set(k,(counts.get(k)||0)+1)
 let best=[...counts].sort((x,y)=>y[1]-x[1])[0]?.[0]??u.k
 if(!u.history.at(-1)?.[1])untried++
 if(pool[u.k].type==='edge')ec++
 for(let r of exams)sum+=outcomes(r)[best].won
 }
 console.log('memory',name,sum,ec,untried)
}
for(let rs of sets){
 let z=rs[1].rings.find(z=>z.r<rs[1].reach&&z.r>rs[1].start+.1)
 let n=rs[1].reach-z.r+z.width/2
 let r=exams.map(r=>trial(r,{type:'edge',n,b:true,tap:1}))
 console.log(rs[0].name,n,r.filter(v=>v.target).length,r.filter(v=>v.won).length)
}
for(let rs of sets){
 let q=rs[1],z=q.rings.find(z=>z.r<q.reach&&z.r>q.start+.1),mark=z.r-z.width/2,n=q.reach-mark,at=trial(q,{type:'edge',n,b:true,tap:1}).at
 for(let key of ['duration','absolute','relative']){
 let r=exams.map(t=>trial(t,{type:key==='duration'?'time':'edge',n:key==='duration'?at:key==='absolute'?t.reach-mark:n,b:true,tap:1}))
 console.log(rs[0].name,key,at,r.filter(v=>v.target).length,r.filter(v=>v.won).length)
 }}
