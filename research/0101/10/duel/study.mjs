import {run,turns} from './duel.mjs'

export const tune=[.7,.9,1.1],transfer=[.8,1,1.2]
export const calls=['objective','start','signal','mistake','repair','transfer']
const range=(lo,hi)=>Array.from({length:hi-lo+1},(_,k)=>lo+k)
const openings=['read','early','miss']
const count=(r,kind)=>r.events.filter(e=>e[1]===kind).length
export function meets(r,opening){
  if(r.outcome!=='riposte'||count(r,'windup')!==(opening==='read'?1:2))return false
  return count(r,'hurt')===Number(opening==='miss')&&count(r,'block')===Number(opening==='early')
}

// The threshold halfway through the longest consecutive successful band
// tolerates the largest symmetric rounding error. Break ties toward less lead.
function centre(xs){
  const bands=[]
  for(const x of xs){
    if(bands.at(-1)?.at(-1)!==x-1)bands.push([])
    bands.at(-1).push(x)
  }
  const band=bands.sort((a,b)=>b.length-a.length)[0]
  if(!band)throw Error('No shared warning threshold')
  return band[Math.floor((band.length-1)/2)]
}

export function ask(api,name,previous,report=()=>{}){
  let trials=0
  const play=settings=>{
    const result=run(api,settings)
    trials++
    report(settings,result)
    return result
  }
  const test=(durations,patch,lead,tracks=openings)=>durations.flatMap(duration=>
    tracks.map(opening=>{
      const r=play({duration,...patch,lead,opening})
      return {duration,opening,pass:meets(r,opening),outcome:r.outcome,turn:r.turn,hp:r.hp[0]}
    }))
  let data
  if(name==='objective'){
    data=tune.map(duration=>({duration,controls:['rush','idle','hold'].map(opening=>{
      const r=play({duration,opening})
      return {opening,outcome:r.outcome,firstContact:r.events.find(e=>['hurt','hit','block'].includes(e[1]))}
    })}))
  }else if(name==='start'){
    const rows=tune.map(duration=>({duration,delays:range(0,turns-1).filter(delay=>
      meets(play({duration,lead:'start',delay}),'read'))}))
    data={rows,common:rows[0].delays.filter(d=>rows.every(row=>row.delays.includes(d)))}
  }else if(name==='signal'){
    const rows=tune.map(duration=>({duration,thresholds:range(1,36).filter(lead=>
      meets(play({duration,lead}),'read'))}))
    const common=rows[0].thresholds.filter(t=>rows.every(row=>row.thresholds.includes(t)))
    data={rows,common,lead:centre(common)}
  }else{
    const {lead}=previous.signal
    if(name==='mistake')data=test(tune,{},lead)
    else if(name==='repair'){
      // Search the existing character recovery and foe strike settings only.
      // Prefer fewer changed fields, then longer stagger, then retaining topple.
      const candidates=[]
      for(const topple of [true,false])for(const n of range(1,26)){
        const patch={topple,stagger:n/20}
        const rows=test(tune,patch,lead)
        candidates.push({patch,edits:Number(!topple)+Number(n!==26),wins:rows.filter(r=>r.pass).length})
      }
      const valid=candidates.filter(x=>x.wins===tune.length*openings.length)
        .sort((a,b)=>a.edits-b.edits||b.patch.stagger-a.patch.stagger)
      if(!valid.length)throw Error('No sufficient settings in this family')
      const best=valid[0].patch
      data={tested:candidates.length,valid:valid.length,best,
        bestByEdits:[0,1,2].map(n=>Math.max(...candidates.filter(c=>c.edits===n).map(c=>c.wins))),
        cases:test(tune,best,lead)}
    }else if(name==='transfer'){
      data=test(transfer,previous.repair.best,lead)
    }else throw Error('Unknown question')
  }
  return {name,trials,data}
}
