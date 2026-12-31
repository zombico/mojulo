// The authored stage and the resident share a pin. The compiled page is a
// disposable projection of that pin, never an input to world law.
import {earth} from '../earth.mjs'
import {sky} from '../sky.mjs'
import {compileLight,bindLight} from '../light.mjs'
import {canonical} from '../recipes.mjs'

export function stageGem(id,matter=false,motion=false){
  return compileLight('stage/1/'+id,{
    ...(motion?{clock:['pose'],pose:['image']}:{}),
    ...(matter?{lamp:['illumination']}:{}),
    pin:['geometry','illumination'],geometry:['surfaces'],illumination:['surfaces'],
    surfaces:['image'],camera:['image']
  })
}
const version='mojulo.stage/1'
export function stageView(state,revision,options,asset,cache){
  const world=earth(state),id=world.recipe?.digest
  if(!asset||asset.id!==id||world.recipe.kind!=='stage')throw Error('Stage has changed. Prepare the new recipe before viewing it.')
  const record=options.record
  if(record!==undefined&&(record?.format!==version||record.tick!==world.tick||record.revision!==revision||record.at!==world.at))
    throw Error('Stage view belongs to another turn, revision or region')
  const {angle=0,pitch=0,focus}=record?.lens??options
  const view=sky(world,{angle,pitch,focus})
  const lens={angle,pitch,...(view.exit?{focus:view.exit.to}:{})}
  const base=asset.camera
  const [x,y,z]=base.pos
  const [dx,dy,dz]=base.target.map((v,i)=>v-base.pos[i])
  const length=Math.hypot(dx,dy,dz),yaw=Math.atan2(dx,dy)+angle*Math.PI/180
  const tilt=Math.atan2(dz,Math.hypot(dx,dy))+pitch*Math.PI/180
  const reach=length*Math.cos(tilt)
  const camera={pos:[x,y,z],vfov:base.vfov,target:!angle&&!pitch?[...base.target]:
    [x+Math.sin(yaw)*reach,y+Math.cos(yaw)*reach,z+length*Math.sin(tilt)]}
  const motion=asset.motion
  const visible=motion?.ids.filter(id=>id===world.resident||world.nearby.includes(id))
  const sample=motion&&{index:world.tick*motion.stride,visible,sha:motion.sha}
  if(sample&&sample.sha!==(asset.matter?.sha??asset.sha))throw Error('Stale motion binding')
  const current={format:version,at:world.at,resident:world.resident,tick:world.tick,revision,
    recipe:id,ref:world.recipe.ref,lens,renderer:asset.sha,...(sample?{sample}:{})}
  if(record!==undefined&&canonical(record)!==canonical(current))throw Error('Resident view does not match this stage')
  const key=JSON.stringify([world.at,world.resident,world.recipe.ref,id,motion?.sha])
  const changed=key!==cache.key
  if(changed){
    if(canonical(asset.gem)!==canonical(stageGem(id,!!asset.matter,!!motion)))throw Error('Stale stage binding')
    cache.board=bindLight(asset.gem)
  }
  const look=JSON.stringify(camera)
  const body=asset.matter&&JSON.stringify([world.at,world.resident,world.recipe.ref,asset.matter.sha])
  const relight=changed&&body&&body===cache.body
  const inputs=relight?['lamp']:changed?['pin','camera']:cache.look!==look?['camera']:[]
  const stamp=sample&&JSON.stringify(sample)
  if(sample&&cache.stamp!==stamp)inputs.push('clock')
  cache.stamp=stamp
  const route=cache.board.route(inputs)
  const mode=relight?'relight':route.jobs.includes('surfaces')?(cache.key?'rebuild':'initiate'):inputs.includes('clock')?'motion':route.jobs.includes('image')?'view':'preserve'
  cache.body=body
  cache.key=key
  cache.look=look
  const frame={version,region:world.at,scope:id,light:{mode,jobs:route.jobs},packet:{...(asset.props?{props:asset.props}:{}),groups:[...asset.groups,...(visible??[]).map(s=>'actor:'+s)],camera,...(sample?{sample}:{})},
    stage:asset.matter?{matter:asset.matter}:{gzip:asset.gzip,sha:asset.sha}}
  return {frame,world,view:{...view,pitch,camera},lens,record:current,revision}
}
