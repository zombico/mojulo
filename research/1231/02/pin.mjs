// A real exported stage and a supported block room travel through the same package API.
import {readFileSync,mkdtempSync,readdirSync,rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join,resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
import assert from 'node:assert/strict'
const [, , paired,trace]=process.argv
const api=await import(pathToFileURL(resolve(paired,'node_modules/@mojulo/world-runtime/index.mjs')))
const root=mkdtempSync(join(tmpdir(),'pin-study-'))
const dir=join(trace,'state/data/outcomes')
const refs=readdirSync(dir).filter(x=>x.startsWith('sk_'))
assert.equal(refs.length,1)
const stage=JSON.parse(readFileSync(join(dir,refs[0],'recipe.json'),'utf8'))
const control={kind:'greybox',blocks:[{at:[0,0,-.2],size:[8,6,.2],tone:'floor',paint:'#c9aa85'},{at:[0,1,0],size:[1,1,2],tone:'prop',paint:'#226699'}]}
const result={}
try{
  for(const manifest of [stage,control]){
    const kind=manifest.kind
    const ref=manifest===stage?refs[0]:'buoy'
    const path=join(root,kind), game=api.createWorld(path,api.harbourWorld())
    const row={ref,manifest}
    const {pin}=api.previewRecipe(game.constitution,'Quay',row)
    api.bindRecipe(game,'Quay',row,pin.digest)
    const w=api.openWorld(path)
    const saved=w.constitution.recipes.Quay
    assert.deepEqual(saved.manifest,manifest)
    assert.equal(saved.digest,pin.digest)
    const observation={saved:true,kind,region:w.current.at,blocks:w.current.context.recipe?.blocks?.length??0}
    try{
      const v=await w.render({format:'view'})
      observation.frame=Boolean(v.frame)
      observation.mode=v.frame?.light?.mode
    }catch(e){observation.frame=false;observation.reason=e.message}
    result[kind]=observation
  }
  console.log(JSON.stringify(result,null,2))
  assert.equal(result.greybox.frame,true)
  assert.equal(result.stage.frame,false)
}finally{rmSync(root,{recursive:true,force:true})}
