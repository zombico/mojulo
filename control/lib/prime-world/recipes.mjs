// Resolve only an explicit operator request, in the caller's workshop scope.
// No library access during ordinary open, import, rendering or offline play.
export async function lookup(ref){
  const {SketchRepository}=await import('../db/repositories/sketches.js')
  return SketchRepository.getByRef(ref)
}
export async function resolveRecipe(input,get=lookup){
  if(input?.op==='inherit'){
    const {inherit}=await import('./inherit.mjs')
    return inherit(input,get)
  }
  // Resolve the saved hero only on explicit adoption or refresh. A client
  // cannot substitute a name for the one held by create/update_character.
  if(input?.op==='character'&&input.change?.op==='hero'){
    const {recipeRef}=input.change
    if(typeof recipeRef!=='string'||!/^[a-zA-Z0-9_.:-]{1,128}$/.test(recipeRef))
      throw Error('Choose a saved hero ref')
    const row=await get(recipeRef)
    const name=row?.manifest?.hero?.name
    if(row?.ref!==recipeRef||row.manifest?.kind!=='layered'||typeof name!=='string')
      throw Error('Missing library hero or name')
    return {...input,change:{...input.change,name}}
  }
  if(!['previewRecipe','bindRecipe'].includes(input?.op))return input
  const {recipeRef,region}=input
  if(typeof recipeRef!=='string'||!/^[a-zA-Z0-9_.:-]{1,128}$/.test(recipeRef)||
    typeof region!=='string'||!/^[a-zA-Z][a-zA-Z0-9_-]{0,63}$/.test(region))
    throw Error('Choose a region and library sketch ref')
  const row=await get(recipeRef)
  if(!row?.manifest||row.ref!==recipeRef)throw Error('Missing library recipe')
  const source={ref:recipeRef,manifest:row.manifest}
  if(Buffer.byteLength(JSON.stringify(source))>32768)throw Error('Recipe exceeds 32 KiB')
  return {...input,source}
}
