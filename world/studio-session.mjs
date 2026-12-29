import {readGreybox} from '../control/lib/graph/level/greybox-scene.js'
import {earth} from './earth.mjs'
import {sky} from './sky.mjs'
import {notebook} from './sati.mjs'
import {importWorld} from './restore.mjs'
import {exportHTML} from './standalone.mjs'
import {checkpoint} from './host.mjs'
// Trusted local child process. Only the studio supplies the save root.
import {saveDirectory,listSaves,checkVersion} from '../control/lib/world/named.mjs'
import {previewRecipe,bindRecipe,createWorld, openWorld, templateWorld} from './index.mjs'

export async function studio(root,{op,ref,revision,tick,reserve,note,id,frame:sampleFrame,change,action,definition,focus,angle,pitch,mode,progress,template,region,source,digest,checkSave}) {
  if(op==='list')return {refs:listSaves(root)}
  const dir=saveDirectory(root,ref)
  if(op==='checkpoint')return checkpoint(dir)
  if(op==='html')return {html:exportHTML(dir)}
  if(!['guide','guideStep','eyes','object','reviseObject','performance','character','bindDraft','create','open','act','edit','import','previewRecipe','bindRecipe'].includes(op)) throw Error('Unknown operation')
  const w=op==='import'?importWorld(dir,progress):op==='create'?createWorld(dir,templateWorld(template??'harbour')):openWorld(dir)
  if(op==='guide'){
    checkVersion(w,{tick,revision})
    return {ref,...await w.guide(region,{reserve,prior:note})}
  }
  if(op==='guideStep'){
    checkVersion(w,{tick,revision})
    await w.step(region,note,reserve)
  }
  if(op==='object')return {tick:w.current.tick,revision:w.revision,object:w.object(region)}
  if(op==='performance'){
    checkVersion(w,{tick,revision})
    return {sample:w.performance(id,sampleFrame)}
  }
  if(op==='eyes'){
    if(w.revision!==revision||w.current.tick!==tick)throw Error('Stale view')
    const world=earth(w.current)
    const {camera}=sky(world,{focus,angle,pitch})
    if(!camera)throw Error('No local camera')
    return {camera,environment:world.recipe.environment,slides:world.recipe.slides,parts:world.recipe.parts,digest:world.recipe.digest,region:world.at,tick,assist:world.space.assist,blocks:world.recipe.blocks,background:world.recipe.background}
  }
  if(op==='previewRecipe'&&checkSave&&(tick!==w.current.tick||revision!==w.revision))
    throw Error('Stale view. Reload the world before saving a sketch.')
  if(op==='previewRecipe')return {ref,tick:w.current.tick,revision:w.revision,
    ...previewRecipe(w.constitution,region,source)}
  if(op==='reviseObject'||op==='character'||op==='act'||op==='edit'||op==='bindRecipe'||op==='bindDraft') {
    checkVersion(w,{tick,revision})
    if(op==='act') w.act({...action,tick})
    else if(op==='reviseObject')w.reviseObject(region,change)
    else if(op==='character')w.character(change)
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
  return {notebook:notebook(state,w.constitution),forecasts,refs:listSaves(root),ref,tick:state.tick,state,definition:w.constitution,revision:w.revision,
    pitch:frame.view.pitch,camera:frame.view.camera,angle:frame.view.angle,trace:w.propagation,svg:frame.svg,exits:frame.world.exits,paths:frame.world.terrain?.paths,focus:frame.view.exit?.to}
}
