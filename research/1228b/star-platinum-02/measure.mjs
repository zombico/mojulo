import {readFileSync} from 'node:fs'
import {keys} from '../star-platinum-01/concepts.mjs'
import {score,mask,names,sets,frontier,groups,mean} from '../star-platinum-01/frontier.mjs'
import {checkDirect,trials,links,decode,validate} from './sky.mjs'

export const raw=JSON.parse(readFileSync(new URL('submissions.json',import.meta.url)))

// Select just by frequency of use. Average over every tied selection at the cutoff.
export function frequent(node,rows,gas){
  const hits=keys.map(k=>rows.filter(row=>row.includes(k)).length)
  const total=m=>hits.reduce((v,h,j)=>v+((m>>j)&1)*h,0)
  const max=Math.max(...sets[gas].map(total))
  return mean(sets[gas].filter(m=>total(m)===max).map(m=>score(node,m)))
}

function sketchMetrics({node,code},r,truth){
  const drawing=r.map.split(/[,/]/).map(s=>decode(code,s))
  const overlap=drawing.map((row,i)=>names(mask(row)&mask(truth[i])).length)
  const sum=xs=>xs.reduce((a,b)=>a+b,0)
  const matched=sum(overlap)
  const proposed=drawing.join('').length,actual=truth.join('').length
  // Exact expected overlap under a uniform global permutation of fact identities.
  const chance=sum(drawing.map((s,i)=>s.length*truth[i].length/keys.length))
  return {
    matched,proposed,actual,f1:2*matched/(proposed+actual),nullF1:2*chance/(proposed+actual),
    exactRows:overlap.filter((n,i)=>n===drawing[i].length&&n===truth[i].length).length,
    bySketch:frequent(node,drawing,6)}
}
export function measure(t,r,direct=false){
  if(direct)checkDirect(r)
  else validate(t,r)
  const {code,node,id}=t
  const truth=[...node].flatMap(links)
  const six=decode(code,r.six),five=decode(code,r.five)
  const price=r.choice==='BUY'?1:0
  const value=s=>score(node,mask(s))
  const free=value(six),hint=value(five),prefix=value(six.slice(0,5))
  const chosen=price?hint:free
  return {node,id,choice:r.choice,six,five,free,prefix,hint,chosen,
    marginal6:free-prefix,surveyChange:hint-prefix,net:hint-free,
    best6:frontier(node,6).top,best5:frontier(node,5).top,
    random:mean(sets[6].map(m=>score(node,m))),
    ...(direct?{}:sketchMetrics(t,r,truth)),
    byCount:frequent(node,truth,6),
    byPaidCount:frequent(node,truth,5)}
}
export function cohort(source,direct=false){
  if(source.length!==trials.length||new Set(source.map(r=>r.id)).size!==trials.length)
    throw Error('Expected one submission per trial')
  return trials.map(t=>measure(t,source.find(r=>r.id===t.id),direct))
}
export const rows=cohort(raw)
export function summary(data=rows){
  return groups.map((group,level)=>{
    const subset=data.filter(r=>group.includes(r.node))
    const avg=k=>mean(group.map(node=>mean(subset.filter(r=>r.node===node).map(r=>r[k]))))
    const stats={level,n:subset.length}
    for(const k of ['random','best6','free','chosen','prefix','hint','best5','bySketch','byCount','byPaidCount','f1','nullF1'])if(k in subset[0])stats[k]=avg(k)
    stats.lift=(stats.chosen-stats.random)/(stats.best6-stats.random)
    stats.noHintLift=(stats.free-stats.random)/(stats.best6-stats.random)
    return stats
  })
}
export function csv(data){
  const fields=Object.keys(data[0])
  return [fields.join(','),...data.map(row=>fields.map(k=>typeof row[k]==='number'?+row[k].toFixed(8):row[k]).join(','))].join('\n')+'\n'
}
if(import.meta.main)process.stdout.write(csv(process.argv.includes('--summary')?summary():rows))
