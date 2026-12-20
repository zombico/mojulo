// Two prevalidated layouts, one physical brief. Explicit weather, no saved probes.
import assert from 'node:assert/strict'
import {mountRetention, prepareRetention} from '../../control/lib/graph/rupa/retention.js'
import {alternatives, bays} from '../world-alpha1/design.mjs'
import {buildSky} from '../world-alpha2/sky.mjs'
import {observe} from '../world-alpha2/live.mjs'

const sky = await buildSky()
const live = observe(sky)
const goals = [1.2,1.8,2.4]
const rows = [goals, goals.map(x=>x+.45)].map(g=>live.rain.solve(g).first)
const proposal = (owner,row) => {
  const {placement,shape,rust}=alternatives(owner,row)
  return owner.compose([{view:placement},{view:shape},{view:rust}])
}
for (const [i,row] of rows.entries()) {
  const trial=live.rain.market(goals,'check-'+i)
  const result=trial.publish(proposal(trial,row))
  assert(result.ok,JSON.stringify(result.evidence))
}
const masks=rows.map(row=>live.project(row).next)
const market=sky.model.patches.find(p=>p.stateKey===live.marketKey)
const cell=Math.sqrt(market.areaM2/masks[0].length)
const retention=prepareRetention({strips:[{matter:'sandstone',capacity:.003}],uptake:.0005,evaporation:.00005},1)
const rain=t=> (t>=5 && t<14) || (t>=21 && t<27) || (t>=35 && t<46)
const initial={held:new Float64Array(masks[0].length), volume:0}
function layout(resources) {
  const id=rows.findIndex(row=>bays.every((bay,i)=>{
    const {placement:p,shape:s}=resources[bay], x=row[i]
    return p?.reach===x.reach && p.width===x.width && s.slope===x.slope && s.trim===x.trim
  }))
  assert(id>=0)
  return id
}
function step(state,tick,resources,weather=rain) {
  const mask=masks[layout(resources)]
  const depth=new Float64Array(mask.length)
  if (weather(tick)) for(let i=0;i<depth.length;i++) depth[i]=mask[i]*.001
  const bed=mountRetention({nx:depth.length,ny:1,cell,retention},depth)
  bed.held.set(state.held)
  bed.step(20)
  return {held:bed.held,volume:bed.report().retained[0].volume}
}

export {live, goals, rows, proposal, masks, initial, layout, step, rain}
