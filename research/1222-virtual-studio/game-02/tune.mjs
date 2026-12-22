import fs from 'node:fs'
import {cards} from './lab.mjs'
import {mergeDeep} from './cards.js'
import {replay} from './rules.mjs'
import {step} from './kernel.js'
const read=n=>JSON.parse(fs.readFileSync(n+'.json')),worlds=Array.from('ABCDE',read),fifth=read('fifth'),rails=[...cards,mergeDeep(cards[1],fifth.patch)]
// Each batch run owns its initial state and discards it after each step.
const source=fs.readFileSync('kernel.js','utf8').replace('const S = copy(S0);','const S = S0;').replace("'./cards.js'","'"+new URL('./cards.js',import.meta.url).href+"'")
const fast=(await import('data:text/javascript;base64,'+Buffer.from(source).toString('base64'))).step
import {custom,begin,state} from './rules.mjs'
const w=worlds[2],c=rails[2]
let best=null
for(let n=1;n<=60&&!best;n++)for(let i of [0,1])for(let field of ['phase','on'])for(let s of [-1,1]){
 let v=structuredClone(w),k=v.sentries[i]
 k[field]+=n*s
 if(k.on<=0||k.on>=k.period)continue
 const pass=t=>custom(c,v,0,[t],fast,true).at(-1)[5]==='Ferry'
 if(pass(106)&&!pass(96)&&!best)best={i,field,change:n*s,v}
}
console.log(best?.i,best?.field,best?.change)
if(best){
best.wins=[]
for(let t=0;t<240;t++)if(custom(c,best.v,0,[t],fast,true).at(-1)[5]==='Ferry')best.wins.push(t)
console.log(best.wins)
}
let delay=[]
for(let d=0;d<60;d++)for(let t=0;t<240;t+=2){
 let s=begin(c,w,0)
 for(let f=0;f<300;f++){
 s=fast(s,[0,f<d?0:127,f===d+t?4:0])
 let a=state(s,w)
 if(a[5]){if(a[5]==='Ferry')delay.push([d,t+d]);break}
 }
}
console.log(delay.length,delay.slice(0,5))
fs.writeFileSync('tune.json',JSON.stringify({best,delay}))
