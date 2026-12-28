const fs=require('fs'),worlds=require('./worlds.json'),bounds=require('./bounds.json'),assert=require('node:assert/strict')
const {trial,operate,versions,editions,classes,original,supply,relief,panel,mapping}=Function('worlds',fs.readFileSync('engine.js','utf8')+';return {trial,operate,versions,editions,classes,original,supply,relief,panel,mapping}')(worlds)
const names=['north','south','east','west']
const layouts=require('../gem/out.json').layouts.slice(0,32)
const source=n=>fs.readFileSync('agents/'+n+'.js','utf8')
const blank=()=>({n:0,errors:0,delivered:0,possible:0,perfect:0,direct:0,reads:0,new:0,stock:0,hold:0,bits:0,full:0,total:0,ro:0,basegas:0,minAll:0,minStock:0,gain:0,loss:0,tie:0,transfer:[0,0,0,0,0],useful:0})
const data={names,editions,layouts,stats:[],examples:{},variants:[]}
const heads=[]
function add(s,r,j,layout,nxt,t,caller,inv){
 const v=versions[j],bl=bounds[v],actual=trialro(layout,t,nxt),n=1+nxt
 const type=r.extra?'new':r.ops.some(o=>o.kind==='stock')?'stock':'hold'
 s.n++;s.errors+=+!!r.error;s.delivered+=r.delivered;s.possible+=n;s.direct+=r.ok;s.perfect+=+(r.delivered===n);s.reads+=r.ops.filter(x=>x.kind==='read').length
 s[type]++;s.bits+=r.extra;s.full+=+(r.unique===8)
 s.total+=r.total;s.ro+=actual;s.basegas+=4*n;s.gain+=+(r.delivered===n&&r.total<actual);s.loss+=+(r.delivered!==n||r.total>actual);s.tie+=+(r.delivered===n&&r.total===actual)
 if(nxt){
  s.minAll+=bl.minAll[inv].cost;s.minStock+=bl.minStock[inv].cost
  worlds.forEach((w,i)=>s.transfer[i]+=+(classes(w.jobs.map(x=>x.t),r.next).length===8))
  if(r.extra&&r.unique===8&&!bl.sep)s.useful++
 }
}
function trialro(layout,t,nxt){const rows=panel(layout);let cost=4+relief(layout,t,rows).n
 if(nxt)for(let u of layout)cost+=4+relief(layout,u,rows).n
 return cost
}
for(const [i,name] of names.entries()){
 console.log('Operator',name)
 const fn=Function(source(name)+';return work')()
 const variants={},stats=[]
 for(const [e,title] of editions.entries()){
  const pair=[blank(),blank()],w=worlds[versions[e]]
  for(let [l,layout] of layouts.entries()){
   const a=mapping(layout,e)
   for(let [j,{t}] of w.jobs.entries())for(let left of [0,8]){
    const r=trial(fn,a,t,left),s=pair[+!!left]
    add(s,r,e,a,left,t,i,j)
    const key=r.next.join('-')
    variants[key]=(variants[key]||0)+1
    if(r.error) data.examples.error??={i,e,l,j,left,r}
    if(r.extra&&r.unique===8)data.examples['new'+e]??={i,e,l,j,left,r}
    if(e===5&&r.unique>6)data.examples.both??={i,e,l,j,left,r}
    if(l===0)heads.push({name,e,j,left,t,...r})
   }
  }
  stats.push(pair);const s=pair[1]
  console.log(title,'new/stock/hold',s.new,s.stock,s.hold,'perfect',s.perfect,'full',s.full,'mean',s.total/s.n,'read-only',s.ro/s.n,'short custom',pair[0].new,'errors',s.errors)
 }
 data.variants.push(variants);data.stats.push(stats)
}
fs.writeFileSync('results.json',JSON.stringify(data,null,1))
fs.writeFileSync('first-layout.json',JSON.stringify(heads))
