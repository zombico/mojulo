import {make,patch} from './engine.mjs'
import {build} from './open/ideal.mjs'
import {test as rain} from './shelter/test.mjs'
import {test as view} from './open/test.mjs'
import {test as sound} from './sound/test.mjs'
import fs from 'node:fs'
export function weave(code){
 if(!/^[012]{12}$/.test(code))throw Error(code)
 return api=>{
 build(api)
 const a=-42*Math.PI/180,c=Math.cos(a),s=Math.sin(a),d=[-s,0,c],p=(r,t,y)=>[18.48+c*r-s*t,y,4.3+s*r+c*t]
 for(let t of [-.794,.794])api.box(p(2.83,t,.94),.042,1.21,.144,d,.72,.004)
 Array.from(code,Number).forEach((v,i)=>{
 if(v)api.box(p(2.83,0,.97+i*.095),1.55,v===1?.015:.089,v===1?.32:.07,d,[.93,.79,1][i%3],.003)
 })
 }}
const cache={}
export function measure(code,weather){
 if(!cache[code])cache[code]=make([weave(code)],false).t.slice()
 const t=cache[code],r=rain(t,...weather),v=view(t),b=sound(t,weather[2])
 return [r.blocked,1320-v.blocked,b.blockedRays]
}
if(process.argv[1].endsWith('loom.mjs')){
 let patches={},stats={}
 for(let [w,codes] of JSON.parse(fs.readFileSync(0,'utf8'))){
 stats[w]=Object.fromEntries(codes.map(k=>[k,measure(k,w)]))
 for(let k of codes)if(!patches[k])patches[k]=patch(make([weave(k)],false))
 }
 console.log(JSON.stringify({stats,patches}))
}
