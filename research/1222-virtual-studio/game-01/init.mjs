import {measure,cards,trial,offsets} from './lab.mjs'
import fs from 'node:fs'
let data=cards.map((c,i)=>({id:'WXYZ'[i],observed:measure(c),tuning:{ground:c.ground,jump:c.jump,air:c.air,roll:c.dodge,parryFrames:c.guard.parry,sharedStamina:!!c.guard.stamina?.shared,glideMin:c.glide?.min,airDash:!!c.dash?.air,light:c.moves.string.map(m=>[m.startup,m.active,m.recovery])}}))
console.table(data.map(x=>x.observed))
fs.writeFileSync('anonymous.json',JSON.stringify(data,null,2))
for(let c of cards)console.log(c.pole,[3,4].map(i=>offsets.filter(o=>trial(c,i,o).top)))
