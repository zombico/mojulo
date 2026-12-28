import {groups,build,apply,leads} from './engine.mjs'
import {readFileSync,writeFileSync,existsSync} from 'node:fs'
import assert from 'node:assert/strict'
const [,,key,cmd]=process.argv
const [source,k]=({Ash:['Copper','P'],Finch:['Juniper','S']})[key]
const file='next/'+key+'.json'
const w=build(groups[k])
for(const item of JSON.parse(readFileSync('live/'+source+'.json')))assert.deepEqual(apply(w,item.cmd),item.result)
assert.deepEqual(leads(w),[4,4,6,4,4,6,4,4,6])
const old=existsSync(file)?JSON.parse(readFileSync(file)):[]
if(!cmd||old.length>=3||old.at(-1)?.cmd==='ship')throw Error('No command available')
for(const item of old)assert.deepEqual(apply(w,item.cmd),item.result)
const result=apply(w,cmd)
old.push({cmd,result})
writeFileSync(file,JSON.stringify(old,null,2)+'\n')
console.log({result,remaining:3-old.length})
