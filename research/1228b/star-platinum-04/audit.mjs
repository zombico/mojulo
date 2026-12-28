import {readFileSync} from 'node:fs'
import {score,mean,names,mask} from '../star-platinum-01/frontier.mjs'
import {fly,gas,targets} from './course.mjs'
import {courses,trials,arms} from './launch.mjs'
import {catalogue,condition,describe} from './navigator.mjs'

export function inspect(t,path,pool){
  const seen=fly(path)
  if(path.length!==gas)throw Error('Incomplete flight')
  const {id,d,arm,pattern}=t
  const {route,peak}=courses[d]
  const hidden=[...pattern].map((k,i)=>k==='.'?i:-1).filter(i=>i>=0)
  const shown=gas-hidden.length
  const correct=hidden.filter(i=>path[i]===route[i]).length
  const recovered=hidden.filter(i=>path.includes(route[i])).length
  const kept=[...pattern].filter((k,i)=>k===path[i]).length
  const prefix=[...path].map((_,i)=>score(d,fly(path.slice(0,i+1))))
  const outcomes=prefix.at(-1)
  const random=describe(condition(pool,pattern))
  const permutations=pool.filter(r=>mask(r.path)===mask(path))
  const bestOrder=Math.max(...permutations.map(r=>r.coverage))
  return {arm,d,id,pattern,path,route,observed:names(seen),shown,kept,
    omitted:hidden.length,recovered,correct,exact:path===route,
    coverage:outcomes,full:outcomes===6,early:mean(prefix),peak:peak/gas,
    bestOrder,orderingLoss:bestOrder-outcomes,selectionLoss:6-bestOrder,
    random:random.mean,randomFull:random.full/random.n}
}
export function evaluate(records,flights=trials){
  if(records.length!==flights.length||new Set(records.map(r=>r.id)).size!==flights.length)
    throw Error('One submission per trial required')
  const byId=new Map()
  for(const d of targets){
    const pool=catalogue(d)
    for(const t of flights.filter(t=>t.d===d)){
      byId.set(t.id,inspect(t,records.find(r=>r.id===t.id).path,pool))
    }
  }
  return flights.map(t=>byId.get(t.id))
}
export function summary(rows){
  return arms.filter(a=>rows.some(t=>t.arm===a)).map(arm=>{
    const subset=rows.filter(r=>r.arm===arm)
    const sum=k=>subset.reduce((s,r)=>s+Number(r[k]),0)
    const avg=k=>sum(k)/subset.length
    const baseline=mean(targets.map(d=>courses[d].all.mean))
    return {arm,shown:sum('shown'),kept:sum('kept'),omitted:sum('omitted'),
      recovered:sum('recovered'),correct:sum('correct'),exact:sum('exact'),
      full:sum('full'),coverage:avg('coverage'),early:avg('early'),
      leverage:(avg('coverage')-baseline)/(6-baseline),
      random:avg('random'),randomFull:avg('randomFull'),
      orderingLoss:avg('orderingLoss'),selectionLoss:avg('selectionLoss')}
  })
}
export function csv(rows){
  const fields=Object.keys(rows[0])
  return [fields.join(','),...rows.map(row=>fields.map(k=>typeof row[k]==='number'?+row[k].toFixed(8):row[k]).join(','))].join('\n')+'\n'
}
if(import.meta.main){
  const repeat=process.argv.includes("--repeat")
  const flights=repeat?(await import("./repeat.mjs")).repeats:trials
  const rows=evaluate(JSON.parse(readFileSync(new URL(repeat?"repeat.json":"submissions.json",import.meta.url))),flights)
  process.stdout.write(csv(process.argv.includes('--summary')?summary(rows):rows))
}
