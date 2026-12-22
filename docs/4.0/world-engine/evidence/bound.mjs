import {weave} from './fixtures/loom.mjs'
import {make,base} from './fixtures/engine.mjs'
import {test as rain} from './shelter.mjs'
import {test as view} from './open.mjs'
import {test as sound} from './sound.mjs'
import fs from 'node:fs'
const {codes,train,test}=JSON.parse(fs.readFileSync('plan.json'))
const baseScreen=make([weave('0'.repeat(12))],false).t.slice()
let parts=[baseScreen]
for(let i=0;i<12;i++)for(let c of '12'){
 let code='0'.repeat(i)+c+'0'.repeat(11-i)
 parts.push(make([weave(code)],false).t.slice(baseScreen.length))
}
const count=x=>x.toString(2).replaceAll('0','').length
function bound(w){
 const upper=[0n,0n,0n]
 for(const t of parts)rain(t,...w).forEach((mask,i)=>upper[i]|=mask)
 return upper.map(count)
}
const read=k=>JSON.parse(fs.readFileSync(k+'.json'))
fs.writeFileSync('bounds.json',JSON.stringify({replay:read('guardweather').map(bound),fresh:read('weather').slice(0,96).map(bound)}))
