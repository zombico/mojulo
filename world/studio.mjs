import {readGreybox} from '../control/lib/graph/level/greybox-scene.js'
import {earth} from './earth.mjs'
import {sky} from './sky.mjs'
import {notebook} from './sati.mjs'
import {importWorld} from './restore.mjs'
import {exportHTML} from './standalone.mjs'
import {checkpoint} from './host.mjs'
// Trusted local child process. Only the studio supplies the save root.
import { existsSync, readFileSync, readdirSync } from 'node:fs'
import { join } from 'node:path'
import {previewRecipe,bindRecipe,createWorld, openWorld, templateWorld} from './index.mjs'

const valid = ref => typeof ref==='string' && /^[a-z][a-z0-9-]{0,39}$/.test(ref)
async function studio(root,{op,ref,revision,tick,action,definition,focus,angle,pitch,mode,progress,template,region,source,digest,checkSave}) {
  const refs=()=>existsSync(root)?readdirSync(root,{withFileTypes:true})
    .filter(f=>f.isDirectory()&&valid(f.name)&&existsSync(join(root,f.name,'delta.sqlite')))
    .map(f=>f.name).sort():[]
  if(op==='list') return {refs:refs()}
  if(!valid(ref)) throw Error('Use a lowercase name starting with a letter, up to 40 letters, digits or hyphens')
  const dir=join(root,ref)
  if(op==='checkpoint')return checkpoint(dir)
  if(op==='html')return {html:exportHTML(dir)}
  if(!['eyes','bindDraft','create','open','act','edit','import','previewRecipe','bindRecipe'].includes(op)) throw Error('Unknown operation')
  const w=op==='import'?importWorld(dir,progress):op==='create'?createWorld(dir,templateWorld(template??'harbour')):openWorld(dir)
  if(op==='eyes'){
    if(w.revision!==revision||w.current.tick!==tick)throw Error('Stale view')
    const world=earth(w.current)
    const {camera}=sky(world,{focus,angle,pitch})
    if(!camera)throw Error('No local camera')
    return {camera,environment:world.recipe.environment,slides:world.recipe.slides,parts:world.recipe.parts,digest:world.recipe.digest,region:world.at,tick,assist:world.space.assist,blocks:world.recipe.blocks,background:world.recipe.background}
  }
  if(op==='previewRecipe'&&checkSave&&(tick!==w.current.tick||revision!==w.revision))
    throw Error('Stale view. Reload the world before saving a sketch.')
  if(op==='previewRecipe')return previewRecipe(w.constitution,region,source)
  if(op==='act'||op==='edit'||op==='bindRecipe'||op==='bindDraft') {
    if(w.revision!==revision || w.current.tick!==tick) throw Error('Stale view. Reload the world before continuing.')
    if(op==='act') w.act({...action,tick})
    else if(op==='bindRecipe')bindRecipe(w,region,source,digest)
    else if(op==='bindDraft'){
      if(source?.manifest?.kind!=='greybox'||w.constitution.regions[region]!=='place')
        throw Error('Choose a place and a greybox draft')
      readGreybox(source.manifest)
      const row={ref:'local:'+region,manifest:source.manifest}
      const {pin}=previewRecipe(w.constitution,region,row)
      bindRecipe(w,region,row,pin.digest)
    }else w.edit(definition)
  }
  // Hold the grip lens through a slide. Never let a malformed display
  // preference fail an action after its transaction committed.
  const slide=op==='act'&&action?.op==='slide'&&Number.isFinite(angle)&&Number.isFinite(pitch)&&Math.abs(pitch)<=80
  const frame=await w.render(op==='open'?{focus,angle,pitch,mode}:slide?{angle,pitch}:{})
  const state=w.current
  const forecasts=state.context.time&&state.gas?[{op:'wait'},...state.context.time.starts.map(clock=>({op:'start',clock}))].map(a=>w.preview([a])[0]):[]
  return {notebook:notebook(state,w.constitution),forecasts,refs:refs(),ref,state:w.current,definition:w.constitution,revision:w.revision,
    pitch:frame.view.pitch,camera:frame.view.camera,angle:frame.view.angle,trace:w.propagation,svg:frame.svg,exits:frame.world.exits,paths:frame.world.terrain?.paths,focus:frame.view.exit?.to}
}
try {
  const request=JSON.parse(readFileSync(0,'utf8'))
  console.log(JSON.stringify(await studio(process.argv[2],request)))
} catch(error) {
  const message=error.code?'Local save unavailable':error.message
  console.log(JSON.stringify({error:message}))
}
