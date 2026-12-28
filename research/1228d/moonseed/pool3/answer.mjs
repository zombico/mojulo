import{pond as w}from'./world.mjs'
export function pond(o){let{pads:p,stones:s,t}=o,b=-1,r,d,i=-1
for(let h of[0,...o.sites]){let a=(h?[...p,h]:p).map(x=>({...x,at:1/0})),q=[...s]
for(let{x,y,at}of q)for(let z of a)if((d=Math.hypot(x-z.x,y-z.y))<=o.reach&&(d=at+d/o.speed)<z.at)z.at=d,q.push(z)
if((d=p.filter((_,j)=>a[j].at<=o.deadline).length)>b)b=d,r={...w({...o,stones:s.concat(a)}),lit:a.map(z=>z.at<=t?z.at:null),choice:i}
i++}return r}