// A proposed mission, separate from the 3.3 city. Positive map y points north.
// Each B2–B3 transit includes the same short, entry-facing inspection lane.
// The lane is additional time. The road graph carries no travel time of its own.
import {resourceMargin} from '../../../world/level/motion.mjs'

export function network(city){
 const start=city.spawn,finish='B4',adj={},pos={}
 for(const r of city.regions){adj[r.id]=[];pos[r.id]=r.mid}
 const dist=(p,q)=>Math.hypot(p[0]-q[0],p[1]-q[1])
 for(const {a,b,portal} of city.edges){
  const metres=dist(pos[a],portal)+dist(portal,pos[b])
  const checkpoint=[a,b].sort().join()==='B2,B3'
  for(const [u,v] of [[a,b],[b,a]])adj[u].push({to:v,metres,checkpoint})
 }
 const paths=[]
 function visit(ids,m,gate){
  const at=ids.at(-1)
  if(at===finish){paths.push({ids,m,gate});return}
  for(const e of adj[at])if(!ids.includes(e.to))visit([...ids,e.to],m+e.metres,gate||e.checkpoint)
 }
 visit([start],0,false)
 return paths
}
export function time(p,lane){
 return p.gate&&lane.seconds===null?Infinity:p.m/4+(p.gate?lane.seconds:0)
}
export const named=['B1 B2 B3 B4','B1 C1 C2 C3 C4 B4','B1 A1 A2 A3 A4 B4']
export function atlas(study){
 const paths=network(study.city)
 const routes=named.map(s=>paths.find(p=>p.ids.join(' ')===s))
 const options=study.lanes.map(lane=>{
  const arrival=routes.map(p=>time(p,lane))
  // Store the first whole second with enough time, including equality.
  const opens=arrival.map(v=>isFinite(v)?Math.ceil(v):null)
  return {...lane,arrival,opens}
 })
 return {city:study.city,blocks:study.blocks,routes,options,total:paths.length}
}
export function check(study){
 const paths=network(study.city)
 const {options}=atlas(study)
 const counts=[]
 for(const opt of options){
  for(let deadline=240;deadline<=510;deadline++){
   const ok=paths.filter(p=>isFinite(time(p,opt))&&resourceMargin(deadline,time(p,opt)).ready)
   let max=0
   function pack(i,used,n){
    max=Math.max(max,n)
    if(max===3)return // the origin has only three exits
    for(let j=i;j<ok.length;j++){
     const via=ok[j].ids.slice(1,-1)
     if(!via.some(x=>used.includes(x)))pack(j+1,used.concat(via),n+1)
    }
   }
   pack(0,[],0)
   if(max!==opt.opens.filter(v=>v!==null&&v<=deadline).length)throw Error('Unrepresented option at '+deadline)
   counts.push(max)
  }
 }
 return counts
}
