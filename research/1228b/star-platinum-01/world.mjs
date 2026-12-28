import {readFileSync} from 'node:fs'
import * as T from '../../../control/public/vendor/three/three.core.min.js'
import {createMission} from '../src/mission.mjs'

const read = path => readFileSync(new URL('../'+path,import.meta.url))
const recipe = JSON.parse(read('survey.json'))
const field = name => new Int16Array(Uint8Array.from(read('data/'+name+'.bin')).buffer)
const grid=field('height'), relief=field('relief')
const mission = rules => createMission(T,grid,relief,rules)
export const hz=60, ticks=1134, slots=16

// Fly to a real checkpoint using the same approach as the branch verification pilot.
// The authoring controls take over on the first tick AFTER the core scan.
export function opening(patch={}, lateral=0) {
  const g=mission({...recipe,...patch})
  const s=g.newRun()
  const steer = d=>Math.max(-1,Math.min(1,d/11))
  for(let t=0;t<5000 && g.mode==='play';t++){
    if(s.phase===4)return g.capture()
    const d=g.playerDest()||s.p
    let x=steer(d.x+(s.phase===3?lateral:0)-s.p.x), z=steer(d.z-s.p.z)
    if(s.phase===1)z=-1
    if(s.phase===2){x=Math.sin(s.age*1.2)*.9;z=0}
    g.update(1/hz,{x,z,fire:s.phase===2,boost:false})
  }
  throw Error('No checkpoint')
}

export function validate(rows){
  if(!Array.isArray(rows)||rows.length>slots)throw Error('Expected at most '+slots+' rows')
  for(const row of rows){
    if(!Array.isArray(row)||row.length!==6||!row.every(Number.isFinite))throw Error('Six numbers per row')
    const [a,b,x,z,u,f]=row
    if(a<0||b>ticks||a>=b||![a,b].every(Number.isInteger)||Math.abs(x)>1||Math.abs(z)>1||
      ![u,f].every(n=>n===0||n===1))throw Error('Invalid interval, stick or switch')
  }
  return rows
}
function command(rows,t){
  let x=0,z=0,boost=false,fire=false
  for(const [a,b,u,v,k,f] of rows)if(a<=t&&t<b){
    if(u||v){x=u;z=v;boost=!!k}
    if(f)fire=true
  }
  return {x,z,boost,fire}
}
export function measure(s,t=0){
  return {clear:s.phase===5, hull:s.hp, distance:Math.hypot(s.p.x-12,s.p.z+98),
    boost:s.boost, heat:s.heat, locked:s.over>0, ticks:t, armour:Math.max(0,s.ap)}
}
export function play(visit,rows){
  validate(rows)
  const g=mission({...visit.rules}), s=g.restore(visit), trace=[], events=[]
  let mark=null,impact=null
  for(let t=0;t<ticks&&g.mode==='play'&&s.phase===4;t++){
    const input=command(rows,t), hp=s.hp, ap=s.ap, lock=s.over
    g.update(1/hz,input)
    if(mark===null&&s.warning)mark=t
    if(impact===null&&s.impacts.some(e=>e.k===1.35))impact=t
    if(s.hp<hp)events.push(['damage',t])
    if(s.over>0&&lock<=0)events.push(['lock',t])
    trace.push([s.p.x,s.p.z,+(ap>s.ap),+input.boost])
  }
  return {actual:measure(s,trace.length),events,trace,mark,impact}
}
