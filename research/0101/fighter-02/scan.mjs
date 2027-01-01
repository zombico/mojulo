import {lib} from './setup.mjs'
import fs from 'node:fs'
const root=process.argv[2]||'/tmp/road2'
const read=p=>JSON.parse(fs.readFileSync(p,'utf8'))
const {rosterEntry}=await lib('versus/versus-page')
const {compileFighter}=await lib('versus/versus-compile')
const {playExchange}=await lib('versus/exchange')
const doc=['a','b','c'].map(id=>read(new URL('../fighter-01/'+id+'/revised.json',import.meta.url)))
const original=read(new URL('../fighter-01/a/first.json',import.meta.url))
const fighters=read(root+'/roster.json').map((r,i)=>compileFighter(rosterEntry(r,i).recipe))
for(const [i,k,d] of [[1,0,doc[1]],[1,2,doc[1]],[0,1,doc[0]],[0,2,original],[2,0,doc[2]],[2,1,doc[2]]]){
 const ranges=[]
 for(let gap=620;gap<=1620;gap+=10){
   let outcome
   try{outcome=[d.test,d.control].map(t=>{const r=playExchange([fighters[i],fighters[k]],{...t,gap},null,{half:7500,timer:60,rounds:1})
     if(i!==1&&!r.events.some(e=>e[1]==='block'&&e[2]===0))return 'miss'
     return r.damage[0]-r.damage[1]}).join('/')}catch(e){if(!e.message.includes('overlap'))throw e;continue}
   if(outcome===ranges.at(-1)?.[2])ranges.at(-1)[1]=gap
   else ranges.push([gap,gap,outcome])
 }
 console.log(i,k,JSON.stringify(ranges))
}
