// All times are DOMHighResTimeStamp milliseconds. A tick samples its left edge.
// Late delivery may change the next unplayed tick, never a completed one.
export function createInputClock(){
 const hz=60,epsilon=1e-7
 let origin,tick,target,events,held,latest,late,lastEvent,lastFrame
 function reset(now){
  origin=now;tick=target=late=0;events=[];lastEvent=lastFrame=null
  held=Object.create(null);latest=Object.create(null)
 }
 function position(ms){return (ms-origin)*hz/1000}
 function record(ms,patch){
  if(!Number.isFinite(ms)||ms<origin)return
  const due=Math.ceil(position(ms)-epsilon)
  if(due<tick)late++
  lastEvent=ms
  let index=events.length
  while(index&&events[index-1].ms>ms)index--
  events.splice(index,0,{ms,due,patch})
 }
 function advance(now,step){
  lastFrame=now
  target=Math.max(target,Math.floor(position(now)+epsilon))
  // Retain both fractional time and unpaid whole steps across slow draws.
  const end=Math.min(target,tick+9)
  while(tick<end){
   while(events.length&&events[0].due<=tick){
    const {ms,patch}=events.shift()
    for(const key in patch)if(!(key in latest)||ms>=latest[key]){
     latest[key]=ms;held[key]=patch[key]
    }
   }
   tick++
   if(step(1/hz,held)===false)break
  }
 }
 function status(){return {origin,tick,lastFrame,lastEvent,late,pending:events.length,backlog:target-tick}}
 reset(0)
 return {reset,record,advance,status}
}
