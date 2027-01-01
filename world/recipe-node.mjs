import {stageEligible} from './stage-checks.mjs'
import {reviewStage} from './stage-review.mjs'
import {manifestHarbour} from './shrine.mjs'
import {hash} from 'node:crypto'
import {canonical,kindOf,validateRecipes,verifyShrine} from './recipes.mjs'
export const digest=manifest=>'sha256:'+hash('sha256',canonical(manifest))
export function materialize(d){
  if(d.shrine){
    const {at}=d.shrine
    const {pin}=previewRecipe(d,at,manifestHarbour(d))
    d.recipes={...d.recipes,[at]:pin}
  }
  return d
}
export function verified(d){
  verifyShrine(d)
  validateRecipes(d)
  for(const pin of Object.values(d.recipes??{})){
    if(pin.study&&pin.ref!=='study-'+digest({manifest:pin.manifest,study:pin.study}).slice(7))throw Error('Study digest mismatch')
    if(digest(pin.manifest)!==pin.digest)throw Error('Recipe digest mismatch')
    if(pin.object&&digest(pin.object)!==pin.objectDigest)throw Error('Object digest mismatch')
  }
  return d
}
function preparePin(d,region,row){
  if(typeof region!=='string'||!Object.hasOwn(d.regions,region))throw Error('Choose an existing region')
  if(!row?.manifest)throw Error('Missing library recipe')
  const manifest=JSON.parse(JSON.stringify(row.manifest))
  const pin={ref:row.ref,kind:kindOf(manifest),digest:digest(manifest),manifest}
  if(row.study){
    pin.study=structuredClone(row.study)
    if(pin.kind!=='greybox'&&!stageEligible(manifest))throw Error('Unsupported resident study')
    if(pin.ref!=='study-'+digest({manifest,study:pin.study}).slice(7))throw Error('Study digest mismatch')
  }
  validateRecipes({...d,recipes:{...d.recipes,[region]:pin}})
  const old=d.recipes?.[region]
  const status=!old?'unbound':old.ref!==pin.ref?'replacement':old.digest===pin.digest?'current':'changed'
  return {region,status,pin}
}
// The advice is disposable. Only the original pin goes into the World Tree.
export function previewRecipe(d,region,row,options){
  const preview=preparePin(d,region,row)
  if(preview.pin.kind==='stage')preview.review=reviewStage(preview.pin.manifest,options)
  return preview
}
export function bindRecipe(world,region,row,expected){
  const d=world.constitution
  const {pin,status}=preparePin(d,region,row)
  if(expected!==pin.digest)throw Error('Stale recipe. Preview the library revision again.')
  if(status==='current')return world.current
  if(d.recipes?.[region]?.object)throw Error('Remove the mounted object before replacing its set')
  if(d.shrine?.at===region)delete d.shrine
  d.recipes??={}
  const previous={...d.recipes[region]}
  delete previous.study
  d.recipes[region]={...previous,...pin}
  return world.edit(d)
}
