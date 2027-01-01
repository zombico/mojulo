// One local CLI request. The visit ledger charges before interpretation.
import {readFileSync,writeFileSync,mkdirSync} from 'node:fs'
import {join} from 'node:path'
import {index} from './select.mjs'
import {bind,screen,model} from './worlds.mjs'
import {compact} from './cca.mjs'
import jobs from './briefs.json' with {type:'json'}
import {budget} from '../07/recover.mjs'

const [root,dir,name]=process.argv.slice(2)
mkdirSync(dir,{recursive:true})
let i=1
for(;i<=6;i++){
  try{writeFileSync(join(dir,i+'.json'),JSON.stringify({name,attempt:true}),{flag:'wx'});break}
  catch(e){if(e.code!=='EEXIST')throw e}
}
if(i>6)throw Error('Visit exhausted')
const job=jobs.find(j=>j.id===name)
if(!job)throw Error('Unknown question')
const cards=index(root),binding=bind(job,cards),where=screen(binding)
const stats=where?.possible===false?null:compact(model(binding,where)).stats
const result={call:i,gas:budget,cards:cards.size,...binding,where,stats}
writeFileSync(join(dir,i+'.json'),JSON.stringify(result,null,2)+'\n')
console.log(name,where,stats)
