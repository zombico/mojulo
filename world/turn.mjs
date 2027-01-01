import {trailOwner} from './participation.mjs'
import {authorCharacter,practiceCrossing} from './character.mjs'
import {harbourParts} from './shrine.mjs'
import {validateLoad,handleSupply,interact,placedBlocks,spatialView,traverse,validateMotion,checkFooting} from './spatial.mjs'
import {actionFields} from '../control/lib/world/catalogue.mjs'
const fields={character:['tick','change'],init:[],look:[],edit:['tick','definition'],...Object.fromEntries(
  Object.entries(actionFields).map(([op,args])=>[op,['tick',...args]])
)}
import {commons,choose,contribute} from './cosmos.mjs'
import {attention,perspective,receipt} from './attention.mjs'
import {requirePhysical,reconcile,applyBody} from './stand.mjs'
import {record} from './sati.mjs'
import {counters,advance} from './time.mjs'
import {authorize,travelBlock} from './constitution.mjs'
import {violetTurn} from '../research/cascade/violet.mjs'
import {evaluateSite} from '../research/pcb-integration-01/site.mjs'
import {machine} from '../docs/pcb-04/engine.mjs'

import settlement from '../research/cascade/start/settlement.json' with {type:'json'}
const {site,trace,revision}=settlement.data
function check(test,message='Invalid command'){
  if(!test) throw Error(message)
}
export function validateCommand(c){
  check(typeof c?.op==='string' && Object.hasOwn(fields,c.op))
  const keys=['look','init'].includes(c.op)?fields[c.op]:[...fields[c.op],'expectedRevision']
  check(Object.keys(c).length===1+keys.length && keys.every(k=>Object.hasOwn(c,k)))
}
function observe(tide,checkpoint=trace){
  const program = evaluateSite({...site,tide})
  const {answers:res,trace:decisions} = machine(program.rules,checkpoint)(program.facts)
  return {decisions,open:site.paths.map((_,i)=>res['open:'+i])}
}
export function violetTerrain(){
  const {open}=observe(3)
  return structuredClone({points:site.points,paths:site.paths.filter((_,i)=>open[i])})
}
export function channel(walk,edition){
  return violetTurn(site,{edition,tide:3,walk},observe)
}
// Distances refer to paths, since returning to a point can change lens inventory.
// Explore only open edges, stopping at the first victory on each branch.
function pilot(dir,s,bridge){
  check(s.program,'Review in Bellwater to learn piloting')
  const rules = channel(s.walk,s.definition.edition)
  const {open} = observe(rules.tide)
  const exits = here => site.paths.flatMap(([a,b],i)=>
    !open[i]?[]:a===here?[b]:b===here?[a]:[])
  function distance(walk){
    if(rules.won(walk)) return 0
    if(walk.length>rules.limit) return Infinity
    return 1+Math.min(...exits(walk.at(-1)).map(id=>distance([...walk,id])))
  }
  const here = s.walk.at(-1)
  const distances = {[here]:distance(s.walk)}
  check(Number.isFinite(distances[here]) && distances[here]>0,'No remaining winning step')
  const choices = exits(here).filter(id=>{
    const d = distance([...s.walk,id])
    if(!Number.isFinite(d)) return false
    distances[id]=d
    return true
  })
  const result = bridge(dir,{op:'pilot',program:s.program,who:s.who,tick:s.tick,
                             revision,here,choices,distances})
  s.program=result.program
  s.walk.push(result.to)
}
// R12 Wharf: a one-moment reading of current PCB connectivity. The
// last impact remains in storage, but its echo ends at the next paid turn.
function echo(start,energy,tide){
  const {open}=observe(tide)
  const heard=new Set([start])
  let front=[start]
  for(let pulse=energy;pulse>=.5&&front.length;pulse/=2){
    const next=[]
    for(const here of front)site.paths.forEach(([a,b],i)=>{
      const id=a===here?b:b===here?a:null
      if(open[i]&&id&&!heard.has(id)){heard.add(id);next.push(id)}
    })
    front=next
  }
  return [...heard].slice(1)
}
function view(s,bridge,river,local){
  const {at,tick,who,walk} = s
  const context=s.project(s)
  spatialView(s,context)
  const pin=s.definition.recipes?.[at]
  const art=s.definition.presentation
  if(art && !pin && context.kind==='place'){
    const crossing=art.crossing
    if(crossing?.at===at)context.crossing={span:crossing.span,shift:crossing.shift,
      mute:crossing.until!==null&&!context.skills.includes(crossing.until)}
    const landmark=art.regions?.[at]?.landmark
    if(landmark||art.fog)context.illustration={
      landmark:landmark??'quay',
      fog:!!art.fog && !context.skills.includes(art.fog.until.skill)
    }
  }
  if(pin)context.recipe={ref:pin.ref,kind:pin.kind,digest:pin.digest}
  if(pin?.performer)context.recipe.performer=structuredClone(pin.performer)
  if(pin?.kind==='stage'&&Array.isArray(pin.manifest.props)&&pin.manifest.props.length)
    context.recipe.props=pin.manifest.props.map(({id,kind,room,finish='kit'})=>({id,kind,room,finish}))
  if(context.kind==='place'){
    local={}
    if(pin?.kind==='greybox'){
      context.recipe.blocks=placedBlocks(s,at)
      if(at==='Trail'&&context.collection){
        const owner=trailOwner(pin)
        if(owner)context.recipe.trail=owner
      }
      if(s.definition.environments?.[at])context.recipe.environment=structuredClone(s.definition.environments[at])
      if(context.recipe.environment?.weather)context.recipe.environment.history=surfaceHistory(s,at)
      const env=context.recipe.environment
      if(env?.joinery){
        const work=s.work.filter(e=>e.site?.digest===pin.digest)
        const worker=(s.definition.cosmos.freight?s.work:work).findLast(e=>e.site&&e.who===env.keeper)
        if(worker)env.worker={feet:worker.site.feet,block:worker.site.block,
          scale:context.embodiment.actors[env.keeper].scale}
        if(context.space?.freight){
          env.supplies=context.space.freight.goods.map(a=>({
            id:a.id,name:a.name,kg:a.kg,carrier:a.carrier,point:a.point??
              (a.carrier===s.definition.resident?context.space.position:env.worker?.feet)
          }))
        }
        env.patches=work.filter(e=>e.trade.startsWith('install ')).map(e=>e.site.block)
      }
      const moves=(s.motion?.handling??[]).filter(e=>e.direction&&e.at===at&&e.digest===pin.digest)
      if(moves.length)context.recipe.slides=moves.map(e=>({
        block:e.block,tick:e.tick,direction:e.direction,actor:s.definition.resident,
        helper:e.effort?.partner?.who??null
      }))
      if(s.definition.shrine?.at===at)context.recipe.parts=harbourParts(s.definition)
      const bg=pin.manifest.background
      if(typeof bg==='string'&&/^#[a-f0-9]{6}$/i.test(bg))context.recipe.background=bg
    }
  }
  if(context.kind==='bellwater') local ??= bridge(s.b,{op:'status'}).local
  if(context.kind==='violet'){
    const rules=channel(walk,s.definition.edition)
    const strike=context.embodiment?.last
    if(strike?.turn===tick&&strike.at===at)
      context.embodiment.echo=echo(walk.at(-1),strike.energy,rules.tide)
    local={walk,won:rules.won(walk),limit:rules.limit,pilot:!!s.program,
           guidedSteps:s.program?.runs??0}
  }
  if(context.kind==='river') local ??= river(s.r,{op:'read'})
  const state={ok:true,tick,gas:24-tick,at,who,local,context}
  if(s.character)state.character=s.character
  if(s.definition.cosmos)context.cosmos=commons(s,context)
  if(s.definition.attention||context.cosmos)context.attention=attention(s.definition,state)
  if(context.cosmos)choose(state)
  return state
}
function change(edit,s,c,bridge,river){
  if(c.op==='split'){
    const community=view(s,bridge,river).context.cosmos
    check(community?.splits?.includes(c.lot),'Unavailable product')
    const who=s.definition.resident
    c={op:'work',who,to:who,trade:'split '+c.lot,units:0}
  }
  if(c.op==='spin'){
    check(s.definition.cosmos&&Number.isInteger(c.limit)&&c.limit>0&&c.limit<=24,'Expected a commons and 1–24 turns')
    let state=view(s,bridge,river)
    for(let i=0;i<c.limit&&state.context.cosmos.next;i++){
      const next=state.context.cosmos.next
      state=change(edit,s,next,bridge,river)
    }
    return state
  }
  if(c.op==='init'){
    if(s.b) s.who=bridge(s.b,{op:'init'}).who
    if(s.r) river(s.r,{op:'init',request:'W',linked:true})
    if(Object.values(s.definition.regions).includes('violet')) channel(s.walk,s.definition.edition)
    return view(s,bridge,river)
  }
  const automatic=c.op==='attend'
  let plan
  if(automatic||c.op==='observe'&&Object.hasOwn(s.definition.attention??{},c.who)){
    const state=view(s,bridge,river)
    plan=perspective(state,c.who)
    if(automatic&&!plan.question)return state
    check(plan.kar.remaining>0,'Observation budget exhausted')
    if(automatic)c={op:'observe',who:c.who,question:plan.question}
  }
  let local
  const kind=s.definition.regions[s.at]
  const here=s.project(s)
  if(here.time?.dormant.includes(s.definition.resident)&&c.op!=='wait')throw Error('Resident dormant')
  requirePhysical(here,c)
  if(c.op!=='walk') authorize(s,c,here)
  let upkeep
  if(c.op==='collect'||c.op==='drop'){
    handleSupply(s,c)
  }else if(c.op==='maintain'){
    check([s.at,...here.exits].includes(c.at),'No local maintenance access')
    const job=grounds(s,c.at)?.jobs.find(j=>j.block===c.block)
    check(job,'No maintenance needed here')
    if(job.manual?.reason)throw Error(job.manual.reason)
    upkeep={at:c.at,who:s.definition.resident,job}
  }else if(c.op==='work'||c.op==='instruct'){
    // Only the internal proposal selected from this moment can enter here.
    contribute(s,c)
  }else if(['fit','ring','train'].includes(c.op)){
    applyBody(s,c,here)
    validateLoad(s)
  }else if(c.op==='observe'||c.op==='teach'){
    record(s,c,view(s,bridge,river),travelBlock)
    if(plan)receipt(plan,s.memory.at(-1),automatic)
  }else if(c.op==='wait'||c.op==='start'){
    check(here.time,'No temporal constitution')
    if(c.op==='wait'){
      const choice=[...new Set([s.at,...here.exits])].map(at=>grounds(s,at)).filter(x=>x?.plan)
        .sort((a,b)=>b.plan.priority-a.plan.priority)[0]
      if(choice)upkeep={at:choice.at,who:choice.who,job:choice.plan}
    }
  }else if(c.op==='walk'){
    const reason=travelBlock({gas:24-s.tick,context:here,local:kind==='violet'?{walk:s.walk,won:channel(s.walk,s.definition.edition).won(s.walk)}:{}},c.to)
    if(reason) throw Error(reason)
    traverse(s,c)
    s.at=c.to
    if(s.character)s.character.record=practiceCrossing(s.character)
  }else if(c.op==='reach'||c.op==='slide'||c.op==='recruit'){
    interact(s,c,here)
  }else if(c.op==='move'){
    traverse(s,c)
  }else if(kind==='bellwater' && c.op==='review'){
    const result=bridge(edit('b'),c)
    local=result.local
    if(result.trained) s.program=result.trained
  }else if(kind==='violet' && c.op==='step'){
    s.walk.push(c.to)
  }else if(kind==='violet' && c.op==='pilot'){
    pilot(s.b,s,bridge)
  }else if(kind==='river' && c.op==='river'){
    check(['offer','turn','accept','report'].includes(c.cmd?.op))
    local=river(edit('r'),c.cmd)
  }else if(c.op!=='learn') throw Error('Action unavailable here')
  if(upkeep?.job.worker){
    const {who,job}=upkeep,step=who===s.definition.resident?job.manual:job.worker
    check(step.trade,'No repair step available')
    if(step.site?.team&&step.trade.startsWith('install ')){
      const [x,y]=step.site.team.end
      const move={op:'move',x,y}
      requirePhysical(here,move)
      authorize(s,move,here)
      traverse(s,move)
    }
    s.work.push({turn:s.tick+1,who,to:who,trade:step.trade,units:0,...(step.site?{site:step.site}:{})})
    if(!step.trade.startsWith('install '))upkeep=null
  }
  if(here.time){
    advance(s,here.time,c)
    evolveLandscape(s,here.time,upkeep)
  }
  s.tick++
  return view(s,bridge,river,local)
}
export function executeTurn(s,c,edit,project,bridge,river){
    if(s.definition.cosmos)s.work??=[]
    else delete s.work
    s.project=project
    if(c.op==='edit')reconcileLandscape(s)
    if(s.definition.embodiment)s.physical=reconcile(s.definition,s.physical,s.tick)
    if(s.definition.inquiries)s.memory??=[]
    else delete s.memory
    if(s.definition.time)s.clocks=counters(s.definition,s.clocks)
    else delete s.clocks
    const snapshot = state => {
      validateMotion(s)
      validateLoad(s)
      if(!s.motion?.position&&(c.op==='edit'||c.op==='fit'))checkFooting(s)
      return {state,definition:s.definition,revision:s.authorRevision}
    }
    if(c.op==='character'){
      check(c.tick===s.tick,'Stale tick')
      check(c.expectedRevision===s.authorRevision,'Stale revision')
      authorCharacter(s,c.change)
      return snapshot(view(s,bridge,river))
    }
    if(c.op==='look'||c.op==='edit') {
      if (c.op==='edit' && Object.values(s.definition.regions).includes('violet'))
        channel(s.walk,s.definition.edition)
      return snapshot(view(s,bridge,river))
    }
    if(c.op!=='init'){
      check(c.tick===s.tick,'Stale tick')
      check(c.op==='spin'||c.op==='attend'||s.tick<24,'Out of gas')
    }
    return snapshot(change(edit,s,c,bridge,river))
}

// Only clocked regions participate. Index by authored identity so a moved
// obstruction changes exposure without transferring a floor's accumulated wear.
import {inferEnvironment} from './render/ember.mjs'
import {crossedDeck,identities,surfaceHistory,grounds} from './spatial.mjs'
function landscapes(s){
  return Object.entries(s.definition.environments??{}).filter(([at,e])=>
    e.weather&&s.definition.recipes?.[at]?.kind==='greybox')
}
export function validateLandscape(s){
  if(s.land===undefined)return
  const valid=new Set(landscapes(s).flatMap(([at])=>identities(s,at)))
  check(Array.isArray(s.land)&&s.land.length>0&&s.land.length<=valid.size&&s.land.every(row=>
    Array.isArray(row)&&row.length===5&&valid.delete(row[0])&&row.slice(1).some(Boolean)&&
    row.slice(1).every((v,i)=>Number.isInteger(v)&&v>=0&&v<=Math.min([6,12,8,24][i],s.tick*(i===0?2:1)))),
    'Invalid landscape history')
}
function reconcileLandscape(s){
  if(!s.land)return
  const keys=new Set(landscapes(s).flatMap(([at])=>identities(s,at)))
  s.land=s.land.filter(([key])=>keys.has(key))
  if(!s.land.length)delete s.land
}
function evolveLandscape(s,before,upkeep){
  const places=landscapes(s)
  if(!places.length)return
  const event=s.motion?.history.at(-1)
  const rows=[]
  for(const [at,env] of places){
    const {clock,rain}=env.weather,was=before.clocks[clock]
    const pulse=was.active&&(clock==='Sun'||s.clocks[clock]>was.elapsed)
    const wet=rain.includes(was.phase)
    const parts=event?.tick===s.tick+1?event.parts.filter(p=>p.at===at):[]
    const blocks=placedBlocks(s,at),keys=identities(s,at),old=surfaceHistory(s,at)
    const solve=()=>{
      const nodes=inferEnvironment(blocks.map(b=>({pose:[b.at,b.turn??0],shape:b.size,
        material:[b.tone??'floor',b.paint??null],movable:b.movable})),env)
      for(const a of nodes)a.covered=nodes.some(n=>n!==a&&n.top>a.top+.01&&
        Math.abs((a.x-n.x)*n.c+(a.y-n.y)*n.s)<=n.w/2&&
        Math.abs((a.y-n.y)*n.c-(a.x-n.x)*n.s)<=n.l/2)
      return nodes
    }
    const nodes=s.project.exposure?.(at,JSON.stringify(blocks.map(b=>b.at)),solve)??solve()
    const roots=nodes.filter(n=>n.role==='bank'&&old[n.i][2]>=2)
    for(const a of nodes){
      const i=a.i
      let [water,age,growth,wear]=old[i]
      if(crossedDeck(blocks[i],parts))wear++
      if(pulse){
        const rainHere=wet&&!a.covered
        water=a.basin?Math.min(6,Math.max(0,water+(rainHere&&a.pool?2:-1))):0
        if(a.role==='wood'&&(rainHere||a.waterline!==undefined&&a.waterline>=a.z))age=Math.min(12,age+1)
        // Only mature neighbours from the previous moment can seed another bank.
        if(a.role==='bank'&&rainHere&&env.season!=='snow'&&
          (a.waterline!==undefined||roots.some(b=>Math.abs(a.x-b.x)<=(a.w+b.w)/2+1&&
            Math.abs(a.y-b.y)<=(a.l+b.l)/2+1&&Math.abs(a.top-b.top)<1)))
          growth=Math.min(8,growth+1)
      }
      if(upkeep?.at===at&&upkeep.job.block===i+1){
        const {kind,block}=upkeep.job
        if(kind==='repair'){age=0;wear=0}
        if(kind==='drain')water=0
        if(kind==='prune')growth=0
        if(!upkeep.job.worker)(s.upkeep??=[]).push({tick:s.tick+1,at,who:upkeep.who,kind,block})
      }
      if(water||age||growth||wear)rows.push([keys[i],water,age,growth,wear])
    }
  }
  if(rows.length)s.land=rows
  else delete s.land
}
