import {verify} from './toll.mjs'
import fs from 'node:fs'
let sweep=[]
for(let k=-40;k<=30;k++){
 let delta=k/20,a=(355+k*5)/100,b=(550+k*5)/100
 let r=verify(a,b),visible=r.roll.filter(t=>t%2===0&&t>=180&&t<=244),local=visible.length>0&&!r.open.includes(0)&&!r.open.includes(50)&&r.walk,wide=r.open.length<=6&&r.roll.length>0&&r.roll.length<=12&&!r.open.includes(0)&&!r.open.includes(50)&&r.walk
 sweep.push({delta,a,b,...r,visible,local,wide})
}
console.log(sweep.filter(s=>s.wide).map(s=>[s.delta,s.roll,s.open,s.visible]))
fs.writeFileSync('sweep.json',JSON.stringify(sweep))
