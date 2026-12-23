import fs from 'node:fs'
import {simulate} from './engine.mjs'
const rows=JSON.parse(fs.readFileSync('results.json'))
for(let j=0;j<3;j++){
let count=0,hits=0,equal=0,p=0,ph=0
for(let a of rows.slice(3,19).filter(a=>a.ok)){
const rolls=a.reviews[j].log.filter(r=>r[2]!=null)
count+=rolls.length
let found=new Set(),standard=new Set(),shield=new Set(),fixed=new Set()
for(let [u,[,d,r]] of rolls.entries()){
 let start=u%80,b=rolls.length
 let pos=start+Math.floor((Math.floor(u/80)+.5)*(300-start)/(Math.floor((b-1-start)/80)+1))
 if(a.grid[d].some(([t,h])=>t===r&&h)){shield.add(d);if(a.tight.includes(d))found.add(d)}
 if(a.grid[start].some(([t,h])=>t===pos&&h)){fixed.add(start);if(a.tight.includes(start))standard.add(start)}
}
hits+=found.size;equal+=standard.size;p+=shield.size;ph+=fixed.size
}
console.log(j,count,hits,equal,p,ph)
}
