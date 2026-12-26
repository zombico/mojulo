import {templateNames} from '../world/catalogue.mjs'
function fromTemplate(api,name){
  if(!templateNames.includes(name))throw Error('Unknown world template')
  if(api.templateWorld)return api.templateWorld(name)
  // Installed pre-catalogue runtimes expose individual factories.
  const factory=api[name+'World']
  if(typeof factory!=='function')throw Error('Upgrade @mojulo/world-runtime for this template.')
  return factory()
}
// Fixed child entry point. The parent supplies the studio save root, never the caller.
import { existsSync, lstatSync, readFileSync, readdirSync } from 'node:fs'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'

const valid = ref => typeof ref === 'string' && /^[a-z][a-z0-9-]{0,39}$/.test(ref)
async function runtime() {
  const source = new URL('../../../world/index.mjs', import.meta.url)
  if (!fileURLToPath(import.meta.url).split(/[\\/]/).includes('node_modules') && existsSync(source)) {
    return import(source.href)
  }
  try {
    return await import('@mojulo/world-runtime')
  } catch {
    throw Error('Prime World needs the source checkout or @mojulo/world-runtime 4.0.0-alpha.17 installed alongside mojulo.')
  }
}

async function run(root, {op, ref, template, definition, tick, revision, action, actions, who, region, source, digest}) {
  const api = await runtime()
  if (op === 'list') {
    const refs = existsSync(root) ? readdirSync(root, {withFileTypes:true})
      .filter(entry => entry.isDirectory() && valid(entry.name) && existsSync(join(root, entry.name, 'delta.sqlite')))
      .map(entry => entry.name).sort() : []
    return {refs}
  }
  if (!valid(ref)) throw Error('Invalid world ref')
  const dir = join(root, ref)
  if (existsSync(dir) && !lstatSync(dir).isDirectory()) throw Error('Invalid world directory')
  if(['reach','slide'].includes(action?.op)&&!api.actionNames?.includes('slide'))
    throw Error('Upgrade @mojulo/world-runtime to alpha.19 for resident interaction.')
  if(definition?.agency&&!api.reciprocity)
    throw Error('Upgrade @mojulo/world-runtime to alpha.21 for reciprocal decisions.')
  const supportsTeam=api.actionNames?.includes('recruit')
  const weighted=m=>m?.kind==='greybox'&&Array.isArray(m.blocks)&&m.blocks.some(b=>b?.massKg!==undefined)
  const needsTeam=d=>Object.values(d?.recipes??{}).some(pin=>weighted(pin?.manifest))
  if(!supportsTeam&&(action?.op==='recruit'||needsTeam(definition)||weighted(source?.manifest)))
    throw Error('Upgrade @mojulo/world-runtime to alpha.20 for cooperation.')
  const supportsSpace=api.actionNames?.includes('move')
  const needsSpace=d=>Object.values(d?.recipes??{}).some(pin=>pin?.kind==='greybox')
  if(!supportsSpace&&(needsSpace(definition)||source?.manifest?.kind==='greybox'||action?.op==='move'))
    throw Error('Upgrade @mojulo/world-runtime to alpha.17 for spatial movement.')
  const world = op === 'create'
    ? api.createWorld(dir, definition ?? fromTemplate(api,template??'harbour'))
    : api.openWorld(dir)
  if(world.constitution.agency&&!api.reciprocity)
    throw Error('Upgrade @mojulo/world-runtime to alpha.21 for reciprocal decisions.')
  if(!supportsTeam&&needsTeam(world.constitution))
    throw Error('Upgrade @mojulo/world-runtime to alpha.20 before using a weighted save.')
  if(!supportsSpace&&needsSpace(world.constitution))
    throw Error('Upgrade @mojulo/world-runtime to alpha.17 before using this spatial save.')
  if (['previewRecipe','bindRecipe'].includes(op) && !api.bindRecipe)
    throw Error('Upgrade @mojulo/world-runtime to alpha.15 for recipe bindings.')
  if (op==='previewRecipe') return {ref,tick:world.current.tick,revision:world.revision,...api.previewRecipe(world.constitution,region,source)}
  if (op === 'edit' || op === 'act' || op === 'bindRecipe') {
    if (tick !== world.current.tick || revision !== world.revision)
      throw Error('Stale world. Inspect this ref again before changing it.')
    if (op === 'edit') world.edit(definition)
    else if(op==='bindRecipe')api.bindRecipe(world,region,source,digest)
    else world.act(action)
  }
  if(op==='perspective')return {ref,tick:world.current.tick,revision:world.revision,perspective:world.perspective(who)}
  const state = world.current
  return {ref,...(op==='preview'?{forecast:world.preview(actions)}:{}), tick:state.tick, revision:world.revision, state,
    ...(op === 'act' ? {} : {definition:world.constitution}),
    propagation:world.propagation}
}

try {
  console.log(JSON.stringify(await run(process.argv[2], JSON.parse(readFileSync(0,'utf8')))))
} catch (error) {
  console.log(JSON.stringify({error:error.code ? 'Local world unavailable' : error.message}))
}
