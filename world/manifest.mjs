import { earth } from './earth.mjs'
import { sky } from './sky.mjs'
import { scene } from './scene.mjs'
import { raster } from './virtual-gpu.mjs'

const escape=x=>String(x).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;')
export async function manifest(snapshot,options,revision,display={},pin) {
  if(options?.format==='view'&&pin?.kind==='stage'){
    const {prepareStage}=await import('./stage-node.mjs')
    const {stageView}=await import('./render/stage.mjs')
    const cache=display.stage??={}
    return stageView(snapshot,revision,options,prepareStage(pin,cache),cache)
  }
  delete display.stage
  if(options?.format==='view'||options?.format==='png'){
    const {resolveView}=await import('./render/view.mjs')
    // Captures remain cold even if this session has an open interactive view.
    const {createProjection}=await import('./render/frame.mjs')
    const project=options.format==='view'?(display.project??=createProjection()):undefined
    const projection=await resolveView(snapshot,revision,options,project)
    if(options.format==='view')return projection
    const {capture}=await import('./render/capture.mjs')
    return {...projection,...capture(projection.frame,options)}
  }
  const world=earth(snapshot),view=sky(world,options)
  const mesh=await scene(world,view,async()=>{
    const {make}=await import('../docs/4.0/world-engine/geometry/fixtures/engine.mjs')
    return make([])
  })
  const image=raster(mesh,view.angle).toString('base64')
  if(view.camera)return {world,view,svg:`<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="620" viewBox="0 0 1200 620"><title>${escape(world.resident)} at ${escape(world.at)}</title><image width="1200" height="620" href="data:image/png;base64,${image}"/></svg>`}
  const height=748+Math.max(1,view.captions.length)*35
  const label=(x,y,value,size=21,color='#f8edce')=>
    `<text x="${x}" y="${y}" font-size="${size}" fill="${color}">${escape(value)}</text>`
  const svg=`<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="${height}" viewBox="0 0 1200 ${height}" font-family="DejaVu Sans,sans-serif">
<title>${escape(world.resident)} at ${escape(world.at)}</title>
<rect width="100%" height="100%" fill="#102631"/>
<image y="80" width="1200" height="620" href="data:image/png;base64,${image}"/>
${label(38,52,world.at,36)}
<g text-anchor="end">${label(1160,48,world.resident+'   /   Turn '+world.tick+'   /   '+world.gas+' gas',21,'#a0e1d5')}</g>
${label(38,128,view.detail,22)}
${view.exit?label(38,168,'Exit   /   '+view.exit.to+'   /   '+(view.exit.blocked??'Passable'),20,view.exit.blocked?'#ffb197':'#84ffdb'):''}
${view.captions.map((line,i)=>label(38,742+i*35,line)).join('')}
</svg>`
  return {world,view,svg}
}
