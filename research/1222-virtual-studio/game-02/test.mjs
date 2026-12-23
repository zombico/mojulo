import fs from 'node:fs'
import {cards} from './lab.mjs'
import {mergeDeep} from './cards.js'
import {replay} from './rules.mjs'
import {step} from './kernel.js'
const read=n=>JSON.parse(fs.readFileSync(n+'.json')),worlds=Array.from('ABCDE',read),fifth=read('fifth'),rails=[...cards,mergeDeep(cards[1],fifth.patch)]
// Each batch run owns its initial state and discards it after each step.
const source=fs.readFileSync('kernel.js','utf8').replace('const S = copy(S0);','const S = S0;').replace("'./cards.js'","'"+new URL('./cards.js',import.meta.url).href+"'")
const fast=(await import('data:text/javascript;base64,'+Buffer.from(source).toString('base64'))).step
import {custom} from './rules.mjs'
let R=[],calls=0
function scan(i,l,options,roll=false){
 const wins=[],w=worlds[i],c=rails[i]
 for(const p of options){
 const a=custom(c,w,l,p,fast,roll);calls++
 if(a.at(-1)[5]==='Ferry')wins.push(p)
 }
 let chosen=wins[wins.length>>1]||null
 if(chosen&&JSON.stringify(custom(c,w,l,chosen,step,roll))!==JSON.stringify(custom(c,w,l,chosen,fast,roll)))throw Error('mismatch')
 R.push({i,l,roll,chosen,wins,tries:options.length})
 console.log(i,l,options.length,wins.length,chosen,JSON.stringify(wins.slice(0,3)),wins.at(-1))
}
const range=(a,b)=>Array.from({length:b-a+1},(_,k)=>a+k)
const single=range(0,239).map(n=>[n])
for(let i of [0,1,2,3,4])for(let l of [0,1])scan(i,l,single,i===2)
scan(3,0,range(0,30).flatMap(t=>range(60,115).map(n=>[t,t+19,n])))
scan(3,1,range(0,55).flatMap(t=>range(t+29,113).map(n=>[t,n])))
scan(4,1,range(0,38).flatMap(t=>range(t+36,137).map(n=>[t,n])))
fs.writeFileSync('tests.json',JSON.stringify(R))
