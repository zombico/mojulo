const fs=require('fs'),data=JSON.parse(fs.readFileSync('poses.json')),assert=require('assert')
eval(fs.readFileSync('physics.js','utf8')+`
let worst={length:0,load:0,moment:0,cell:0,energy:0},tests=0
for(let mass of [0,1,2,5])for(let speed of [.5,1,2]){
 let work=0
 for(let i=0;i<=360;i++){
 let a=calc(i,mass,speed);tests++
 for(let [k,b] of [['elbowR','shoulderR'],['wristR','elbowR']])worst.length=Math.max(worst.length,Math.abs(len(minus(a.j[k],a.j[b]))-len(minus(data.poses[0].j[k],data.poses[0].j[b]))))
 worst.load=Math.max(worst.load,len(minus(plus(plus(a.applied,a.support),times(gravity,mass)),times(a.acc,mass))))
 a.moments.forEach((v,n)=>worst.moment=Math.max(worst.moment,len(minus(v,cross(minus(get(i),a.j[route[n]]),a.F)))))
 a.volumes.forEach((v,k)=>worst.cell=Math.max(worst.cell,Math.abs(v/stock[k]-1)))
 if(i>0){let prev=calc(i-1,mass,speed);work+=dot(between(prev.applied,a.applied,.5),minus(get(i),get(i-1)))}
 worst.energy=Math.max(worst.energy,Math.abs(work-a.energy))
 if(i===360)assert(Math.abs(work)<1e-7)
 }
}
let samples=[0,24,84,180,360].map(i=>{let a=calc(i);return [i,len(a.F),len(a.moments[1]),len(a.moments[2]),a.energy,a.shape.L,a.radius,calc(i,2,1,false).change]})
console.log({tests,worst,samples},total(stock)*1e6)
for(let k of ['length','load','moment','cell'])assert(worst[k]<1e-9)
assert(worst.energy<.02)
fs.writeFileSync('results.json',JSON.stringify({tests,worst,samples},null,2))
`)
