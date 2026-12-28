import {readFileSync as read,existsSync} from 'node:fs'
import {layouts,reference} from './oracle.mjs'
import {input} from '../inherited/model.mjs'
import {pathToFileURL} from 'node:url'
import {resolve} from 'node:path'
const file=s=>read(s,'utf8')
const same=(a,b)=>a===b||Number.isFinite(a)&&Number.isFinite(b)&&Math.abs(a-b)<1e-8
function rings(a,b){
 if(!Array.isArray(a)||a.length!==b.length)return false
 const bag=a.slice()
 for(const q of b){
  let i=bag.findIndex(z=>['at','x','y','r'].every(k=>same(z[k],q[k])))
  if(i<0)return false
  bag.splice(i,1)
 }
 return true
}
import {pond as decision} from './choice.mjs'
const all=layouts()
const demo={...input,reach:3,sites:[{x:8.4,y:2},{x:7,y:9},{x:10.2,y:6.4}]}
const fields=[...all,...[4,2.5,2].map(deadline=>({...demo,deadline}))]
const tests=[]
for(const [i,field] of fields.entries())for(const sites of [field.sites,[]])for(const t of [0,1.045,3.58,field.deadline,9.85,.225,2,5]){
 const o={...field,t,sites}
 const w=reference(o)
 const pts=[...o.pads,...sites,...o.stones,{x:i%4,y:-.011},{x:0,y:0}]
 for(let s of w.rings)pts.push({x:s.x+s.r*.4,y:s.y})
 tests.push({o,i,w,samples:pts.map(({x,y})=>[x,y,w.rise(x,y)])})
}
async function score(src){
 let errors={},passed=0,plant=0,samples=0,fn
 try{fn=(await import(pathToFileURL(resolve(src)))).pond}catch(e){return {error:String(e)}}
 const hit=(k,i,time)=>{if(!errors[k])errors[k]={layout:i,t:time,n:0};errors[k].n++}
 for(const {o,i,w,samples:pts} of tests){
  const arg=structuredClone(o)
  let ok=true,miss=k=>{hit(k,i,o.t);ok=false}
  try{
   const out=fn(arg)
   if(out.choice!==w.choice)miss('choice');else plant++
   if(!Array.isArray(out.lit)||out.lit.length!==w.lit.length||w.lit.some((x,j)=>!same(x,out.lit[j])))miss('lit')
   if(!rings(out.rings,w.rings))miss('rings')
   samples+=pts.length
   if(pts.some(([x,y,z])=>!same(z,out.rise(x,y))))miss('rise')
   if(JSON.stringify(arg)!==JSON.stringify(o))miss('mutation')
  }catch(e){miss('exception')}
  if(ok)passed++
 }
 return {pass:passed===tests.length,passed,correctChoices:plant,probePoints:samples,errors}
}
let runs={}
for(let arm of ['bare','pool','bloom'])for(let j=1;j<=4;j++){
 const f=arm+j+'/answer.mjs'
 if(!existsSync(f))continue
 let raw=read(f)
 runs[arm+j]={bytes:raw.length,...await score(f)}
}
const thresholds=[300,450,600,750,900,1200,1800].map(cap=>[cap,...['bare','pool','bloom'].map(a=>[1,2,3].filter(n=>runs[a+n]?.bytes<=cap&&runs[a+n].pass).length)])
console.log(JSON.stringify({layouts:all.length,demos:fields.length-all.length,snapshots:tests.length,choiceOnly:tests.filter(({o,w})=>decision(o)===w.choice).length,plantCases:tests.filter(x=>x.w.choice>=0).length,thresholds,runs},null,2))
