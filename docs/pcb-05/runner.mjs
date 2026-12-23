import {install} from './host.mjs'
import {readFileSync} from 'node:fs'
const cases=JSON.parse(readFileSync(0,'utf8'))
const variant=process.argv[2]
const inspect=variant==='off'?null:(await import('./acquired/instrument.mjs')).inspect
const run=install(variant==='off'?null:inspect)
const output=cases.map(facts=>{
 const {trace,answers}=(variant==='cold'?install(inspect):run)(facts)
 return {answers,checks:trace.filter(r=>r.key.endsWith('.extra'))}
})
console.log(JSON.stringify(output))
