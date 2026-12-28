import{pond as P}from'./world.mjs'
export function pond(o){let b=-1,r
for(let i=-1;i<o.sites.length;i++){let l=o.pads.concat(o.sites[i]||[]).map(p=>({...p,at:1/0})),w=o.stones.concat(l),n=0
l.map(_=>l.map(p=>!w.map(q=>{let d=Math.hypot(p.x-q.x,p.y-q.y)
if(d<=o.reach)p.at=Math.min(p.at,q.at+d/o.speed)})))
let lit=l.map(({at:t},j)=>(n+=j<o.pads.length&t<=o.deadline,t<=o.t?t:null))
if(n>b)b=n,r={...P({...o,stones:w}),lit,choice:i}}return r}