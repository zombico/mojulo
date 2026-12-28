import {readFileSync} from 'node:fs'
import {keys} from '../star-platinum-01/concepts.mjs'
import {mask,score,sets,frontier,mean} from '../star-platinum-01/frontier.mjs'
import {trials,validate,sample,station} from './bench.mjs'
import {checkLabels,checkAudit} from './launch.mjs'

// Check against a separate, rounded SI conversion, safe for these small fixtures.
// The ruler implementation uses integer decimal parsing and BigInt instead.
export function reference(s){
  const unit=s.match(/[a-z]+$/)[0]
  const n=Math.round(parseFloat(s)*({m:1e6,cm:1e4,mm:1e3,um:1})[unit])
  if(!Number.isSafeInteger(n))throw Error('Unknown unit')
  return n
}
export function square(t,p){
  const [x,y]=sample(t,p).map(reference)
  return x*x+y*y
}
export const arms=['A','B','C','D']
export function audit(t,r){
  checkLabels(r.labels)
  checkAudit(r.bits,r.squares)
  const purchased=validate(r.plan).map(id=>station(t,id))
  const readings=r.squares.split(',')
  const {arm,duty,layout,id}=t
  const route=purchased.map(p=>keys[p]??(p<0?'-':'*')).join('')
  let seen='',correct=0,exact=0,linked=0,usable=0
  const curve=[]
  for(const [i,p] of purchased.entries()){
    if(p>=0){
      linked++
      const q=square(t,p)
      const closed=r.bits[i]===(q<=625000000?'1':'0')
      const precise=readings[i]===String(q)
      correct+=+closed
      exact+=+precise
      if(keys[p]){
        seen+=keys[p]
        if(closed&&precise)usable++
      }
    }
    curve.push(score(duty,mask(seen)))
  }
  return {arm,duty,layout,id,route,linked,relevantPool:seen.length,correct,exact,usable,
    coverage:curve.at(-1),best:frontier(duty,6).top,random:mean(sets[6].map(m=>score(duty,m))),
    prefixMean:mean(curve)}
}
export function evaluate(records){
  if(records.length!==trials.length||new Set(records.map(r=>r.id)).size!==trials.length)
    throw Error('One response per trial')
  return trials.map(t=>audit(t,records.find(r=>r.id===t.id)))
}
export function summary(data){
  return arms.map(arm=>{
    const subset=data.filter(r=>r.arm===arm)
    const sum=k=>subset.reduce((n,r)=>n+r[k],0)
    const avg=k=>sum(k)/subset.length
    const coverage=avg('coverage'),base=avg('random'),best=avg('best')
    return {arm,n:subset.length,base,best,coverage,lift:(coverage-base)/(best-base),
      prefixMean:avg('prefixMean'),optimal:subset.filter(r=>r.coverage===r.best).length,
      linked:sum('linked'),relevantPool:sum('relevantPool'),correct:sum('correct'),
      exact:sum('exact'),usable:sum('usable')}
  })
}
export function csv(rows){
  const fields=Object.keys(rows[0])
  return [fields.join(','),...rows.map(row=>fields.map(k=>typeof row[k]==='number'?+row[k].toFixed(8):row[k]).join(','))].join('\n')+'\n'
}
if(import.meta.main){
  const data=evaluate(JSON.parse(readFileSync(new URL('submissions.json',import.meta.url))))
  process.stdout.write(csv(process.argv.includes('--summary')?summary(data):data))
}
