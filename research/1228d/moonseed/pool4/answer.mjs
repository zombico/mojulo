import{pond as w}from'./world.mjs'
export function pond(o,b=-1,r){[[],...o.sites].map((s,i,p,S,n=0)=>{
p=o.pads.concat(s).map(a=>({...a,at:1/0}))
S=o.stones.concat(p)
p.map(_=>p.map(a=>S.map(({x,y,at},d)=>(d=Math.hypot(x-a.x,y-a.y))<=o.reach&&(a.at=Math.min(a.at,at+d/o.speed)))))
o.pads.map((_,j)=>n+=p[j].at<=o.deadline)
if(n>b)b=n,r={...w({...o,stones:S}),choice:i-1,lit:p.map(a=>a.at<=o.t?a.at:null)}})
return r}