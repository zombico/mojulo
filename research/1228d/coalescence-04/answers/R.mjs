import{wave,relay}from'./world.mjs'
export function plan(o){
 let r,site=-1,p=o.pads
 for(let s of [[],...o.sites]){
  let pads=p.concat(s),a=relay({...o,pads,t:Infinity}).lit,
  stones=o.stones.concat(pads.map((v,i)=>({...v,at:a[i]})).filter(v=>v.at!=null).sort((x,y)=>x.at-y.at)),
  count=p.filter((_,i)=>a[i]!=null&&a[i]<=o.deadline).length,
  expose=t=>({...wave({...o,t,pads,stones}),lit:a.map(v=>v<=t?v:null)})
  r??={site,count,expose,launch:null}
  for(let launch of o.launches)
   if((r.launch==null||count>r.count||count==r.count&&launch<r.launch)&&o.route.every(({x,y,dt})=>Math.abs(expose(launch+dt).rise(x,y))<=o.tolerance+1e-9))
    r={site,count,expose,launch}
  site++
 }
 return r
}
