// Combine the two cohorts only for the replicated conditions. Expose the
// latency of settlement separately from the terminal result.
import {readFileSync} from 'node:fs'
import {score,mean} from '../star-platinum-01/frontier.mjs'
import {fly,gas} from './course.mjs'
import {repeats} from './repeat.mjs'
import {summary,evaluate,csv} from './audit.mjs'
export function pooled(data){
  return summary(data).map(s=>{
    const selected=data.filter(r=>r.arm===s.arm)
    const result={arm:s.arm,n:selected.length,...s}
    for(let i=1;i<=gas;i++)
      result['step'+i]=mean(selected.map(r=>score(r.d,fly(r.path.slice(0,i)))))
    return result
  })
}
if(import.meta.main){
  const read=name=>JSON.parse(readFileSync(new URL(name,import.meta.url)))
  process.stdout.write(csv(pooled([...evaluate(read('submissions.json')),...evaluate(read('repeat.json'),repeats)])))
}
