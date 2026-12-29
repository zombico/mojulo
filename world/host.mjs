import {executeTurn,validateCommand} from './turn.mjs'
import {runWorld} from './store.mjs'
import {fileURLToPath} from 'node:url'
import {spawnSync} from 'node:child_process'
const path = name => fileURLToPath(new URL(name,import.meta.url))
function check(test,message='Invalid command'){
  if(!test) throw Error(message)
}
function invoke(cwd,exe,args,cmd){
  const r = spawnSync(exe,args,{cwd,input:JSON.stringify(cmd),encoding:'utf8'})
  check(r.status===0,'Regional service unavailable')
  return JSON.parse(r.stdout)
}
export const bridge = (dir,cmd) => invoke(dir,process.env.PYTHON || 'python3',['-B',path('resident.py')],cmd)
function river(dir,cmd){
  const {ok,rev,keeper,water,pending,accounts} = invoke(dir,process.execPath,[path('../river.mjs')],cmd)
  check(ok,'RIVER rejected command')
  return {rev,keeper,water,pending,accounts}
}
export function dispatch(directory,c,definition,project,decode){
  validateCommand(c)
  return runWorld(directory,c,(s,edit)=>executeTurn(s,c,edit,project,bridge,river),definition,decode)
}

// Read only public regional values under the same resident transaction.
// Host credentials and SQLite paths never enter a browser checkpoint.
export function checkpoint(directory){
  return runWorld(directory,{op:'look'},s=>({
    format:'mojulo-local-1',...(s.upkeep?{upkeep:s.upkeep}:{}),...(s.land?{land:s.land}:{}),...(s.motion?{motion:s.motion}:{}),...(s.character?{character:s.character}:{}),...(s.physical?{physical:s.physical}:{}),...(s.work?{work:s.work}:{}),...(s.memory?{memory:s.memory}:{}),...(s.clocks?{clocks:s.clocks}:{}),definition:s.definition,authorRevision:s.authorRevision,
    tick:s.tick,at:s.at,who:s.who,learned:s.learned,walk:s.walk,
    guidedSteps:s.program?.runs??0,
    bell:s.b?bridge(s.b,{op:'status'}).local:null,
    desk:s.r?river(s.r,{op:'read'}):null
  }),null,JSON.parse)
}
