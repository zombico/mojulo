// Millimetres, radians, seconds. No simulator, renderer, garment or storage dependencies.
export function screen(observation,limits){
 const failures=[]
 if(!limits||!Object.keys(limits).length)throw Error('No acceptance conditions')
 for(const [key,range] of Object.entries(limits)){
  if(!Array.isArray(range)||range.length!==2||!range.every(Number.isFinite)||range[0]>range[1])throw Error('Bad interval: '+key)
  const v=observation?.[key]
  if(!Number.isFinite(v)||v<range[0]||v>range[1])failures.push(key)
 }
 return {ok:!failures.length,failures}
}
// Exact, versioned, scalar world-state records only.
export function recall(records,query){
 const keys=Object.keys(query.state??{}).sort()
 if(!query.machine||!query.objective||!keys.length||!keys.every(k=>Number.isFinite(query.state[k])||typeof query.state[k]==='string'))return {action:'HOLD'}
 const r=records.filter(r=>r.machine===query.machine&&r.objective===query.objective&&r.accepted===true&&r.verified===true&&r.digest&&Number.isFinite(r.duration)&&r.duration>0&&Object.keys(r.state).length===keys.length&&keys.every(k=>r.state[k]===query.state[k])).sort((a,b)=>a.duration-b.duration||a.digest.localeCompare(b.digest))[0]
 return r?{action:'SIMULATE',procedure:r.procedure,digest:r.digest}:{action:'HOLD'}
}
// A planner can use this to defer an operation until all its required resources are available.
export function reserve(calendar,request){
 const {resources,earliest,duration}=request
 if(!resources?.length||!Number.isFinite(earliest)||!Number.isFinite(duration)||duration<=0)throw Error('Invalid reservation')
 const start=Math.max(earliest,...resources.map(k=>calendar[k]??0)),end=start+duration
 return {start,end,wait:start-earliest,calendar:{...calendar,...Object.fromEntries(resources.map(k=>[k,end]))}}
}
export function polarWrist(x,y,heading,offset){
 if(![x,y,heading,offset].every(Number.isFinite)||offset<0)throw Error('Invalid wrist target')
 const ax=x-offset*Math.cos(heading),ay=y-offset*Math.sin(heading)
 const angle=Math.atan2(ay,ax)
 return {angle,r:Math.hypot(ax,ay),yaw:heading-angle}
}
export function handoff(world,limits){
 const gate=screen(world.measurements,limits)
 if(!gate.ok||world.sourceClear!==true||world.destinationReady!==true)return {action:'HOLD',...gate,ok:false}
 return {action:'TRANSFER',...gate}
}
