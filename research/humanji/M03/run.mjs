import {manifest} from './source/now.mjs'
import {local,weights,columns,attend,cues} from './attention.mjs'
import assert from 'node:assert/strict'
import fs from 'node:fs'
const world=manifest(),e=local(world.views.leila)
const read=x=>Object.fromEntries(Object.entries(weights).map(([name,w])=>[name,attend(x,w)]))
const runs=read(e)
let matching=0,possible=0
for(let planter of [0,209,210,211,270,500])for(let agreement of [true,false])for(let loaves of [0,11,12,13]){
 const other=manifest({planter,agreement,loaves})
 assert.deepEqual(local(other.views.leila),e)
 assert.deepEqual(read(local(other.views.leila)),runs)
 matching++
 possible+=Number(other.facts.singleCartHandoffPossible)
}
assert.notDeepEqual(local(manifest({correctionRead:true}).views.leila),e)
assert(!Object.hasOwn(e,'concern'))
let sensitivity={}
for(const [name,w] of Object.entries(weights)){
 let n=0,kept=0,lead=0
 for(let k in cues)for(let i=0;i<6;i++)for(let d of [-1,1]){
  const table=structuredClone(cues)
  table[k][i]+=d
  if(table[k][i]<0||table[k][i]>3)continue
  const out=attend(e,w,table)
  n++
  if([...out.first].sort().join() === [...runs[name].first].sort().join())kept++
  if(out.rows[0].score>out.rows[1].score&&out.rows[0].id===runs[name].rows[0].id)lead++
 }
 sensitivity[name]={n,kept,lead}
 console.log(name,runs[name].rows.map(x=>x.id+' '+x.score).join(' '),kept,n)
}
console.log(matching,possible)
let removals=Object.fromEntries(columns.map((c,i)=>[c,attend(e,weights.Mixed.map((w,k)=>i===k?0:w)).first]))
console.log(removals)
fs.writeFileSync('record.json',JSON.stringify({evidence:e,columns,cues,weights,runs,sensitivity,removals,hiddenVariants:{matching,possible}},null,2))
// Same total weights per concern across the pair. Swap their objects only.
let work=[1,1,2,1,6,2],access=[1,3,6,1,0,2]
const role={fee:'work',shift:'work',cart:'work',key:'access',card:'access',message:'access',opening:'other'}
function situated(work,access){
 let panel={work,access,other:weights.Mixed}
 let rows=Object.entries(cues).map(([id,row])=>{
 let w=panel[role[id]]
 return {id,subject:role[id],score:row.reduce((a,v,i)=>a+v*w[i],0)}
 }).sort((a,b)=>b.score-a.score)
 return {panel,rows}
}
assert(work.every((v,i)=>v+access[i]===2*weights.Mixed[i]))
assert.equal(Object.values(role).filter(x=>x==='work').length,Object.values(role).filter(x=>x==='access').length)
const swap={role,first:situated(work,access),second:situated(access,work)}
console.log(swap.first.rows,swap.second.rows)
fs.writeFileSync('swap.json',JSON.stringify(swap,null,2))
// All integer partitions of the same total with equal budgets and a maximum of six.
let sets={},n=0,unique={},ties=0,all=[]
function split(u=[]){
 if(u.length<6){
 let limit=2*weights.Mixed[u.length]
 for(let j=Math.max(0,limit-6);j<=Math.min(6,limit);j++)split([...u,j])
 return
 }
 if(u.reduce((a,b)=>a+b)!==13)return
 const v=u.map((x,j)=>2*weights.Mixed[j]-x)
 const {rows}=situated(u,v)
 const names=rows.filter(x=>x.score>=rows[1].score).map(x=>x.id).sort().join('+')
 sets[names]=(sets[names]??0)+1
 if(rows[0].score===rows[1].score)ties++
 else unique[rows[0].id]=(unique[rows[0].id]??0)+1
 n++;all.push({work:u,access:v,names})
}
split()
console.log({n,unique,ties,sets})
fs.writeFileSync('partitions.json',JSON.stringify({n,unique,ties,sets,all}))
