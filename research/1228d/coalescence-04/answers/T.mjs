import{relay,wave}from'./world.mjs'
export function plan(o){
 let {pads:p,sites,launches,route,tolerance,deadline}=o,r,site=-1
 for(let s of [[],...sites]){
  let pads=p.concat(s),a=relay({...o,pads,t:Infinity}).lit,
  stones=o.stones.concat(pads.flatMap((v,i)=>a[i]==null?[]:{...v,at:a[i]}).sort((a,b)=>a.at-b.at)),
  expose=t=>({...wave({...o,pads,t,stones}),lit:a.map(x=>x<=t?x:null)}),
  count=p.filter((_,i)=>a[i]!=null&&a[i]<=deadline).length
  r??={site,launch:null,count,expose}
  for(let launch of launches)
   if((r.launch==null||count>r.count||count==r.count&&launch<r.launch)&&
    route.every(({x,y,dt})=>Math.abs(expose(launch+dt).rise(x,y))<=tolerance+1e-9))
    r={site,launch,count,expose}
  site++
 }
 return r
}
