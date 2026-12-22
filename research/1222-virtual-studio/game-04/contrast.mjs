import {world} from './engine.mjs'
import {judge} from './score.mjs'
import fs from 'node:fs'
let a=[]
for(let [p,first] of [[65,80],[64,80],[62,80],[61,81]]){
 let w=world(p,3.55,5.5,first),good=judge(w)
 let d=good.bare[0]
 let v=structuredClone(w)
 Object.assign(v.sentries[0],{phase:180+85-111-d,on:85,y:[-.65,2.65]})
 let bad=judge(v)
 for(let [name,u,h] of [['Standard',w,good],['Extended',v,bad]]){
 console.log(d,name,h.bare,h.tight,h.grid.flat().filter(x=>x[1]).length)
 a.push({name:name+' '+d,w:u,...h})
 }
}
fs.writeFileSync('contrast.json',JSON.stringify(a))
