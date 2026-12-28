// Post-hoc sensitivity check. Move only the tolerance on a successor's copy.
// Keep both the submitted measurement and an independent raw-vector reference.
import {readFileSync} from 'node:fs'
import {trials,station,sample} from './bench.mjs'
import {square,csv} from './audit.mjs'

export function drift(records){
  const errors=[]
  for(const t of trials){
    const r=records.find(r=>r.id===t.id)
    for(const [i,id] of r.plan.split(',').entries()){
      const p=station(t,id)
      if(p<0)continue
      const expected=square(t,p),stored=r.squares.split(',')[i]
      if(String(expected)===stored)continue
      const [x,y]=sample(t,p)
      const disagrees=um=>stored==='X'||(Number(stored)<=um*um)!==(expected<=um*um)
      let changed=0
      for(let limit=24900;limit<=25100;limit++)if(disagrees(limit))changed++
      errors.push({arm:t.arm,id:t.id,pair:id,x,y,expected,stored,
        mismatch25000:disagrees(25000),mismatch24990:disagrees(24990),changedOf201:changed})
    }
  }
  return errors
}
if(import.meta.main){
  const data=drift(JSON.parse(readFileSync(new URL('submissions.json',import.meta.url))))
  process.stdout.write(data.length?csv(data):'All squares agree\n')
}
