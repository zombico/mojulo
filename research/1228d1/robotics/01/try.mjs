import {readFileSync,writeFileSync,existsSync} from 'node:fs'
import {createHash} from 'node:crypto'
import {evaluate} from './bench.mjs'
const base=new URL('./',import.meta.url)
const file=new URL('meter.json',base)
const log=existsSync(file)?JSON.parse(readFileSync(file)):[]
if(log.length>=16)throw Error('All 16 tests used')
const path=new URL('design.js',base)
const src=existsSync(path)?readFileSync(path,'utf8'):''
const job=process.argv[2]
const changed=existsSync(new URL('changed',base))
const r=evaluate(src,job,changed)
const event={call:log.length+1,job,changed,hash:createHash('sha256').update(src).digest('hex'),pass:r.pass,ticks:r.ticks,why:r.why}
log.push(event)
writeFileSync(file,JSON.stringify(log,null,2)+'\n')
console.log(JSON.stringify({...event,points:r.points,state:r.state,last:r.steps.slice(-3)}))
