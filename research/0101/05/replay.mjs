// Recheck both logs on fresh SQLite files through the final installed handler.
// Keep the ids from the original visits to validate the exact reviewed digests.
import {readFileSync, mkdtempSync,rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {resolve,join} from 'node:path'
import {strict as assert} from 'node:assert'

const root=resolve(process.argv[2]), home=mkdtempSync(join(tmpdir(),'projection-'))
const installed=resolve(root,'1/kit/studio/node_modules/mojulo')
process.env.MOJULO_HOME=home
const {registerMojuloLoader}=await import(installed+'/scripts/register-loader.mjs')
await registerMojuloLoader()
const {primeWorldHandler:call}=await import(installed+'/lib/mcp/tools/prime-world.js')
const {closeDb}=await import(installed+'/lib/db/index.js')
const {SketchRepository:sketches}=await import(installed+'/lib/db/repositories/sketches.js')
try{
  for(const first of [1,2]){
    closeDb()
    process.env.SQLITE_PATH=join(home,first+'.sqlite')
    const refs=[]
    for(const i of [first,3-first]){
      const read=name=>readFileSync(join(root,String(first),'logs',String(i),name),'utf8')
      const calls=JSON.parse(read('calls.json'))
      for(const [index,{argv,exit}] of calls.entries()){
        assert.equal(exit,0)
        const body=JSON.parse(argv.at(-1))
        const tool=i===1?argv[2]:body.tool
        const input=i===1?body:body.args
        const out=JSON.parse(read('reply-'+(index+1)).split('\n[mcp]')[0].split('\n[image]')[0].split('\nmojulo:')[0])
        if(tool==='create_sketch'){
          sketches.create({...input,ref:out.ref})
          refs.push(out.ref)
        }else if(tool==='prime_world'){
          const result=await call(input)
          assert.equal(result.revision,out.revision)
          if(input.op==='previewProjection')assert.equal(result.digest,out.digest)
          if(input.op==='applyProjection')assert.deepEqual(result.painted,out.painted)
        }else{
          assert.equal(tool,'export_model')
          assert.deepEqual(sketches.getByRef(input.ref).manifest,JSON.parse(read('recipe-'+(index+1)+'.json')))
        }
        closeDb()
      }
    }
    for(const [index,recipeRef] of refs.entries()){
      const {items}=await call({op:'projection',recipeRef})
      assert.deepEqual(items,[{id:'quay-watch',revision:2,mode:index?'linked':'snapshot',
        evaluated:{revision:index+1,value:index===1}}])
    }
  }
  console.log('Both final handler replays matched. Eight manifests and four reverse lookups verified.')
}finally{
  closeDb()
  rmSync(home,{recursive:true,force:true})
}
