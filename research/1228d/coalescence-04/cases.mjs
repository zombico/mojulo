import {options} from '../moonseed/garden.mjs'
import {layouts,flood} from '../moonseed/eval/oracle.mjs'

// The judge uses all-pairs shortest paths and a direct sum. No candidate imports.
export function expected(o){
  const plans=[null,...o.sites].map((seed,k)=>{
    const ps=seed?[...o.pads,seed]:o.pads
    const at=flood(o,ps)
    const count=at.slice(0,o.pads.length).filter(a=>a<=o.deadline).length
    const events=[...o.stones,...ps.map((p,i)=>({...p,at:at[i]}))]
    function expose(t){
      const active=events.filter(e=>e.at<=t)
      const rings=active.filter(e=>t<=e.at+o.reach/o.speed).map(e=>({...e,r:(t-e.at)*o.speed}))
      const rise=(x,y)=>active.reduce((h,s)=>{
        const d=Math.hypot(s.x-x,s.y-y)
        const u=(t-(s.at+d/o.speed))/.9
        return d>o.reach||u<0||u>=1?h:h+(.1-.055*d/o.reach)*(1-u)**2*Math.cos(3*Math.PI*u)
      },0)
      return {lit:at.map(a=>a<=t?a:null),rings,rise}
    }
    return {site:k-1,count,expose}
  })
  const allowed=[]
  for(const p of plans)for(const launch of o.launches){
    if(o.route.every(q=>Math.abs(p.expose(launch+q.dt).rise(q.x,q.y))<=o.tolerance+1e-9))
      allowed.push({...p,launch})
  }
  allowed.sort((a,b)=>b.count-a.count||a.launch-b.launch||a.site-b.site)
  return allowed[0]??{...plans[0],launch:null}
}
export function cases(){
  let seed=310824
  const r=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296)
  const jobs=layouts().map((o,i)=>({...o,
    launches:[r()*4+1,r()*2,r()*2+2],
    route:Array.from({length:6},(_,j)=>{
      const p=o.pads[j]??o.stones[0]??{x:1,y:2}
      return {x:p.x+r()-.5,y:p.y+r()-.5,dt:j*.31}
    }),tolerance:[0,.009,.024,.065][i%4]}))
  for(let i=0;i<24;i++)jobs.push({...options,deadline:[4,2.5,2,3.5][i%4],
    reach:[3,3.25,2.9][i%3],tolerance:[.004,.015,.032,.055,.021][i%5],
    launches:[2.4,1.1,1.7].map(t=>t+r()*.35),
    route:Array.from({length:13},(_,j)=>({x:5+j*.57,y:4+(i%6)*.64+.45*Math.sin(j/3),dt:j*.17}))})
  const line=(...xs)=>xs.map(x=>({x,y:0}))
  const base={pads:line(1,3),stones:[{x:0,y:0,at:0}],sites:line(2),reach:1,speed:1,
    deadline:3,launches:[5,2],route:[{x:2,y:0,dt:0}],tolerance:.01}
  for(const edit of [{},{launches:[2]},{launches:[]},{launches:[0],route:[{x:0,y:0,dt:0}]},
    {sites:line(2,2),pads:line(1,1,3)},{sites:[],pads:[],stones:[]},
    {launches:[2],tolerance:.145},{launches:[2,0],route:[{x:0,y:0,dt:0}],tolerance:.1-5e-10}])
    jobs.push({...base,...edit})
  return jobs.map(o=>({o,want:expected(o),times:[o.deadline,0,1.125,6,.875,o.deadline],
    points:[...o.route.slice(0,2),...o.pads.slice(0,2),{x:r()*12,y:r()*8}]}))
}
