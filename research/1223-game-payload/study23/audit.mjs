import fs from 'node:fs'
import assert from 'node:assert/strict'
const read=f=>fs.readFileSync(f,'utf8')
let report=[]
for(let n of 'abc'){
const {world,step,view}=Function(read(n+'/world.js')+';return {world,step,view}')()
function check(w){
 let ids=new Set()
 for(let node of w.nodes){
  assert(!ids.has(node.id))
  for(let k of node.parents)assert(ids.has(k),k)
  if(ids.size)assert(node.parents.length)
  ids.add(node.id)
 }
 for(let q of w.shapes)assert(ids.has(q.id),q.id)
 assert(w.actions.length>=3&&w.actions.length<=6)
}
for(let y=0;y<=30;y++)check(world(y))
let worlds=[0,15,30].map(world),w=worlds[2]
function replay(w,path){
 let s=w.start
 for(let j of path){
  if(s.result!=='play')break
  s=step(w,s,j)
 }
 return s
}
function search(w){
 let q=[[w.start,[]]],seen=new Set()
 for(let i=0;i<q.length&&i<30000;i++){
  let [s,p]=q[i],k=JSON.stringify(s)
  if(seen.has(k)||p.length>=24)continue
  seen.add(k)
  for(let j=0;j<w.actions.length;j++){
   let a=step(w,s,j)
   if(a.result==='win')return [...p,j]
   if(a.result==='play')q.push([a,[...p,j]])
  }
 }
 return null
}
let seed=2301,pick=()=>Math.floor((seed=seed*16807%2147483647)*w.actions.length/2147483647)
let counts={},example={},paths=[],wins=[0,0,0]
for(let i=0;i<4096;i++){
 let p=Array.from({length:20},pick)
 let states=worlds.map(w=>replay(w,p)),key=states.map(x=>x.result==='win'?1:0).join('')
 counts[key]=(counts[key]||0)+1
 for(let j=0;j<3;j++)if(key[j]==='1')wins[j]++
 example[key]??=p
 paths.push(key)
}
let shortest=worlds.map(search)
for(let [i,v] of worlds.entries()){
 let s=v.start
 for(let j of shortest[i]||example['000']||[0]){
  if(s.result!=='play')break
  let before=JSON.stringify(s)
  let a=step(v,s,j)
  assert.equal(JSON.stringify(s),before)
  assert.deepEqual(a,step(v,s,j))
  assert(view(v,s).markers)
  s=a
 }
}
let diffs=w.nodes.map(x=>{
 const signature=v=>JSON.stringify(v.shapes.filter(q=>q.id===x.id))
 return {id:x.id,fact:worlds[0].nodes.find(y=>y.id===x.id)?.fact!==x.fact,map:signature(w)!==signature(worlds[0])}
})
const row={n,title:w.title,counts,wins,shortest,example,diffs}
console.log(w.title,w.nodes.length,w.shapes.length,w.actions,counts,shortest,'changes',diffs.filter(q=>q.map).map(q=>q.id))
fs.writeFileSync(n+'/cases.txt',paths.join('\n'))
report.push(row)
}
fs.writeFileSync('audit.json',JSON.stringify(report))
