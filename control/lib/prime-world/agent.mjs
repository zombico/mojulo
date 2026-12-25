// Fixed child entry point. The parent supplies the studio save root, never the caller.
import { existsSync, lstatSync, readFileSync, readdirSync } from 'node:fs'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'

const valid = ref => typeof ref === 'string' && /^[a-z][a-z0-9-]{0,39}$/.test(ref)
async function runtime() {
  const source = new URL('../../../world/index.mjs', import.meta.url)
  if (!fileURLToPath(import.meta.url).split(/[\\/]/).includes('node_modules') && existsSync(source)) {
    const api = await import(source.href)
    return { ...api, harbourWorld: () => JSON.parse(readFileSync(new URL('./harbour.json', source))) }
  }
  try {
    return await import('@mojulo/world-runtime')
  } catch {
    throw Error('Prime World needs the source checkout or @mojulo/world-runtime 4.0.0-alpha.2 installed alongside mojulo.')
  }
}

async function run(root, {op, ref, template, definition, tick, revision, action, actions, who}) {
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
  const world = op === 'create'
    ? api.createWorld(dir, definition ?? (template === 'inheritance' ? api.inheritanceWorld() : template === 'workshop' ? api.workshopWorld() : template === 'market' ? api.marketWorld() : template === 'commons' ? api.commonsWorld() : template === 'ferry' ? api.ferryWorld() : template === 'wharf' ? api.wharfWorld() : template === 'school' ? api.schoolWorld() : template === 'living' ? api.livingWorld() : template === 'prime' ? api.primeWorld() : api.harbourWorld()))
    : api.openWorld(dir)
  if (op === 'edit' || op === 'act') {
    if (tick !== world.current.tick || revision !== world.revision)
      throw Error('Stale world. Inspect this ref again before changing it.')
    if (op === 'edit') world.edit(definition)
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
