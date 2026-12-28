// Exploratory replay only. After seeing the submissions, hold five readings
// fixed in revision duty and trade the stored baseline for the causal link.
import {readFileSync} from 'node:fs'
import {mask,score} from '../star-platinum-01/frontier.mjs'
import {evaluate,csv} from './audit.mjs'
export function swap(rows){
  return rows.filter(r=>r.duty==='V'&&r.route.includes('B')&&!r.route.includes('F')).map(r=>{
    const trial=r.route.replace('B','F')
    const after=score('V',mask(trial))
    return {id:r.id,arm:r.arm,route:r.route,trial,before:r.coverage,after,gain:after-r.coverage}
  })
}
if(import.meta.main){
  const data=evaluate(JSON.parse(readFileSync(new URL('submissions.json',import.meta.url))))
  process.stdout.write(csv(swap(data)))
}
