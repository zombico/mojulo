// Compare a paged inventory to the actual public flat registry. No arbitrary
// handler execution. Test drift in memory in this disposable process only.
import {resolve,join} from 'node:path'
import {pathToFileURL} from 'node:url'
import {writeFileSync} from 'node:fs'
import assert from 'node:assert/strict'
const core=resolve('studio/node_modules/mojulo'),out=resolve('catalogue.json')
process.chdir(core)
process.env.MOJULO_TOOL_PACKS='off'
process.env.SQLITE_PATH=':memory:'
const load=p=>import(pathToFileURL(join(core,p)))
const {registerMojuloLoader}=await load('scripts/register-loader.mjs')
await registerMojuloLoader()
const server=await load('lib/mcp/server.js')
await server.ensureToolsRegistered()
const {getRegisteredTool,listTools}=server
const prime=getRegisteredTool('prime_world')
const call=input=>prime.handler({op:'faculties',...input},{})
const {discover}=await load('lib/prime-world/faculties.mjs')
const first=await call({})
assert(first.runtime.available)
const pages=[first]
while(pages.at(-1).next!==null){
  const page=await call({frame:pages.at(-1).next,digest:first.stamp})
  assert.equal(page.stamp,first.stamp)
  assert(JSON.stringify(page).length<12000)
  pages.push(page)
}
const tools=listTools()
const rows=pages.flatMap(p=>p.entries)
assert.equal(rows.length,first.total)
assert.deepEqual(rows.map(r=>r.name),tools.map(r=>r.name).sort())
for(const row of rows){
  const schema=tools.find(t=>t.name===row.name).inputSchema
  assert.deepEqual(row.requires,schema.required??[])
}
const entry=(await call({id:'prime_world'})).entry
assert.deepEqual(Object.keys(entry.operations),prime.inputSchema.properties.op.enum)
const specimen=await call({id:'update_sketch'})
assert.equal(specimen.entry.name,'update_sketch')
assert.equal((await call({id:'absent'})).entry,null)
await assert.rejects(call({frame:-1}))
const test=getRegisteredTool('update_sketch'),saved=test.handler
try{
  test.handler=undefined
  const gone=await call({digest:first.stamp})
  assert(gone.stale&&gone.total===first.total-1)
  assert.equal((await call({id:'update_sketch'})).entry,null)
  test.handler=()=>{throw Error('Must not be invoked')}
  const altered=await call({digest:first.stamp})
  assert(altered.stale&&altered.total===first.total)
}finally{test.handler=saved}
const fake=discover(['prime_world'],getRegisteredTool,()=>false,entry.operations,first.runtime)
assert.equal(fake.entries.length,0)
assert.equal((await call({})).stamp,first.stamp)
writeFileSync(out,JSON.stringify({stamp:first.stamp,runtime:first.runtime,pages:pages.length,rows,prime:entry,edit:specimen.entry},null,2))
console.log('PASS',first.stamp,rows.length,'public tools',pages.length,'pages',Object.keys(entry.operations).length,'operations, missing and replaced handlers, access filter')
process.exit(0)
