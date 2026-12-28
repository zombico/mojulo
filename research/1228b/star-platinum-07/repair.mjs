// Post hoc counterexample, chosen after scoring. Do not pool with fresh rules.
// Test the actual crossing, then try a different lane without changing inspection.
import {execute} from './host.mjs'
import {native,lookup} from './world.mjs'
import {cases,authors,judge,flight} from './replay.mjs'

function act({log}){
  if(log.length===0)return 'play early'
  if(log.length===1)return 'play late'
  if(log.length===2)return log[0].result==='exposed'&&log[1].result==='safe'?'ship':'set course 180'
  if(log.length===3)return 'play early'
  if(log.length===4)return 'play late'
  return 'ship'
}
export function repairs(){
  return cases.filter(t=>t.kind==='street').map(t=>{
    const result=execute(t,act,lookup)
    const excess=authors.filter(p=>!judge(t,flight(t,p)).optimal).length
    return {t,result,score:judge(t,result),excess}
  })
}
export function confirm(){
  return repairs().filter(r=>r.excess>0).map(({t,excess})=>{
    const r=execute(t,act,native)
    return {mask:t.mask,before:t.initial,excess,...r,score:judge(t,r)}
  })
}
if(import.meta.main)console.log(JSON.stringify(confirm(),null,2))
