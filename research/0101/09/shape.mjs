import {apply,options} from './edits.mjs'
import {solve,timing,roles} from './wheel.mjs'
import {stamp} from './geo.mjs'

export const questions={
  shell:{cost:2,cell:1,phase:3,full:true},
  coarse:{cost:3,cell:3,phase:3},
  snapped:{cost:3,cell:1,phase:3},
  width:{cost:3,cell:1,phase:3,full:true},
  fit:{cost:4,cell:1,phase:3,full:true},
  reverse:{cost:4,cell:1,phase:0,full:true}
}

function touchesArchive(stage){
  return stage.links.filter(l=>l.from==='chamber-2'||l.to==='chamber-2')
}
export function inspect(api,base,patch){
  const stage=apply(base.stage,patch)
  if(stamp(touchesArchive(stage))!==stamp(touchesArchive(base.stage)))return {blocked:'protected'}
  const native=api.read(stage,3)
  const holds=new Set(api.checks(native).filter(l=>l.ok).map(l=>l.id))
  if(base.laws.some(l=>l.ok&&!holds.has(l.id)))return {blocked:'law'}
  return {stage,native}
}

// A necessary condition. Even with the keeper absent and time stopped,
// a path cannot use a cell watched at EVERY point of the patrol.
function possible(site,clock){
  const reachable=new Set([clock.home])
  const period=roles.patrol.length*clock.n
  for(const a of reachable){
    for(const {to} of site.index.adj.get(a)){
      if(reachable.has(to))continue
      for(let t=0;t<period;t++){
        if(clock.seen(t,to))continue
        if(to===clock.relic)return true
        reachable.add(to)
        break
      }
    }
  }
  return false
}

export function survey(api){
  const base=api.read(api.source,3)
  base.laws=api.checks(base)
  return base
}
export const rank=(a,b)=>a.cost-b.cost||a.area-b.area||(a.travel||0)-(b.travel||0)
export function search(api,q){
  const base=survey(api)
  const choices=[...options(base,q.cost)].sort(rank)
  const counts={considered:choices.length,protected:0,law:0,cut:0,played:0,reached:0,won:0}
  let best=null
  for(const patch of choices){
    const {stage,native,blocked}=inspect(api,base,patch)
    if(blocked){counts[blocked]++;continue}
    const site=q.cell===3?native:api.read(stage,q.cell,q.full)
    const clock=timing(site,q)
    if(!clock.covered)throw Error('Watch lost')
    if(!possible(site,clock)){counts.cut++;continue}
    counts.played++
    const r=solve(site,q,clock)
    if(r.reached!=null)counts.reached++
    if(!r.route)continue
    counts.won++
    if(!best||rank(patch,best.patch)<0||(rank(patch,best.patch)===0&&r.ticks<best.ticks)){
      best={patch,stage:stamp(stage),ticks:r.ticks,turns:r.turns,route:r.route}
    }
  }
  return {counts,best}
}
