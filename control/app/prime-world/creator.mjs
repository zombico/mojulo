import {libraryRevision} from '../../lib/prime-world/revision.mjs'
import {resolveRecipe} from '../../lib/prime-world/recipes.mjs'
import {invoke} from './bridge.mjs'

export async function preview(input){
  const {SketchRepository}=await import('../../lib/db/repositories/sketches.js')
  const {sketchRenderMode}=await import('../../lib/graph/sketch/sketch-manifest.js')
  let row
  const request=await resolveRecipe(input,ref=>(row=SketchRepository.getByRef(ref)))
  const result=await invoke(JSON.stringify(request))
  if(result.error)return result
  return {...result,title:row.title,mode:sketchRenderMode(row.manifest),version:libraryRevision(row)}
}

// Resolving a 3.3 world may await geometry work. Compare again inside the
// write transaction so a simultaneous revision cannot be silently overwritten.
export function guardedWrite(db,library,ref,version){
  return write=>db.transaction(()=>{
    const row=library.getByRef(ref)
    if(!row||libraryRevision(row)!==version)throw Error('Stale library recipe. Reload the sketch before saving.')
    return write()
  }).immediate()
}

export async function saveRecipe({op,ref,region,recipeRef,title,manifest,version,tick,revision}){
  const creating=op==='createRecipe'
  if(!creating&&(typeof recipeRef!=='string'||!/^[A-Za-z0-9_:-][A-Za-z0-9_.:-]{0,127}$/.test(recipeRef)))
    throw Error('Choose a library sketch first.')
  if(typeof title!=='string'||!title.trim()||!manifest||typeof manifest!=='object'||Array.isArray(manifest))
    throw Error('Supply a title and recipe object.')
  const {sketchRenderMode}=await import('../../lib/graph/sketch/sketch-manifest.js')
  if(sketchRenderMode(manifest)!=='world')throw Error('Choose a 3.3 world or model recipe to edit.')
  const checked=await invoke(JSON.stringify({op:'previewRecipe',ref,region,tick,revision,checkSave:true,
    source:{ref:creating?'sk_0000000000000000':recipeRef,manifest}}))
  if(checked.error)return checked
  const {createSketchHandler,updateSketchWithCommit}=await import('../../lib/mcp/tools/sketch-mint.js')
  const input={title:title.trim(),manifest}
  if(creating){
    const result=await createSketchHandler(input)
    return {recipeRef:result.ref}
  }
  const {SketchRepository}=await import('../../lib/db/repositories/sketches.js')
  const {getDb}=await import('../../lib/db/index.js')
  const row=SketchRepository.getByRef(recipeRef)
  if(!row||libraryRevision(row)!==version)throw Error('Stale library recipe. Reload the sketch before saving.')
  if(row.manifest.kind!==manifest.kind)throw Error('Save as new to change the recipe kind.')
  await updateSketchWithCommit({...input,ref:recipeRef},guardedWrite(getDb(),SketchRepository,recipeRef,version))
  return {recipeRef}
}
