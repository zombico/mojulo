import { travelBlock } from './constitution.mjs'
import { violetTerrain } from './turn.mjs'

// Resolve only the resident's local horizon. An exit signal conveys permission,
// never a claim that its destination's occupants can be seen.
export function earth(state) {
  const {at,who,context,local,tick,gas}=state
  const {kind,resident,nearby,skills,lessons,requirements}=context
  const exits=context.exits.map(to=>({to,blocked:travelBlock(state,to)}))
  const teachers=lessons.filter(t=>!skills.includes(t.skill))
  const actions=Object.entries(requirements).filter(([key])=>!key.endsWith(':enter'))
    .map(([key,missing])=>({op:key.split(':')[1],missing}))
  const recipe=context.collection && at==='Trail' && context.recipe?.kind==='greybox'
    ? {...context.recipe,pickups:context.collection.remaining,pickupScale:Math.min(1,(context.space?.body?.height??1.7)*.55)}
    : context.recipe
  const r=state.character?.record
  // The map needs the visible outfit, never the person's private event history.
  const outfit=r?.appearance.kit.clad?{outfit:r.appearance.kit.fabric.map(rgb=>
    rgb.reduce((color,n)=>color*256+Math.round(255*n),0))}:{}
  return {...outfit,...(context.crossing?{crossing:context.crossing}:{}),...(context.illustration?{illustration:context.illustration}:{}),...(context.space?{space:context.space}:{}),...(recipe?{recipe}:{}),...(context.embodiment?{embodiment:context.embodiment}:{}),...(context.time?{time:context.time}:{}),at,who,tick,gas,kind,resident,nearby,skills,teachers,exits,actions,local,
    terrain:kind==='violet'?violetTerrain():null}
}
