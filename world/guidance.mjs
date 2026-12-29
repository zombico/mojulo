// A bearing is advisory. Only the ordinary resident transaction can spend a turn.
import {executeTurn,validateCommand} from './turn.mjs'
import {bifrost} from './bifrost.mjs'
import {travelBlock} from './constitution.mjs'
import {notebook} from './sati.mjs'
import {physicalBlock} from './stand.mjs'
import {canonical,portableDigest} from './recipes.mjs'

const format='mojulo.route/1'
const limit=512
const supported=['walk','learn','reach','recruit','slide','move','ring','fit','observe','start','wait']

// Public checkpoint, disposable projection. A search may read regional
// observations but never call a service, open a store or write a save.
function simulate(source,action){
  const {definition,...data}=source
  const s={...structuredClone(data),definition,revision:source.authorRevision}
  const c=action?{...action,tick:s.tick,expectedRevision:s.authorRevision}:{op:'look'}
  validateCommand(c)
  const deny=()=>{throw Error('Regional writes unavailable in guidance')}
  const read=(op,value)=>(_,cmd)=>cmd.op===op?value:deny()
  const {state}=bifrost().run(project=>executeTurn(s,c,deny,project,
    read('status',{local:s.bell}),read('read',s.desk)))
  delete s.project
  return {s,state}
}

function* choices(state,definition,region){
  const {exits,lessons,skills,resident,space,embodiment,time,knowledge}=state.context
  if(!time?.dormant.includes(resident)){
    for(const to of exits)if(to!==region&&!travelBlock(state,to))
      yield {label:'Walk to '+to,action:{op:'walk',to}}
    for(const {from,skill} of lessons)if(!skills.includes(skill))
      yield {label:'Learn '+skill+' from '+from,action:{op:'learn',from,skill}}
    for(const option of space?.interactions??[])
      if(!option.blocked&&['reach','recruit','slide'].includes(option.action.op))yield option
    for(const {label,x,y,blocked} of space?.moves??[])
      if(!blocked)yield {label:'Move '+label,action:{op:'move',x,y}}
    for(const option of embodiment?.choices??[])
      if(!option.blocked&&option.action.who===resident&&['fit','ring'].includes(option.action.op))yield option
    if(knowledge)for(const option of notebook(state,definition).choices)
      if(!option.blocked&&option.action.who===resident&&option.action.op==='observe')yield option
    for(const clock of time?.starts??[])yield {label:'Start '+clock,action:{op:'start',clock}}
  }
  if(time)yield {label:'Wait one turn',action:{op:'wait'}}
}

// The same static crossing reached later cannot improve the earlier route.
// Retain clocks, handling history, grip expiry, bodies and social evidence.
function key(s){
  const {definition:d,at,learned,motion,physical,memory,clocks,work,land,upkeep}=s
  const evolving=d.time||d.cosmos||d.inquiries||d.agency
  return JSON.stringify([at,learned,motion?.position,motion?.handling,
    motion?.handling?.at(-1)?.tick===s.tick,physical,memory,clocks,work,land,upkeep,
    evolving?s.tick:null,d.environments?motion?.history:null])
}

function search(root,region){
  const seen=new Set([key(root.s)]),queue=[{...root,steps:[]}]
  let checked=0
  const stops=new Set()
  // Test the last edge on discovery, in breadth-first order. A clear
  // passage still has to succeed through the real movement transaction.
  function finish(node,steps){
    if(!node.state.context.exits.includes(region)||travelBlock(node.state,region))return
    if(checked>=limit)return {checked,reason:'Search limit reached'}
    checked++
    const action={op:'walk',to:region}
    try{simulate(node.s,action)}
    catch(e){
      if(e?.constructor!==Error)throw e
      if(!steps.length)stops.add(e.message)
      return
    }
    return {steps:[...steps,{at:node.state.at,label:'Walk to '+region,action}],checked}
  }
  if(root.state.at===region)return {steps:[],checked}
  const direct=finish(root,[])
  if(direct)return direct
  for(let i=0;i<queue.length;i++){
    const {s,state,steps}=queue[i]
    queue[i]=null
    if(!state.gas)continue
    for(const {label,action} of choices(state,s.definition,region)){
      if(checked>=limit)return {checked,reason:'Search limit reached'}
      checked++
      let next
      try{next=simulate(s,action)}
      catch(e){
        if(e?.constructor!==Error)throw e
        if(!i)stops.add(e.message)
        continue
      }
      const route=[...steps,{at:state.at,label,action}]
      const id=key(next.s)
      if(seen.has(id))continue
      seen.add(id)
      const result=finish(next,route)
      if(result)return result
      queue.push({...next,steps:route})
    }
  }
  return {checked,reason:!root.state.gas?'Out of gas':stops.values().next().value??'No supported route within remaining turns'}
}

function obstacles(state,region){
  const {exits,space,embodiment}=state.context
  const targets=exits.includes(region)?[region]:exits
  return targets.flatMap(to=>{
    const reasons=[physicalBlock(embodiment,{op:'walk',to}),travelBlock(state,to),
      space?.paths.find(p=>p.to===to)?.blocked].filter(Boolean)
    return [...new Set(reasons)].map(reason=>({to,reason}))
  })
}

// A prior remedy is a hypothesis. Match each requested action against live
// choices, then replay the locally generated action on disposable state.
// This also explains a failed old route when a different one still works.
function recheck(root,prior,note){
  if(prior?.format!==format||!Array.isArray(prior.obstacles)||!Array.isArray(prior.route)||prior.route.length>24)
    throw Error('Expected a saved route note')
  const changes=['resident','at','region','tick','revision','reserve','source']
    .filter(k=>prior[k]!==note[k])
  const report={changes,verified:0,satisfied:[],diagnosis:canonical(prior.obstacles)===canonical(note.obstacles)?
    'same':note.obstacles.length?'changed':'cleared'}
  const stop=(result,reason)=>({...report,result,reason})
  if(changes.some(k=>['resident','at','region'].includes(k)))return stop('unrelated','Different resident, origin or goal')
  if(!prior.route.length)return stop('empty','No previous route')
  let node=root
  for(const requested of prior.route){
    // A learned skill travels with the resident. A prior permission, an
    // offered grip or a helper's answer never counts as present consent.
    if(requested?.op==='learn'&&node.state.context.skills.includes(requested.skill)){
      report.satisfied.push(requested.skill)
      continue
    }
    if(node.state.gas<=note.reserve)return stop('hold','Protect reserve')
    const option=Array.from(choices(node.state,node.s.definition))
      .find(({action})=>canonical(action)===canonical(requested))
    if(!option){
      const cause=requested?.op==='walk'&&typeof requested.to==='string'&&node.state.context.exits.includes(requested.to)?
        travelBlock(node.state,requested.to):null
      return stop('blocked',cause||'Step unavailable here')
    }
    try{node=simulate(node.s,option.action)}
    catch(e){
      if(e?.constructor!==Error)throw e
      return stop('blocked',e.message)
    }
    report.verified++
  }
  if(node.state.at!==note.region)return stop('blocked','Route missed the destination')
  if(report.verified>note.route.length&&note.route.length)return stop('superseded',null)
  if(report.satisfied.length)return stop('shortened','Already learned '+report.satisfied.join(', '))
  return stop('confirmed',null)
}

export async function guideRoute(data,region,{reserve=0,prior}={}){
  const {definition,at,tick,authorRevision:revision}=data
  if(typeof region!=='string'||!Object.hasOwn(definition.regions,region))throw Error('Choose a world region')
  if(!Number.isSafeInteger(reserve)||reserve<0||reserve>24)throw Error('Reserve 0–24 turns')
  const root=simulate({...data,program:data.bell?.reviews?{runs:data.guidedSteps}:null})
  const {gas}=root.state
  const {steps,checked,reason}=search(root,region)
  const cost=steps?.length??null
  const status=cost===0?'arrived':cost===null||cost>gas-reserve?'hold':'ready'
  const note={format,resident:definition.resident,at,region,tick,revision,reserve,
    source:await portableDigest(data),obstacles:cost===0?[]:obstacles(root.state,region),
    route:steps?.map(step=>step.action)??[]}
  return {status,tick,revision,gas,reserve,cost,checked,limit,supported:[...supported],
    reason:reason??(status==='hold'?'Protect reserve':null),steps:steps??[],note,
    ...(prior===undefined?{}:{adaptation:recheck(root,prior,note)})}
}

// A note can be carried between hosts. It carries no grant. A fresh, explicit
// operator request covers one first action, selected again from current facts.
export async function takeStep(session,region,input,reserve=0){
  const note=structuredClone(input)
  if(note?.format!==format)throw Error('Expected a saved route note')
  if(note.region!==region||note.reserve!==reserve)throw Error('Confirm the destination and current reserve')
  if(note.tick!==session.current.tick||note.revision!==session.revision)throw Error('Stale route. Check again.')
  const current=await session.guide(note.region,{reserve:note.reserve})
  if(note.tick!==session.current.tick||note.revision!==session.revision||canonical(current.note)!==canonical(note))throw Error('Stale route. Check again.')
  if(current.status!=='ready')throw Error(current.reason??'Already there')
  return session.act(current.steps[0].action)
}
