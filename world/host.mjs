import {authorize,travelBlock} from './constitution.mjs'
import {readFileSync} from 'node:fs'
import {runWorld} from './store.mjs'
import {fileURLToPath} from 'node:url'
import {spawnSync} from 'node:child_process'
import {violetTurn} from '../research/cascade/violet.mjs'
import {evaluateSite} from '../research/pcb-integration-01/site.mjs'
import {machine} from '../docs/pcb-04/engine.mjs'

const path = name => fileURLToPath(new URL(name,import.meta.url))
const read = file => JSON.parse(readFileSync(file,'utf8'))
const {site,trace,revision} = read(path('../research/cascade/start/settlement.json')).data
function check(test,message='Invalid command'){
  if(!test) throw Error(message)
}
function invoke(cwd,exe,args,cmd){
  const r = spawnSync(exe,args,{cwd,input:JSON.stringify(cmd),encoding:'utf8'})
  check(r.status===0,'Regional service unavailable')
  return JSON.parse(r.stdout)
}
const bridge = (dir,cmd) => invoke(dir,process.env.PYTHON || 'python3',['-B',path('resident.py')],cmd)
function river(dir,cmd){
  const {ok,rev,keeper,water,pending,accounts} = invoke(dir,process.execPath,[path('../river.mjs')],cmd)
  check(ok,'RIVER rejected command')
  return {rev,keeper,water,pending,accounts}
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
function channel(walk,edition){
  return violetTurn(site,{edition,tide:3,walk},observe)
}
// Distances refer to paths, since returning to a point can change lens inventory.
// Explore only open edges, stopping at the first victory on each branch.
function pilot(dir,s){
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
function view(s,local){
  const {at,tick,who,walk} = s
  const context=s.project(s)
  if(context.kind==='place') local={}
  if(context.kind==='bellwater') local ??= bridge(s.b,{op:'status'}).local
  if(context.kind==='violet'){
    const rules=channel(walk,s.definition.edition)
    local={walk,won:rules.won(walk),limit:rules.limit,pilot:!!s.program,
           guidedSteps:s.program?.runs??0}
  }
  if(context.kind==='river') local ??= river(s.r,{op:'read'})
  return {ok:true,tick,gas:24-tick,at,who,local,context}
}
function change(edit,s,c){
  if(c.op==='init'){
    if(s.b) s.who=bridge(s.b,{op:'init'}).who
    if(s.r) river(s.r,{op:'init',request:'W',linked:true})
    if(Object.values(s.definition.regions).includes('violet')) channel(s.walk,s.definition.edition)
    return view(s)
  }
  let local
  const kind=s.definition.regions[s.at]
  if(c.op!=='walk') authorize(s,c,s.project(s))
  if(c.op==='walk'){
    const reason=travelBlock({gas:24-s.tick,context:s.project(s),local:kind==='violet'?{walk:s.walk,won:channel(s.walk,s.definition.edition).won(s.walk)}:{}},c.to)
    if(reason) throw Error(reason)
    s.at=c.to
  }else if(kind==='bellwater' && c.op==='review'){
    const result=bridge(edit('b'),c)
    local=result.local
    if(result.trained) s.program=result.trained
  }else if(kind==='violet' && c.op==='step'){
    s.walk.push(c.to)
  }else if(kind==='violet' && c.op==='pilot'){
    pilot(s.b,s)
  }else if(kind==='river' && c.op==='river'){
    check(['offer','turn','accept','report'].includes(c.cmd?.op))
    local=river(edit('r'),c.cmd)
  }else if(c.op!=='learn') throw Error('Action unavailable here')
  s.tick++
  return view(s,local)
}
export function dispatch(directory,c,definition,project,decode){
  const fields={edit:['tick','definition'],learn:['tick','from','skill'],look:[],init:[],walk:['tick','to'],step:['tick','to'],review:['tick'],
                river:['tick','cmd'],pilot:['tick']}
  check(typeof c?.op==='string' && Object.hasOwn(fields,c.op))
  const keys=['look','init'].includes(c.op)?fields[c.op]:[...fields[c.op],'expectedRevision']
  check(Object.keys(c).length===1+keys.length && keys.every(k=>Object.hasOwn(c,k)))
  return runWorld(directory,c,(s,edit)=>{
    s.project=project
    const snapshot = state => ({state,definition:s.definition,revision:s.authorRevision})
    if(c.op==='look'||c.op==='edit') {
      if (c.op==='edit' && Object.values(s.definition.regions).includes('violet'))
        channel(s.walk,s.definition.edition)
      return snapshot(view(s))
    }
    if(c.op!=='init'){
      check(c.tick===s.tick,'Stale tick')
      check(s.tick<24,'Out of gas')
    }
    return snapshot(change(edit,s,c))
  },definition,decode)
}

