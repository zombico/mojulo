import {cases,judge} from './score.mjs'
import {world,dev} from './engine.mjs'
import fs from 'node:fs'
const list=[...dev.map((w,i)=>['Dev '+i,w]),...cases.map(([name,a])=>[name,world(...a)])]
let results=list.map(([name,w])=>{let a=judge(w);console.log(name,a.ok,a.walk,a.bare.length,a.bare[0],a.tight.length,a.tight[0]);return {name,w,...a}})
fs.writeFileSync('truth.json',JSON.stringify(results))
