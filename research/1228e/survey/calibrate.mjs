import {fileURLToPath} from 'node:url'
import * as T from '../../../control/public/vendor/three/three.core.min.js'
import {createMission} from '../../1228b/src/mission.mjs'
import {readFileSync as read,writeFileSync as write} from 'node:fs'
const dir=fileURLToPath(new URL('../../1228b/',import.meta.url)),raw=name=>JSON.parse(read(dir+name)),bin=name=>new Int16Array(Uint8Array.from(read(dir+'data/'+name+'.bin')).buffer)
const m=createMission(T,bin('height'),bin('relief'),raw('survey.json'))
const s=m.newRun(),steer=d=>Math.max(-1,Math.min(1,d/11)),d=1/60
for(let i=0;i<5000&&s.phase!==4&&m.mode==='play';i++){
 const dest=s.phase===0?[24,168]:s.phase===1?[11,107]:[12,-98]
 let x=steer(dest[0]-s.p.x),z=steer(dest[1]-s.p.z)
 if(s.phase===1)z=-1
 if(s.phase===2){x=Math.sin(s.age*1.2)*.9;z=0}
 m.update(d,{x,z,fire:s.phase===2,boost:false})
}
if(s.phase!==4)throw Error()
const input=x=>({x,z:0,boost:x!==0,fire:false})
for(let i=0;!s.warning&&i<300;i++)m.update(d,input(0))
const mark=m.capture()
for(let i=0;!s.shells.some(a=>a.heavy)&&i<300;i++)m.update(d,input(0))
const launch=m.capture()
const aim=s.shells.find(a=>a.heavy).to
let all=[]
for(let x of [-1,1])for(let delay=0;delay<=57;delay++){
 const r=m.restore(launch)
 for(let tick=0;tick<70;tick++){
  m.update(d,input(tick<delay?0:x))
  if(r.impacts.some(e=>e.k===1.35)){
    all.push({x,delay,ticks:tick+1,hull:r.hp,radial:Math.hypot(r.p.x-aim.x,r.p.z-aim.z),boost:r.boost})
    break
  }
 }
}
console.log('warning -> release',Math.round((launch.clock-mark.clock)/d),aim)
for(let x of [-1,1]){let a=all.filter(t=>t.x===x);let end=a.filter(t=>t.hull===100).at(-1);console.log(end,a[end.delay+1],a.at(-1))}
write('calibration.json',JSON.stringify({mark,launch,all},null,2))
