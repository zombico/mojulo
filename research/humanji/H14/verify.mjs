import assert from 'node:assert/strict'
import {all,rank} from './vajra.mjs'
import {run,choose,bake,rest,fresh,motion} from './effort.mjs'
import work from './work.json' with {type:'json'}
import fs from 'node:fs'
const fine=bake(1200)
const key=r=>r.winner?r.winner.arm+r.winner.id:'X'
let improved=0,equal=0,worse=0,decisions=0,changed=0,recovered=0,missed=0,refined=0,swapped=0
const selected=new Map(),examples=[]
for(let mass=2;mass<=9;mass+=.5)for(let travel of [0,.18])for(let hands of ['any','paired','right']){
 let opts={mass,travel,hands,after:3}
 const zero=run(work,{...opts,loss:0,pause:45})
 assert(zero.every(r=>key(r)===key(zero[0])&&r.v.every(x=>x===1)))
 assert.equal(zero[0].winner?.id,rank(mass,{travel,both:hands!=='right'}).winner?.p.id)
 const a=run(work,opts),b=run(work,{...opts,pause:45})
 const delta=b.filter(r=>r.winner).length-a.filter(r=>r.winner).length; if(delta>0)improved++;else if(delta<0)worse++;else equal++
 assert.deepEqual(a.slice(0,3),b.slice(0,3))
 for(let [i,r] of a.entries()){
 if(key(r)!==key(b[i]))changed++
 if(!r.winner&&b[i].winner)recovered++
 if(r.winner&&!b[i].winner)missed++
 const alt=choose(work,r.v.slice(3).concat(r.v.slice(0,3)),opts)
 if(alt.winner?.arm!==r.winner?.arm)swapped++
 }
 for(let pause of [0,45]){
 const dense=run(fine,{...opts,pause})
 for(let [i,row] of (pause?b:a).entries()){
 decisions++
 if(key(row)!==key(dense[i]))refined++
 assert(row.v.every(x=>x>=0&&x<=1))
 if(row.winner){
 const w=row.winner;selected.set(key(row),w)
 assert(w.after.every(x=>x>0&&x<=1)&&w.peak<=1)
 if(w.arm==='R')assert.deepEqual(w.after.slice(3),rest(row.v,w.duration).slice(3))
 if(w.arm==='L')assert.deepEqual(w.after.slice(0,3),rest(row.v,w.duration).slice(0,3))
 }else assert(row.nearest.peak>1)
 }
 }
}
let error=0,frames=0
const dist=(a,b)=>Math.hypot(...a.map((x,i)=>x-b[i]))
for(const w of selected.values()){
 const p=all[w.id],ref=all[0].body
 for(let i=-45;i<=30*w.duration;i++){
 const {j,gf,f}=motion(w,i<0?i/45:i/(30*w.duration))
 assert(gf.contacts.L||gf.contacts.R)
 if(i>=0)assert(gf.contacts.L&&gf.contacts.R)
 for(let s of ['L','R']){
 for(let [x,y] of [['shoulder','elbow'],['elbow','wrist'],['hip','knee'],['knee','ankle']]){
 const init=x==='hip'||x==='knee'?p.body:ref
 error=Math.max(error,Math.abs(dist(j[x+s],j[y+s])-dist(init[x+s],init[y+s])))
 }
 if(i>=0&&(w.arm===s||w.arm==='B'))assert(dist(j['wrist'+s],[(s==='L'?-1:1)*f.wrist[0],f.wrist[1],f.wrist[2]])<1e-9)
 }
 frames++
 }
}
for(let opts of [{mass:3,travel:.18,after:3},{mass:2.5,travel:0,after:6},{mass:7,travel:0,after:5}])for(let pause of [0,45]){
 const rows=run(work,{...opts,pause})
 examples.push({...opts,pause,lifts:rows.filter(r=>r.winner).length,rows})
}
const totals={improved,equal,worse,decisions,changed,recovered,missed,refined,swapped,plans:selected.size,frames,error}
console.log(totals)
assert(error<1e-8)
fs.writeFileSync('results.json',JSON.stringify({totals,examples},null,2))
