const fs=require('fs'),assert=require('node:assert/strict')
const sim=fs.readFileSync('field.js','utf8'),driver=fs.readFileSync('policies.js','utf8')
function run(seed,k){
 let s=init(seed),m={},seen=0,guard=0,reach=0,grip=0,behind=0,locked=0,hiddenGrip=0
 while(s.time<1560&&!s.win){
 const v=view(s),p=drive(v,m,k,s.time)
 assert(Number.isFinite(v.hero.angle))
 if(v.other){
 seen++
 if(Math.abs(bw(ba(v.hero,v.other)-Math.atan2(p.ry,p.rx)))<1e-7)locked++
 if(bd(v.hero,v.other)<1.6&&Math.cos(ba(v.hero,v.other)-v.hero.torso)<.15)behind++
 }
 if(p.x||p.y)guard++
 if(p.a||p.b)reach++
 tick(s,p)
 if(s.bodies[0].hands.some(h=>h.mode==='grip')){grip++;if(!v.other)hiddenGrip++}
 }
 return [seed,s.win,s.time,seen,guard,reach,grip,behind,locked,hiddenGrip]
}
let results=[]
const play=Function('assert',sim+'\n'+driver+'\nreturn '+run.toString())(assert)
for(let k=0;k<=10;k++){
 let rows=Array.from({length:512},(_,i)=>play(40001+i*7919,k))
 const total=n=>rows.reduce((a,r)=>a+r[n],0)
 console.log(k,[1,2,0,3].map(j=>rows.filter(r=>r[1]===j).length),total(3)/total(2),total(8)/total(3),total(9))
 results.push(rows)
}
fs.writeFileSync('results.json',JSON.stringify(results))
assert.deepEqual(results[0],results[10])
