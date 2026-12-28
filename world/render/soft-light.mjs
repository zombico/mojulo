import {GREYBOX_SUN} from '../../control/lib/graph/level/greybox-scene.js'
import {materialize,axis} from '../../research/rendering-24a/harbour.mjs'
import {perspective} from '../eyes.mjs'
import {validateFrame} from './frame.mjs'

const dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2]
const delta=(a,b)=>a.map((x,i)=>x-b[i])
const unit=v=>v.map(x=>x/Math.hypot(...v))
const hex=s=>parseInt(s.slice(1),16)
function blend(a,b,t){
  let value=0
  for(const n of [16,8,0])value|=Math.round(((a>>n)&255)*(1-t)+((b>>n)&255)*t)<<n
  return value
}

// Resident blocks are upright boxes. Use the rounded top edges as local axes.
function blockers(faces){
  const groups=new Map()
  for(const f of faces){
    if(!groups.has(f.part))groups.set(f.part,[])
    groups.get(f.part).push(f)
  }
  return Array.from(groups,([part,group])=>{
    const top=group.find(f=>f.normal[2]===1)
    if(!top||group.length!==5)throw Error('Expected resident box')
    const [o,b,,d]=top.corners,points=group.flatMap(f=>f.corners)
    const axes=[unit(delta(b,o)),unit(delta(d,o)),[0,0,1]]
    const range=axis=>points.map(p=>dot(p,axis))
    const slabs=axes.map(a=>[a,Math.min(...range(a)),Math.max(...range(a))])
    const bounds=[[1,0,0],[0,1,0],[0,0,1]].map(a=>[Math.min(...range(a)),Math.max(...range(a))])
    return {part,slabs,bounds,key:JSON.stringify([part,slabs])}
  })
}
function hits(box,p,dir){
  let near=1e-6,far=Infinity
  for(const [a,lo,hi] of box.slabs){
    const x=dot(a,p),v=dot(a,dir)
    if(Math.abs(v)<1e-12){if(x<lo||x>hi)return false;continue}
    const s=(lo-x)/v,t=(hi-x)/v
    near=Math.max(near,Math.min(s,t))
    far=Math.min(far,Math.max(s,t))
    if(near>far)return false
  }
  return true
}
// Conservative envelope of all rays up to the block's highest point.
function possible({bounds},p,sun,radius){
  const dz=bounds[2][1]-p[2]
  if(dz<=0)return false
  for(let i=0;i<2;i++){
    if(p[i]+Math.max(0,sun[i]+radius)*dz<bounds[i][0]||
       p[i]+Math.min(0,sun[i]-radius)*dz>bounds[i][1])return false
  }
  return true
}
function direction(n,sun,radius){
  let r=0
  for(let a=n+1,f=.5;a;a>>=1,f/=2)r+=f*(a&1)
  const angle=n*2.399963229728653,offset=radius*Math.sqrt(r)
  return [sun[0]+offset*Math.cos(angle),sun[1]+offset*Math.sin(angle),1]
}

// One viewer, one previous frame. History records occlusion only, never RGB.
export function softLight({step=.04,radius=.19}={}){
  if(!Number.isFinite(step)||step<=0||!Number.isFinite(radius)||radius<0)throw RangeError('Invalid emitter')
  let history=new Map(),oldScope
  return (frame,{field,rill,work},{rays=2,direction:light=GREYBOX_SUN}={})=>{
    if(!Number.isSafeInteger(rays)||rays<1||rays>64||light.length!==3||
      !light.every(Number.isFinite)||light[2]<=0)throw RangeError('Invalid lighting request')
    const packet=validateFrame(frame),boxes=blockers(packet.faces)
    const sun=[light[0]/light[2],light[1]/light[2],1]
    const scope=JSON.stringify([frame.region,frame.scope,sun])
    const rows=new Map(),next=new Map(),stats={sites:0,reused:0,retained:0,spent:0,invalid:0}
    const faces=packet.faces.map(f=>({...f,shadows:undefined}))
    const base=materialize({...packet,faces},field,rill,undefined,work)
    for(const f of faces){
      if(!f.surface||!f.ambient||dot(f.normal,sun)<=0)continue
      const [o,b,,d]=f.corners,U=delta(b,o),V=delta(d,o)
      const w=Math.hypot(...U),h=Math.hypot(...V)
      const key=JSON.stringify([f.address,f.corners])
      if(next.has(key))throw Error('Duplicate surface')
      const previous=oldScope===scope?history.get(key):null,cells=new Map()
      next.set(key,cells)
      const u=axis(o,b),v=axis(o,d)
      rows.set(f,(x,y,z)=>{
        const i=Math.floor(u(x,y,z)/step),j=Math.floor(v(x,y,z)/step),id=i+','+j
        let cell=cells.get(id)
        if(cell)return cell.blocked/cell.count
        const s=Math.min(1,Math.max(0,(i+.5)*step/w)),t=Math.min(1,Math.max(0,(j+.5)*step/h))
        const p=o.map((a,k)=>a+s*U[k]+t*V[k])
        const local=boxes.filter(box=>box.part!==f.part&&possible(box,p,sun,radius))
        const deps=JSON.stringify(local.map(box=>box.key))
        const old=previous?.get(id)
        cell={deps,count:0,blocked:0}
        if(old?.deps===deps){
          cell={...old}
          stats.reused++
          stats.retained+=old.count
        }else if(old)stats.invalid++
        const end=Math.min(64,cell.count+rays)
        for(;cell.count<end;cell.count++){
          const dir=direction(cell.count,sun,radius)
          if(local.some(box=>hits(box,p,dir)))cell.blocked++
          stats.spent++
        }
        stats.sites++
        cells.set(id,cell)
        return cell.blocked/cell.count
      })
    }
    const image=perspective({...base,deferred:true,sampleSurface(f,x,y,z,footprint,color,k){
      const get=rows.get(f)
      if(get)color=blend(color,hex(f.ambient),get(x,y,z))
      return base.sampleSurface(f,x,y,z,footprint,color,k)
    }})
    history=next
    oldScope=scope
    return {...image,stats}
  }
}
