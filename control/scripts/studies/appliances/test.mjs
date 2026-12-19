import assert from 'node:assert/strict'
import {spec,stroke,tool} from './core/stroke.mjs'
import {envelope,changeover} from './core/changeover.mjs'
import {pickup} from './core/pickup.mjs'
import {dispatch} from './core/dispatch.mjs'
const w={mode:'comb',locked:true,load:0,speed:0,free:126}
assert.equal(changeover(w,'blade',spec),'INDEX')
for(let v of [{speed:1},{free:NaN},{load:1},{locked:false}])assert.equal(changeover({...w,...v},'blade',spec),'HOLD')
assert.equal(changeover({...w,free:125},'blade',spec),'WITHDRAW')
assert(!envelope({...tool,face:111}).feasible)
for(let i=0;i<=1800;i++){
 const a=Math.PI*i/1800
 for(let [y,z,r] of [[-107.5,0,2.5],[-107.5,8,2.5],[-106.5,-2,0],[107,-4,0],[107,4,0],[22,22.5,0],[98,4,0]]){
 const h=110+y*Math.cos(a)+z*Math.sin(a)-r,d=-y*Math.sin(a)+z*Math.cos(a)
 assert(h>=-1e-9&&Math.abs(d)+r<=spec.radius+1e-9)
 }
}
for(let i=0;i<=1050;i++){
 const t=i/100,q=stroke(t)
 assert.deepEqual(q,stroke(t))
 assert.equal(stroke(t,false).progress,0)
 if(t>=4){assert.equal(stroke(t,true,false).x,150);if(!q.locked)assert.equal(q.x,150)}
}
assert.equal(stroke(10).x,740)
let obs={fresh:true,blocked:false,bound:12,loose:6,row:0,retries:1,tolerance:1}
for(let [v,a] of [[{},'LOOSEN'],[{fresh:false},'HOLD'],[{retries:0},'PLOW'],[{loose:0,retries:0},'REVIEW'],[{bound:0,loose:0,row:6},'GATHER'],[{bound:0,loose:0},'DONE']])assert.equal(dispatch({...obs,...v}),a)
const opt={bag:90,stop:1}
assert.equal(pickup([91],{...opt,policy:'single'}),null)
assert.equal(pickup([0,0],opt).bags,0)
for(let bag of [60,90,120])for(let stop of [.5,1,3])for(let carry of [false,true]){
 const a=[8,15,18,20,22,27,27,25,32,34,30,25,20,17,10]
 let best=Infinity
 const sub=a.map((_,i)=>a.map((_,j)=>{
 if(j<i)return 0
 const v=a.slice(i,j+1)
 return Math.min(...v.map((_,k)=>v.reduce((s,x,h)=>s+x*.8*Math.abs(h-k),0)))+stop*bag+(carry?0:2*bag*Math.ceil(v.reduce((x,y)=>x+y,0)/bag))
 }))
 for(let mask=0;mask<16384;mask++){
 let h=0,c=carry?2*bag*Math.ceil(a.reduce((x,y)=>x+y,0)/bag):0
 for(let j=0;j<15;j++)if(j===14||mask&(1<<j)){c+=sub[h][j];h=j+1}
 best=Math.min(best,c)
 }
 assert(Math.abs(pickup(a,{bag,stop,carry}).score-best)<1e-6)
}
console.log('Passed geometry, replay, faults, dispatch and 18 exhaustive grouping checks',spec)

import {readFileSync} from 'node:fs'
import {createHash} from 'node:crypto'
import * as helpers from './core/appliance.mjs'
import {schedule,evaluate} from './folder.mjs'
import {run} from './yard-01.mjs'

const read = name => readFileSync(new URL(name, import.meta.url), 'utf8')
const record = JSON.parse(read('lineage.json'))
assert.equal(createHash('sha256').update(read(record.module)).digest('hex'), record.sha256)
assert.deepEqual(Object.keys(record.primitives).sort(), Object.keys(helpers).sort())
for (const [revision, path] of [
  ['Folder 12','folder.mjs'],
  ['Groundskeeper 01','yard-01.mjs'],
  ['Groundskeeper 13','core/changeover.mjs']
]) {
  const code = read(path)
  const used = Object.keys(helpers).filter(name => new RegExp('\\b'+name+'\\s*\\(').test(code))
  const credited = Object.keys(record.primitives).filter(name => record.primitives[name][revision] === path)
  assert.deepEqual(used.sort(), credited.sort())
}
const jobs = JSON.parse(read('jobs.json'))
assert.equal(jobs.length, 5)
assert.equal(schedule(jobs.length).at(-1).delivery, 69.3)
for (const job of jobs) {
  assert.deepEqual(evaluate(job), {gate:'TRANSFER',accepted:true,compact:false})
  assert.equal(evaluate({...job,preWidth:NaN}).accepted,false)
}
const yard = {lanes:Array.from({length:10},(_,i)=>.46+i*7.08/9),obs:[[3.7,2.03,.28]]}
const result = run({points:[[11,4,1,1]]},yard,{selected:[]})
assert.equal(result.ok,true)
assert.equal(run({points:[[2,4,1,1]]},yard,{selected:[]}).ok,false)
console.log('Passed recorded imports, Folder decisions and historical Groundskeeper yard checks')
