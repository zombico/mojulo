import {readFileSync,writeFileSync} from 'node:fs'
import {constructionBudget} from '../../world/render/construction-budget.mjs'
const {costs,cases}=JSON.parse(readFileSync('probes.json'))
const ids=Object.keys(costs)
const plans={}
const cap={pages:ids.length,triangles:ids.reduce((t,id)=>t+costs[id][1],0)}
for(const [key,{label,losses}] of Object.entries(cases)){
 const parts=ids.map((id,i)=>({id,cost:costs[id],loss:losses[i]}))
 const {modes,triangles,spent,method}=constructionBudget(parts,cap)
 plans[key]={label,order:modes.join(''),triangles,spent,method}
 console.log(key,label,modes.join(''),triangles,method)
}
writeFileSync('plan.json',JSON.stringify({ids,cap,plans},null,2))
