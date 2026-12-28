const fs=require('fs'),worlds=require('./worlds.json'),assert=require('node:assert/strict')
const {original,classes,code,keyOf,operate,mapping}=Function('worlds',fs.readFileSync('engine.js','utf8')+';return {original,classes,code,keyOf,operate,mapping}')(worlds)
const a=worlds[4].jobs.map(j=>j.t),{names,layouts}=require('./results.json')
const source=n=>fs.readFileSync('agents/'+n+'.js','utf8')
const operators=names.map(n=>Function(source(n)+'; return work')())
const typo='0,0,0,2,5,100'
assert(source('east').includes(typo))
const correction=Function(source('east').replace(typo,'0,0,2,5,100')+'; return work')()
const counterfactual=[]
for(const h of [3,4,5]){
 let s={h,n:0,changes:0,new:0,matchNorth:0}
 for(const l of layouts){
  let arr=mapping(l,h)
  for(const t of arr)for(const left of [0,8]){
   let r=operate(correction,arr,t,left)
   assert(r.ok);s.n++;s.new+=+(r.extra>0);s.changes+=+r.ops.some(o=>o.kind!=='read')
   s.matchNorth+=+(JSON.stringify(r.next)===JSON.stringify(operate(operators[0],arr,t,left).next))
  }
 }
 counterfactual.push(s)
}
const variants=[]
for(const m of [3,10]){
 const ks=[keyOf(m),original[1],original[2]]
 const retain=ks.map((_,i)=>classes(a,ks.filter((_,j)=>i!==j)).map(g=>g.length).sort())
 const scores=[]
 for(const [i,fn] of operators.entries()){
  const s={name:names[i],n:0,full:0,new:0,correct:0,helped:0,uniqueOnFirst:0,accordingToTarget:{},variants:{}}
  for(const l of layouts){
   let arr=mapping(l,5)
   for(const t of arr){
    let r=operate(fn,arr,t,8,ks)
    s.n++;s.correct+=+r.ok;s.new+=+(r.extra>0)
    let good=classes(a,r.next).length===8
    s.full+=+good
    if(good)s.accordingToTarget[t]=(s.accordingToTarget[t]||0)+1
    s.variants[r.next]=(s.variants[r.next]||0)+1
    if(good&&r.gas<6+Number([5,14].includes(t)))s.helped++
    if(classes(a,ks).find(g=>g.includes(t)).length===1)s.uniqueOnFirst++
   }
  }
  scores.push(s)
 }
 variants.push({m,ks,retain,classes:classes(a,ks),scores})
}
const alias=(x,y)=>classes(a,x).every(g=>g.every(t=>code(y,t)===code(y,g[0])))
assert(alias(variants[0].ks,variants[1].ks)&&alias(variants[1].ks,variants[0].ks))
const check=worlds.map(w=>{
 const ar=w.jobs.map(j=>j.t),d=[...new Set(ar.flatMap(x=>ar.map(y=>x^y)))].sort((a,b)=>a-b)
 return {world:w.name,missing:Array.from({length:16},(_,i)=>i).filter(t=>!d.includes(t))}
})
const out={check,counterfactual,variants}
fs.writeFileSync('inheritance.json',JSON.stringify(out,null,1))
console.log(check,counterfactual,...variants.map(v=>v.scores))
