import fs from 'node:fs'
import assert from 'node:assert/strict'
import {knee} from './a/groundfall.js'
const read=p=>fs.readFileSync(p+'.js','utf8')
const lib=read('a/world')+'\n'+read('common')+'\n'+read('a/rig')
const {start,advance,pose,record,input,sequences,tell}=Function('knee',lib+';return {start,advance,pose,record,input,sequences,tell}')(knee)
let all=[],poses=0,resets=0
for(let n of 'abc'){
 const d=Function(lib+'\n'+read(n+'/style')+'\n'+read(n+'/driver')+'\nreturn {act,demo}')()
 const tape=record(d)
 for(let [seq,order] of sequences.entries())for(let tempo of [0,-8,8])for(let mode of [0,1,2,3,4,5]){
 let s=start(order,tempo),h=pose(s),log=[],contacts=[],maxV=0,active=0,maxAct=0
 while(s.status==='play'){
 let old=JSON.stringify(s),p=input(s,d,mode,tape)
 assert.equal(JSON.stringify(s),old)
 assert(Math.hypot(...p.slice(0,2))<=1.00001)
 let info=tell(s),t=s.t
 advance(s,...p,d.act)
 maxV=Math.max(maxV,Math.hypot(s.vx,s.vy))
 assert(maxV<6.50001&&s.strike<=1.850001&&!(s.cover&&s.strike)&&Number.isFinite(s.a+s.load+s.phase+s.x+s.y))
 active=s.strike?active+1:0;maxAct=Math.max(maxAct,active)
 let q=pose(s,h);poses++
 if(q.side===h.side&&q.feet[q.side]!==h.feet[h.side])resets++
 for(let [a,b,c] of q.legs)for(let [u,v] of [[a,b],[b,c]])assert(Math.abs(Math.hypot(...u.map((x,j)=>x-v[j]))-.48)<1e-6)
 h=q
 if(s.events.length)contacts.push({t,kind:info.kind,offset:-info.until,d:Math.hypot(s.x,s.y),events:[...s.events]})
 if(!seq&&!tempo&&!mode)log.push([t,...p,s.x,s.y,s.a,s.foe.a,s.strike,s.cover,s.k?.label,s.hp,s.foe.hp])
 }
 all.push({n,seq,tempo,mode,t:s.t,status:s.status,hp:s.hp,score:4-s.foe.hp,contacts,maxV,maxAct,...(log.length?{log}:{})})
 }
 let rows=all.filter(r=>r.n===n)
 console.log(n,rows[0].t,rows[0].status,rows[0].hp,rows[0].contacts.map(v=>v.t+v.events.join('/')).join(' '),Math.max(...rows.map(v=>v.maxAct)))
 for(let m=0;m<6;m++)console.log(m,rows.filter(r=>r.mode===m&&r.status==='won').length,rows[m].score)
}
console.log(poses,resets)
fs.writeFileSync('results.json',JSON.stringify({poses,resets,all},(k,v)=>typeof v==='number'?+v.toFixed(6):v))
let latency=[]
for(let n of 'abc'){
 const d=Function(lib+'\n'+read(n+'/style')+'\n'+read(n+'/driver')+'\nreturn {act,demo}')()
 for(let lag of [0,3,6,9,12])for(let [seq,order] of sequences.entries())for(let tempo of [0,-8,8]){
 let s=start(order,tempo),queue=[]
 while(s.status==='play'){
 queue.push(input(s,d,0))
 advance(s,...(queue.length<=lag?[0,0,false,false]:queue.shift()),d.act)
 }
 latency.push({n,lag,seq,tempo,t:s.t,status:s.status,hp:s.hp,score:4-s.foe.hp})
 }
 for(let l of [0,3,6,9,12]){
 let a=latency.filter(v=>v.n===n&&v.lag===l)
 console.log(n,l,a.filter(v=>v.status==='won').length,a.filter(v=>v.status==='won'&&v.hp===3).length)
 }
 let a=all.find(v=>v.n===n)
 console.log(a.contacts.map(c=>[c.t,c.offset,c.d.toFixed(3),c.events[0]]))
}
fs.writeFileSync('delay.json',JSON.stringify(latency))
