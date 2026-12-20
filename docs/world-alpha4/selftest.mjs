import {buildWalk} from './world.mjs'
import {direct,shadows} from './director.mjs'
import assert from 'node:assert/strict'
const {path,model}=await buildWalk()
const blocked=shadows(path,model)
const dist=(a,b)=>Math.hypot(...a.map((x,i)=>x-b[i]))
const rise=([x,y,z],h)=>[x,y+h,z]
const wall=shadows([[0,0,0]],{patches:[{corners:[[1,0,-1],[1,2,-1],[1,2,1],[1,0,1]]}]})
assert(wall([0,1,0],[2,1,0]))
assert(!wall([0,1,0],[.5,1,0]))
assert(!wall([0,1,0],[2,1,3]))
for(const range of [9,5]){
 console.time('compile')
 const frame=direct({path,model,range})
 console.timeEnd('compile')
 let time=0,prev,peak=0,worst=0,peakI=0
 const counts=[0,0,0,0],dark=[],hidden=[0,0,0]
 for(let index=0;index<path.length;index++){
   const here=path[index],eye=rise(here,1.6)
   const dt=index?Math.hypot(here[0]-path[index-1][0],here[2]-path[index-1][2])/1.8:0
   time+=dt
   const lights=frame({index,time})
   assert.deepEqual(lights,frame({index,time}))
   assert(lights.length<=5&&new Set(lights.map(l=>l.id)).size===lights.length)
   let seen=0
   for(const [i,{id,position:p,intensity:j,color}] of lights.entries()){
     assert(typeof id==='string'&&/^#[0-9a-f]{6}$/.test(color)&&p.length===3&&p.every(Number.isFinite)&&j>=0&&j<=1)
     if(prev){
       assert.equal(id,prev[i].id)
       const speed=dist(p,prev[i].position)/dt
       if(speed>peak){peak=speed;worst=index}
       peakI=Math.max(peakI,Math.abs(j-prev[i].intensity))
     }
     if(dist(eye,p)<=range&&!blocked(eye,p)&&j>.12)seen++
     else if(j>.12)hidden[i]++
     assert(dist(p,frame({index,time:time+12})[i].position)<.127)
   }
   counts[seen]++
   if(!seen)dark.push(index)
   prev=lights
 }
 assert.equal(dark.length,0)
 assert(peak<4)
 console.log({range,counts,dark:dark.slice(0,40),hidden,peak,worst,peakI})
}
