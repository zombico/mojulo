import fs from 'node:fs'
import assert from 'node:assert/strict'
const read=x=>fs.readFileSync(x,'utf8')
const core=['world.js','style.js','lab.js'].map(read).join('\n')
for(let n of 'abc'){
const {bout,act,advance,demo}=Function(core+'\n'+read(n+'/design.js')+'\nreturn {bout,act,advance,demo}')()
function tick(s,p=demo(s)){advance(s,...p,act)}
let s=bout(0)
while(s.t<57)tick(s)
for(let empty of [false,true]){
let v=structuredClone(s);if(empty)v.k.pull=0
let p=[0,0,false,true]
tick(v,p)
let move=v.k.label
while(v.t<80)tick(v,[0,0,false,false])
console.log(n,empty,s.y,s.k.pull,move,v.history)}
while(s.t<134)tick(s)
let a=[]
for(let frames=0;frames<=27;frames++){
let v=structuredClone(s)
for(let i=0;i<28;i++)tick(v,i<frames?[0,-1,true,false]:[0,0,false,false])
let r=-v.y
tick(v,[0,0,false,true])
while(v.t<=190)tick(v,[0,0,false,false])
a.push([frames,r,v.history.filter(e=>e[0]>=161).map(e=>e[1])])
}
console.log(n,a.filter(q=>q[2].includes('score')&&!q[2].includes('hurt')))
fs.writeFileSync(n+'-coast.json',JSON.stringify(a))
}
