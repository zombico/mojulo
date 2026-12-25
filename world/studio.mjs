import {notebook} from './sati.mjs'
import {importWorld} from './restore.mjs'
import {exportHTML} from './standalone.mjs'
import {checkpoint} from './host.mjs'
// Trusted local child process. Only the studio supplies the save root.
import { existsSync, readFileSync, readdirSync } from 'node:fs'
import { join } from 'node:path'
import { createWorld, openWorld, inheritanceWorld,workshopWorld,marketWorld,commonsWorld,ferryWorld,wharfWorld, schoolWorld, livingWorld } from './index.mjs'

const valid = ref => typeof ref==='string' && /^[a-z][a-z0-9-]{0,39}$/.test(ref)
async function studio(root,{op,ref,revision,tick,action,definition,focus,angle,progress,template}) {
  const refs=()=>existsSync(root)?readdirSync(root,{withFileTypes:true})
    .filter(f=>f.isDirectory()&&valid(f.name)&&existsSync(join(root,f.name,'delta.sqlite')))
    .map(f=>f.name).sort():[]
  if(op==='list') return {refs:refs()}
  if(!valid(ref)) throw Error('Use a lowercase name starting with a letter, up to 40 letters, digits or hyphens')
  const dir=join(root,ref)
  if(op==='checkpoint')return checkpoint(dir)
  if(op==='html')return {html:exportHTML(dir)}
  if(!['create','open','act','edit','import'].includes(op)) throw Error('Unknown operation')
  const w=op==='import'?importWorld(dir,progress):op==='create'?createWorld(dir,template==='inheritance'?inheritanceWorld():template==='workshop'?workshopWorld():template==='market'?marketWorld():template==='commons'?commonsWorld():template==='ferry'?ferryWorld():template==='wharf'?wharfWorld():template==='school'?schoolWorld():template==='living'?livingWorld():JSON.parse(readFileSync(new URL('./harbour.json',import.meta.url)))):openWorld(dir)
  if(op==='act'||op==='edit') {
    if(w.revision!==revision || w.current.tick!==tick) throw Error('Stale view. Reload the world before continuing.')
    if(op==='act') w.act({...action,tick})
    else w.edit(definition)
  }
  const frame=await w.render(op==='open'?{focus,angle}:{})
  const state=w.current
  const forecasts=state.context.time&&state.gas?[{op:'wait'},...state.context.time.starts.map(clock=>({op:'start',clock}))].map(a=>w.preview([a])[0]):[]
  return {notebook:notebook(state,w.constitution),forecasts,refs:refs(),ref,state:w.current,definition:w.constitution,revision:w.revision,
    trace:w.propagation,svg:frame.svg,exits:frame.world.exits,paths:frame.world.terrain?.paths,focus:frame.view.exit?.to}
}
try {
  const request=JSON.parse(readFileSync(0,'utf8'))
  console.log(JSON.stringify(await studio(process.argv[2],request)))
} catch(error) {
  const message=error.code?'Local save unavailable':error.message
  console.log(JSON.stringify({error:message}))
}
