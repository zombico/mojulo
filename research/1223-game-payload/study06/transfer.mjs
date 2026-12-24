import {poleCard} from './cards.js'
import fs from 'node:fs'
import assert from 'node:assert/strict'
const base=fs.readFileSync('game.js','utf8')
function test(){
 let s=init(),first=[]
 for(let i=150;i<220;i++){
 let a=init()
 for(let f=0;f<225;f++)tick(a,{b:f===i})
 if(a.catches)first.push(i)
 }
 for(let f=0;s.status==='play'&&f<2400;f++)tick(s,demo(s,f))
 return [first[0],first.at(-1),s.status,s.frame,s.hits,s.damage,s.catches]
}
const out=[]
for(let id of ['original','ebon-spirits','fallen-angel','fable-of-artesia','mech-battle-kai']){
 let c=id==='original'?null:poleCard(id)
 let [run,window,start]=c?[c.ground.run,c.guard.parry,c.moves.string[0].startup]:[5.5,12,5]
 for(let variant of c?['three','startup','run','catch','adapt']:['three']){
 const label=variant;let code=base;if(variant==='adapt'){variant='three';code=code.replace('r>4&&r<10','r>4&&r<'+(4+6*5.5/run))}
 if(['three','run'].includes(variant))code=code.replace('?2:5.5','?2:'+run)
 if(['three','catch'].includes(variant))code=code.replace('h.t>=12','h.t>='+window)
 if(['three','startup'].includes(variant)){
 code=code.replace('h.t===5','h.t==='+start).replace('strike:17','strike:'+(start+12))
 }
 let result=Function(code+'\nreturn ('+test.toString()+')()')()
 variant=label;out.push({id,variant,run,window,start,result})
 console.log(id,variant,result.join(' '))
 }
}
fs.writeFileSync('transfer.json',JSON.stringify(out))
