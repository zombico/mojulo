// Optional section solver for a rigid span under vertical loads (x in m, mass in kg).
// Compression only. Three or more seats act as equal linear springs.
// Narrow seats use their centres. At the edge, the last patch carries up to its rim.
export function bearing(loads,seats,g=9.81){
 const check=(v,ok)=>{if(!Number.isFinite(v)||!ok)throw RangeError('Invalid section')}
 check(g,g>0)
 if(!loads.length||new Set(seats.map(s=>s.id)).size!==seats.length)throw RangeError('Invalid section members')
 let W=0,M=0
 for(const {x,mass} of loads){check(mass,mass>0);check(x,true);W+=mass*g;M+=mass*g*x}
 const x=M/W
 const active=seats.map(s=>{
  check(s.x,true);check(s.half,s.half>=0);check(s.limit,s.limit>=0)
  return {...s,N:0,at:s.x}
 }).sort((a,b)=>a.x-b.x)
 for(let i=1;i<active.length;i++)if(active[i].x-active[i-1].x<=active[i].half+active[i-1].half)throw RangeError('Seats must be disjoint')
 if(!active.length)return {W,x,mode:'drop',contacts:[],over:[]}
 const lo=active[0].x-active[0].half, hi=active.at(-1).x+active.at(-1).half
 const margin=Math.min(x-lo,hi-x)
 if(margin< -1e-9)return {W,x,margin,mode:'tip',pivot:x<lo?lo:hi,sign:x<lo?-1:1,contacts:[],over:[]}
 let set=active.slice()
 for(;;){
  const a=set[0],b=set.at(-1)
  if(x<=a.x||x>=b.x||a===b){
   const foot=x<=a.x?a:b
   foot.at=x;foot.N=W;break
  }
  const mean=set.reduce((t,c)=>t+c.x,0)/set.length
  const I=set.reduce((t,c)=>t+(c.x-mean)**2,0)
  const values=set.map(c=>W*(1/set.length+(x-mean)*(c.x-mean)/I))
  const least=Math.min(...values)
  if(least>=-1e-8){set.forEach((c,i)=>c.N=Math.max(0,values[i]));break}
  set.splice(values.indexOf(least),1)
 }
 const over=active.filter(c=>c.N>c.limit+1e-7).map(c=>c.id)
 return {W,x,margin,mode:over.length?'overload':'hold',contacts:active,over}
}
