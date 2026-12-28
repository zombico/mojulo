import {readFileSync} from 'node:fs'
import {advance,targets,enumerate,gas} from '../star-platinum-04/course.mjs'
import {score} from '../star-platinum-01/frontier.mjs'
import {computer} from './computer.mjs'
const original=JSON.parse(readFileSync(new URL('../star-platinum-04/courses.json',import.meta.url)))
const size=4096
const ids=Array.from({length:size},(_,w)=>w)
const count=Array.from({length:64},(_,v)=>v.toString(2).split('1').length-1)
export const pilots=await Promise.all(Array.from({length:8},async(_,i)=>
  (await import('./pilots/'+(i+1)+'.mjs')).choose))
export const greedy=({moves})=>moves.filter(m=>m.safe).reduce((a,b)=>a.gain>=b.gain?a:b).id
export const firstSafe=({moves})=>moves.find(m=>m.safe).id

export function fixedCosts(d,c){
  const cost=new Map()
  // Expected visits equal the sum of probabilities of not finishing before each visit.
  function pending(m){
    if(!cost.has(m)){
      let n=0
      for(const w of ids)if(c.unresolved(m,w))n++
      cost.set(m,n/size)
    }
    return cost.get(m)
  }
  let min=Infinity,route='',peak=0,full=0
  enumerate(gas,(p,m)=>{
    if(score(d,m)!==6)return
    full++
    let n=0,total=0,x=0
    for(let i=0;i<gas;i++){
      n+=pending(x)
      x=advance(x,p[i-1]||'',p[i])
      total+=score(d,x)
    }
    peak=Math.max(peak,total)
    if(n<min){min=n;route=p}
  })
  return {full,fixedFastest:route,fixedMin:min,fixedPeak:peak/gas}
}

export function run(c,choose,mode='live'){
  const seen=new Map()
  const answers=[]
  for(const w of ids){
    let path='',m=0,total=0,single=0
    while(path.length<gas){
      const key=path+':'+(mode==='fixed'?0:w&m)
      if(!seen.has(key)){
        const screen=c.display(path,w,mode)
        const safe=screen.moves.filter(a=>a.safe).length
        const id=choose(screen)
        if(!screen.moves.some(a=>a.id===id))throw Error('Invalid visit '+id+' at '+path)
        seen.set(key,{id,safe})
      }
      const {id,safe}=seen.get(key)
      if(safe===1)single++
      m=advance(m,path.at(-1)||'',id)
      path+=id
      const need=c.unresolved(m,w)
      total+=6-count[need]
      if(!need){total+=6*(gas-path.length);break}
    }
    answers.push({path,total,single,remaining:count[c.unresolved(m,w)]})
  }
  return answers
}

export function aggregate(flights,base){
  const comparable=flights.filter((r,i)=>!r.remaining&&r.path.length<base[i].path.length).length
  const more=flights.filter((r,i)=>r.path.length>base[i].path.length).length
  const visits=flights.reduce((s,r)=>s+r.path.length,0)
  const passes=flights.filter(r=>!r.remaining).length
  const total=flights.reduce((s,r)=>s+r.total,0)
  const baseVisits=base.reduce((s,r)=>s+r.path.length,0)
  const baseTotal=base.reduce((s,r)=>s+r.total,0)
  const dominates=passes===flights.length&&total>=baseTotal&&visits<=baseVisits&&
    (total>baseTotal||visits<baseVisits)
  return {worlds:flights.length,passes,early:total/(gas*flights.length),gas:visits/flights.length,
    faster:comparable,slower:more,alone:flights.reduce((s,r)=>s+r.single,0)/visits,dominates}
}
export function generate(){
  const rows=[],bounds=[],routes=[]
  const batches=new Map(),refs=[]
  for(const d of targets){
    const c=computer(d)
    const {route}=original[d]
    const ref=run(c,s=>route[s.path.length])
    refs.push(...ref)
    const {progress,cost}=c.bounds()
    bounds.push({d,route,...fixedCosts(d,c),adaptivePeak:progress/gas,adaptiveMin:cost})
    function add(mode,pilot,flights){
      rows.push({mode,pilot,d,...aggregate(flights,ref)})
      const key=mode+'/'+pilot
      if(!batches.has(key))batches.set(key,{mode,pilot,out:[]})
      batches.get(key).out.push(...flights)
      if(mode==='live'||mode==='reference'){
        const counts=new Map()
        for(const r of flights)counts.set(r.path,1+(counts.get(r.path)||0))
        for(const [path,n] of counts)routes.push({d,pilot,path,n})
      }
    }
    add('reference','04',ref)
    add('greedy','maxGain',run(c,greedy))
    add('feasible','firstSafe',run(c,firstSafe))
    for(const mode of ['live','fixed','unmarked'])
      for(const [i,p] of pilots.entries())add(mode,i+1,run(c,p,mode))
  }
  const pooled=Array.from(batches.values(),({mode,pilot,out})=>({mode,pilot,...aggregate(out,refs)}))
  return {bounds,rows,pooled,routes}
}
export function csv(rows){
  const keys=Object.keys(rows[0])
  return [keys.join(','),...rows.map(r=>keys.map(k=>typeof r[k]==='number'?+r[k].toFixed(9):r[k]).join(','))].join('\n')+'\n'
}
if(import.meta.main){
  const key=process.argv[2]||'pooled'
  process.stdout.write(csv(generate()[key]))
}
