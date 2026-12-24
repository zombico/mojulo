import {newState,step,poleCard,POLES,BTN} from './kernel.js'
import {writeFileSync} from 'node:fs'
import assert from 'node:assert/strict'
const ids=['ebon-spirits','fallen-angel','fable-of-artesia','mech-battle-kai']
function sample(id,button){
 let c=poleCard(id),s=newState(c,{strides:[{v:12,travel:3}]},{gear:POLES[id].gear,arena:{half:80,blocks:[],hero:[0,0],dummy:[60,60]}}),events=[],path=[]
 for(let i=0;i<120;i++){
 s=step(s,[0,i<60?127:-127,i<60?button:0])
 assert(s.hero.p.every(Number.isFinite))
 path.push(s.hero.p.map(n=>+n.toFixed(4)))
 for(let e of s.events)events.push([i,e.type])
 }
 return {metres:path[59][1],peak:+Math.max(...path.map(x=>x[2])).toFixed(2),overshoot:+(Math.max(...path.slice(59).map(x=>x[1]))-path[59][1]).toFixed(3),path,events}
}
let results=ids.map(id=>{
 let c=poleCard(id),strike=c.moves.string[0]
 let run=sample(id,0),jump=sample(id,BTN.JUMP),boost=sample(id,BTN.DASH)
 console.log(id,run.metres,run.overshoot,jump.peak,boost.metres,boost.events.slice(0,4))
 return {id,run,jump,boost,strike,guard:c.guard?.parry,turn:c.ground.turn}
})
writeFileSync('rails.json',JSON.stringify(results))
