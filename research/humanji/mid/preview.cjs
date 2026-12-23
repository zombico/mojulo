const {createCanvas,loadImage,Path2D}=require('@napi-rs/canvas'),fs=require('fs')
eval(fs.readFileSync('scene.js','utf8')+';global.draw=scene');
(async()=>{let {run}=await import('./encounter.mjs'),bg=await loadImage('lane.png'),l=run().nights[0]
for(let j of [1,4,6,12,13,16]){
let c=createCanvas(1984,793);draw(c.getContext('2d'),bg,l[j],l[j+1],.5,100)
fs.writeFileSync('/tmp/mid'+j+'.jpg',c.toBuffer('image/jpeg',92))}})()
