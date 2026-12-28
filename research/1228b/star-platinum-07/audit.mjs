import {readFileSync} from 'node:fs'
import {assignments} from './live.mjs'
import {cases,authors,judge,flight,csv} from './replay.mjs'

export function sessions(){
  const visits=JSON.parse(readFileSync(new URL('visits.json',import.meta.url),'utf8'))
  return visits.map(({id,...r})=>{
    const t=assignments[id],{success,gas,writes,changes,minimum}=judge(t,r)
    return {id,kind:t.kind,access:t.access.join('/'),gas,writes,changes,minimum,success,
      trace:r.log.map(e=>e.cmd+'='+e.result).join(' | ')}
  })
}
// Each row is the behavior of one rule at the same access mask across
// all compatible saves. Distinct hidden states can have identical receipts.
export function detail(){
  const rows=[]
  for(const [i,p] of authors.entries())for(const t of cases){
    const r=flight(t,p)
    const {success,minimum,changes,gas,writes}=judge(t,r)
    rows.push({author:i+1,kind:t.kind,mask:t.mask,current:Object.values(t.initial).join('/'),
      success,minimum,changes,gas,writes,trace:r.log.map(e=>e.cmd+'='+e.result).join(' | ')})
  }
  return rows
}
if(import.meta.main)process.stdout.write(csv(process.argv[2]==='all'?detail():sessions()))
