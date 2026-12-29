import {assess,menu} from './section.mjs'
import {appendFileSync,existsSync,readFileSync} from 'node:fs'
const [, ,name,...commands]=process.argv
if(!name||!/^\w+$/.test(name))throw Error('Supply a trial ID')
const file=name+'.jsonl'
const trials=existsSync(file)?readFileSync(file,'utf8').trim().split('\n').length:0
if(trials>=8)throw Error('Eight observations used')
const {cost,cart,history,crushed,live,gone,mode,end}=assess(commands)
const result={attempt:trials+1,commands,cost,cart,crushed,mode,gone,pivot:end.pivot,
  loads:history.map(s=>Object.fromEntries(s.contacts.map(c=>[c.id,[+(c.N/1000).toFixed(3),c.limit/1000]])))}
appendFileSync(file,JSON.stringify(result)+'\n')
console.log(JSON.stringify(result))
