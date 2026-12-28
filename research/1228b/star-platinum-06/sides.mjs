// Post hoc diagnostic. A hit on the first side always costs a second reading,
// independent of which candidate is visited first. Compute both fixed orders.
import {requests} from './instruments.mjs'
import {gas} from './navigate.mjs'
import {orders,csv,worlds} from './replay.mjs'
export function sides(){
  const {compact}=orders()
  return worlds.flatMap(d=>requests[d.kind].map((want,q)=>{
    const fits=match=>compact.filter(xs=>xs.length+xs.filter(match).length<=gas).length
    const count=side=>fits(i=>d.evidence[i][side]===want[side])
    const left=count(0),right=count(1)
    return {world:d.name,want:want.join('/'),slates:compact.length,left,right,
      hindsight:Math.max(left,right),affordable:fits(i=>d.matches[q].includes(i))}
  }))
}
if(import.meta.main)process.stdout.write(csv(sides()))
