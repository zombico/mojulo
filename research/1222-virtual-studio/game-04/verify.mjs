import fs from 'node:fs'
import {begin,state} from './rules.mjs'
import {cards} from './lab.mjs'
import {step} from './kernel.js'
import {simulate} from './engine.mjs'
import assert from 'node:assert/strict'
const rows=JSON.parse(fs.readFileSync('results.json'))
let checks=0
function verify(w,l,d,r,disable=false){
 let c=structuredClone(cards[2])
 if(disable)c.dodge.iframes=null
 let s=begin(c,w,l)
 const ref=simulate(w,l,d,r,true)
 for(let f=0;f<300;f++){
 s=step(s,[0,f<d?0:127,f===r?4:0])
 const a=state(s,w)
 if(!disable&&f>=d){
 const b=ref.frames[f-d]
 assert.equal(b.y,+a[1].toFixed(4));assert.equal(a[4],b.inv);assert.equal(a[3],b.cover)
 }
 if(a[5]){
 if(!disable){assert.equal(a[5],ref.end);assert.equal(f,ref.f)}
 checks++;return a[5]
 }
 }
}
for(let [k,z] of rows.entries()){
 let w=z.w
 for(let [l,d,r] of [[1,0,null],[0,79,null],[0,50,195],[0,50,220],[0,59,59],[0,13+k,145+k],[0,64,225]])verify(w,l,d,r)
 console.log(k,checks)
}
for(let k of [19,20]){
 let a=rows[k],count=0
 for(let [d,row] of a.grid.entries())for(let [r,hit] of row)if(hit){
 assert.equal(verify(a.w,0,d,r),'Ferry')
 assert.equal(verify(a.w,0,d,r,true),'Beam')
 count++
 }
 console.log(a.name,count,checks)
}
