import {cards} from './lab.mjs'
import {step} from './kernel.js'
import {begin,state,custom} from './rules.mjs'
import fs from 'node:fs'
const {matrix,worlds}=JSON.parse(fs.readFileSync('matrix.json'))
const grid=matrix.map(row=>row.map(p=>p.filter(x=>x.pick!=null).length))
function perms(p){return p.length===0?[[]]:p.flatMap(v=>perms(p.filter(q=>q!==v)).map(a=>[v,...a]))}
const ranks=perms([0,1,2,3,4]).map(p=>p.reduce((a,x,i)=>a+grid[i][x],0))
console.log(grid,ranks.filter(v=>v===9).length,ranks.filter(v=>v>9).length)
for(const p of [[19,38,74],[32,73]]){
 let s=begin(cards[3],worlds[3],p.length===3?0:1)
 for(let f=0;f<150;f++){
 if(p.includes(f))console.log('press',f,s.hero.grounded,s.hero.p)
 s=step(s,[0,127,+(f>=p[0]&&!p.includes(f+1))]);if(s.events.some(e=>e.type==='land'))console.log('land',f,s.hero.p)
 if(state(s,worlds[3])[5])break
 }}
for(let d of [0,50,59])for(let t of [-1,220]){
 let s=begin(cards[2],worlds[2],0)
 for(let f=0;f<300;f++){s=step(s,[0,f<d?0:127,f===t?4:0]);let a=state(s,worlds[2]);if(a[5]){console.log(d,t,f,a[5]);break}}
}
