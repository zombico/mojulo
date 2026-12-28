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
import {lens,rotationMap} from '../../world/render/subpixel.mjs'
import {coarseLayers,resolveMerit,fullLayers,retainBackground,adaptiveMerit} from '../../world/render/unified-merit.mjs'
const W=512,H=288,gas=144*64,rad=Math.PI/180
const input=process.argv[3]?{rgb:readFileSync(process.argv[3]),fov:103}:source()
const dir=process.argv[2],streams=dir?['before','after','ref'].map(k=>openSync(join(dir,k+'.rgb'),'w')):[]
const {sin,cos,abs,max,min,floor}=Math
function sword(x,y,angle,length,side){
  const a=cos(angle),b=sin(angle)
  return (i,j)=>{
    const u=(i-x)*a+(j-y)*b,v=(i-x)*b-(j-y)*a
    if(v< -70||v>length||abs(u)>36)return 0
    if(abs(v)<5&&abs(u)<34)return abs(v)<3?0xeab05c:0x643426
    if(v<0&&abs(u)<8)return (floor(v/5)&1)?0x582522:0x271a24
    const w=10*(1-.38*v/length)*min(1,(length-v)/27)
    if(v<=0||abs(u)>w)return 0
    if(w-abs(u)<1.2)return 0xfff7c8
    if(abs(u)<1.3)return 0x445568
    return u*side>0?0xd6edf1:0x7492ad
  }
}
function scene(section,t){
  const yaw=section===2?12*sin(t*2*Math.PI):section>=3?3*sin(t*6.28):0
  const cam=lens(yaw*rad,section===2 ? .045*sin(t*12.56):0,65*rad)
  const m=rotationMap(cam,lens(0,0,input.fov*rad),W,1600)
  function material(i,j,out,k){
    const u=i-W/2,v=j-H/2,z=m[6]*u+m[7]*v+m[8]
    const x=(m[0]*u+m[1]*v+m[2])/z+799.5,y=(m[3]*u+m[4]*v+m[5])/z+449.5
    const l=floor(x),r=floor(y),a=x-l,b=y-r,s=input.rgb
    if(l<0||r<0||l>=1599||r>=899)throw Error('Outside Shrine view')
    for(let c=0;c<3;c++){
      const p=4801*r+3*l+c+1
      out[k+c]=Math.round((1-b)*((1-a)*s[p]+a*s[p+3])+b*((1-a)*s[p+4801]+a*s[p+4804]))
    }
    out[k+3]=255
  }
  // Controlled slatted light mask over the pier. It is a test layer,
  // independent of the hard shadows baked into the Shrine view.
  function light(i,j,out,k){
    let opacity=0
    if(section===1||section===4){
      const depth=j-54
      const x=(i-256)/(65+.65*depth)
      if(depth>0&&abs(x)<1){
        const s=1900/(depth+84)+x*1.3+t*4
        const d=abs(s-floor(s)-.5)
        opacity=Math.round(167*min(1,max(0,(.19-d)*35)))
      }
    }
    out[k]=out[k+1]=out[k+2]=0
    out[k+3]=opacity
  }
  const swing=sin(t*Math.PI*4-.65)
  const left=sword(117+41*swing,278-36*swing,.56+.52*swing,266,1)
  const right=sword(395-40*swing,272-29*swing,-.57-.5*swing,247,-1)
  function visibility(i,j,out,k){
    const value=section>=3?(left(i,j)||right(i,j)):0
    out[k]=value>>16;out[k+1]=(value>>8)&255;out[k+2]=value&255;out[k+3]=value?255:0
  }
  return {samplers:[material,light,visibility],cam}
}
function measure(){
  let last,total=0,temporal=0,n=0,counts=[0,0,0]
  return (result,ref)=>{
    if(!result)return {rmse:Math.sqrt(total/(n*W*H*3)),change:Math.sqrt(temporal/((n-1)*W*H*3)),tiles:counts.map(x=>x/n)}
    n++
    result.counts.forEach((c,i)=>counts[i]+=c)
    const e=new Int16Array(ref.length)
    for(let k=0;k<ref.length;k++){
      const d=e[k]=result.rgb[k]-ref[k]
      total+=d*d
      if(last)temporal+=(d-last[k])**2
    }
    last=e
  }
}
try{
  for(const [section,name] of ['still','shadow','turn','sparring','combined'].entries()){
    const a=measure(),b=measure(),c=measure(),d=measure(),guard=adaptiveMerit(true),learn=adaptiveMerit(),retain=retainBackground()
    for(let t=0;t<36;t++){
      const {samplers,cam}=scene(section,t/35)
      let calls=0
      const counted=samplers.map(f=>(x,y,d,k)=>{calls++;f(x,y,d,k)})
      const plan=coarseLayers(W,H,counted)
      assert.equal(calls,plan.base)
      retain(plan,cam,section)
      const fixed=resolveMerit(plan,counted,gas,'fixed')
      assert.equal(calls-plan.base,gas)
      const adaptive=learn(plan,counted,gas)
      assert.equal(calls-plan.base,2*gas)
      if(section===0||section===2)assert.equal(Buffer.compare(Buffer.from(fixed.rgb.buffer),Buffer.from(adaptive.rgb.buffer)),0)
      const contrast=resolveMerit(plan,counted,gas,'adaptive')
      assert.equal(calls-plan.base,3*gas)
      const bounded=guard(plan,counted,gas)
      assert.equal(calls-plan.base,4*gas)
      const ref=fullLayers(W,H,samplers)
      a(fixed,ref);b(adaptive,ref);c(contrast,ref);d(bounded,ref)
      streams.forEach((fd,i)=>writeSync(fd,[fixed.rgb,adaptive.rgb,ref][i]))
      if(section===0&&t===0){
        assert.equal(resolveMerit(plan,samplers,0,'adaptive').spent,0)
        assert.throws(()=>resolveMerit(plan,samplers,1,'fixed'))
      }
    }
    console.log(name,JSON.stringify([a(),b(),c(),d()]))
  }
}finally{streams.forEach(closeSync)}
