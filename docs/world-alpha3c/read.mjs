// A fresh controller receives only a read-only store and public revision IDs.
import {DatabaseSync} from 'node:sqlite'
import {openSessionMemory} from '../../control/lib/world/session-memory.js'

const [path,changes]=process.argv.slice(2)
const db=new DatabaseSync(path,{readOnly:true})
const memory=openSessionMemory(db,{readOnly:true,capacity:24})
const predictions=JSON.parse(changes).map((flips,i)=>{
  const project=String(i)
  const output=[]
  for (const d of 'WL') for(let a=0;a<8;a++) for(let b=0;b<8;b++) {
    const revision=flips.includes(String(a))?'1':'0'
    const keys=[
      {project,concept:'priority',scope:'shared',revision,code:String(a)},
      {project,concept:'limit',scope:d,revision:'0',code:String(b)}
    ]
    const votes=keys.map(key=>memory.votes(key))
    // Reproduce Study 52: unknowns and ties default to zero.
    const bits=votes.map(rows=>{
      const count=bit=>rows.find(row=>row.answer===bit)?.matches??0
      return Number(count(1)>count(0))
    })
    const prediction=2*bits[0]+bits[1]
    // Diagnostic only: when factors disagree or are missing, inspect up to
    // eight recent trials per factor for an unambiguous same-pair match.
    let fallback=prediction
    if(votes.some(rows=>rows.length!==1)) {
      const [left,right]=keys.map(key=>memory.evidence(key).filter(e=>e.kind==='match'))
      const matches=new Set()
      for(const p of left) for(const l of right) {
        if(p.source===l.source) matches.add(2*p.answer+l.answer)
      }
      fallback=matches.size===1?[...matches][0]:null
    }
    output.push([prediction,fallback])
  }
  return output
})
db.close()
process.stdout.write(JSON.stringify(predictions))
