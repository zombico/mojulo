// Three ordered construction offers. Each costs 0, 1 or 2 pages and its measured triangles.
// The ordinary page solver gives an inexpensive lower bound on loss. When that
// plan is over the triangle cap, keep an exact frontier for this small neighbourhood.
import {surfaceBudget} from './surface-budget.mjs'

export function constructionBudget(parts,{pages,triangles,history=new Map(),penalty=0}){
 if(!Number.isSafeInteger(triangles)||triangles<0||!Array.isArray(parts))throw RangeError('Invalid neighbourhood')
 const seen=new Set(),previous=[]
 for(const {id,cost,min=0} of parts){
  if(!Number.isInteger(min)||min<0||min>2)throw RangeError("Invalid minimum tier")
  if(typeof id!=='string'||!id||seen.has(id))throw TypeError('Expected unique part IDs')
  if(cost?.length!==3||!Array.from(cost).every(n=>Number.isSafeInteger(n)&&n>=0))throw RangeError('Invalid triangle costs')
  seen.add(id)
  previous.push(history.get(id)??-1)
 }
 const simple=surfaceBudget(parts.map(p=>p.loss),pages,{previous,penalty})
 const total=m=>m.reduce((s,j,i)=>s+parts[i].cost[j],0)
 const result=(modes,loss,method)=>({modes,loss,method,spent:modes.reduce((a,b)=>a+b,0),triangles:total(modes),history:new Map(parts.map(({id},i)=>[id,modes[i]]))})
 if(total(simple.modes)<=triangles&&simple.modes.every((j,i)=>j>=(parts[i].min??0)))return result(simple.modes,simple.loss,'pages')
 let states=[{spent:0,tris:0,loss:0,m:[]}]
 for(let i=0;i<parts.length;i++){
  const next=new Map()
  for(const p of states)for(let j=parts[i].min??0;j<3;j++){
   const spent=p.spent+j,tris=p.tris+parts[i].cost[j]
   if(spent>pages||tris>triangles)continue
   const loss=Math.fround(Math.fround(p.loss+Math.fround(parts[i].loss[j]))+Math.fround(previous[i]>=0&&previous[i]!==j?penalty:0))
   if(!next.has(spent))next.set(spent,[])
   next.get(spent).push({spent,tris,loss,m:p.m.concat(j)})
  }
  states=[]
  for(const row of next.values()){
   let best=Infinity
   for(const p of row.sort((a,b)=>a.tris-b.tris||a.loss-b.loss)){
    if(p.loss<best){states.push(p);best=p.loss}
   }
  }
  if(states.length===0)throw RangeError('No feasible construction at these caps')
  if(states.length>32768)throw RangeError('Split into smaller neighbourhoods')
 }
 const pick=states.sort((a,b)=>a.loss-b.loss||a.spent-b.spent||a.tris-b.tris)[0]
 return result(pick.m,pick.loss,'pages + triangles')
}
