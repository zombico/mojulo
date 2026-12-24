import {newState,poleCard,POLES,step,BTN} from './kernel.js'
import fs from 'node:fs'
import assert from 'node:assert/strict'
const {sample,rails,make}=Function('newState','poleCard','POLES','step','BTN',fs.readFileSync('lab.js','utf8')+';return {sample,rails,make:create}')(newState,poleCard,POLES,step,BTN)
let data={}
for(let id of rails){
 const go=(mode,swap='',h=2)=>sample(id,mode,swap,h).m
 let a=data[id]={stop:go('stop'),turn:go('turn'),equal:go('stop','pace'),brakes:go('stop','brakes'),flat:go('stop','gait'),drops:[.5,1,1.4,1.5,1.6,2,3].map(h=>[h,go('fall','',h)])}
 console.log(id, ...[a.stop.start,a.stop.carry,a.stop.stop,a.turn.face,a.turn.travel,a.turn.carry,a.equal.carry,a.brakes.carry,a.flat.carry].map(x=>+x.toFixed(3)),a.drops.map(([h,v])=>[h,v.land,v.guard].join('/')).join(' '))
 assert(a.drops.every(([h,v])=>v.first>0&&v.guard===v.lag+1))
}
fs.writeFileSync('measurements.json',JSON.stringify(data,null,2))
let phases=[]
for(let n=60;n<108;n++){
 let distances=[]
 for(let swap of ['','gait']){
 let s=make('mech-battle-kai',0,swap)
 for(let j=0;j<n;j++)s=step(s,[0,127,0])
 let y=s.hero.p[1],phase=s.hero.stride
 for(let j=0;j<30;j++)s=step(s,0)
 distances.push({phase,carry:s.hero.p[1]-y})
 }
 phases.push({n,distances})
}
for(let j of [0,1]){let a=phases.map(v=>v.distances[j].carry);console.log(Math.min(...a),Math.max(...a),a.reduce((x,y)=>x+y)/a.length)}
fs.writeFileSync('phases.json',JSON.stringify(phases,null,2))
const {knee}=await import('./groundfall.js')
const pose=Function('knee',fs.readFileSync('rig.js','utf8')+';return pose')(knee)
let tests=0
for(let id of rails)for(let mode of ['turn','stop','fall'])for(let swap of ['','pace','brakes','gait']){
 let prev
 for(let h of sample(id,mode,swap,2,mode==='stop'?107:60).frames){
 let q=pose(h,prev)
 for(let [a,b,c] of q.legs){
 for(let [p,r] of [[a,b],[b,c]])assert(Math.abs(Math.hypot(...p.map((x,i)=>x-r[i]))-.48)<1e-6)
 }
 if(prev?.g&&q.g&&q.side===prev.side) {
 assert.deepEqual(q.feet[q.side],prev.feet[q.side])
 assert.equal(q.angles[q.side],prev.angles[q.side])
 }
 tests++;prev=q
 }}
console.log(tests,'poses verified')
