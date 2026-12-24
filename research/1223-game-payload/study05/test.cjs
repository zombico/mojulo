const fs=require('fs'),assert=require('node:assert/strict')
function run(seed,k){
 let s=init(seed),m={},direct={},reasons={},changes=0,releases=0,split=0,hidden=0,focus=0,any=0,previous=null,first=null,competing=0,distinct=new Set(),brief=0,lastSwap=0
 while(!s.done){
 let v=view(s),p=observe(v,m,k),cur=m.focus
 if(k===0&&true)assert.deepStrictEqual(p,demo(v,direct))
 if(cur!=null){
 distinct.add(cur);focus++
 if(m.count>1)competing++
 if(!v.others.some(u=>u.id===cur))hidden++
 if(v.hero.hands.some(h=>h.peer!=null))split++
 if(previous!=null&&previous!==cur){
 reasons[m.reason]=(reasons[m.reason]||0)+1;changes++
 if(s.t-lastSwap<=6)brief++
 lastSwap=s.t
 if(!first)first=[s.t,previous,cur,m.reason]
 }
 }
 if(p.x)releases++
 if(v.hero.hands.some(h=>h.peer!=null))any++
 previous=cur
 tick(s,p)
 }
 const scores=s.people.map(q=>q.score)
 return {seed,k,scores,changes,reasons,releases,split,hidden,focus,competing,any,brief,first,distinct:distinct.size}
}
const play=Function('assert',fs.readFileSync('field.js','utf8')+'\n'+fs.readFileSync('policies.js','utf8')+'\nreturn '+run.toString())(assert)
let out=[]
for(let k=0;k<5;k++){
 let rows=Array.from({length:128},(_,i)=>play(50001+i*701,k))
 let sum=f=>rows.reduce((n,r)=>n+f(r),0)
 let totals=Object.fromEntries(['changes','focus','hidden','split','releases','any','competing','brief'].map(key=>[key,sum(r=>r[key])]))
 console.log(k,sum(r=>r.scores[0])/(60*rows.length),sum(r=>+(r.scores[0]>Math.max(...r.scores.slice(1)))),sum(r=>+(r.scores[0]>0)),totals,k===0?Object.fromEntries(['linked','expired','distance','stale'].map(key=>[key,sum(r=>r.reasons[key]||0)])):'')
 out.push(rows)
}
fs.writeFileSync('results.json',JSON.stringify(out))
