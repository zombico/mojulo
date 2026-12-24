import {newState,step,poleCard,POLES,BTN} from './kernel.js'
export const ids=['fallen-angel','ebon-spirits','fable-of-artesia','mech-battle-kai','jumping-giuseppe','galaxy-boy']
export function play(c,d=0,h=60,noCarry=false){
 let s=newState(c,{strides:[{v:12,travel:3}]},{arena:{half:50,blocks:[],hero:[0,0],dummy:[30,30]},gear:POLES[c.pole]?.gear})
 let path=[],events=[]
 for(let i=0;i<210;i++){
 s=step(s,[0,127,i<d?BTN.DASH:i<d+h?BTN.JUMP:0])
 if(noCarry)s.hero.carry=0
 path.push(s.hero.p.slice());events.push(...s.events.map(e=>[i,e.type]));if(s.events.some(e=>e.type==='land'))break
 }
 return {path,events}
}
