import {knee} from './groundfall.js'
import fs from 'node:fs'
import assert from 'node:assert/strict'
const {init,tick,pose}=Function('knee',fs.readFileSync('shop/motion.js','utf8')+'\n'+fs.readFileSync('rig.js','utf8')+'\nreturn {init,tick,pose}')(knee)
let poses=0,resets=0
function run(id,mode,n=180,seed=1){
 let s=init(id,mode==='fall'?2:0),h=pose(s),log=[{...s}],land=0
 function rand(){seed=seed*16807%2147483647;return seed/2147483647}
 let p=[0,0]
 for(let t=1;t<=(mode==='noise'?3000:n+90);t++){
 if(mode==='fall')p=land?[1,0]:[0,0]
 else if(mode==='noise'){if(t%9===1){let a=rand()*Math.PI*2,r=rand()<.2?0:1;p=[Math.cos(a)*r,Math.sin(a)*r]}}
 else p=t<=n||mode==='straight'?[0,1]:mode==='turn'?[1,0]:mode==='reverse'?[0,-1]:[0,0]
 tick(s,...p)
 if(s.g&&!land)land=t
 let q=pose(s,h);poses++
 if(h.g&&q.g&&q.side===h.side&&q.feet[q.side]!==h.feet[h.side])resets++
 for(let [a,b,c] of q.legs)for(let [u,v] of [[a,b],[b,c]])assert(Math.abs(Math.hypot(...u.map((x,j)=>x-v[j]))-.48)<1e-6)
 h=q;log.push({...s})
 }
 return {log,land}
}
const results=[]
for(let i=0;i<2;i++){
 let go=(m,n)=>run(i,m,n).log,L=go('straight'),T=go('turn'),R=go('reverse'),S=go('stop'),{log:F,land}=run(i,'fall')
 let samples=[]
 for(let n=180;n<240;n++){let v=go('stop',n);samples.push(v.at(-1).y-v[n].y)}
 let data={oneSecond:L[60].y,cruise:L.findIndex(s=>s.vy>=5-1e-8),speed3:L[180].vy,speed4:L[240].vy,stop:S.at(-1).y-S[180].y,stopTicks:S.slice(180).findIndex(s=>s.vy<=1e-8),cutTicks:T.slice(180).findIndex(s=>s.vx>s.vy),drift:T[240].y-T[180].y,cutPath:T.slice(181,241).reduce((v,s)=>v+Math.hypot(s.vx,s.vy)/60,0),cutSide:T[240].x,reverse:R.slice(180).findIndex(s=>s.vy<0),land,afterDrop:F[land+15].x,releaseRange:[Math.min(...samples),Math.max(...samples)],fourMetres:L.findIndex(s=>s.y>=4)}
 console.log(data,poses,resets)
 assert(L.slice(180,241).every(s=>Math.abs(s.vy-5)<1e-8))
 results.push({...data,samples,curve:T.slice(180,241).map(s=>[s.x,s.y-T[180].y])})
}
console.log('planned',poses,resets)
for(let i=0;i<2;i++)run(i,'noise')
assert.equal(resets,0);console.log('with stress',poses,resets)
fs.writeFileSync('results.json',JSON.stringify({results,poses,resets},null,1))
