import {primeOem,openOemShelf} from '../../../lib/graph/fabricator/oem/index.js'
import {cavityLitres,r3,seating} from './r3-fit.mjs'
import {writeFileSync} from 'node:fs'
const shelf=await openOemShelf('rice-cooker')
const tasks=[]
for(const topics of [['assembly','materials','service'],['sourcing','tooling','power'],['validation']]){
  const brief=await primeOem({product:shelf.family,topics})
  tasks.push(...brief.tasks)
}
const data={...shelf,product:{...shelf.product,id:'Mojulo R3'},tasks,dimensions:r3,
  cavityLitres:cavityLitres(),fit:seating(),notice:'Concept study only. All dimensions and allowances are proposed. Gross volume is not a cooking capacity. No supplier, thermal, electrical or food-contact validation.'}
writeFileSync(process.argv[2]||'R3.json',JSON.stringify(data,null,2))
