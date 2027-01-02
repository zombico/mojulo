// Both entry points are chosen by the parent process, never by the request.
import {readFileSync} from 'node:fs'
import {saveDirectory,listSaves,checkVersion} from '../world/named.mjs'
import {compactWorld} from './compact.mjs'
import {loadRuntime} from './runtime.mjs'

async function agent(api,root,{op,ref,reserve,note,id,frame,template,definition,tick,revision,change,action,actions,who,region,source,digest}) {
  if(!['guide','guideStep','inspect','object','reviseObject','performance','character','create','act','edit','perspective','preview','previewRecipe','bindRecipe'].includes(op))
    throw Error('Unknown operation')
  const dir=saveDirectory(root,ref)
  const world=op==='create'
    ? api.createWorld(dir,definition??api.templateWorld(template??'harbour'))
    : api.openWorld(dir)
  if(op==='guide')return {ref,...await world.guide(region,{reserve,prior:note})}
  if(op==='guideStep'){
    checkVersion(world,{tick,revision})
    await world.step(region,note,reserve)
    return {ref,tick:world.current.tick,revision:world.revision,state:world.current,propagation:world.propagation}
  }
  if(op==='object')return {ref,tick:world.current.tick,revision:world.revision,object:world.object(region)}
  if(op==='performance')return {ref,tick:world.current.tick,revision:world.revision,sample:world.performance(id,frame)}
  if (op==='previewRecipe') return {ref,tick:world.current.tick,revision:world.revision,...api.previewRecipe(world.constitution,region,source)}
  if (op === 'reviseObject' || op === 'character' || op === 'edit' || op === 'act' || op === 'bindRecipe') {
    checkVersion(world,{tick,revision})
    if (op === 'edit') world.edit(definition)
    else if(op==='reviseObject')world.reviseObject(region,change)
    else if(op==='character')world.character(change)
    else if(op==='bindRecipe'){
      if(source?.study&&!api.previewRecipe(world.constitution,region,source).pin.study)
        throw Error('This world runtime lacks study support.')
      api.bindRecipe(world,region,source,digest)
    }
    else world.act(action)
  }
  if(op==='perspective')return {ref,tick:world.current.tick,revision:world.revision,perspective:world.perspective(who)}
  const state = world.current
  return {ref,...(op==='preview'?{forecast:world.preview(actions)}:{}), tick:state.tick, revision:world.revision, state,
    ...(op === 'act' ? {} : {definition:world.constitution}),
    propagation:world.propagation}
}

async function run(root,input) {
  const {api,studio,info}=await loadRuntime()
  if(!info.available)return {error:info.error,runtime:info}
  if(input.op==='list')return {refs:listSaves(root),runtime:info}
  if(process.argv[3]==='--studio')return studio(root,input)
  const result=await agent(api,root,input)
  if(input.compact===true && ['create','inspect','act'].includes(input.op))return compactWorld(result)
  if(['inspect','edit'].includes(input.op)&&Object.values(result.definition?.recipes??{}).some(p=>p.manifest?.inheritance?.schema==='orientation-05')){
    // This second read must match the response's clocks. A failed read
    // must never imply that an already committed edit failed.
    let motionProof=null
    try{
      const cp=await studio(root,{op:'checkpoint',ref:input.ref})
      if(cp.tick===result.tick&&cp.authorRevision===result.revision&&Array.isArray(cp.motion?.history)){
        const {digest}=await import('./inherit.mjs')
        motionProof={steps:cp.motion.history.length,digest:digest(cp.motion)}
      }
    }catch{}
    return {motionProof,...result}
  }
  return result
}

try {
  console.log(JSON.stringify(await run(process.argv[2],JSON.parse(readFileSync(0,'utf8')))))
} catch(error) {
  console.log(JSON.stringify({error:error.code?'Local world unavailable':error.message}))
}
