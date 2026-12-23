let fs=require('fs')
eval(['model','audit'].map(n=>fs.readFileSync(n+'.js','utf8')).join('\n')+`
for(let a of [0,30,60,90,110])console.log(a,Array.from({length:9},(_,i)=>audit(arm(-1,a,28,i*4),2).gap.toFixed(1)))
`)
