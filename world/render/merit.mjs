import {perspective} from '../eyes.mjs'
import {axis} from '../../research/rendering-24a/harbour.mjs'

// Gas buys optional surface detail. Never budget geometry, occlusion,
// direct visibility or interaction. Each token admits one 12.5 cm square.
export function checkGas(gas){
  if(gas!==Infinity&&(!Number.isSafeInteger(gas)||gas<0))throw Error('Invalid observation budget')
}

function visible(packet,rows,changed){
  const {width,height}=packet.viewBox
  const pixels=new Uint32Array(width*height),patches=[null]
  const charts=new Map()
  for(const [i,f] of packet.faces.entries()){
    if(!f.surface)continue
    const [a,b,,d]=f.corners
    charts.set(f,{id:i+1,u:axis(a,b),v:axis(a,d),row:rows.get(f.address),
      changed:changed.has(f.part),seen:new Map()})
  }
  // Same clipped depth winners as the reference renderer. No grain,
  // deposit, shadow or colour sampling in this prepass.
  perspective({...packet,deferred:true,visibilityOnly:true,sampleSurface(f,x,y,z,footprint,_,k){
    const c=charts.get(f)
    if(!c||footprint*85>=1)return
    const u=Math.floor(c.u(x,y,z)*8),v=Math.floor(c.v(x,y,z)*8)
    const key=u+v*1048576
    let p=c.seen.get(key)
    if(!p){
      p={index:patches.length,id:c.id,part:f.part,key,row:c.row,count:0,peak:0,
        ready:c.row.paid.has(key),changed:c.changed}
      c.seen.set(key,p)
      patches.push(p)
    }
    pixels[k]=p.index
    p.count++
    const dx=2*(k%width+.5)/width-1,dy=2*(Math.floor(k/width)+.5)/height-1
    const gaze=Math.max(0,1-dx*dx-dy*dy)
    p.peak=Math.max(p.peak,4*gaze+2*(1-85*footprint))
  }})
  return {patches,pixels}
}

export function meritField(){
  let rows=new Map(),view,unfinished=false,active=false
  return (packet,delta,gas,reset=false,device=false,diagnostic=false)=>{
    checkGas(gas)
    const enabled=gas!==Infinity,transition=enabled!==active
    const previousDebt=unfinished
    if(reset||transition){rows=new Map();view=undefined;unfinished=false}
    active=enabled
    const {width,height}=packet.viewBox
    const full=reason=>({...delta,reason,rects:[],mask:undefined,box:undefined,redraw:width*height,reuse:0})
    if(!enabled)return {delta:transition?full('quality'):delta}
    if(!view||delta.reason!=='unchanged'){
      const next=new Map()
      for(const f of packet.faces){
        if(!f.surface)continue
        const stamp=JSON.stringify([f.corners,f.group,f.surface])
        const old=rows.get(f.address)
        next.set(f.address,old?.stamp===stamp?old:{stamp,paid:new Set(),age:new Map()})
      }
      rows=next
      view=visible(packet,rows,new Set(delta.parts.filter(p=>p.reasons.includes('pose')).map(p=>p.part)))
    }
    const {patches,pixels}=view,queue=[]
    let retained=0
    for(let i=1;i<patches.length;i++){
      const p=patches[i]
      if(p.ready){retained++;continue}
      const age=p.row.age.get(p.key)??0
      p.score=p.peak+Math.min(3,Math.log2(p.count)/3)+(p.changed?3:0)+age*.5
      queue.push(p)
    }
    queue.sort((a,b)=>b.score-a.score||a.index-b.index)
    const fresh=new Set()
    const spent=Math.min(gas,queue.length),byPart=new Map()
    for(const [i,p] of queue.entries()){
      if(i<spent){
        fresh.add(p.index)
        p.ready=true
        p.row.paid.add(p.key)
        p.row.age.delete(p.key)
        byPart.set(p.part,(byPart.get(p.part)??0)+1)
      }else p.row.age.set(p.key,(p.row.age.get(p.key)??0)+1)
    }
    unfinished=queue.length>spent
    if(transition&&!reset)delta=full('quality')
    else if(previousDebt&&!reset&&(spent||delta.reason!=='unchanged'))
      delta=full(delta.reason==='unchanged'?'refine':delta.reason)
    const grants=unfinished?new Uint16Array(width*height):null
    const mask=!device&&delta.reason==='refine'?new Uint8Array(width*height):null
    const field=diagnostic?new Uint8Array(width*height):undefined
    let deferredSamples=0,redraw=0
    if(grants||mask||field)for(let k=0;k<pixels.length;k++){
      const p=patches[pixels[k]]
      if(!p)continue
      if(p.ready){
        if(grants)grants[k]=p.id
        const funded=fresh.has(p.index)
        if(field)field[k]=funded?2:1
        if(mask&&funded){mask[k]=1;redraw++}
      }else{
        if(field)field[k]=3
        deferredSamples++
      }
    }
    if(mask)delta={...delta,mask,redraw,reuse:width*height-redraw}
    const merit={gas,spent,remaining:gas-spent,retained,deferred:queue.length-spent,
      deferredSamples,awards:[...byPart].sort((a,b)=>b[1]-a[1])}
    return {delta,merit,grants,field}
  }
}
