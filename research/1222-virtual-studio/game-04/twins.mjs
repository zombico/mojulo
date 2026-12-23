import {simulate,world} from './engine.mjs'
import {judge} from './score.mjs'
import fs from 'node:fs'
let hits=[]
for(let x=0;x<1800;x++){
 let w=world(65)
 let first=w.sentries[0]
 // Replace the first beam with a wider duty cycle ending just before late runners arrive.
 let d=74+x%5
 first.phase=(180+180-111-d)%180
 first.on=0
 // pulse ends at entry f=111+d; active for the preceding duration
 first.on=80+(x%89);first.phase=(first.phase+first.on)%180
 first.y[1]=1.2+(x%16)*.29
 let open=Array.from({length:80},(_,d)=>d).filter(d=>simulate(w,0,d).end==='Ferry')
 if(open.length!==80-d||open[0]!==d)continue
 let a=judge(w)
 if(a.tight.length)continue
 console.log(x,open,first,a.grid.slice(0,d).flat().length)
 hits.push({w,...a})
 if(hits.length===5)break
}
fs.writeFileSync('twins.json',JSON.stringify(hits))
