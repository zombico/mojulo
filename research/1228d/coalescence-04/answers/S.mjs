import {garden} from './world.mjs'

export function plan(o) {
  const n = o.sites.length, pond = garden(n)
  const times = [...o.launches].sort((a,b) => a-b)
  let best, fallback
  for (let site = -1; site < n; site++) {
    const {expose} = pond(o, site)
    const count = expose(o.deadline).count
    if (site === -1) fallback = {site, launch:null, count, expose}
    if (best && count < best.count) continue
    for (const launch of times) {
      if (best && count === best.count && launch >= best.launch) break
      if (o.route.every(({x,y,dt}) =>
        Math.abs(expose(launch+dt).rise(x,y)) <= o.tolerance + 1e-9
      )) {
        best = {site, launch, count, expose}
        break
      }
    }
  }
  return best ?? fallback
}
