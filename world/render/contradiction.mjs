import {pixelWitness} from './pixel-witness.mjs'
import {selectChecks,difference} from './moving-witness.mjs'

// Only expand confirmed owner changes within projected motion bounds.
// A neighbour still has to fail its own test before the search continues.
export function traceContradictions(view,materials,{probes=16,limit=4096,phase=0}={}){
  if(!Number.isSafeInteger(limit)||limit<0||!Number.isSafeInteger(probes)||probes<0)
    throw RangeError('Invalid witness budget')
  const {w,h,owner,color,inside}=view
  const queue=selectChecks(view,Math.min(probes,limit),'motion',phase)
  const seeds=queue.length,scheduled=new Set(queue),motion=new Set(inside)
  const repairs=new Map(),witness=pixelWitness(view.frame,materials)
  function offer(k){
    if(queue.length<limit&&motion.has(k)&&!scheduled.has(k)){
      scheduled.add(k)
      queue.push(k)
    }
  }
  let expand=false
  const remaining=motion.values()
  for(const k of queue){
    const hit=witness.inspect(k)
    const mismatch=owner[k]!==((hit.face??-1)+1)
    if(mismatch||difference(color[k],hit.rgb)>4)repairs.set(k,hit.rgb)
    if(mismatch&&motion.has(k)){
      expand=true
      if(k%w)offer(k-1)
      if(k%w<w-1)offer(k+1)
      if(k>=w)offer(k-w)
      if(k<w*(h-1))offer(k+w)
    }
    // Probe disconnected islands after a confirmed motion conflict.
    if(expand&&queue.length<limit&&witness.stats().queries===queue.length){
      let next
      do{next=remaining.next()}while(!next.done&&scheduled.has(next.value))
      if(!next.done)offer(next.value)
    }
  }
  return {seeds,spent:witness.stats().queries,repairs}
}
