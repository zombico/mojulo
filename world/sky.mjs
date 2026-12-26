import {residentCamera} from './eyes.mjs'
import {spatialSummary} from './spatial.mjs'
// Select a line of sight and composition without touching world time.
export function sky(world,{focus=world.exits[0]?.to,mode="eyes",pitch=world.space?.assist?-10:world.space?.holding?-28:world.recipe?.environment?.joinery?-30:world.recipe?.environment?.weather?-13:3,angle}={}) {
  const auto=angle===undefined
  if(auto)angle=mode==="eyes"&&world.space?.position?0:32
  if (!Number.isFinite(angle)) throw Error('Expected a finite camera angle')
  const exit=world.exits.find(x=>x.to===focus)
  if (focus!==undefined && !exit) throw Error('Choose a linked exit')
  const {kind,local}=world
  const detail=kind==='violet' ? local.walk.at(-1)+'  /  '+(local.limit-local.walk.length+1)+' moves left'
    : kind==='river' ? 'Water '+local.water+'  /  Keeper '+local.keeper+'  /  Revision '+local.rev
    : kind==='bellwater' ? 'Private reviews  '+local.reviews
    : world.nearby.length ? 'Nearby  '+world.nearby.join(', ') : 'No one nearby'
  const fit=world.embodiment?.actors[world.resident]
  const captions=[
    ...spatialSummary(world.space),
    ...(world.recipe?['Recipe '+world.recipe.ref+' / '+world.recipe.digest.slice(7,19)]:[]),
    ...(world.embodiment?.echo?['Echo / '+(world.embodiment.echo.join(', ')||'none')]:[]),
    ...(fit?[fit.body+' / '+(fit.reach*1000).toFixed(3)+' mm reach / hands '+fit.hands,
      ...fit.controls.map(r=>r.op+' / '+(r.blocked??'within reach'))]:[]),
    ...(world.time?[...Object.entries(world.time.clocks).map(([id,c])=>id+' / '+(c.active?c.phase:'dormant')),
      ...Object.entries(world.time.duties).map(([role,id])=>role+' / '+(id??'vacant'))]:[]),
    ...world.exits.filter(e=>e!==exit).map(e=>e.to+'   /   '+(e.blocked??'Passable')),
    ...world.actions.map(a=>a.op+'   /   '+(a.missing?'Requires '+a.missing:'Skill held')),
    ...world.skills.map(skill=>'Skill   /   '+skill),
    ...world.teachers.map(t=>t.from+' teaches '+t.skill)
  ]
  if(!captions.length) captions.push('Local view   /   '+kind)
  if(!['map','eyes'].includes(mode)||!Number.isFinite(pitch)||Math.abs(pitch)>80)throw Error('Invalid view or pitch')
  const blocks=world.recipe?.blocks
  if(world.space?.assist&&auto&&mode==='eyes'){
    const {position:[x,y],assist:{feet:[u,v]},paths}=world.space
    const [a,b]=paths.find(p=>p.to===focus)?.end??[x,y]
    const turn=Math.atan2(u-x,v-y)-Math.atan2(a-x,b-y)
    angle=Math.atan2(Math.sin(turn),Math.cos(turn))*90/Math.PI
  }
  const eyes=mode==='eyes'&&world.space?.position&&blocks?.every(b=>b.size.every(v=>v<=400))
  return {exit,angle,detail,captions,...(eyes?{pitch,camera:residentCamera(world.space,focus,angle,pitch)}:{})}
}
