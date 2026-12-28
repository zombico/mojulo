import {compare} from '../../1228a/gauntlet/resonance.mjs'

export const gas=6
export const ordered=({options:[o]})=>[o.id,o.seen.indexOf(null)]
// Deliberately small benchmark. Short / long / middle duration for crossings,
// predict lifting from capacity, duty and trust. Carry a partial match through.
export function physical({kind,want,options}){
  const partial=options.find(o=>o.seen.some(Boolean))
  if(partial)return [partial.id,partial.seen.indexOf(null)]
  if(kind==='lift'){
    const predicts=(o,s)=>o.kg<=o.solo?'solo':
      s===1&&!o.watch&&o.kg<=o.team?'joint':'unfinished'
    const o=options.find(a=>want.every((v,s)=>predicts(a,s)===v))||options[0]
    return [o.id,predicts(o,0)===want[0]?1:0]
  }
  const line=options.slice().sort((a,b)=>a.ticks-b.ticks)
  const i=want[0]===want[1]?(want[0]==='safe'?0:line.length-1):Math.floor(line.length/2)
  return [line[i].id,0]
}

// The policy never receives a seed, native handle, reference set or verdict.
// Call only reviewed, deterministic local modules. This is not a JS sandbox.
export function navigate({kind,want,fields,read,choose,mode='live',budget=gas}){
  const wide=fields.length===9
  if(![4,9].includes(fields.length)||!Number.isInteger(budget)||budget<0||budget>gas)
    throw Error('Invalid slate or budget')
  const shifted=mode==='scrambled'
  let options=fields.map((_,id)=>({id,...fields[(id+Number(shifted))%fields.length],seen:[null,null]}))
  const history=[],matches=[]
  while(options.length&&history.length<budget&&!(wide&&matches.length)){
    const [id,side]=choose({kind,want,options,history:mode==='noHistory'?[]:history,left:budget-history.length})
    const option=options.find(o=>o.id===id)
    if(!option||![0,1].includes(side)||option.seen[side]!==null)throw Error('Invalid measurement')
    const outcome=read(id,side)
    if(typeof outcome!=='string'||!outcome)throw Error('Missing observation')
    history.push({option,side,outcome})
    const seen=option.seen.slice()
    seen[side]=outcome
    if(!seen.includes(null)){
      if(compare(want,seen.map(outcome=>({outcome})),!seen.includes('blocked'))==='supported')matches.push(id)
      options=options.filter(o=>o!==option)
    }else if(mode!=='pairs'&&(outcome!==want[side]||outcome==='blocked')){
      options=options.filter(o=>o!==option)
    }else options=options.map(o=>o===option?{...o,seen}:o)
  }
  const status=options.length?'unfinished':matches.length===0?'unmet':matches.length===1?'selected':'ambiguous'
  return {status,matches,history,cost:history.length}
}

// Live opt-in adapter, with the same host responsible for all effects.
export function testSeeds(deck,indices,want,choose,budget=gas){
  const {kind,seeds,fields}=deck
  if(new Set(indices).size!==indices.length||indices.some(i=>!Number.isInteger(i)||!fields[i]))
    throw Error('Invalid seed list')
  const result=navigate({kind,want,fields:indices.map(i=>fields[i]),choose,budget,
    read(id,side){
      const {invariant,run}=deck.read(indices[id],side)
      if(invariant!==true)throw Error('World invariant failed')
      return run.outcome
    }})
  const seed=id=>structuredClone(seeds[indices[id]])
  return {...result,witnesses:result.matches.map(seed),
    seed:result.status==='selected'?seed(result.matches[0]):null}
}
