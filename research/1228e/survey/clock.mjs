import {fileURLToPath} from 'node:url'
import {readFileSync,writeFileSync} from 'node:fs'
import {createMission} from '../../1228b/src/mission.mjs'
import * as T from '../../../control/public/vendor/three/three.core.min.js'
import assert from 'node:assert/strict'
const read=x=>readFileSync(x,'utf8'),root=fileURLToPath(new URL('../../1228b/',import.meta.url)),bin=x=>new Int16Array(Uint8Array.from(readFileSync(root+'data/'+x+'.bin')).buffer)
const game=read(root+'src/main.js')
assert(game.includes('let i=controls(),n=Math.ceil(d*60)')&&game.includes("for(let j=0;j<n&&mode==='play';j++)update(d/n,i)"))
const {launch}=JSON.parse(read('calibration.json'))
const mission=createMission(T,bin('height'),bin('relief'),launch.rules)
const aim=launch.state.run.shells.find(e=>e.heavy).to
const outcomes=[]
// Exact synthetic frame durations. The button is held once pressed.
// At 29.5/60 both frame schedules first see the event at their boundary 30.
for(let half=1;half<114;half+=2){
 const event=half/2
 for(const rate of [60,30,20,15])for(const policy of ['frame','timestamp']){
  const s=mission.restore(launch)
  let first=null,step=0,frames=0
  while(step<57){
   const span=Math.min(60/rate,57-step),d=span/60,n=Math.ceil(d*60)
   assert.equal(n,span)
   const next=step+span,pressed=event<=next
   frames++
   for(let j=0;j<n;j++){
    const held=policy==='frame'?pressed:event<=step
    if(held&&first===null)first=step
    mission.update(d/n,{x:held?1:0,z:0,boost:held,fire:false})
    step++
   }
  }
  outcomes.push({event,rate,policy,first,frames,hp:s.hp,distance:Math.hypot(s.p.x-aim.x,s.p.z-aim.z)})
 }
}
function readRow(event,rate,policy){return outcomes.find(x=>x.event===event&&x.rate===rate&&x.policy===policy)}
let summary={}
for(const policy of ['frame','timestamp']){
 let flips=[]
 for(let event=.5;event<57;event++)if(new Set([60,30,20,15].map(r=>readRow(event,r,policy).hp)).size>1)flips.push(event)
 summary[policy]=flips
}
assert.equal(summary.timestamp.length,0)
assert.deepEqual([60,30].map(r=>readRow(29.5,r,'frame').hp),[47,100])
assert.deepEqual([60,30].map(r=>readRow(29.5,r,'timestamp').hp),[47,47])
console.log(summary)
console.table(outcomes.filter(x=>x.event===29.5))
writeFileSync('clock.json',JSON.stringify({summary,outcomes},null,1))
