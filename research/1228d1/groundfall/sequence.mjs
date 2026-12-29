import {cases14} from './cases.mjs'
import {build} from './probe.mjs'
import {pose06} from './surface.mjs'
import {performance08} from './performance.mjs'
import {writeSync} from 'node:fs'
const {body}=build(2,1)
const put=a=>{const b=Buffer.from(a.buffer,a.byteOffset,a.byteLength);let at=0;while(at<b.length)at+=writeSync(1,b,at,b.length-at)}
const cut=body.fork.base
const f=[]
for(let i=0;i<body.f.length;i+=3){
 const [a,b,c]=body.f.subarray(i,i+3)
 if(Math.min(a,b,c)>=cut)f.push(a-cut,b-cut,c-cut)
}
put(new Uint32Array([body.v.length/10-cut,f.length]))
put(new Uint32Array(f))
const preview=process.argv.includes('sample')
for(const [clip,views] of [['first',[0,86]],['first',[-24,-24]],['diagonal',[201,88]]]){
 const count=preview?3:110
 for(let n=0;n<count;n++){
  const t=preview?[1.86,2.65,4.4][n]:4.4*n/(count-1)
  for(const [i,yaw] of views.entries()){
   const version=yaw===-24&&!i?'centre':'14'
   const cfg={t,clip,...cases14[clip],actor:'Ren',version,toe:6,shift14:1,breath:1,relief:1,lift:1,travel:1,ribs:0,hips:0,plain:true,finish:'leg',link:1}
   const {body:m,h}=performance08(cfg)
   pose06(body,m,h,cfg)
   const g=m.ground,w=m.walk
   put(new Float32Array([yaw,g.base,-32,...g.legs.flatMap(q=>[...q.hip,...q.knee,...q.ankle,...q.origin,q.yaw,q.bend]),...g.legs.flatMap(q=>[...q.path.flat(),...q.ball]),...w.mid,w.centre,...w.start,...w.plant,...w.end]))
   put(body.v.subarray(cut*10))
  }
 }
}
