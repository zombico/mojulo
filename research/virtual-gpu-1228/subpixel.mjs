import assert from 'node:assert/strict'
import {mkdtempSync,rmSync,writeFileSync,readFileSync,openSync,writeSync,closeSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {createWorld,shrineWorld} from '../../world/index.mjs'
import {createProjection} from '../../world/render/frame.mjs'
import {surfaceMemory} from '../../world/render/surface-memory.mjs'

function source(){
  const dir=mkdtempSync(join(tmpdir(),'subpixel-'))
  try{
    const seed=shrineWorld()
    seed.shrine.cargo='unloading'
    const world=createWorld(dir,seed)
    world.act({op:'move',x:0,y:-1})
    world.act({op:'reach',block:4})
    world.act({op:'slide',block:4,direction:'east'})
    const frame=createProjection()(world.current,{angle:0,pitch:-22})
    frame.packet.viewBox={width:1600,height:900}
    const {rgb}=surfaceMemory()(frame,{samples:4})
    return {rgb,fov:frame.packet.cameras[0].worldFraming.horizontalFov}
  }finally{rmSync(dir,{recursive:true,force:true})}
}
import {lens,rotationMap,bilinear2x,subpixelHistory} from '../../world/render/subpixel.mjs'
const rad=Math.PI/180
function observe(source,camera,w,h){
  const m=rotationMap(camera,lens(0,0,source.fov*rad),w,1600)
  const rgb=new Uint8Array(w*h*3),s=source.rgb,stride=4801
  for(let j=0,k=0;j<h;j++)for(let i=0;i<w;i++){
    const u=i+.5-w/2,v=j+.5-h/2,z=m[6]*u+m[7]*v+m[8]
    const x=(m[0]*u+m[1]*v+m[2])/z+799.5,y=(m[3]*u+m[4]*v+m[5])/z+449.5
    const l=Math.floor(x),t=Math.floor(y),a=x-l,b=y-t
    if(l<0||t<0||l>=1599||t>=899)throw Error('Outside source')
    for(let c=0;c<3;c++){
      const p=t*stride+1+l*3+c
      rgb[k++]=Math.round((1-b)*((1-a)*s[p]+a*s[p+3])+b*((1-a)*s[p+stride]+a*s[p+stride+3]))
    }
  }
  return {rgb,w,h,camera,epoch:1}
}
function metric(){
  let count=0,delta=0,total=0,temporal=0,edges=0,refEdges=0,gradient=0,prev
  return (img,ref,W)=>{
    if(!img)return {rgbRMSE:Math.sqrt(total/count),changeRMSE:Math.sqrt(temporal/delta),
      gradientRMSE:Math.sqrt(gradient/(2*count)),edgeEnergy:Math.sqrt(edges/refEdges)}
    const residual=new Int16Array(img.length)
    count+=img.length
    if(prev)delta+=img.length
    for(let i=0;i<img.length;i++){
      const e=residual[i]=img[i]-ref[i]
      total+=e*e
      if(prev)temporal+=(e-prev[i])**2
      if(i>=3*W&&i%(3*W)>=3){
        for(let axis=0;axis<2;axis++){const d=axis?3*W:3
          const a=img[i]-img[i-d],b=ref[i]-ref[i-d]
          gradient+=(a-b)**2
          edges+=a*a;refEdges+=b*b
        }
      }
    }
    prev=residual
  }
}
if(process.argv[2]==="--source"){
  const image=source()
  assert.equal(image.fov,103)
  writeFileSync(process.argv[3],image.rgb)
  process.exit(0)
}
const input=process.argv[3]?{rgb:readFileSync(process.argv[3]),fov:103}:source()
const dir=process.argv[2]==="-"?null:process.argv[2],W=640,H=360
const paths=[1,4,8].map(size=>({size,draw:subpixelHistory(size),measure:metric()}))
const streams=dir?['before','after','ref'].map(n=>openSync(join(dir,n+'.rgb'),'w')):[]
let first
try{
  for(let t=0;t<144;t++){
    if(t%36===0)console.log("frame",t)
    const cam=lens((-11+22*t/143)*rad,(3*Math.sin(t*.055)-1)*rad,64*rad)
    const obs=observe(input,cam,W/2,H/2)
    first??=obs
    const results=paths.map(p=>p.draw(obs).rgb)
    const ref=observe(input,cam,W,H).rgb
    if(t===0)assert.equal(Buffer.compare(results[0],results[2]),0)
    for(const [i,p] of paths.entries())p.measure(results[i],ref,W)
    streams.forEach((fd,i)=>writeSync(fd,[results[0],results[2],ref][i]))
  }
}finally{streams.forEach(closeSync)}
for(const p of paths){
  console.log(p.size,p.measure())
  assert.equal(Buffer.compare(p.draw({...first,epoch:2}).rgb,bilinear2x(first)),0)
}
const still=subpixelHistory()
for(let j=0;j<8;j++)assert.equal(Buffer.compare(still(first).rgb,bilinear2x(first)),0)
