// Exercise registered handlers in the same installed package as the visitors.
import { pathToFileURL } from 'node:url'
import {resolve} from 'node:path'
import fs from 'node:fs'
import assert from 'node:assert/strict'
const root=resolve(process.argv[2],'kit/studio/node_modules/mojulo')
const load=path=>import(pathToFileURL(resolve(root,path)))
process.env.SQLITE_PATH=':memory:'
process.env.MOJULO_SEMANTIC_INDEX_DISABLED='1'
for(const name of ['intention.js','machine-guide.js','tools/context.js','server.js']){
  const sub='lib/mcp/'+name
  assert.deepEqual(fs.readFileSync(resolve(root,sub)),fs.readFileSync(new URL('../../../control/'+sub,import.meta.url)))
}
process.chdir(root)
await (await load('scripts/register-loader.mjs')).registerMojuloLoader()
const {ensureToolsRegistered,getRegisteredTool,SERVER_INSTRUCTIONS,PLUGIN_PROFILE_INSTRUCTIONS}=await load('lib/mcp/server.js')
await ensureToolsRegistered()
const {MACHINE_PATHS}=await load('lib/mcp/machine-guide.js')
const {homePackForTool}=await load('lib/mcp/packs.js')
const tool=getRegisteredTool('forward_context')
const read=async data=>(await tool.handler(data,{})).content[0].text
assert.equal(tool.inputSchema.properties.intent.maxLength,2000)
assert.deepEqual(tool.inputSchema.properties.path.enum,MACHINE_PATHS)
assert(SERVER_INSTRUCTIONS.length<3400)
for(const path of MACHINE_PATHS){
  for(const intro of [SERVER_INSTRUCTIONS,PLUGIN_PROFILE_INSTRUCTIONS])assert(intro.includes(path))
  const text=await read({path})
  assert(text.length<1700 && !text.includes('unavailable here'))
  if(path==='pcb')continue
  const lines=[...text.matchAll(/^(\w+) · (pack_\w+)(.*)$/gm)]
  assert(lines.length)
  for(const [,name,pack,requirements] of lines){
    assert.equal(homePackForTool(name).id,pack)
    const fields=getRegisteredTool(name).inputSchema.required || []
    assert.equal(requirements,fields.length?' · requires '+fields.join(', '):'')
  }
}
assert.match(await read({}),/routing index/)
await assert.rejects(read({intent:'Find my game',path:'scene'}),/either/)
await assert.rejects(read({path:'constructor'}),/Choose a path/)
await assert.rejects(read({intent:' '}),/short intention/)
const briefs=JSON.parse(fs.readFileSync(new URL('./briefs.json',import.meta.url)))
for(const trial of JSON.parse(fs.readFileSync(new URL('./routes.json',import.meta.url))).trials){
  const result=await read({intent:briefs[trial.name]})
  assert(result.startsWith('PCB · '+(trial.path?trial.path+' · '+trial.mode:'clarify')))
  for(const name of trial.ports)assert(result.includes(name+' · '+homePackForTool(name).id))
}
process.env.MOJULO_PACKS='recall'
assert.match(await read({intent:briefs.scene}),/unavailable/)
console.log('Passed registered paths, ports, filtered fallback, validation and brief checks')
