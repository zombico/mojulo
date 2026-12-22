import {scene,fast,read} from './setup.mjs'
import {play} from './core.mjs'
import {step} from './kernel.js'
import fs from 'node:fs'
import assert from 'node:assert/strict'
const director=read('watch'),sweep=read('sweep'),stress=read('stress')
let shortlist=sweep.filter(e=>e.wide)
assert.equal(shortlist.length,1)
const news=[]
for(let variant of ['base','watch','short']){
 let {c,w}=scene(2,variant==='base')
 if(variant==='watch')w.sentries[1].y=director.edges
 if(variant==='short')w.sentries[1].y=[shortlist[0].a,shortlist[0].b]
 let departure=[]
 for(let d=48;d<=52;d++){
 let set=[]
 for(let roll=d;roll<300;roll++){
 const a=play(c,w,0,{delay:d,roll},fast)
 if(a.ok)set.push(roll)
 if(d===50&&variant==='watch')assert.deepEqual(a,play(c,w,0,{delay:d,roll},step))
 }
 departure.push(set)
 }
 let open=[]
 for(let delay=0;delay<300;delay++){
 const a=play(c,w,0,{delay},fast)
 if(a.ok)open.push(delay)
 if(variant==='watch')assert.deepEqual(a,play(c,w,0,{delay},step))
 }
 assert(play(c,w,1,{},step).ok)
 news.push({variant,open,roll:departure[2],departure,w})
 console.log(variant,open,departure.map(a=>[a.length,a[0],a.at(-1)]))
}
fs.writeFileSync('follow.json',JSON.stringify({director,news,stress}))
