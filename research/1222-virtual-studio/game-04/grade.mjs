import fs from 'node:fs'
import {run,simulate} from './engine.mjs'
const list=['rook','tern','wren']
const audits=await Promise.all(list.map(async x=>(await import('./'+x+'.mjs')).audit))
const read=f=>JSON.parse(fs.readFileSync(f+'.json'))
const rows=[...read('truth'),...read('contrast')]
for(let a of rows){
 a.reviews=audits.map(fn=>{
 let {answer,log}=run(a.w,fn)
 let seen=new Set(log.filter(([l,d,r,e])=>l===0&&r!=null&&e==='Ferry'&&a.grid[d].some(([t,h])=>r===t&&h)).map(x=>x[1]))
 let hits=a.tight.filter(d=>seen.has(d))
 return {answer,log,hits,seen:[...seen]}
 })
 console.log(a.name,a.ok,a.reviews.map(v=>[v.answer.decision,v.log.length,v.hits.length].join('/')).join(' '))
}
for(let start of [3,19])for(let j=0;j<3;j++){
 let a=rows.slice(start,start===3?19:27)
 console.log(start,list[j],a.filter(v=>v.reviews[j].answer.decision===(v.ok?'accept':'reject')).length,a.reduce((t,x)=>t+x.reviews[j].log.length,0),a.filter(x=>x.ok&&x.reviews[j].hits.length).length)
}
fs.writeFileSync('results.json',JSON.stringify(rows))
