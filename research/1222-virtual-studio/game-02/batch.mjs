import fs from 'node:fs'
import {cards} from './lab.mjs'
import {mergeDeep} from './cards.js'
import {replay} from './rules.mjs'
import {step} from './kernel.js'
const read=n=>JSON.parse(fs.readFileSync(n+'.json')),worlds=Array.from('ABCDE',read),fifth=read('fifth'),rails=[...cards,mergeDeep(cards[1],fifth.patch)]
// Each batch run owns its initial state and discards it after each step.
const source=fs.readFileSync('kernel.js','utf8').replace('const S = copy(S0);','const S = S0;').replace("'./cards.js'","'"+new URL('./cards.js',import.meta.url).href+"'")
const fast=(await import('data:text/javascript;base64,'+Buffer.from(source).toString('base64'))).step
let checks=0,count=0
function run(c,w,l,m,t,phase=0,check=false){
 const a=replay(c,w,l,m,t,phase,fast)
 if(check){const b=replay(c,w,l,m,t,phase,step);if(JSON.stringify(a)!==JSON.stringify(b))throw Error('trace mismatch');checks++}
 count++
 return 'FWBT'['Ferry Water Beam Bell'.split(' ').indexOf(a.at(-1)[5])]+(a.length-1)
}
const matrix=worlds.map((w,i)=>rails.map((c,j)=>w.routes.map((_,l)=>{
 let modes=[0,1,2,3,4,5].map(m=>Array.from({length:m?120:1},(_,n)=>run(c,w,l,m,n*2,0,!m||n===32)))
 let wins=modes.map(a=>a.map((v,k)=>v[0]==='F'?k*2:-1).filter(k=>k>=0))
 let pick=[0,1,3,2,4,5].find(m=>wins[m].length)
 let mid=pick==null?null:wins[pick][wins[pick].length>>1]
 let pulse=pick==null?[]:[0,10,20,30,40,50].map(p=>run(c,w,l,pick,mid,p))
 console.log(i,j,l,wins.map(a=>a.length).join('/'),pick,mid,pulse.map(v=>v[0]).join(''))
 return {modes,pick,mid,pulse}
})))
fs.writeFileSync('matrix.json',JSON.stringify({worlds,fifth,matrix,checks,count}))
