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
function channel(walk,readSite=observe){
  return violetTurn(site,{edition:'long',tide:3,walk},readSite)
}
// Distances refer to paths, since returning to a point can change lens inventory.
// Explore only open edges, stopping at the first victory on each branch.
function pilot(dir,s){
  check(s.program,'Review in Bellwater to learn piloting')
  const rules = channel(s.walk)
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
  if(at==='B') local ??= bridge(s.b,{op:'status'}).local
  if(at==='V'){
    const rules=channel(walk)
    local={walk,won:rules.won(walk),limit:rules.limit,pilot:!!s.program,
           guidedSteps:s.program?.runs??0}
  }
  if(at==='R') local ??= river(s.r,{op:'read'})
  return {ok:true,tick,gas:24-tick,at,who,local}
}
function change(edit,s,c){
  if(c.op==='init'){
    s.who=bridge(s.b,{op:'init'}).who
    river(s.r,{op:'init',request:'W',linked:true})
    channel(s.walk)
    return view(s)
  }
  let local
  if(c.op==='walk'){
    check(({B:['V'],V:['B','R'],R:['V']})[s.at].includes(c.to),'No link')
    if(s.at==='V') check(s.walk.at(-1)==='slip'||channel(s.walk).won(s.walk),'Return to slip or win')
    s.at=c.to
  }else if(s.at==='B' && c.op==='review'){
    const result=bridge(edit('b'),c)
    local=result.local
  }else if(s.at==='V' && c.op==='step'){
    s.walk.push(c.to)
  }else if(s.at==='V' && c.op==='pilot'){
    pilot(s.b,s)
  }else if(s.at==='R' && c.op==='river'){
    check(['offer','turn','accept','report'].includes(c.cmd?.op))
    local=river(edit('r'),c.cmd)
  }else throw Error('Action unavailable here')
  s.tick++
  return view(s,local)
}
export function dispatch(directory,c){
  const fields={look:[],init:[],walk:['tick','to'],step:['tick','to'],review:['tick'],
                river:['tick','cmd'],pilot:['tick']}
  check(typeof c?.op==='string' && Object.hasOwn(fields,c.op))
  const keys=fields[c.op]
  check(Object.keys(c).length===1+keys.length && keys.every(k=>Object.hasOwn(c,k)))
  return runWorld(directory,c,(s,edit)=>{
    if(c.op==='look') return view(s)
    if(c.op!=='init'){
      check(c.tick===s.tick,'Stale tick')
      check(s.tick<24,'Out of gas')
    }
    return change(edit,s,c)
  })
}

