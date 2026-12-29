import {cases14} from './cases.mjs'
import {build} from './probe.mjs'
import {readFileSync as read,writeFileSync} from 'node:fs'
import {performance08} from './performance.mjs'
import {pose06} from './surface.mjs'
import assert from 'node:assert/strict'
import {g12} from './ground.mjs'
import {finish07} from './join.mjs'
const result=[]
const previous=JSON.parse(read('controls11.json','utf8'))
let maxDiff=0
for(const who of (process.argv[2]?[+process.argv[2]]:[2,0,1]))for(const step of [1,2]){
 const mesh=build(who,step),{f,v,n,W,top,seamEnd}=mesh,N=v.length/10
 const edges=new Map()
 assert(mesh.aux.every(Number.isFinite))
 for(let i=0;i<160;i++)assert.equal(mesh.aux[4*i+3],32)
 for(let i=0;i<W;i++)assert.equal(mesh.aux[4*(n+i)+3],32+step)
 // Measure the physical span of every bridge triangle in rest space.
 let longest=0,smallest=Infinity
 for(let k=top;k<seamEnd;k+=3){
   const point=id=>Array.from(mesh.aux.slice(id*4,id*4+3))
   const p=point(f[k]),q=point(f[k+1]),r=point(f[k+2])
   const [x,y,z]=q.map((a,i)=>a-p[i]),[u,w,h]=r.map((a,i)=>a-p[i])
   const area=.5*Math.hypot(y*h-z*w,z*u-x*h,x*w-y*u)
   smallest=Math.min(smallest,area)
   longest=Math.max(longest,Math.hypot(x,y,z),Math.hypot(u,w,h),Math.hypot(x-u,y-w,z-h))
 }
 assert(smallest>0.001 && longest<20)

 const key=(a,b)=>Math.min(a,b)*131072+Math.max(a,b)
 for(let k=0;k<f.length;k+=3){
   for(let j=0;j<3;j++){
    const a=f[k+j],b=f[k+(j+1)%3],e=key(a,b)
    assert(a!==b&&a<N&&b<N)
    if((a>=160&&(a<n||a>=n+W))||(b>=160&&(b<n||b>=n+W)))continue
    const t=edges.get(e)||[0,0]
    t[0]++;t[1]+=a>b?1:-1;edges.set(e,t)
   }
 }
 let edgeCount=0
 for(let k=top;k<seamEnd;k+=3)for(let j=0;j<3;j++){
   const e=key(f[k+j],f[k+(j+1)%3])
   assert.deepEqual(edges.get(e),[2,0]);edgeCount++
 }
 const actor=['Anika','Erik','Ren'][who]
 const B=mesh.body, F=B.f,V=B.v, start=B.fork.base+64/step*128/step
 const neighbours=new Map()
 let first=F.length
 for(let k=0;k<F.length;k+=3){
  if(F[k]>=start)first=Math.min(k,first)
  for(let j=0;j<3;j++){
   const a=F[k+j],b=F[k+(j+1)%3]
   if(a<start&&b<start)continue
   const index=key(a,b), q=neighbours.get(index)||[0,0]
   q[0]++;q[1]+=a>b?1:-1
   neighbours.set(index,q)
  }
 }
 for(const pair of neighbours.values())assert.deepEqual(pair,[2,0])
 const ref=previous.find(x=>x.actor===actor&&x.step===step)
 const inherited=Object.keys(ref.clips)
 let tipError=0,minArea=Infinity,disagree=0,soleError=0,axisError=0,boneError=0
 const clips={}
 const test=(clip,t,option)=>{
   const cfg={actor,t,clip,lock:false,ribs:0,hips:0,relief:1,breath:1,plain:true,finish:'bridge',version:'12',lift12:0,response:1,toe:14,link:1,travel:1,lift:1,turnAmount:32,bendAmount:15,...option}
   const {body:m,h}=performance08(cfg)
   pose06(B,m,h,cfg);finish07(mesh)
   assert(v.every(Number.isFinite))
   const G=m.ground,initial=disagree
   for(let i=0;i<2;i++){
    const q=G.legs[i],b=B.bridge[i]
    axisError=Math.max(axisError,g12.dist(q.hip,b.joint),g12.dist(b.axis,g12.sum(q.hip,q.upper,228)))
    boneError=Math.max(boneError,Math.abs(g12.dist(q.hip,q.knee)-G.L),Math.abs(g12.dist(q.ankle,q.knee)-G.S))
    if(G.planted){
     const ring=B.fork.tracks[i].extension.rows.at(-1)
     for(const id of ring)soleError=Math.max(soleError,Math.max(0,G.base+G.pads[i]-V[id*10+2]))
     const toe=ring[12/step]*10,heel=ring[54/step]*10,ref=g12.sum(q.toe,q.X,-4*q.side*(actor==='Erik'?1.04:actor==='Anika'?.952:1))
     tipError=Math.max(tipError,g12.dist(V.subarray(toe,toe+3),ref),Math.abs(V[heel+2]-q.origin[2]-q.foot.heel))
     assert(Math.abs(q.minZ-q.origin[2])<.001);if(q.foot.contact)assert(Math.abs(q.minZ-G.base)<.001);else assert(q.minZ>G.base)
     assert(q.drift<1e-6)
    }
   }
   for(const q of B.girdle)assert(Math.abs(Math.hypot(...q.end.map((x,i)=>x-q.anchor[i]))-q.length)<1e-7)
   for(const q of B.bridge)assert(Math.abs(Math.hypot(...q.axis.map((x,i)=>x-q.joint[i]))-228)<.0001)
   for(let k=first;k<F.length;k+=3){
    const a=F[k]*10,b=F[k+1]*10,c=F[k+2]*10
    const x=V[b]-V[a],y=V[b+1]-V[a+1],z=V[b+2]-V[a+2],u=V[c]-V[a],w=V[c+1]-V[a+1],r=V[c+2]-V[a+2]
    const nx=y*r-z*w,ny=z*u-x*r,nz=x*w-y*u
    minArea=Math.min(minArea,.5*Math.hypot(nx,ny,nz))
    if(nx*(V[a+3]+V[b+3]+V[c+3])+ny*(V[a+4]+V[b+4]+V[c+4])+nz*(V[a+5]+V[b+5]+V[c+5])<0)disagree++
   }
   if(disagree>initial&&initial<10)console.log('normal',actor,step,clip,t,cfg.lift12,cfg.version,disagree-initial)
   const round=x=>+x.toFixed(3)||0
   const out={t,phase:m.walk?.phase,mid:m.walk?.mid.map(round),contact:G.legs.map(q=>q.foot.state),mirror:cfg.mirror,heel:G.legs.map(q=>round(q.foot.heel)),toeExtension:G.legs.map(q=>round(q.foot.extension)),lift:cfg.lift12,knee:G.legs.map(q=>round(q.bend)),change:round(G.delta),drift:G.legs.map(q=>round(q.drift)),normalFlags:disagree-initial,version:cfg.version,lock:cfg.lock,ribs:cfg.ribs,hips:cfg.hips,pitch:round(m.tip),roll:round(m.tilt),yaw:round(m.pelvis),turn:round(m.chest-m.pelvis),legs:B.bridge.map(q=>({relative:round(q.relative),pathMM:round(q.length),crestZ:round(q.crest[2])})),paths:B.paths.map(q=>[round(q.ratio*100),round(q.reverse*100)]),shoulder:B.girdle.map(q=>[round(q.delta[1]),round(q.delta[2])])}
   if(!clips[clip])clips[clip]=[]
   clips[clip].push(out)
   return out
 }
 for(const [clip,options] of Object.entries(cases14)){
   for(const version of ['14','centre']){
    for(const t of [0,.65,1.1,1.5,1.86,2.07,2.44,2.65,3.09,3.64,4.4])test(clip,t,{version,toe:6,...options})
   }
   for(const t of [1.86,2.65,3.09,4.4])test(clip,t,{version:'14',...options,mirror:true,clear14:104,yield14:1.5,shift14:1.15,toe:16})
 }
 assert(tipError<.001&&disagree===0&&minArea>.00001&&boneError<1e-5&&soleError<.001&&axisError<1e-5)
 result.push({actor,step,vertices:N,triangles:f.length/3,sharedEdgesChecked:neighbours.size,minArea,normalDisagreements:disagree,soleError,tipError,axisError,boneError,clips})
 console.log(actor,step,N,minArea,disagree,maxDiff,soleError,axisError)
}
assert(maxDiff<.002)
writeFileSync(process.argv[2]?'checks'+process.argv[2]+'.json':'checks.json',JSON.stringify(result,null,2))
