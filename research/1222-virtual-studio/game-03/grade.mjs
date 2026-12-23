import {ids,scene,fast,read,probe} from './setup.mjs'
import {ranges,play,starts,script,wins,pass,longest} from './core.mjs'
import {step} from './kernel.js'
import fs from 'node:fs'
import assert from 'node:assert/strict'
const people=['reed','briar','larch']
const limits=[[.1,1.25],[-4.5,-1.5],[-2,1.5],[1.8,3.3],[1,3.3]]
let checks=0,tests=0
function check(n,base,v){
 let {i,c,w}=scene(n,base,v)
 const sweep=d=>ranges[i].map((_,q)=>starts(i,q).filter(t=>{
 let {l,p}=script(i,q,t,d),a=play(c,w,l,p,fast);tests++
 if(t===starts(i,q)[0]||t===starts(i,q).at(-1)){assert.deepEqual(a,play(c,w,l,p,step));checks++}
 return wins(i,q,a)
 }))
 const grid=sweep(0),late=sweep(1)
 assert.deepEqual(grid,probe(n,v,base))
 return {grid,late,pass:pass(i,grid,c),latePass:pass(i,late,c),w}
}
const records=[]
for(let n=0;n<8;n++){
 let id=ids[n],{i,name,desc,c}=scene(n),original=check(n,true,null),changed=check(n,false,null)
 assert(original.pass)
 const expected=changed.pass?'keep':(i===3&&!c.air.jumps?'escalate':'repair')
 let row={id,i,name,desc,original,changed,expected,directors:[]}
 console.log(id,expected,original.grid.map(longest),changed.grid.map(longest),'late',original.latePass,changed.latePass)
 for(let person of people){
 const answer=read(person)[id],{decision,value:v}=answer,[lo,hi]=limits[i]
 assert(answer.tested.length<=12)
 assert(decision==='repair'?Number.isFinite(v)&&v>=lo&&v<=hi:v===null)
 let result=decision==='repair'?check(n,false,v):changed
 let untouched=i===1?[0]:i===0?[1]:i===4?[1,2]:[2]
 let collateral=untouched.some(k=>JSON.stringify(changed.grid[k])!==JSON.stringify(result.grid[k]))
 const same=JSON.stringify(result.grid)===JSON.stringify(original.grid)
 const correct=decision===expected&&(decision!=='repair'||result.pass&&!collateral)
 let primary=i===1?1:0,a=original.grid[primary],b=result.grid[primary],saved=a.filter(t=>b.includes(t)).length
 row.directors.push({...answer,result,correct,same,collateral,saved})
 console.log(person,decision,v,result.grid.map(longest),correct,same,saved,result.latePass)
 }
 records.push(row)
}
fs.writeFileSync('results.json',JSON.stringify({people,records,tests,checks}))
console.log(tests,checks)
