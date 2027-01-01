import {simulateConcept} from '../../../control/lib/world/concept.js'
import {budget as turns} from '../07/recover.mjs'

export function check(test,message){
  if(!test)throw Error(message)
}
export function fields(obj,allowed){
  check(obj && typeof obj==='object' && !Array.isArray(obj),'Expected an object')
  const keys=Object.keys(obj)
  for(const key of keys)check(!allowed||allowed.includes(key),'Unknown field '+key)
  return keys
}

async function makeEffect(){
  const {lowerCues}=await import('../../../control/lib/graph/playscape/ui/cues.js')
  const {createBusState,processEvents,stepTime}=await import('../../../control/lib/graph/worlds/event-bus.js')
  return id=>{
    check(typeof id==='string' && id.length>0,'Expected an orchestration id')
    const vfx={orchestrate:id,who:'player',event:'signal',world:'book'}
    const bus=createBusState(lowerCues({cues:[{id:'flash',when:{on:'signal'},then:{vfx}}]}))
    processEvents(bus,[{type:'signal'}])
    processEvents(bus,stepTime(bus,10))
    check(bus._ctrlOps?.length,'No effect instructions for '+id)
    return {id,ops:bus._ctrlOps.length}
  }
}

const advance=(initial,next)=>simulateConcept({initial,next,steps:1}).trace[1].state
function custom(r){
  fields(r,['actions','initial','next','see','win','lose'])
  const {actions,initial,next,see,win,lose}=r
  check(typeof actions==='string' && /^[A-Za-z.]{2,8}$/.test(actions)
    && new Set(actions).size===actions.length,'Check action letters')
  const names=fields(initial)
  check(names.length<=28 && names.every(n=>!['turn','action','victory','defeat'].includes(n)),'Check state names')
  fields(next,names)
  check(Array.isArray(see)&&see.length&&see.every(n=>names.includes(n)),'Check visible fields')
  const visible=s=>see.map(n=>s[n])
  return (location,keys)=>{
    for(const n of fields(location,names))check(typeof initial[n]===typeof location[n],'Wrong type for '+n)
    let state={...initial,...location},outcome='open',turn=0
    const trace=[visible(state)]
    for(const key of keys){
      state=advance({...state,turn:++turn,action:actions.indexOf(key)},next)
      trace.push(visible(state))
      const {victory,defeat}=advance({...state,victory:false,defeat:false},{victory:win,defeat:lose})
      check(!(victory&&defeat),'Both endings on turn '+turn)
      if(victory||defeat){outcome=victory?'win':'loss';break}
      if(turn===turns)outcome='timeout'
    }
    return {outcome,turn,see,trace}
  }
}

export async function prepare(book){
  fields(book,['title','promise','locations','rules','feedback','from'])
  const {locations,rules,feedback={}}=book
  const places=fields(locations)
  check(places.length && places.length<=8,'Expected 1–8 locations')
  const sword=rules==='sword'
  let execute
  if(sword){
    const {engine,run}=await import('../10/duel/duel.mjs')
    const live=await engine('control')
    execute=(s,keys)=>run(live,s,({turn})=>keys[turn-1]??'.')
  }else execute=custom(rules)
  const controls=sword?'GF.':rules.actions
  for(const place of places){
    const s=locations[place]
    if(sword){
      fields(s,['duration','topple','stagger','lead'])
      check(Number.isFinite(s.duration)&&s.duration>=.4&&s.duration<=2&&typeof s.topple==='boolean'
        &&Number.isFinite(s.stagger)&&s.stagger>0&&s.stagger<=2
        &&(s.lead==='start'||Number.isInteger(s.lead)&&s.lead>=0&&s.lead<=60),'Check sword settings')
    }else execute(s,controls[0]) // Validate types and one opening, never claim reachability.
  }
  const endings=sword?['riposte','ordinary','defeat','timeout']:['win','loss','timeout']
  const effects=fields(feedback,endings)
  const effect=effects.length?await makeEffect():null
  for(const end of effects)effect(feedback[end])
  function play(trial){
    fields(trial,['at','keys'])
    const {at,keys}=trial
    check(places.includes(at),'Unknown location')
    check(typeof keys==='string'&&keys.length>0&&keys.length<=turns&&[...keys].every(k=>controls.includes(k)),'Check inputs')
    const result=execute(locations[at],keys)
    if(feedback[result.outcome])result.effect=effect(feedback[result.outcome])
    return {at,keys,...result}
  }
  return {controls,places,play}
}
