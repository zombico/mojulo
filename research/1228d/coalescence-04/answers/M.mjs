import {relay,wave} from './world.mjs'
export function plan(o){
  let best
  const times=[...o.launches].sort((a,b)=>a-b)
  for(let site=-1;site<o.sites.length;site++){
    let pads=o.pads.concat(o.sites[site]??[])
    let a=relay({...o,pads,t:Infinity}).lit
    let count=o.pads.filter((_,i)=>a[i]!=null&&a[i]<=o.deadline).length
    let pulses=pads.map((p,i)=>({...p,at:a[i]})).filter(p=>p.at!=null).sort((a,b)=>a.at-b.at)
    let pond={...o,pads,stones:o.stones.map(p=>({...p})).concat(pulses)}
    let expose=t=>({...wave({...pond,t}),lit:a.map(v=>v<=t?v:null)})
    best??={site,count,expose,launch:null}
    for(let launch of times){
      if(best.launch!=null&&(count<best.count||count==best.count&&launch>=best.launch))break
      if(o.route.every(({x,y,dt})=>Math.abs(expose(launch+dt).rise(x,y))<=o.tolerance+1e-9)){
        best={site,count,expose,launch}
        break
      }
    }
  }
  return best
}
