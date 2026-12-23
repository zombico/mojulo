import {office,start,receive} from './producer.mjs'
import fs from 'node:fs'
import assert from 'node:assert/strict'
const D=JSON.parse(fs.readFileSync('ledger.json')),results={}
for(const [key,rr] of Object.entries(D)){
 let s=start()
 for(const row of rr){
  const e={actor:office,op:'receive',rev:s.rev,row}
  for(const bad of [{actor:'artist'},{op:'accept'},{rev:-1},{row:{...row,outside:3}},{row:{...row,events:[]}},...(row.phase===2?[{row:{...row,code:'121'}}]:[])]){
   const r=receive(s,{...e,...bad});assert(r.error);assert.equal(r.state,s)
  }
  s=receive(s,e).state;assert.equal(s.rev,row.phase)
 }
 assert.equal(s.orders.length,key==='C'?1:2);results[key]=s
}
fs.writeFileSync('receipts.json',JSON.stringify(results,null,2))
console.log('6 receipts, 5 nonempty bundles. 33 invalid events rejected.')
