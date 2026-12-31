// One resident lens for display, handoff and capture. Device policy and
// retained work belong to the consumer, never to this record or the save.
import {earth} from '../earth.mjs'
import {sky} from '../sky.mjs'
import {canonical,portableDigest} from '../recipes.mjs'
import {createProjection} from './frame.mjs'

const format='mojulo.resident-view/1'
export const daylight='#ffdda2'

export function projectView(state,revision,options={},project=createProjection()){
  const world=earth(state),view=sky(world,options)
  if(!project||!view.camera)return {world,view}
  const sun=options.sun??daylight
  if(typeof sun!=='string'||!/^#[a-f0-9]{6}$/i.test(sun))throw Error('Expected an RGB sun')
  // Save the resolved angles, including automatic aim at a joint lift.
  const lens={...(view.exit?{focus:view.exit.to}:{}),angle:view.angle,pitch:view.pitch,sun:sun.toLowerCase()}
  return {world,view,revision,lens,frame:project(state,lens)}
}

export async function viewRecord({world,view,revision,lens,frame}){
  if(!frame)throw Error('A resident greybox view is required')
  const {tick,at,resident,gas,exits,space,recipe}=world
  const {faces,slots}=frame.packet
  // Hash the resolved packet, including clipped shadows and generated faces.
  // Exclude producer counters, which depend on the previous observation.
  // Transcendental functions can differ in the last bits between engines.
  // Round only this comparison copy. The renderer keeps all coordinates.
  const comparable=JSON.stringify(frame.packet,(_,x)=>typeof x==='number'?Math.round(x*1e8)/1e8:x)
  const packet=await portableDigest(JSON.parse(comparable))
  const status=({label,blocked})=>({label,blocked:blocked??null})
  return {format,revision,tick,at,resident,gas,lens,recipe:recipe.digest,
    player:{position:space.position,holding:space.holding??null,exits,
      moves:space.moves.map(status),contacts:space.interactions.map(status),
      detail:view.detail,captions:view.captions},
    scene:{renderer:frame.version,packet,blocks:slots.length,faces:faces.length,
      receivers:frame.illumination.receivers,shadows:frame.illumination.shadows}}
}

// Only the lens may be requested. Always derive geometry, light and player
// information from the current session, even for a locally produced file.
export async function resolveView(state,revision,{record,...options}={},project){
  if(record!==undefined){
    if(record?.format!==format||typeof record.lens!=='object'||!record.lens)throw Error('Invalid resident view')
    if(record.tick!==state.tick||record.revision!==revision||record.at!==state.at)
      throw Error('Resident view belongs to another turn, revision or region')
    const {focus,angle,pitch,sun}=record.lens
    options={focus,angle,pitch,sun}
  }
  const projection=projectView(state,revision,options,project)
  const current=await viewRecord(projection)
  if(record!==undefined&&canonical(record)!==canonical(current))throw Error('Resident view does not match this scene')
  return {...projection,record:current}
}
