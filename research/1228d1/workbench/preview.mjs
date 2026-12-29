import fs from 'node:fs'
const [name,scale='1',...weights]=process.argv.slice(2)
const arr=fs.readFileSync(name+'.raw'), a=new Float32Array(arr.buffer,arr.byteOffset,arr.length/4),n=a.length/15,W=Math.round(Math.sqrt(n*16/9)),H=n/W
let out=Buffer.alloc(n*3)
for(let i=0;i<n;i++){
 for(let j=0;j<3;j++){
 let x=0
 for(let k=0;k<5;k++)x+=a[15*i+3*k+j]*(Number(weights[k]??(k<3?1:0)))
 x=Math.max(x*scale,0)
 x=(x*(2.51*x+.03))/(x*(2.43*x+.59)+.14)
 out[i*3+j]=Math.round(255*Math.min(1,Math.pow(x,1/2.2)))
 }
}
fs.writeFileSync(name+'.ppm',Buffer.concat([Buffer.from('P6\n'+W+' '+H+'\n255\n'),out]))
