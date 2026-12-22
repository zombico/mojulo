const fs=require('fs'),{createCanvas,ImageData}=require('@napi-rs/canvas')
eval(['model','draw','audit'].map(n=>fs.readFileSync(n+'.js','utf8')).join('\n')+`
console.log(build().length)
for(let [angle,name,mask,f,bend] of [[0,'body',[1,1,1,1,1],[0,820,0,1780],12],[-30,'organ',[0,1,1,1,0],[0,820,0,1780],12],[65,'arm',[1,0,1,1,1],[-240,534,80,720],75],[0,'skel',[1,0,0,0,0],[0,820,0,1780],12]]){
const W=690,H=1100,C=createCanvas(W,H),ctx=C.getContext('2d'),a=render(build(bend),W,H,angle,f,mask,name==='body')
ctx.putImageData(new ImageData(a.data,W,H),0,0);fs.writeFileSync('/tmp/'+name+'.png',C.toBuffer('image/png'))}
`)
