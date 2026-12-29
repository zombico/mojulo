import {relay,wave} from './world.mjs'
export function plan(o){
  let best,base
  for(let site=-1;site<o.sites.length;site++){
    let pads=site<0?o.pads:o.pads.concat(o.sites[site])
    let times=relay({...o,pads,t:Infinity}).lit
    let count=times.slice(0,o.pads.length).filter(a=>a!=null&&a<=o.deadline).length
    let stones=o.stones.concat(pads.map((p,i)=>({...p,at:times[i]}))
      .filter(p=>p.at!=null).sort((a,b)=>a.at-b.at))
    let expose=t=>({...wave({...o,pads,stones,t}),lit:times.map(a=>a<=t?a:null)})
    if(site<0)base={site,launch:null,count,expose}
    for(let launch of o.launches){
      if(best&&(count<best.count||count==best.count&&launch>=best.launch))continue
      if(o.route.every(({x,y,dt})=>Math.abs(expose(launch+dt).rise(x,y))<=o.tolerance+1e-9))
        best={site,launch,count,expose}
    }
  }
  return best||base
}
