import {fitSand} from '../../control/lib/graph/paint-2d/sand.js'
import {mulberry32} from '../../control/lib/graph/city/plan/dice.js'
import {writeFileSync} from 'node:fs'
const {floor,sin,cos,min,max,sqrt,abs,pow,round}=Math
const W=512, N=W*W, rnd=mulberry32(9413), dots=Float32Array.from({length:N},()=>rnd())
const clamp=x=>min(max(x,0),1),mix=(x,y,a)=>x+(y-x)*a,sm=x=>x*x*(3-2*x)
function noise(x,y,f,g=f){
 x=(x+3)*f;y=(y+3)*g
 const a=floor(x),b=floor(y),t=sm(x-a),s=sm(y-b),at=(i,j)=>dots[(i%f)+W*(j%g)]
 return mix(mix(at(a,b),at(a+1,b),t),mix(at(a,b+1),at(a+1,b+1),t),s)
}
const base=new Float32Array(N),motif=base.slice(),organics=base.slice(),fibre=base.slice(),grain=base.slice()
for(let i=0;i<N;i++){
 const x=(i%W)/W,y=floor(i/W)/W
 let a=noise(x,y,5),b=noise(x,y,13),c=noise(x,y,32),d=noise(x,y,83),e=noise(x,y,197),j=dots[i]
 let u=x+.024*b+.009*c+.003*d,v=y+.041*a+.022*b+.011*c+.004*d
 let l=noise(u,v,16,23),r=noise(u,v,49,45)
 let fissure=pow(clamp(1.-abs(l-.5)*18),1.7)*sm(clamp((.68-b)*3))
 let vein=pow(clamp(1.-abs(noise(u,v,8,21)-.55)*24),2)*c
 let mass=.16+.16*a+.22*b+.17*c+.14*l+.08*r+.07*d
 base[i]=mass
 let quartz=sm(clamp((.58*e+.22*d+.2*j-.64)*6))
 motif[i]=clamp(mass-.32*fissure+.22*vein+.23*quartz-.24*pow(j,13)-.19*pow(1-e,4)+.08*(r-.5))
 organics[i]=clamp(.23*a+.23*b+.2*c+.16*d+.12*e+.06*j)
 let streak=x+.006*c+.028*noise(x,y,10,6)+.001*d
 fibre[i]=clamp(.44*noise(streak,y,72,4)+.19*noise(streak,y,183,13)+.21*noise(x,y,14,4)+.11*noise(x,y,242,38)+.05*j)
 grain[i]=clamp(.34*j+.31*e+.23*d+.12*r)
}
const target=new Float32Array(N*3),canvas=target.slice()
for(let i=0;i<N;i++){
 target[3*i]=.31+.55*motif[i]
 canvas.fill((.31+.55*base[i])**3,3*i,3*i+3)
}
let table=[]
const at=(i,j)=>((i+W)%W)+W*((j+W)%W)
for (let n of [0,4096,12288,24576,49152]){
 let run=fitSand({w:W,h:W,target,canvas,n,rounds:4,seed:1105,tile:16,least:.52,most:2.7,slack:.005})
 let h=base.map((x,i)=>clamp((Math.cbrt(run.canvas[3*i])-.31)/.55))
 let pack=new Uint8Array(N*4),stats={n,laid:run.grains.length,trace:run.score,loss:min(...run.score)}
 for(let i=0;i<N;i++){
  const x=i%W,y=floor(i/W),rim=sm(clamp(min(x,y,W-1-x,W-1-y)/6)),height=mix(base[i],h[i],rim)
  pack.set([height,organics[i],fibre[i],grain[i]].map(x=>round(clamp(x)*255)),i*4)
 }
 writeFileSync('lab/field'+n+'.bin',pack)
 let pixels=0
 for(let i=0;i<N;i++)if(abs(h[i]-base[i])>.015)pixels++
 table.push({...stats,pixels})
 console.log(n,stats.laid,stats.loss,pixels)
 writeFileSync('lab/fit.json',JSON.stringify(table,null,2))
}
