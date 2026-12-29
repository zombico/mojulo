import{relay,wave}from'./world.mjs'
export function plan(o){
 let best,p=o.pads
 for(let site=-1;site<o.sites.length;site++){
  let pads=p.concat(site<0?[]:o.sites[site]),a={...o,pads,t:Infinity},
  l=relay(a).lit,
  stones=o.stones.concat(l.flatMap((at,i)=>at==null?[]:[{...pads[i],at}]).sort((a,b)=>a.at-b.at)),
  expose=t=>({...wave({...a,t,stones}),lit:l.map(v=>v<=t?v:null)}),
  count=l.slice(0,p.length).filter(v=>v!=null&&v<=o.deadline).length
  best??={site,launch:null,count,expose}
  for(let launch of o.launches)
   if((best.launch==null||count>best.count||count==best.count&&launch<best.launch)&&
    o.route.every(({x,y,dt})=>Math.abs(expose(launch+dt).rise(x,y))<=o.tolerance+1e-9))
    best={site,launch,count,expose}
 }
 return best
}
