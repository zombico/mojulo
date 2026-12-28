import assert from 'node:assert/strict'
import {readFileSync,writeFileSync,readdirSync} from 'node:fs'
import vm from 'node:vm'
import {createHash} from 'node:crypto'
import {groups,ids,requests,build,fly,play,leads,apply} from './engine.mjs'
const hash=x=>createHash('sha256').update(x).digest('hex')
for(const row of readFileSync('frozen.sha256','utf8').trim().split('\n')){
 const [want,path]=row.split(/ +/)
 assert.equal(hash(readFileSync(path)),want)
}
const worlds=Object.keys(groups),baseline={}
for(const k of worlds){
 const w=build(groups[k]), traces=[]
 for(const i of ids)for(let t=8;t<=20;t++)for(let r=0;r<=8;r++)traces.push(fly(w,i,t,r))
 baseline[k]={traces:traces.length,hash:hash(JSON.stringify(traces))}
}
assert.deepEqual(baseline.S,baseline.P)
const controls=[...groups.P,...groups.S,...ids.map(i=>[i]),ids,[0,4,8],[]].map((xs,i)=>['control '+i,xs,6])
const tasks=requests.concat(controls)
function minCost(batches,[,targets,lead]){
 // Independent enumeration of each circuit's possible final displacement.
 // Each nonzero displaced feed and residual trim costs at least one write.
 // With the allowed targets, a minimum always exists with only 0 or lead-4.
 return 1+batches.reduce((s,row)=>s+Math.min(...Array.from({length:9},(_,i)=>{
  const x=i-4
  return +(x!==0)+row.reduce((z,a)=>z+Math.ceil(Math.abs((targets.includes(a)?lead-4:0)-x)/4),0)
 })),0)
}
function verify(run,task,group){
 const [,targets,lead]=task
 const v=Array(9).fill(4)
 for(const {cmd,result} of run.log){
  const [op,id,d]=cmd.split(' ')
  assert.notEqual(result,'invalid')
  if(op==='play')assert.deepEqual(result,v)
  else if(op!=='ship'){
   const sel=op==='trim'?[+id]:group.find(row=>row.includes(+id))
   assert.deepEqual(result,sel)
   if(op!=='trace')for(const i of sel)v[i]+=Number(d)
  }
 }
 assert.deepEqual(run.got,v)
 const target=ids.map(i=>targets.includes(i)?lead:4)
 assert.equal(run.ok,run.log.at(-1)?.cmd==='ship'&&v.every((x,i)=>x===target[i]))
 if(run.ok)assert.ok(run.gas>=minCost(group,task))
 const w=build(group)
 for(const {cmd} of run.log)apply(w,cmd)
 for(const i of ids)for(let r=0;r<=8;r++){
  const end=fly(w,i,12,r).at(-1).at(-1)
  assert.equal(end,v[i]>=r?'caught':'missed')
  if(run.ok)assert.equal(end,target[i]>=r?'caught':'missed')
 }
}
const authors=readdirSync('authors').filter(x=>x.endsWith('.js')).sort()
const runs=[]
for(const id of authors){
 const src=readFileSync('authors/'+id,'utf8')
 const rule=new vm.Script('('+src.trim().replace(/;$/,'')+')(input)')
 const act=input=>rule.runInNewContext({input},{timeout:250})
 for(const task of tasks)for(const budget of [5,2,3,4,6,7,8])for(const k of worlds){
  const result=play(act,groups[k],task,budget)
  verify(result,task,groups[k])
  assert.deepEqual(play(act,[...groups[k]].reverse(),task,budget),result)
  runs.push({id:id.split('.')[0],k,...result})
 }
}
const live=[]
for(const [key,k] of Object.entries({Juniper:'S',Copper:'P',Ash:'P',Finch:'S'})){
 if(!readdirSync('live').includes(key+'.json'))continue
 const log=JSON.parse(readFileSync('live/'+key+'.json'))
 const result=play(c=>log[c.log.length].cmd,groups[k],requests[0],5)
 assert.deepEqual(result.log,log)
 verify(result,requests[0],groups[k])
 live.push({key,k,...result})
}
const summary=requests.map(q=>({name:q[0],...Object.fromEntries(worlds.map(k=>{
 const a=runs.filter(x=>x.name===q[0]&&x.budget===5&&x.k===k)
 return [k,{minimum:minCost(groups[k],q),success:a.filter(x=>x.ok).length,gas:a.map(x=>x.ok?x.gas:'-').join(' ')}]
}))}))
const report={baseline,requests,groups,summary,live,controls,runs}
writeFileSync('results.json',JSON.stringify(report)+'\n')
console.log(baseline,authors.length,runs.length,summary)
console.log('Live',live.map(x=>[x.key,x.ok,x.gas]))
for(const k of worlds)console.log(k,[2,3,4,5,6,7,8].map(b=>runs.filter(x=>x.k===k&&x.name===requests[0][0]&&x.budget===b&&x.ok).length))
const census=Array.from({length:512},(_,mask)=>{
 const subset=ids.filter(i=>mask&(1<<i)),q=['extra',subset,6]
 return {mask,P:minCost(groups.P,q),S:minCost(groups.S,q)}
})
const split=['P','tie','S'].map((name,i)=>[name,census.filter(x=>Math.sign(x.P-x.S)===i-1).length])
console.log('Optional full-information census',split)
writeFileSync('census.json',JSON.stringify(census)+'\n')
const next=[]
for(const [key,source] of [['Ash','Copper'],['Finch','Juniper']]){
 const prior=live.find(x=>x.key===source)
 const g=groups[prior.k],w=build(g)
 const before=structuredClone(w)
 for(const x of prior.log)apply(w,x.cmd)
 assert.deepEqual(leads(w),[4,4,6,4,4,6,4,4,6])
 const log=JSON.parse(readFileSync('next/'+key+'.json'))
 assert.ok(log.length<=3&&log.at(-1).cmd==='ship')
 for(const item of log)assert.deepEqual(apply(w,item.cmd),item.result)
 const matched=leads(w).filter(x=>x===4).length
 next.push({source,key,k:prior.k,gas:log.length,log,matched,ok:matched===9,got:leads(w),w})
 if(matched===9){
  for(const i of ids)for(let t=8;t<=20;t++)for(let r=0;r<=8;r++)
   assert.deepEqual(fly(w,i,t,r),fly(before,i,t,r))
 }
}
console.log(next)
assert.equal(authors.length,6)
assert.equal(live.length,2)
writeFileSync('results.json',JSON.stringify({...report,next,split})+'\n')
