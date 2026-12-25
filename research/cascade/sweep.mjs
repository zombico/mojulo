import {readFileSync,createWriteStream} from 'node:fs'
import {once} from 'node:events'
import {violetTurn} from './violet.mjs'
import {machine} from '../../docs/pcb-04/engine.mjs'
import {evaluateSite} from '../pcb-integration-01/site.mjs'
const cases={a:'bearings',b:'compass',c:'beacon',apassages:'passages',cnavigator:'navigator',dcourses:'courses',eroutes:'routes',fatlas:'atlas'}
const read=p=>JSON.parse(readFileSync(p))
const {site,revision,trace}=read('start/settlement.json').data
const observations=new Map()
function observe(tide){
  if(!observations.has(tide)){
    const {rules,facts}=evaluateSite({...site,tide})
    const {answers}=machine(rules,trace)(facts)
    observations.set(tide,{open:site.paths.map((_,i)=>answers['open:'+i]),dry:Object.fromEntries(site.points.map(p=>[p.id,answers['dry:'+p.id]]))})
  }
  return observations.get(tide)
}
for(const key of process.argv.slice(2)){
 const name=cases[key]
 const {run}=await import('./guides/'+name+'.mjs')
 const output=createWriteStream('batch-'+key+'.jsonl')
 const seen=new Set()
 for(const edition of ['short','long']){
   const list=read(edition==='short'?'new.json':'old.json')
   for(const {tide,walk} of list){
     const input={edition,tide,walk}
     const rules=violetTurn(site,input,observe)
     // Only storm differs. Reuse exact low/high results across the two sweeps.
     const id=JSON.stringify([rules.limit,tide,walk])
     if(seen.has(id))continue
     seen.add(id)
     const result=run({rules,site,input,revision,observe})
     if(!result.title || !result.text || result.text.length>300) throw Error(name+' invalid output '+id)
     if(!output.write(JSON.stringify(result)+'\n'))await once(output,'drain')
   }
 }
 output.end()
 console.log(name,seen.size)
}
