import {budget} from '../07/recover.mjs'
import {start,turn} from '../07/game.mjs'
import {bake,seedOf,assemble} from '../07/weave.mjs'
import prior from '../07/results.json' with {type:'json'}

export const map={end:17,coins:[0,4,11,17]}
const need=(ok,msg)=>{if(!ok)throw Error(msg)}
const same=(a,b)=>[...a].sort().join('/')===[...b].sort().join('/')
export function bind(job,cards){
  const ranking=job.asks.map(cards.select)
  const use=ranking.map(r=>r.id)
  const {seed,goal}=job
  let mission
  if(seed==='causeway'){
    need(Number.isInteger(job.start)&&job.start>=0&&job.start<=map.end,'Start outside causeway')
    if(same(use,['reach-exit']))mission='exit'
    if(same(use,['coins','win-when']))mission='all'
  }else if(seed==='crossing'&&same(use,['reach-exit','unseen']))mission='crossing'
  else if(seed==='glass'&&same(use,['win-when'])&&job.inherit==='episodes')mission='glass'
  need(mission,'No tested binding for '+use.join(', '))
  if(seed!=='causeway')need(Number.isInteger(goal)&&goal>0&&goal<=budget,'Invalid goal')
  need(!job.vary||(job.vary==='start'&&seed==='causeway'),'Unsupported revision')
  return {job,mission,ranking}
}

// Mandala for one unit-speed line, no obstacles or side entrances.
// Collecting all requires the two extreme positions, in either order.
// The constructed shortest walk passes every interior pickup too.
export function bound(mission,start,world=map){
  const lo=mission==='exit'?world.end:Math.min(...world.coins)
  const hi=mission==='exit'?world.end:Math.max(...world.coins)
  const leg=(a,b)=>(a<b?'R':'L').repeat(Math.abs(a-b))
  const paths=[leg(start,lo)+leg(lo,hi),leg(start,hi)+leg(hi,lo)]
  const shortest=paths.sort((a,b)=>a.length-b.length)[0]
  return {start,minimum:shortest.length,shortest}
}
export function screen({job,mission}){
  if(job.seed!=='causeway')return null
  const before=bound(mission,job.start)
  if(!job.vary)return {...before,possible:before.minimum<=budget}
  const starts=Array.from({length:map.end+1},(_,x)=>bound(mission,x))
  const cost=x=>Math.abs(x.start-job.start)
  const feasible=starts.filter(x=>x.minimum<=budget).sort((a,b)=>cost(a)-cost(b))
  if(!feasible.length)return {...before,possible:false}
  const best=feasible[0]
  return {...best,possible:true,before,allowed:starts.length,edit:cost(best),
    ties:feasible.filter(x=>cost(x)===cost(best)).map(x=>x.start)}
}

const coinsAt=(x,positions)=>positions.includes(x)?1<<positions.indexOf(x):0
const total=bits=>bits.toString(2).replaceAll('0','').length
export function move(x,right,end){return Math.max(0,Math.min(end,x+(right?1:-1)))}

// Direct CPU representation of the line. The audit checks every edge
// separately with the actual released zone, reaction and watch functions.
export function causeway(mission,at,world=map){
  const coins=mission==='all'?world.coins:[]
  need(['exit','all'].includes(mission)&&coins.length<=16,'Unknown route')
  const state=(tick,x,mask)=>({tick,x,mask,status:(coins.length?total(mask)===coins.length:x===world.end)
    ?'won':tick>=budget?'timeout':'open'})
  return {actions:['L','R'],initial:state(0,at,coinsAt(at,coins)),
    facts:s=>coins.length?{count:total(s.mask),...Object.fromEntries(coins.map((x,i)=>['coin'+x,(s.mask>>i)&1]))}:{},
    operations:coins.length?['step','contact','take once','count','threshold','deadline']:['step','contact','exit','deadline'],
    next(s,right){
      const x=move(s.x,right,world.end)
      return state(s.tick+1,x,s.mask|coinsAt(x,coins))
    }}
}
// For the all-pickups question on this empty line, visiting both extremes
// entails every interior coin. Each feasible ordering needs only its first
// contact remembered. This does not preserve an intermediate score.
export function projected(at,world=map){
  const left=Math.min(...world.coins),right=Math.max(...world.coins)
  if(left===right||!world.coins.every(x=>Number.isInteger(x)&&x>=0&&x<=world.end))
    throw Error('Need distinct extrema on an integral line')
  const orders=[[left,right],[right,left]].filter(([first,last])=>
    Math.abs(at-first)+Math.abs(first-last)<=budget)
  const state=(tick,x,visited)=>{
    let won=false
    for(const [i,[first,last]] of orders.entries()){
      if(x===first)visited|=1<<i
      if(x===last&&(visited&(1<<i)))won=true
    }
    return {tick,x,visited,status:won?'won':tick>=budget?'timeout':'open'}
  }
  return {actions:['L','R'],initial:state(0,at,0),
    operations:['step','extreme contacts','finish in order','deadline'],
    facts:s=>Object.fromEntries(orders.map(([first],i)=>['coin'+first,(s.visited>>i)&1])),
    next:safeMove}
  function safeMove(s,rightward){
    return state(s.tick+1,move(s.x,rightward,world.end),s.visited)
  }
}
export function model(binding,where){
  const {mission,job}=binding
  if(job.seed==='causeway')return mission==='all'?projected(where.start):causeway(mission,where.start)
  const {origin,rule}=prior.seed,code=assemble(mission,origin)
  const plan={want:mission,goal:job.goal,gas:budget,code,nodes:bake(seedOf(rule))}
  const glass=mission==='glass'
  const label=s=>({...s,x:s.progress})
  return {initial:label(start()),facts(s){
      const n=plan.nodes[s.index]
      return {marks:n.count,quiet:n.quiet,...(glass?{heat:s.heat}:{})}
    },
    operations:code.map(r=>r.key),actions:glass?['V','F']:['H','D'],
    next:(s,a)=>label(turn(plan,s,a))}
}
