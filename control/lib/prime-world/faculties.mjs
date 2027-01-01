// Inventory from the current caller's registry. Never invoke arbitrary tools
// to find out if they work. Optional workers can still be unavailable.
import {digest} from './inherit.mjs'
import {loadRuntime} from './runtime.mjs'
import {getRegisteredTool,listRegisteredToolNames} from '../mcp/server.js'
import {homePackForTool,isToolInstalled} from '../mcp/packs.js'
import {hiddenInPluginProfile,toolFace} from '../mcp/plugin-profile.js'
import {toolListedForContext} from '../roles/enforce.js'

export function discover(names,lookup,allowed,operations,runtime){
  const entries=[]
  for(const name of [...names].sort()){
    const tool=lookup(name)
    if(!tool||tool.listed===false||typeof tool.handler!=='function'||!allowed(name))continue
    const {inputSchema:schema}=toolFace(tool)
    const spec={name,pack:homePackForTool(name)?.id??null,
      inputs:Object.keys(schema?.properties??{}),requires:schema?.required??[],
      outputs:Object.keys(tool.outputSchema?.properties??{}),handler:tool.handler.name||null}
    if(name==='prime_world')spec.operations=operations
    spec.signature=digest([spec,schema??null,tool.outputSchema??null,tool.handler.toString()])
    entries.push(spec)
  }
  const stamp=digest([runtime,entries])
  return {stamp,runtime,entries}
}

export async function faculties(input,context,fields){
  const {info}=await loadRuntime()
  const {available,version,status}=info
  const {stamp,runtime,entries}=discover(listRegisteredToolNames(),getRegisteredTool,
    name=>isToolInstalled(name)&&!hiddenInPluginProfile(name)&&toolListedForContext(name,context),
    fields,{available,version,status})
  const limit=24,start=input.frame??0
  if(!Number.isSafeInteger(start)||start<0||start>entries.length)throw Error('Invalid inventory offset')
  const out={stamp,runtime,total:entries.length,
    basis:'Public installed handlers under current access. Inputs are accepted fields. Missing output schema, execution, cost or image evidence is unknown. Optional worker readiness is separate.'}
  if(input.digest!==undefined&&input.digest!==stamp)return {...out,stale:true}
  if(input.id!==undefined){
    const entry=entries.find(e=>e.name===input.id)
    return {...out,entry:entry??null}
  }
  return {...out,next:start+limit<entries.length?start+limit:null,
    entries:entries.slice(start,start+limit).map(({name,pack,requires})=>({name,pack,requires}))}
}
