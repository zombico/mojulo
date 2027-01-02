// Preview and adopt one changed studio source into an existing supported save.
// Work on a clone. The worker rechecks both clocks inside world.edit.
import {inherit,digest,canonical} from './inherit.mjs'

const need=(v,m)=>{if(!v)throw Error(m)}
const eq=(a,b)=>canonical(a)===canonical(b)
const allowed=new Set(['body','room','pendulum','collection'])
function invitation(s){
  if(s.kind==='body')return {lowM:s.clearanceM.Low,highM:s.clearanceM.High}
  if(s.kind==='pendulum')return {secondsPerTurn:s.secondsPerTurn}
  if(s.kind==='collection')return {required:s.required}
  return {}
}
const source=pin=>pin?.manifest?.inheritance
function followPickups(current,next,bag,tick){
  const prior=source(current),p=source(next)
  need(prior.pickups.length===p.pickups.length&&p.pickups.every((v,i)=>v.item===prior.pickups[i].item),'Keep the same pickup slots and item type')
  const changed=p.pickups.flatMap((x,i)=>eq(x,prior.pickups[i])?[]:[i+1])
  need(changed.length<=1,'Ambiguous pickup identity. Move one slot at a time.')
  need(Array.isArray(bag?.picked),'Missing collection history')
  // Freeze the earned slots, never the unearned positions. Old movements stay
  // in the original history and are never evaluated against the new layout.
  p.afterTick=tick
  if(bag.picked.length)p.carried=[...bag.picked]
  next.digest=digest(next.manifest)
  return {slotsMoved:changed,carried:bag.picked}
}
export async function planRefresh(snapshot,row){
  const {definition,state,tick,revision,ref}=snapshot
  need(row?.manifest&&definition,'Missing world or studio source')
  const d=structuredClone(definition),pins=d.recipes??{}
  const regions=Object.keys(pins).filter(k=>source(pins[k])?.schema==='orientation-05'&&pins[k].ref===row.ref)
  need(regions.length,'This save does not inherit that recipe')
  const first=source(pins[regions[0]])
  need(allowed.has(first.kind)&&regions.every(k=>{
    const p=pins[k],s=source(p)
    return s.ref===row.ref&&s.sourceDigest===first.sourceDigest&&s.kind===first.kind&&s.sourceKind===row.manifest.kind&&!p.object
  }),'Inconsistent, unsupported or occupied source binding')
  const nextHash=digest(row.manifest)
  const review={ref,tick,revision,recipeRef:row.ref,kind:first.kind,regions,previous:first.sourceDigest,digest:nextHash}
  if(nextHash===first.sourceDigest)return {review:{...review,status:'current'}}
  const {definition:fresh}=await inherit({ref,recipeRef:row.ref,change:invitation(first)},()=>row)
  need(eq(Object.keys(fresh.recipes).sort(),[...regions].sort()),'Keep inherited room and region identities')
  const newSource=source(fresh.recipes[regions[0]])
  if(first.kind==='body'){
    need(first.name===newSource.name&&d.resident===first.name,'Keep the resident identity')
    review.heightM=[first.height,newSource.height]
  }
  if(first.kind==='room'){
    const local=([a,b])=>regions.includes(a)&&regions.includes(b)
    const edge=([a,b])=>[a,b].sort().join(' → ')
    const old=d.links.filter(local).map(edge),now=fresh.links.map(edge)
    review.removed=old.filter(k=>!now.includes(k));review.added=now.filter(k=>!old.includes(k))
    // Keep all external connections. Preserve order for every surviving edge.
    d.links=d.links.filter(l=>!local(l)||now.includes(edge(l))).concat(fresh.links.filter(l=>!old.includes(edge(l))))
  }
  if(first.kind==='pendulum'){
    need(eq(d.time?.sun,{phases:['Outbound','Returning'],every:first.firstOpenTurn}),'The inherited clock was locally changed')
    d.time.sun=fresh.time.sun
    review.simulatedSeconds=[first.periodSeconds,newSource.periodSeconds]
    review.playbackSeconds=[first.playbackSeconds,newSource.playbackSeconds]
    review.halfPeriodTicks=[first.firstOpenTurn,newSource.firstOpenTurn]
  }
  if(first.kind==='collection')Object.assign(review,followPickups(pins.Trail,fresh.recipes.Trail,state.context.collection,tick))
  for(const k of regions)pins[k]=fresh.recipes[k]
  need(Buffer.byteLength(JSON.stringify(d))<=65536,'Result exceeds the Studio definition limit')
  return {definition:d,review:{...review,status:'changed'}}
}
export async function refreshStudio(input,lookup,invoke){
  const {ref,recipeRef,op}=input
  need(typeof recipeRef==='string'&&/^[a-zA-Z0-9_.:-]{1,128}$/.test(recipeRef),'Choose a saved studio recipeRef')
  const snapshot=await invoke(JSON.stringify({op:'inspect',ref}),true)
  if(snapshot.error)throw Error(snapshot.error)
  const row=await lookup(recipeRef)
  need(row?.ref===recipeRef,'Missing studio source')
  const {definition,review}=await planRefresh(snapshot,row)
  if(op==='previewRefresh'){
    const {manual}=await import('./manual.mjs')
    const pin=snapshot.definition.recipes[review.regions[0]]
    const request={ref,recipeRef,change:invitation(source(pin))}
    if(input.change!==undefined){
      if(review.status!=='current')throw Error('Source already changed. Review previewRefresh without change first.')
      const {impact}=await import('./impact.mjs')
      return impact(snapshot,row,request,input.change,planRefresh)
    }
    const evidence=await manual(row,request)
    return {...review,motionProof:snapshot.motionProof,...evidence}
  }
  need(input.tick===snapshot.tick&&input.revision===snapshot.revision,'Stale world. Preview again.')
  need(input.digest===review.digest,'Stale source. Preview again.')
  if(!definition)return {...review,committed:false}
  const result=await invoke(JSON.stringify({op:'edit',ref,definition,tick:input.tick,revision:input.revision}),true)
  if(result.error)throw Error(result.error)
  const before=snapshot.motionProof,after=result.motionProof
  const motionUnchanged=before?.digest&&after?.digest?before.digest===after.digest:null
  if(input.compact===true){
    const {state}=result
    return {committed:true,refresh:review,motionUnchanged,motionBefore:before,motionProof:after,
      propagation:result.propagation,revision:result.revision,stateDigest:digest(state),
      progress:{tick:state.tick,gas:state.gas,who:state.who,at:state.at,position:state.context.space?.position,
        collection:state.context.collection}}
  }
  return {committed:true,refresh:review,motionUnchanged,motionBefore:before,motionProof:after,
    propagation:result.propagation,...result}
}
