import {perspective} from '../eyes.mjs'
import {axis} from '../../research/rendering-24a/harbour.mjs'

// Gas buys optional surface detail. Never budget geometry, occlusion,
// direct visibility or interaction. Each token admits one 12.5 cm square.
export function checkGas(gas){
  if(gas!==Infinity&&(!Number.isSafeInteger(gas)||gas<0))throw Error('Invalid observation budget')
}

// Optional latency policy. Numeric caps remain hard. A warm repair or
// still view uses cached full detail. High unmet demand can keep the gate
// active on a subsequent camera change. Never run a prepass just to decide.
export function adaptiveGas(work,change,cold,previous,area,camera){
  if(!work?.reuse||work.n<64)return Infinity
  if(cold||!previous&&change.reason==='camera')return 512
  // Recheck demand after travelling a full chart period or turning at least
  // half a field of view since the last measurement. Small moves accumulate.
  if(change.reason==='camera'&&camera&&previous?.camera){
    const origin=previous.camera
    const offset=(a,b)=>a.map((x,i)=>x-b[i])
    const a=offset(origin.lookAt,origin.cameraPosition)
    const b=offset(camera.lookAt,camera.cameraPosition)
    const dot=a.reduce((sum,x,i)=>sum+x*b[i],0)
    if(Math.hypot(...offset(origin.cameraPosition,camera.cameraPosition))>=2||
      dot<=Math.hypot(...a)*Math.hypot(...b)*Math.cos(camera.horizontalFov*Math.PI/360))return 512
  }
  return change.reason==='camera'&&previous?.cacheAware&&
    previous.missSamples>previous.hitSamples&&previous.deferredSamples>area/4?512:Infinity
}

function visible(packet,rows,changed,cache,raster,list){
  let hitSamples=0,missSamples=0
  const texel=x=>Math.min(511,Math.floor((x-Math.floor(x))*512))
  const {width,height}=packet.viewBox
  const pixels=new Uint32Array(width*height),patches=[null]
  // Keep addresses for outstanding pixels so a still refinement does not
  // need another depth pass. The all-ones sentinel marks free, resolved hits.
  const keys=cache&&!list?new Uint32Array(pixels.length):null
  const peaks=cache&&!list?new Float32Array(pixels.length):null
  const charts=new Map()
  for(const [i,f] of packet.faces.entries()){
    if(!f.surface)continue
    const [a,b,,d]=f.corners
    charts.set(f,{id:i+1,offset:f.group==='greybox:prop'?262144:0,u:raster?null:axis(a,b),v:raster?null:axis(a,d),row:rows.get(f.address),
      changed:changed.has(f.part),seen:new Map()})
  }
  function demand(f,a,b,footprint,k){
    const c=charts.get(f)
    const u=Math.floor(a*8),v=Math.floor(b*8)
    const key=u+v*1048576
    let p=c.seen.get(key)
    if(!p){
      p={index:patches.length,id:c.id,part:f.part,key,row:c.row,count:0,peak:0,
        ready:!cache&&c.row.paid.has(key),changed:c.changed}
      c.seen.set(key,p)
      patches.push(p)
    }
    if(cache){
      const address=c.offset+texel(a/2)+512*texel(b/2)
      if(Number.isFinite(cache[address])){
        pixels[k]=0xffffffff
        hitSamples++
        return
      }
      if(list)list.key=address
      else keys[k]=address
      missSamples++
    }
    pixels[k]=p.index
    p.count++
    const dx=2*(k%width+.5)/width-1,dy=2*(Math.floor(k/width)+.5)/height-1
    const gaze=Math.max(0,1-dx*dx-dy*dy)
    const priority=4*gaze+2*(1-85*footprint)
    if(list)list.priority=priority
    else if(cache)peaks[k]=priority
    p.peak=Math.max(p.peak,priority)
    return !p.ready
  }
  if(raster)raster(demand)
  else perspective({...packet,deferred:true,visibilityOnly:true,sampleSurface(f,x,y,z,footprint,_,k){
    const c=charts.get(f)
    if(c&&footprint*85<1)demand(f,c.u(x,y,z),c.v(x,y,z),footprint,k)
  }})
  return {patches,pixels,hitSamples,missSamples,keys,peaks}
}

// A grant can fill another face's outstanding address. Restore those
// pixels for free and rank only the remaining miss coverage.
function refresh(view,cache,mask,list){
  const {patches,pixels,keys,peaks}=view
  view.hitSamples+=view.missSamples
  view.missSamples=0
  for(let i=1;i<patches.length;i++){
    patches[i].count=patches[i].peak=0
  }
  let freed=0
  for(let i=0,n=list?list.count:pixels.length;i<n;i++){
    const page=list?.pages[i>>11],slot=i&2047
    const k=page?page.pixel[slot]:i
    const p=patches[pixels[k]]
    if(!p||p.ready)continue
    if(Number.isFinite(cache[page?page.key[slot]:keys[k]])){
      pixels[k]=0xffffffff
      if(mask)mask[k]=1
      freed++
    }else{
      p.count++
      p.peak=Math.max(p.peak,page?page.peak[slot]:peaks[k])
      view.missSamples++
    }
  }
  view.hitSamples-=view.missSamples
  return freed
}

export function meritField(){
  let rows=new Map(),view,unfinished=false,active=false,aware=false
  return (packet,delta,gas,reset=false,device=false,diagnostic=false,cache,raster,list)=>{
    checkGas(gas)
    const enabled=gas!==Infinity,transition=enabled!==active||aware!==!!cache
    aware=!!cache
    const previousDebt=unfinished
    if(reset||transition){rows=new Map();view=undefined;unfinished=false}
    active=enabled
    const {width,height}=packet.viewBox
    const full=reason=>({...delta,reason,rects:[],mask:undefined,box:undefined,redraw:width*height,reuse:0})
    if(!enabled)return {delta:transition?full('quality'):delta}
    let repair,freed=0
    if(cache&&view&&delta.reason==='unchanged'&&previousDebt){
      if(!list)repair=new Uint8Array(width*height)
      freed=refresh(view,cache,repair,list)
    }
    const rebuild=!view||delta.reason!=='unchanged'
    if(rebuild){
      const next=new Map()
      for(const f of packet.faces){
        if(!f.surface)continue
        const stamp=JSON.stringify([f.corners,f.group,f.surface])
        const old=rows.get(f.address)
        next.set(f.address,old?.stamp===stamp?old:{stamp,paid:new Set(),age:new Map()})
      }
      rows=next
      view=visible(packet,rows,new Set(delta.parts.filter(p=>p.reasons.includes('pose')).map(p=>p.part)),cache,raster,list)
    }
    if(cache&&!previousDebt&&delta.reason==='unchanged'&&!transition&&!reset){
      view.hitSamples+=view.missSamples
      view.missSamples=0
    }
    const {patches,pixels}=view,queue=[]
    let retained=0
    for(let i=1;i<patches.length;i++){
      const p=patches[i]
      if(cache&&!p.count){p.ready=true;p.row.age.delete(p.key)}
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
        if(!cache)p.row.paid.add(p.key)
        p.row.age.delete(p.key)
        byPart.set(p.part,(byPart.get(p.part)??0)+1)
      }else p.row.age.set(p.key,(p.row.age.get(p.key)??0)+1)
    }
    unfinished=queue.length>spent
    if(transition&&!reset)delta=full('quality')
    else if(previousDebt&&!reset&&(cache||spent||delta.reason!=='unchanged'))
      delta=full(delta.reason==='unchanged'?'refine':delta.reason)
    const grants=unfinished&&!list?new Uint16Array(width*height):null
    const mask=repair??(!list&&!device&&!cache&&delta.reason==='refine'?new Uint8Array(width*height):null)
    const field=diagnostic?new Uint8Array(width*height):undefined
    let deferredSamples=0,redraw=freed
    if(list){
      for(let i=0;i<queue.length;i++){
        if(i<spent)redraw+=queue[i].count
        else deferredSamples+=queue[i].count
      }
      if(delta.reason==='refine')delta={...delta,redraw,reuse:width*height-redraw}
    }
    if(grants||mask||field)for(let k=0;k<pixels.length;k++){
      if(pixels[k]===0xffffffff){
        if(grants)grants[k]=1
        if(field)field[k]=1
        continue
      }
      const p=patches[pixels[k]]
      if(!p)continue
      if(p.ready){
        if(grants)grants[k]=p.id
        const funded=fresh.has(p.index)
        if(field)field[k]=funded?2:1
        if(mask&&funded){mask[k]=1;redraw++}
      }else{
        if(field)field[k]=3
        if(!list)deferredSamples++
      }
    }
    if(mask)delta={...delta,mask,redraw,reuse:width*height-redraw}
    const merit={...(cache?{cacheAware:true,hitSamples:view.hitSamples,missSamples:view.missSamples}:{}),gas,spent,remaining:gas-spent,retained,deferred:queue.length-spent,
      deferredSamples,awards:[...byPart].sort((a,b)=>b[1]-a[1])}
    return {delta,merit,grants,field,patches,pixels,prepass:rebuild&&!raster}
  }
}
