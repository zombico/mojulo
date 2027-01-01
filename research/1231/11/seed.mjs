// Reconstruct only the source designs and starting actions, from the earlier study.
import {readFileSync,mkdirSync,existsSync} from 'node:fs'
import {join,resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
import assert from 'node:assert/strict'
import {DatabaseSync} from 'node:sqlite'
const root=resolve(process.argv[2])
const mods=join(root,'studio/node_modules'),core=join(mods,'mojulo')
const read=file=>JSON.parse(readFileSync(join(root,'check',file+'.json')))
const load=f=>import(pathToFileURL(f))
const home=join(root,'seed')
assert(!existsSync(home))
mkdirSync(home,{recursive:true})
process.env.MOJULO_HOME=home
process.env.HOME=home
process.env.SQLITE_PATH=join(home,'data','mojulo-lite.db')
delete process.env.MOJULO_DATA_DIR
process.chdir(core)
const api=await load(join(mods,'@mojulo/world-runtime/index.mjs'))
const {registerMojuloLoader}=await load(join(core,'scripts/register-loader.mjs'))
await registerMojuloLoader()
const {SketchRepository:store}=await load(join(core,'lib/db/repositories/sketches.js'))
for(const i of [1,3,5,7]){
 const row=read('source-'+i)
 store.create(row)
 assert.deepEqual(store.getByRef(row.ref).manifest,row.manifest)
}
const input=read('start')
const dir=join(home,'data/mojulo-lite.db.prime-world/journey')
const w=api.createWorld(dir,input.definition)
for(const act of input.actions)w.act(act)
assert.deepEqual(w.current,input.state)
assert.equal(w.revision,input.revision)
const db=new DatabaseSync(join(dir,'delta.sqlite'),{readOnly:true})
assert.deepEqual(JSON.parse(db.prepare('SELECT data FROM motion').get().data),input.motion)
db.close()
console.log('Verified',api.version,w.current.at,w.current.tick,w.current.gas,w.revision)
const disk=new DatabaseSync(process.env.SQLITE_PATH,{readOnly:true})
const rows=disk.prepare('SELECT ref,manifest_json FROM sketches ORDER BY ref').all()
assert.equal(rows.length,4)
for(const i of [1,3,5,7]){
 const r=read('source-'+i)
 assert.deepEqual(JSON.parse(rows.find(x=>x.ref===r.ref).manifest_json),r.manifest)
}
disk.close()
