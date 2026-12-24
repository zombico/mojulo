import {knee} from './shop/groundfall.js'
import fs from 'node:fs'
import assert from 'node:assert/strict'
const source=['world','motion','driver','rig'].map(n=>fs.readFileSync('shop/'+n+'.js','utf8')).join('\n')
const {runs,start,advance,demo,move,pose}=Function('knee',source+'\nreturn {runs,start,advance,demo,move,pose}')(knee)
function trial(sign,power,policy,recording){
 let course=runs.map(([x,a,b,w,c])=>[x*sign,a,b,w,c*power*sign])
 let s=start(),h=pose(s),tape=[],path=[],margin=10,speed=0,bCount=0,changes=0,slides=0
 while(s.status==='play'){
 let before=JSON.stringify(s)
 let [x,y,b]=policy==='forward'?[0,1,false]:policy==='idle'?[0,0,false]:recording?recording[s.t]||[0,0,false]:demo(s,course)
 assert.equal(JSON.stringify(s),before)
 if(recording)x*=sign
 if(policy==='off')b=false
 if(policy==='on')b=true
 if(b)bCount++
 assert(Math.hypot(x,y)<=1.00001)
 tape.push([x,y,b])
 advance(s,x,y,b,move,course)
 speed=Math.max(speed,Math.hypot(s.vx,s.vy))
 assert(speed<=7.00001&&Number.isFinite(s.x+s.y+s.phase+s.load+s.a))
 let q=pose(s,h)
 for(let [a,b,c] of q.legs)for(let [u,v] of [[a,b],[b,c]])assert(Math.abs(Math.hypot(...u.map((x,j)=>x-v[j]))-.48)<1e-6)
 if(q.side===h.side){if(q.feet[q.side]!==h.feet[h.side])slides++}else changes++
 h=q
 let f=course.find(r=>s.y>=r[1]&&s.y<r[2])
 if(f)margin=Math.min(margin,f[3]-Math.abs(s.x-f[0]))
 path.push([s.x,s.y,s.load,s.support])
 }
 return {sign,power,policy,status:s.status,t:s.t,y:s.y,margin,bCount,changes,slides,speed,path,tape}
}
let out=[]
for(let power of [0,.75,1,1.25,1.5]){
 let a=trial(1,power,'demo')
 out.push(a,trial(-1,power,'demo'),trial(-1,power,'mirrorTape',a.tape))
 for(let sign of [1,-1])for(let k of ['off','on','forward','idle'])out.push(trial(sign,power,k))
}
for(let v of out.filter(v=>v.power===1||v.policy==='demo'))console.log(v.sign,v.power,v.policy,v.status,v.t,v.y.toFixed(2),v.margin.toFixed(3),v.bCount,v.slides)
console.log('poses',out.reduce((a,v)=>a+v.t,0),'slides',out.reduce((a,v)=>a+v.slides,0))
fs.writeFileSync('results.json',JSON.stringify(out,(k,v)=>typeof v==='number'?+v.toFixed(6):v))
