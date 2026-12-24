import fs from 'node:fs'
const read=f=>fs.readFileSync(f,'utf8')
const core=read('world.js')+read('common.js')+read('lab.js')+'; const styles=['+['a','b','c'].map(n=>'(()=>{'+read(n+'/style.js')+'\n'+read(n+'/driver.js')+'\nreturn {act,demo}})()').join(',')+'];'
const {setup,styles,sequences,advance,pilot,realTell}=Function(core+'return {setup,styles,sequences,advance,pilot,realTell}')()
function run(i,seq,tempo,step,punish,bin,shift,close,delay=0,check=12,watchful=false,quant=0){
 let s=setup(sequences[seq],tempo,step,punish,bin),q=[]
 s.watchful=watchful;s.quant=quant;s.check=check;while(s.status==='play'){
 q.push(pilot(s,i,shift,close))
 advance(s,...(q.length>delay?q.shift():[0,0,false,false]),styles[i].act)
 }
 let num=k=>s.history.filter(e=>e[1]===k).length
 return [+ (s.status==='won'),4-s.foe.hp,3-s.hp,num('interrupt'),num('punish'),num('warning'),num('commit'),s.t]
}
let rows=[]
function batch(...p){
 let sum=Array(8).fill(0)
 for(let seq=0;seq<5;seq++)for(let tempo of [0,-8,8]){
 let v=run(p[0],seq,tempo,...p.slice(1))
 rows.push([...p,seq,tempo,...v]);v.forEach((x,j)=>sum[j]+=x)
 }
 return sum
}
for(let i=0;i<3;i++){
 for(let step of [0,.15,.3,.45,.6,.75,.9])for(let pun of [0,1])console.log(i,step,pun,batch(i,step,pun,1,0,0,0).slice(0,6).join(' '))
 for(let bin of [2,3,4,5,6,7,8,9,10,12])console.log('clock',i,bin,batch(i,0,0,bin,0,0,0)[0])
}
for(let i=0;i<3;i++)for(let step of [0,.15,.3,.45,.6,.75,.9])for(let close of [0,1]){let v=[];for(let shift=0;shift<=22;shift++) v.push(batch(i,step,1,1,shift,close,0)[0]);console.log('map',i,step,close,v.map(n=>n.toString(16)).join(''))}
fs.writeFileSync('runs.json',JSON.stringify(rows))
for(let step of [.3,.6])for(let seq of [2,3]){
let s=setup(sequences[seq],0,step,1)
while(!s.round){
let j=-realTell(s).until,p=pilot(s,2)
advance(s,...p,styles[2].act)
if(j>0&&(s.events.length||p[3]||j===3||j===12))console.log(step,seq,j,s.k.label,Math.hypot(s.x-s.foe.x,s.y-s.foe.y).toFixed(3),s.events)
}}
let search=[],tests=[]
for(let i=0;i<3;i++){
let best=-1,limit
for(let k=12;k<=29;k++){
let total=0
for(let d of [0,.3,.6,.9])for(let seq of [0,2,3]){
 let r=run(i,seq,0,d,1,1,k/10,2)
 total+=r[1]-r[2]
}
search.push([i,k/10,total])
if(total>best){best=total;limit=k/10}
}
console.log('best',i,limit,best)
for(let check of [9,12,15,18])for(let policy of [0,2]){
let v=[0,0,0]
for(let d of [.075,.225,.375,.525,.675,.825])for(let seq of [1,4])for(let tempo of [-8,8]){
let r=run(i,seq,tempo,d,1,1,policy?limit:0,policy,0,check)
tests.push([i,check,policy,d,seq,tempo,...r])
v=v.map((x,j)=>x+r[j])
}
console.log(check,policy,v.join(' '))
}}
fs.writeFileSync('transfer.json',JSON.stringify({search,tests}))
let follow=[]
for(let i=0;i<3;i++)for(let quant of [-1,0,.1,.25,.5]){
let v=[0,0,0]
for(let d of [.075,.225,.375,.525,.675,.825])for(let seq of [1,4])for(let tempo of [-8,8])for(let check of [9,12,15,18]){
let r=run(i,seq,tempo,d,1,1,quant<0?0:[1.8,1.5,1.6][i],quant<0?0:2,0,check,true,Math.max(quant,0))
follow.push([i,quant,check,d,seq,tempo,...r]);v=v.map((x,j)=>x+r[j])
}
console.log('follow',i,quant,v.join(' '))}
fs.writeFileSync('follow.json',JSON.stringify(follow))
let edges=[]
for(let i=0;i<3;i++){
let w=[]
for(let k=-6;k<=6;k++){
let n=0,damage=0
for(let d of [.075,.225,.375,.525,.675,.825])for(let seq of [1,4])for(let tempo of [-8,8])for(let check of [9,12,15,18]){
let r=run(i,seq,tempo,d,1,1,([180,150,160][i]+5*k)/100,2,0,check,true)
edges.push([i,k*5,check,d,seq,tempo,...r]);n+=r[0];damage+=r[2]}
w.push([k*5,n,damage])}
console.log(i,JSON.stringify(w))}
fs.writeFileSync('edges.json',JSON.stringify(edges))
let beats=[]
for(let k=0;k<=30;k++){
let v=[0,0,0]
for(let d of [.075,.225,.375,.525,.675,.825])for(let seq of [1,4])for(let tempo of [-8,8])for(let check of [9,12,15,18]){
let r=run(2,seq,tempo,d,1,1,k,3,0,check,true)
beats.push([2,k,check,d,seq,tempo,...r]);v=v.map((x,j)=>x+r[j])}
console.log('beat',k,v.join(' '))}
fs.writeFileSync('beats.json',JSON.stringify(beats))
let seed=17421
function pick(n){seed=seed*16807%2147483647;return Math.floor(seed*n/2147483647)}
let trials=[]
for(let n=0;n<100;n++){
 let order=Array.from({length:7},()=>pick(2)?'line':'arc'),tempo=pick(21)-10,step=(1+pick(89))/100,check=8+pick(12),stride=7+pick(7)
 for(let i=0;i<3;i++)for(let policy of [0,2,3]){
 if(policy===3&&i!==2)continue
 let s=Object.assign(setup(order,tempo,step,1),{check,stride,watchful:true})
 while(s.t<1000&&s.status==="play")advance(s,...pilot(s,i,policy===3?13:policy?[1.8,1.5,1.6][i]:0,policy),styles[i].act)
 if(s.status==="play")throw Error("timeout")
 trials.push({n,order,tempo,step,check,stride,i,policy,win:+(s.status==='won'),damage:3-s.hp,score:4-s.foe.hp})
 }}
fs.writeFileSync('trials.json',JSON.stringify(trials))
for(let i=0;i<3;i++)for(let p of [0,2,3])console.log(i,p,trials.filter(t=>t.i===i&&t.policy===p&&t.win).length)
