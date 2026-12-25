// Resolve only an explicit operator request, in the caller's workshop scope.
// No library access during ordinary open, import, rendering or offline play.
async function lookup(ref){
  const {SketchRepository}=await import('../db/repositories/sketches.js')
  return SketchRepository.getByRef(ref)
}
export async function resolveRecipe(input,get=lookup){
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
