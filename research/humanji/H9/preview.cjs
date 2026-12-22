const fs=require('fs'),{createCanvas}=require('@napi-rs/canvas'),hand=require('./hand.json'),data=require('./poses.json')
eval(['physics','paint'].map(n=>fs.readFileSync(n+'.js','utf8')).join('\n')+`
for(let i of [0,84,180]){let cv=createCanvas(790,660);paint(cv.getContext('2d'),calc(i),2,true);fs.writeFileSync('/tmp/v'+i+'.png',cv.toBuffer('image/png'))}`)
