import fs from 'node:fs'
import assert from 'node:assert/strict'
import {knee} from './a/groundfall.js'
const read=p=>fs.readFileSync(p+'.js','utf8')
const {runs,start,advance,pose,floorAt}=Function('knee',read('a/world')+'\n'+read('a/rig')+'\nreturn {runs,start,advance,pose,floorAt}')(knee)
const names=['a','b','c']
const designs=names.map(n=>Function('runs','floorAt','advance','start',read(n+'/motion')+'\n'+read(n+'/driver')+'\nreturn {move,demo}')(runs,floorAt,advance,start))
function play(i,j,mode='auto',sign=1,power=0,tape){
 let course=runs.map(([x,l,r,w,v])=>[x*sign,l,r,w,v&&power!==99?v+power:0])
 let s=start(),short=mode.startsWith('strip')
 if(short){s.x=course[5][0];s.y=16}
 let h=pose(s),path=[],inputs=[],margin=10,speed=0,changes=0,held=0,resets=0,first=-1
 while(s.status==='play'&&(!short||s.y<23)){
 let before=JSON.stringify(s)
 let [x,y,b]=short||mode==='forward'?[0,1,mode==='stripOn']:mode==='idle'?[0,0,false]:tape?tape[s.t]||[0,0,false]:designs[j].demo(s,course)
 assert.equal(before,JSON.stringify(s))
 if(mode==='on'||mode==='off')b=mode==='on'
 assert(Math.hypot(x,y)<1.00001)
 if(b)held++
 inputs.push([x,y,!!b])
 advance(s,x,y,!!b,designs[i].move,course)
 speed=Math.max(speed,Math.hypot(s.vx,s.vy))
 assert(speed<=7.00001&&Number.isFinite(s.x+s.y+s.a+s.phase+s.load))
 let q=pose(s,h)
 for(let [a,b,c] of q.legs)for(let [u,v] of [[a,b],[b,c]])assert(Math.abs(Math.hypot(...u.map((x,j)=>x-v[j]))-.48)<1e-6)
 if(q.side!==h.side)changes++
 else if(q.feet[q.side]!==h.feet[h.side])resets++
 h=q
 let f=floorAt(s.y,course)
 if(f)margin=Math.min(margin,(short?1.05:f[3])-Math.abs(s.x-(short?course[5][0]:f[0])))
 if(first<0&&s.y>=7)first=s.t
 path.push([s.x,s.y,s.vx,s.vy,s.load,s.support])
 }
 return {wear:s.wear,i,j,mode,sign,power,status:short&&s.y>=23?'across':s.status,t:s.t,x:s.x,y:s.y,margin,first,speed,changes,resets,held,inputs,path}
}
for(let n of names){
 const old=Function(read('prior/'+n)+';return move')()
 designs.push({move:(s,x,y,b)=>old(s,x,y,b,0)})
}
let results=[]
let refs=names.map((_,i)=>play(i,i))
for(let i=3;i<6;i++)for(let m of ['stripOn','stripOff'])results.push(play(i,i,m))
for(let i=0;i<3;i++){
 for(let sign of [1,-1])for(let power of [-2,-1,0,1,2,99])for(let m of ['auto','on','off'])results.push(play(i,i,m,sign,power))
 for(let m of ['forward','idle','stripOn','stripOff'])results.push(play(i,i,m))
 for(let j=0;j<3;j++){
 if(i!==j)results.push(play(i,j))
 results.push(play(i,j,'tape',1,0,refs[j].inputs))
 }
}
for(let r of results.filter(r=>r.power===0&&r.sign===1))console.log(r.i,r.j,r.mode,r.status,r.t,r.x.toFixed(2),r.y.toFixed(2),r.margin.toFixed(3),r.held,r.resets)
for(let i=0;i<3;i++)for(let mode of ['auto','on','off']){
 let a=results.filter(r=>r.i===i&&r.j===i&&r.mode===mode)
 console.log(i,mode,a.map(r=>r.status==='won'?r.t:r.status).join(' '))
}
console.log(results.length,results.reduce((n,r)=>n+r.t,0),results.reduce((n,r)=>n+r.resets,0))
fs.writeFileSync('results.json',JSON.stringify(results))
