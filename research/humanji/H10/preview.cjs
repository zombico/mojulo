const fs=require('fs'),{createCanvas}=require('@napi-rs/canvas'),{rig,limit,upperRatio}=require('./rig.json')
eval(['solve','draw'].map(n=>fs.readFileSync(n+'.js','utf8')).join('\n')+`
all.forEach((p,i)=>p.stat=require('./stats.json')[i]);for(let [m,b,t,k] of [[10,true,1,1],[10,false,1,2],[3,true,0,3],[14,true,0,4]]){
let c=createCanvas(500,500);paint(c.getContext('2d'),rank(m,{travel:b?.18:0}),t,m,b,true)
fs.writeFileSync('/tmp/h10'+k+'.png',c.toBuffer('image/png'))}`)
