import {cases14} from './cases.mjs'
import {build} from './probe.mjs'
import {pose06} from './surface.mjs'
import {performance08} from './performance.mjs'
import {writeFileSync} from 'node:fs'
const {body}=build(2,2)
const frames=[];for(let i=0;i<=12;i++){
let t=i*4.4/12;const cfg={t,clip:'first',...cases14.first,actor:'Ren',version:'14',toe:6,shift14:1,breath:1,relief:1,lift:1,travel:1,ribs:0,hips:0,plain:true,finish:'leg',link:1}
const {body:m,h}=performance08(cfg)
pose06(body,m,h,cfg)

let a=new Int16Array(body.v.length*.6)
for(let j=0;j<a.length;j++){
 let k=j%6; a[j]=Math.round(body.v[Math.floor(j/6)*10+k]*(k<3?8:30000))
}
frames.push(Buffer.from(a.buffer))
}
const header=new Uint32Array([body.v.length/10,body.f.length,frames.length])
writeFileSync('ren.bin',Buffer.concat([Buffer.from(header.buffer),Buffer.from(new Uint16Array(body.f).buffer),...frames]))
