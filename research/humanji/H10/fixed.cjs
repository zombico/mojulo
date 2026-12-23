const fs=require('fs'),{rig,limit,upperRatio}=require('./rig.json')
eval(fs.readFileSync('solve.js','utf8')+`
for(let p of all)p.stat=sample(p,60)
for(let m=1;m<=19;m++){
let a=rank(m,{travel:0}),w=a.winner||a.nearest
console.log(m,a.count,name(w.p),w.peak.toFixed(2),names[w.k],rank(m,{room:0}).count,rank(m,{both:false}).count)
}
console.log(thigh,calf)
`)
