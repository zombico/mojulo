import fs from 'node:fs'
import {cards} from './lab.mjs'
import {mergeDeep} from './cards.js'
import {replay} from './rules.mjs'
import {step} from './kernel.js'
const read=n=>JSON.parse(fs.readFileSync(n+'.json')),worlds=Array.from('ABCDE',read),fifth=read('fifth'),rails=[...cards,mergeDeep(cards[1],fifth.patch)]
// Each batch run owns its initial state and discards it after each step.
const source=fs.readFileSync('kernel.js','utf8').replace('const S = copy(S0);','const S = S0;').replace("'./cards.js'","'"+new URL('./cards.js',import.meta.url).href+"'")
const fast=(await import('data:text/javascript;base64,'+Buffer.from(source).toString('base64'))).step
import {begin,state,pad} from './rules.mjs'
let count=0
function delay(c,w,l,m,t,engine){
 let s=begin(c,w,l)
 for(let f=0;f<300;f++){
 s=engine(s,f<wait?[0,0,0]:pad(f-wait,m,t))
 let a=state(s,w)
 if(a[5])return [a[5],f]
 }}
const wait=+process.argv[2]
const found=worlds.map((w,i)=>rails.map((c,j)=>[0,1].map(l=>{
 for(let m of [0,1,3,2,4,5])for(let t=0;t<(m?240:1);t+=2){
 count++
 let [v,f]=delay(c,w,l,m,t,fast)
 if(v==='Ferry'){
 if(delay(c,w,l,m,t,step).join()!==[v,f].join())throw Error('diff')
 return {m,t,f}
 }}
 return null
})))
fs.writeFileSync('wait'+wait+'.json',JSON.stringify({count,found}))
console.log(count,found.map(r=>r.map(a=>a.filter(Boolean).length)))
