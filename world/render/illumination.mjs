// Opaque resident boxes, one directional sun. Evidence lives in receiver
// metres and survives lens changes. Only clipped shadows enter a frame.
import {GREYBOX_SUN} from '../../control/lib/graph/level/greybox-scene.js'
const sub=(a,b)=>a.map((x,i)=>x-b[i])
const dot=(a,b)=>a.reduce((s,x,i)=>s+x*b[i],0)
const eps=1e-8
function hull(points){
  points.sort(([x,y],[u,v])=>x-u||y-v)
  function chain(list){
    const out=[]
    for(const p of list){
      while(out.length>=2){
        const [x,y]=out.at(-2),[a,b]=out.at(-1)
        if((a-x)*(p[1]-y)>(b-y)*(p[0]-x))break
        out.pop()
      }
      out.push(p)
    }
    return out.slice(0,-1)
  }
  return chain(points).concat(chain(points.reverse()))
}
function clip(points,distance){
  const out=[]
  for(let i=0;i<points.length;i++){
    const a=points[i],b=points[(i+1)%points.length],u=distance(a),v=distance(b)
    if(u>=0)out.push(a)
    if((u<0)!==(v<0))out.push(a.map((x,j)=>x+(b[j]-x)*u/(u-v)))
  }
  return out
}
function chart(face){
  const [origin,b,,d]=face.corners,u=sub(b,origin),v=sub(d,origin)
  const w=Math.hypot(...u),h=Math.hypot(...v)
  return {origin,w,h,U:u.map(x=>x/w),V:v.map(x=>x/h),normal:face.normal}
}
// Parallel rays share the same intercept on z=0 at every height.
function extent(points,sun){
  let l=Infinity,r=-Infinity,b=Infinity,t=-Infinity
  for(const [x,y,z] of points){
    const u=x-z*sun[0]/sun[2],v=y-z*sun[1]/sun[2]
    l=Math.min(l,u);r=Math.max(r,u);b=Math.min(b,v);t=Math.max(t,v)
  }
  return {l,r,b,t}
}
function cast(box,{origin,w,h,U,V,normal},sun){
  // Clip the solid at the receiver plane before projecting along the light.
  const incidence=dot(normal,sun),points=[]
  let above=false
  const distance=p=>dot(normal,sub(p,origin))
  for(const face of box){
    for(const p of clip(face.corners,distance)){
      const t=distance(p)/incidence
      if(t>eps)above=true
      const local=p.map((x,i)=>x-origin[i]-t*sun[i])
      points.push([dot(local,U),dot(local,V)])
    }
  }
  if(!above)return
  let poly=hull(points)
  for(const fn of [p=>p[0],p=>w-p[0],p=>p[1],p=>h-p[1]])poly=clip(poly,fn)
  const edges=[]
  let area=0
  for(let i=0;i<poly.length;i++){
    const [x,y]=poly[i],[a,b]=poly[(i+1)%poly.length]
    area+=x*b-y*a
    if(Math.hypot(x-a,y-b)>1e-12)edges.push(y-b,a-x,x*b-y*a)
  }
  if(area<=eps||edges.length<9)return
  const xs=poly.map(p=>p[0]),ys=poly.map(p=>p[1])
  const l=Math.min(...xs),r=Math.max(...xs),b=Math.min(...ys),t=Math.max(...ys)
  const corners=[[l,b],[r,b],[r,t],[l,t]].map(([x,y])=>origin.map((o,i)=>o+x*U[i]+y*V[i]))
  return {caster:box[0].part,corners,bounds:[l,b,r,t],edges}
}

export function illumination(){
  let context,prior=new Map(),rows=new Map()
  return (frame,sun=GREYBOX_SUN)=>{
    const scope=JSON.stringify([frame.scope,frame.region,sun])
    const boxes=new Map(),keys=new Map(),next=new Map()
    for(const face of frame.packet.faces){
      if(!boxes.has(face.part))boxes.set(face.part,[])
      boxes.get(face.part).push(face)
    }
    const dirty=new Set(),spans=new Map()
    for(const [part,faces] of boxes){
      const key=JSON.stringify(faces.map(f=>[f.corners,f.normal]))
      spans.set(part,extent(faces.flatMap(f=>f.corners),sun))
      keys.set(part,key)
      if(scope!==context||prior.get(part)!==key)dirty.add(part)
    }
    // An unchanged row proves absence as well as presence. Keep only
    // positive intersections, and retire missing casters on every update.
    const order=new Map([...boxes.keys()].map((part,i)=>[part,i]))
    const stats={tested:0,reused:0,shadows:0,receivers:0}
    for(const face of frame.packet.faces){
      if(!face.surface||dot(face.normal,sun)<=eps)continue
      const saved=dirty.has(face.part)?null:rows.get(face.address)
      const row=new Map(),plane=chart(face),a=extent(face.corners,sun)
      if(saved){
        stats.reused+=boxes.size-1-dirty.size
        for(const [part,s] of saved)if(boxes.has(part)&&!dirty.has(part))row.set(part,s)
      }
      for(const part of saved?dirty:boxes.keys()){
        if(part===face.part)continue
        stats.tested++
        const b=spans.get(part)
        if(a.l>b.r||a.r<b.l||a.b>b.t||a.t<b.b)continue
        const shadow=cast(boxes.get(part),plane,sun)
        if(shadow)row.set(part,shadow)
      }
      next.set(face.address,row)
      if(row.size){
        stats.receivers++
        stats.shadows+=row.size
        face.shadows=JSON.parse(JSON.stringify([...row.values()].sort((x,y)=>order.get(x.caster)-order.get(y.caster))))
      }
    }
    context=scope
    prior=keys
    rows=next
    frame.illumination=stats
  }
}
