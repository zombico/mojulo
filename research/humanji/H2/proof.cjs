const {createCanvas}=require('@napi-rs/canvas'),fs=require('fs'),C=createCanvas(1000,1340),c=C.getContext('2d')
eval(['art','film'].map(a=>fs.readFileSync(a+'.js','utf8')).join('\n')+`
manga();fs.writeFileSync('/tmp/m.png',C.toBuffer('image/png'));for(let f of [90,260,435,599,903,998,1260,1458,1750,1888]){shot(f);fs.writeFileSync('/tmp/c'+f+'.png',C.toBuffer('image/png'))}`)
