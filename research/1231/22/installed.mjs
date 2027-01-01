// Exercise registered handlers in the same installed package as the visitors.
import { pathToFileURL } from 'node:url'
import {resolve} from 'node:path'
import fs from 'node:fs'
import assert from 'node:assert/strict'
const root=resolve(process.argv[2],'kit/studio/node_modules/mojulo')
const load=path=>import(pathToFileURL(resolve(root,path)))
import {tmpdir} from 'node:os'
import harbour from '../../../world/harbour-recipe.json' with {type:'json'}
import room from '../21/room.json' with {type:'json'}
const local=fs.mkdtempSync(resolve(tmpdir(),'study-kit-'))
process.on('exit',()=>fs.rmSync(local,{recursive:true,force:true}))
process.env.SQLITE_PATH=resolve(local,'local.db')
process.env.MOJULO_COOKBOOK=resolve(local,'cookbook')
delete process.env.MOJULO_BUNDLED_BOOK
process.env.MOJULO_SEMANTIC_INDEX_DISABLED='1'
for(const name of ['tools/prime-world.js','creative-starts.js','intention.js','machine-guide.js','tools/context.js','server.js']){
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
for(const sub of ['agent.mjs','study.mjs']){
  const path='lib/prime-world/'+sub
  assert.deepEqual(fs.readFileSync(resolve(root,path)),fs.readFileSync(new URL('../../../control/'+path,import.meta.url)))
}
for(const sub of ['recipes.mjs','recipe-node.mjs']){
  assert.deepEqual(fs.readFileSync(resolve(root,'../@mojulo/world-runtime/world',sub)),fs.readFileSync(new URL('../../../world/'+sub,import.meta.url)))
}
const {SketchRepository:db}=await load('lib/db/repositories/sketches.js')
const call=getRegisteredTool('prime_world').handler
const ref='harbour-study'
const author=db.create({title:'Watch',manifest:harbour})
const stage=db.create({title:'Workshop',manifest:room})
const sketch='sketch:'+author.ref,studio='sketch:'+stage.ref
const source=process.env.MOJULO_COOKBOOK
const folder=resolve(source,'chapters/worlds/tram-night-market')
fs.mkdirSync(folder,{recursive:true})
fs.copyFileSync(resolve(root,'book/chapters/worlds/tram-night-market/card.md'),resolve(folder,'card.md'))
fs.writeFileSync(resolve(source,'manifest.json'),JSON.stringify({entries:[{chapter:'worlds',dir:'tram-night-market',type:'recipe'}]}))
fs.writeFileSync(resolve(folder,'recipe.json'),JSON.stringify(harbour))
const localId='cookbook:worlds:tram-night-market', original='bundled:worlds:tram-night-market'
const found=new Set()
let frame=0
while(frame!==null){
  const page=await call({op:'study',frame})
  for(const {id} of page.items)found.add(id)
  frame=page.next
}
for(const id of [sketch,studio,localId,original])assert(found.has(id),id)
assert.deepEqual((await call({op:'study',id:localId})).data,harbour)
assert.equal((await call({op:'study',id:original})).data.entry,'compose_world')
const dress='bundled:wardrobe:shift-dress'
assert.equal((await call({op:'study',id:dress})).data.color.cloth,'#b23a48')
assert.equal((await call({op:'study',id:'bundled:wardrobe:shift-and-trousers'})).data.fit,'regular')
assert.equal((await call({op:'study',id:'bundled:solids:wall-hook'})).data,null)
await assert.rejects(call({op:'study'},{userRole:'viewer'}),/local operator/)
await assert.rejects(call({op:'study',id:'sketch:../x'}),/Invalid/)
const initial=await call({op:'create',ref,template:'harbour'})
const inspect=()=>call({op:'inspect',ref})
const proposal=change=>({op:'previewStudy',ref,region:'Quay',change:{concept:'Keep the crossing open',proof:'Compare the centre and the edges',...change}})
const preview=change=>call(proposal(change))
const adopt=(change,{tick,revision,digest})=>call({...proposal(change),op:'adoptStudy',tick,revision,digest})
const direct={mode:'direct',sources:[sketch]}
const revise={mode:'revise',sources:[sketch],edits:[{path:'/blocks/3/size/2',value:4}]}
const select={mode:'select',sources:[sketch,localId],draft:harbour,take:[
  {index:0,from:'/blocks/3/size/2',to:'/blocks/9/size/2'},
  {index:1,from:'/blocks/0/size/1',to:'/blocks/0/size/0'}]}
const interpret={mode:'interpret',sources:[original],draft:harbour}
const independent={mode:'independent',draft:harbour}
assert.equal((await preview({mode:'direct',sources:[studio]})).pin.kind,'stage')
const borrowed=await preview({mode:'select',sources:[dress],draft:room,
  take:[{index:0,from:'/color/cloth',to:'/lights/0/color'}]})
assert.equal(borrowed.pin.manifest.lights[0].color,'#b23a48')
assert.deepEqual(borrowed.pin.manifest.rooms,room.rooms)
assert.deepEqual(db.getByRef(stage.ref).manifest,room)
for(const invalid of [
  {...direct,proof:''},{...direct,draft:harbour},{...direct,sources:[original]},
  {...independent,sources:[sketch]},{...select,take:select.take.slice(0,1)},
  {...select,take:[...select.take,select.take[0]]},
  {...revise,edits:[{path:'/__proto__/x',value:1}]},
  {...independent,draft:{...harbour,blocks:[{}]}}
])await assert.rejects(preview(invalid))
const first=await preview(direct)
assert.deepEqual((await inspect()).definition,initial.definition)
await assert.rejects(adopt({...direct,proof:'Different'},first),/Stale/)
await assert.rejects(adopt(direct,{...first,tick:1}),/Stale/)
let revision=0
for(const change of [direct,revise,select,interpret,independent]){
  const receipt=await preview(change)
  assert.equal(receipt.revision,revision)
  assert.equal(receipt.pin.study.mode,change.mode)
  if(change===revise)assert.equal(receipt.pin.manifest.blocks[3].size[2],4)
  if(change===select)assert.equal(receipt.pin.manifest.blocks[0].size[0],3)
  const bound=await adopt(change,receipt)
  assert.equal(bound.tick,0)
  assert.equal(bound.revision,++revision)
  assert.deepEqual((await inspect()).definition.recipes.Quay,receipt.pin)
}
await assert.rejects(adopt(direct,first),/stale|revision/i)
assert.deepEqual(db.getByRef(author.ref).manifest,harbour)
const waiting=await preview(revise)
db.update({ref:author.ref,title:'Changed',manifest:{...harbour,title:'Later'}})
await assert.rejects(adopt(revise,waiting),/Stale/)
assert.equal((await inspect()).revision,revision)
console.log('PASS',MACHINE_PATHS.length,'paths, both book layers, local sketches, all five modes, stale and malformed refusals')
