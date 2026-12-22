import {scene,fast,read} from './setup.mjs'
import {play} from './core.mjs'
import fs from 'node:fs'
const follow=read('follow'),v=+process.argv[2],{w}=follow.news[v],{c}=scene(2)
let grid=[]
for(let delay=0;delay<=79;delay++){
 let row=[]
 for(let roll=delay;roll<300;roll++)if(play(c,w,0,{delay,roll},fast).ok)row.push(roll)
 grid.push(row)
}
fs.writeFileSync('transfer'+v+'.json',JSON.stringify(grid))
