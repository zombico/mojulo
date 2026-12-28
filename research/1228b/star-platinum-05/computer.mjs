// Hidden instrument. Only display() is available to submitted pilots.
import {duties} from '../star-platinum-01/concepts.mjs'
import {table,mask} from '../star-platinum-01/frontier.mjs'
import {advance,stations,relay,gas,bit,fly} from '../star-platinum-04/course.mjs'
import {bearings,vector} from '../star-platinum-04/navigator.mjs'
const direct=mask(stations)
const labels={R:'recover history',V:'verify a revision',P:'permit a present action',S:'sustain the next successor'}
const counts=Array.from({length:4096},(_,i)=>i.toString(2).split('1').length-1)
const dead={safe:false}
const options=Array.from({length:4096},(_,i)=>[...stations].filter(k=>!(i&bit(k))))
const completions=Array.from({length:7},(_,n)=>({safe:true,progress:6*n,cost:0}))

export function computer(d){
  const truth=table(d)
  // Positive claim formulas: comparing the two extremal completions is exact.
  const unresolved=(m,y)=>truth[y&m]^truth[(y&m)|(4095^m)]
  const demand=duties[d].map(s=>s.split(':')[0])
  const relevant=mask(duties[d].map(s=>s.split(':')[1]).join('').replaceAll(' ',''))
  const cache=new Map()
  const fixed=new Map()
  function future(m,y,last){
    const left=gas-counts[m&direct]
    const open=unresolved(m,y)
    if(!open)return completions[left]
    if(!left)return dead
    const key=(m*4096+(y&relevant))*16+(last?last.charCodeAt(0)-64:0)
    if(cache.has(key))return cache.get(key)
    let progress=-1,cost=Infinity
    for(const k of options[m]){
      const result=consider(m,y,last,k)
      if(result.safe){
        progress=Math.max(progress,result.progress)
        cost=Math.min(cost,result.cost)
      }
    }
    // The two bounds can come from different policies.
    const answer=progress<0?dead:{safe:true,progress,cost}
    cache.set(key,answer)
    return answer
  }
  function consider(m,y,last,k){
    const n=advance(m,last,k),fresh=n^m
    let progress=0,cost=0,branches=0
    for(let v=fresh;;v=(v-1)&fresh){
      const child=future(n,y|v,k)
      if(!child.safe)return dead
      progress+=6-counts[unresolved(n,y|v)]+child.progress
      cost+=1+child.cost
      branches++
      if(!v)break
    }
    return {safe:true,progress:progress/branches,cost:cost/branches}
  }
  function fixedSafe(m,last){
    const key=m*16+(last?last.charCodeAt(0)-64:0)
    if(fixed.has(key))return fixed.get(key)
    const ok=(m&relevant)===relevant||
      (counts[m&direct]<gas&&options[m].some(k=>fixedSafe(advance(m,last,k),k)))
    fixed.set(key,ok)
    return ok
  }
  function display(path,world,mode='live'){
    const m=fly(path),y=world&m,last=path.at(-1)||''
    const frozen=mode==='fixed'
    const open=frozen?vector(d,m).map(v=>v<1):demand.map((_,i)=>!!(unresolved(m,y)&(1<<i)))
    let moves
    if(frozen){
      moves=bearings(d,path).map(({k,delta,gain,angle})=>({
        id:k,delta,gain,angle,safe:fixedSafe(advance(m,last,k),k)
      }))
    }else{
      moves=options[m].map(id=>{
        const n=advance(m,last,id),fresh=n^m
        const delta=open.map(()=>0)
        for(let v=fresh;;v=(v-1)&fresh){
          const after=unresolved(n,y|v)
          for(let i=0;i<6;i++)if(open[i]&&!(after&(1<<i)))delta[i]+=1/(1<<counts[fresh])
          if(!v)break
        }
        const gain=delta.reduce((a,b)=>a+b,0)
        const denom=Math.hypot(...delta)*Math.sqrt(open.filter(Boolean).length)
        const angle=denom?Math.acos(Math.min(1,gain/denom))*180/Math.PI:null
        return {id,delta,gain,angle,safe:mode==='unmarked'||consider(m,y,last,id).safe}
      })
    }
    const links=Object.entries(relay).map(([p,r])=>[...p,r])
    return {goal:labels[d],claims:demand.slice(),open,path,left:gas-path.length,links,moves}
  }
  return {unresolved,display,bounds:()=>future(0,0,''),size:()=>cache.size}
}
