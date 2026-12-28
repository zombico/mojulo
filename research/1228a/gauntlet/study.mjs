// These are explicit designer choices for this commission, not a genre classifier.
import {fixture} from '../fixture.mjs'
import {crossing,controls,bodies,lane} from './crossing.mjs'
export const crossingBrief={
 ask:'I want to read the keeper’s movements and choose when to cross in darkness.',
 vary:'Pull the cord while the keeper is inspecting, or 18 ticks after a 30-degree turn away.',
 want:['exposed','safe'],
 keep:'Same body and route in both runs. The courier never steers the keeper. Both crossings must be traversable.',
 open:['Did a human notice the turn?','Who hired the courier?','Does the duty pass to a relief keeper?']
}
export function candidates(inspection=.6){
 return Object.keys(bodies).map(body=>({body,lane:{...lane},inspection,cord:true}))
}
export function streetTrial(village){
 const f=fixture(village),c=crossing(f.game,f.street,village)
 // The reference signal is measured from orientation after the flame comes on.
 // It does not query the controller mode or read the checking deadline.
 function watch(seed){
  c.start(seed)
  let light=true,anchor,ignition
  const marks=[]
  for(let i=1;i<=650;i++){
   c.advance(1)
   const s=c.inspect()
   if(!light&&s.lamps[0]&&anchor===undefined){anchor=s.position.yaw;ignition=s.tick}
   light=s.lamps[0]
   if(anchor===undefined)continue
   const angle=anchor-s.position.yaw
   const degrees=Math.atan2(Math.sin(angle),Math.cos(angle))*180/Math.PI
   for(const threshold of [1,15,30,45,60,90]){
    if(degrees>=threshold&&!marks.some(m=>m.degrees===threshold))marks.push({degrees:threshold,tick:s.tick})
   }
   if(marks.length===6)return {ignition,marks,cue:marks.find(m=>m.degrees===30).tick}
  }
  throw Error('No turn observed')
 }
 function run(seed,when,revise){
  c.start(seed)
  if(revise){c.advance(revise.at);c.revise(revise.delay)}
  c.advance(when-c.inspect().tick)
  c.cross();c.advance(4000)
  const {phase,depart,stop,steps,duration}=c.inspect()
  return {depart,stop,steps,duration,outcome:phase}
 }
 function measure(seed){
  const {ignition,cue}=watch(seed)
  const clear=f.street.walk({x:seed.lane.from,z:seed.lane.z},{x:seed.lane.to,z:seed.lane.z})
  const runs=[ignition+18,cue+18].map(t=>run(seed,t))
  return {ignition,cue,available:clear&&runs.every(r=>r.outcome!=='blocked'),invariant:clear,runs}
 }
 // Enumerate independently playable departures. The measured range is bounded.
 function sweep(seed,from,to){
  c.start(seed);c.advance(from)
  const intervals=[]
  for(let t=from;t<=to;t++){
   const v=c.save()
   c.cross();c.advance(4000)
   const outcome=c.inspect().phase
   if(intervals.at(-1)?.outcome===outcome)intervals.at(-1).last=t
   else intervals.push({first:t,last:t,outcome})
   c.load(v);c.advance(1)
  }
  return intervals
 }
 return {watch,run,measure,sweep,c,fixture:f}
}
