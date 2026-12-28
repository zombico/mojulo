import {table,score} from '../star-platinum-01/frontier.mjs'
import {stations,targets,advance,fly,gas} from './course.mjs'

// For these positive rules, the least and greatest possible completions
// agree on a claim exactly when every completion agrees. No live bit is read.
const caches=new Map()
export function vector(d,m){
  if(!caches.has(d))caches.set(d,{truth:table(d),memo:new Map()})
  const {truth,memo}=caches.get(d)
  if(!memo.has(m)){
    const v=Array(6).fill(0)
    for(let w=0;w<4096;w++){
      const changed=truth[w&m]^truth[w|(4095^m)]
      for(let j=0;j<6;j++)v[j]+=1-((changed>>j)&1)
    }
    memo.set(m,v.map(n=>n/4096))
  }
  return memo.get(m)
}
const sum=xs=>xs.reduce((a,b)=>a+b,0)
export function bearings(d,path){
  const m=fly(path),here=vector(d,m),need=here.map(n=>1-n)
  return [...stations].filter(k=>!path.includes(k)).map(k=>{
    const next=vector(d,advance(m,path.at(-1)||'',k))
    const delta=next.map((n,j)=>n-here[j])
    const product=Math.hypot(...delta)*Math.hypot(...need)
    const dot=sum(delta.map((n,i)=>n*need[i]))
    const angle=product?Math.acos(Math.min(1,dot/product))*180/Math.PI:null
    return {k,delta,gain:sum(delta),angle}
  })
}

// Evaluate every journey before thinning. Tie order is deterministic.
export function catalogue(d){
  const values=Array.from({length:4096},(_,m)=>score(d,m))
  const entries=[]
  function walk(p,m,total){
    if(p.length===gas){entries.push({path:p,coverage:values[m],total});return}
    for(const k of stations)if(!p.includes(k)){
      const n=advance(m,p.at(-1)||'',k)
      walk(p+k,n,total+values[n])
    }
  }
  walk('',0,0)
  return entries
}
export function condition(pool,pattern){
  const constraints=[...pattern].flatMap((k,i)=>k==='.'?[]:[[i,k]])
  return pool.filter(r=>constraints.every(([i,k])=>r.path[i]===k))
}
export function describe(pool){
  return {n:pool.length,full:pool.filter(r=>r.coverage===6).length,
    mean:pool.reduce((s,r)=>s+r.coverage,0)/pool.length}
}
export function reveal(route,slots){
  return [...route].map((k,i)=>slots.includes(i)?k:'.').join('')
}
export function calculate(d){
  const pool=catalogue(d)
  const best=pool.reduce((a,b)=>b.coverage>a.coverage||
    (b.coverage===a.coverage&&b.total>a.total)?b:a)
  const route=best.path, order=[]
  let remaining=pool
  while(order.length<gas){
    let winner=null
    for(let i=0;i<gas;i++)if(!order.includes(i)){
      const keep=remaining.filter(r=>r.path[i]===route[i])
      const {mean,full}=describe(keep)
      if(!winner||mean>winner.mean||(mean===winner.mean&&full>winner.full))
        winner={i,keep,mean,full}
    }
    order.push(winner.i)
    remaining=winner.keep
  }
  const patterns={free:'......',static:'......',live:'......',
    one:reveal(route,order.slice(0,1)),two:reveal(route,order.slice(0,2)),
    tail:reveal(route,order.slice(-2)),four:reveal(route,order.slice(0,4)),all:route}
  const sameSet=pool.filter(r=>[...route].every(k=>r.path.includes(k)))
  return {route,order,patterns,peak:best.total,all:describe(pool),sameSet:describe(sameSet)}
}
export function computer(){
  return Object.fromEntries(targets.map(d=>[d,calculate(d)]))
}
if(import.meta.main)console.log(JSON.stringify(computer(),null,2))
