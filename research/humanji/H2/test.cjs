const {createCanvas}=require('@napi-rs/canvas'),fs=require('fs'),C=createCanvas(1000,600),c=C.getContext('2d')
eval(fs.readFileSync('art.js','utf8')+`
let s=init();for(let k of ['room','box','fridge','oven']){s.view=k;if(k=='room')room(s,0);else detail(s,1);fs.writeFileSync('/tmp/'+k+'.png',C.toBuffer('image/png'))}`)
