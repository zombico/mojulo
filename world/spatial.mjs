import harbour from './harbour-recipe.json' with {type:'json'}
export const eyePoint=(feet,body)=>[feet[0],feet[1],feet[2]+body.height*.91]
// Labels only. No names, sketch refs or starter dimensions drive collision.
const names=['Quay','Pier','Landing','Tower','Gallery','Lantern','Roof','Crate','Bollard','Lamp']
function label(p,index){
  const b=p.blocks[index]
  return p.starter&&names[index]?names[index]:((b.tone||'floor')+' block '+(index+1))
}
// 3.3 greybox coordinates are metres, Z up, with XY at the footprint centre.
// This solver handles level decks. A step crosses one continuous segment.
const eps=1e-8
const finite=n=>Number.isFinite(n)&&Math.abs(n)<=1e6
const point=p=>Array.isArray(p)&&p.length===3&&p.every(finite)
const same=(a,b)=>a.every((v,i)=>Math.abs(v-b[i])<eps)
const mix=(a,b,t)=>a.map((v,i)=>v+(b[i]-v)*t)
const floor=b=>!b.tone||b.tone==='floor'
function frame(b){
  const angle=((b.turn??0)%360)*Math.PI/180,c=Math.cos(angle),s=Math.sin(angle)
  const [x,y,z]=b.at,[w,d,h]=b.size
  return {w:w/2,d:d/2,h,z,local:([X,Y,Z])=>[(X-x)*c+(Y-y)*s,(Y-y)*c-(X-x)*s,Z-z],
    world:([u,v,t])=>[x+u*c-v*s,y+u*s+v*c,z+t]}
}
function place(d,at){
  const pin=d.regions[at]==='place'&&d.recipes?.[at]
  if(pin?.kind!=='greybox'||pin.layout===false)return
  const blocks=pin.manifest.blocks
  const decks=blocks.filter(floor)
  if(!decks.length)return
  const start=frame(decks[0]),pier=frame(decks[1]??decks[0])
  const origin=pin.layout?.origin??start.world([0,0,start.h])
  // A second floor serves as a pier. Explicit gates override this default.
  const gates=pin.layout?.gates??{}
  const gate=to=>Object.hasOwn(gates,to)?gates[to]:pier.world([0,Math.max(0,pier.d-.3),pier.h])
  const starter=blocks.length>=names.length&&blocks.slice(0,names.length).every((b,i)=>same(b.size,harbour.blocks[i].size))
  return {blocks,boxes:blocks.map(frame),origin,gate,starter}
}
export function validateLayout(pin){
  const l=pin.layout
  if(l===undefined||l===false)return
  if(!l||typeof l!=='object'||Array.isArray(l)||pin.kind!=='greybox'||
    (l.origin!==undefined&&!point(l.origin))||
    (l.gates!==undefined&&(!l.gates||typeof l.gates!=='object'||Array.isArray(l.gates)||
      !Object.values(l.gates).every(point))))throw Error('Invalid greybox layout')
}

// Intersect a finite segment with axis-aligned slabs in the block's own frame.
function clip(a,b,lo,hi){
  let enter=0,leave=1
  for(let i=0;i<lo.length;i++){
    const v=b[i]-a[i]
    if(Math.abs(v)<eps){
      if(a[i]<lo[i]-eps||a[i]>hi[i]+eps)return
    }else{
      const l=(lo[i]-a[i])/v,h=(hi[i]-a[i])/v
      enter=Math.max(enter,Math.min(l,h))
      leave=Math.min(leave,Math.max(l,h))
      if(enter>leave+eps)return
    }
  }
  return [enter,leave]
}
// Sweeping a round body against a rectangle gives two strips and four circles.
// Check all of them so a long step cannot skip a thin wall or snag a clear corner.
function contact(a,b,w,d,r){
  let first=Math.min(clip(a,b,[-w-r,-d],[w+r,d])?.[0]??Infinity,
    clip(a,b,[-w,-d-r],[w,d+r])?.[0]??Infinity)
  const dx=b[0]-a[0],dy=b[1]-a[1],length=dx*dx+dy*dy
  for(const x of [-w,w])for(const y of [-d,d]){
    const u=a[0]-x,v=a[1]-y,c=u*u+v*v-r*r
    if(c<=0)return 0
    const dot=u*dx+v*dy,disc=dot*dot-length*c
    if(length>0&&dot<0&&disc>=0)first=Math.min(first,(-dot-Math.sqrt(disc))/length)
  }
  return first
}
function sweep(p,start,end,body){
  if(Math.abs(start[2]-end[2])>eps)return {blocked:'Different floor height',stop:start}
  const spans=[]
  let t=Infinity,block
  for(const [i,box] of p.boxes.entries()){
    const a=box.local(start),b=box.local(end),{w,d,h}=box
    if(floor(p.blocks[i])&&Math.abs(a[2]-h)<eps){
      const span=clip(a,b,[-w,-d],[w,d])
      if(span)spans.push(span)
    }
    if(a[2]>=h-eps||a[2]+body.height<=eps)continue
    const hit=contact(a,b,w,d,body.radius)
    if(hit<t){t=hit;block=i+1}
  }
  let covered=-1
  for(const [lo,hi] of spans.sort((a,b)=>a[0]-b[0])){
    if(lo>Math.max(0,covered)+eps)break
    covered=Math.max(covered,hi)
  }
  if(covered<1-eps&&covered<t)return {blocked:'Gap in floor',stop:mix(start,end,Math.max(0,covered))}
  if(t<=1){
    const b=p.blocks[block-1]
    return {block,blocked:'Blocked by '+label(p,block-1)+' at '+b.at.join(', ')+' m',stop:mix(start,end,t)}
  }
  return {blocked:null}
}
function bodyOf(s){
  const e=s.definition.embodiment
  const scale=e?.bodies[s.physical?.fits[s.definition.resident]]?.scale??1
  return {radius:.3*scale,height:1.7*scale}
}
function position(s,p){
  return s.motion?.position??p.origin
}
function describe(s,p,at,start,end){
  return {at,start,end,digest:s.definition.recipes[at].digest,...sweep(p,start,end,bodyOf(s))}
}
function route(s,to){
  const d=s.definition,a=place(d,s.at),b=place(d,to)
  const parts=[]
  if(a)parts.push(describe(s,a,s.at,position(s,a),a.gate(to)))
  if(b)parts.push(describe(s,b,to,b.gate(s.at),b.origin))
  return parts
}
function senses(p,feet,body,actor){
  const eye=eyePoint(feet,body)
  const hand=[feet[0],feet[1],feet[2]+body.height*.62]
  const clamp=(v,lo,hi)=>Math.min(hi,Math.max(lo,v))
  return p.boxes.flatMap((b,i)=>{
    if(floor(p.blocks[i]))return []
    const [x,y,z]=b.local(hand)
    const near=b.world([clamp(x,-b.w,b.w),clamp(y,-b.d,b.d),clamp(z,0,b.h)])
    const distance=Math.hypot(...near.map((n,j)=>n-hand[j]))
    const clear=(a,target)=>!p.boxes.some((o,k)=>k!==i&&
      clip(o.local(a),o.local(target),[-o.w,-o.d,0],[o.w,o.d,o.h]))
    return [{block:i+1,label:label(p,i),distance,visible:clear(eye,b.world([0,0,b.h/2])),
      reachable:(actor?.hands??2)>0&&distance<=(actor?.reach??.65)&&clear(hand,near)}]
  })
}
export function spatialView(s,context){
  if(!s.definition.recipes)return
  const p=place(s.definition,s.at)
  const paths=context.exits.flatMap(to=>{
    const parts=route(s,to)
    if(!parts.length)return []
    const local=parts.find(a=>a.at===s.at),obstacle=parts.find(a=>a.blocked)
    const previous=s.motion?.history.findLast(e=>e.from===s.at&&e.to===to&&
      e.parts.length===parts.length&&e.parts.every((a,i)=>same(a.start,parts[i].start)&&same(a.end,parts[i].end)))
    return [{to,blocked:obstacle?.blocked??null,previous:previous?.tick??null,
      ...(local?{end:local.end,stop:local.stop??null,block:local.block??null}:{})}]
  })
  if(!p&&!paths.length)return
  context.space={paths}
  if(!p)return
  const feet=position(s,p),body=bodyOf(s)
  const moves=[['North',0,1],['South',0,-1],['East',1,0],['West',-1,0]].map(([label,x,y])=>{
    const end=[feet[0]+x,feet[1]+y,feet[2]]
    return {label,x:end[0],y:end[1],blocked:sweep(p,feet,end,body).blocked}
  })
  Object.assign(context.space,{position:feet,body,moves,
    objects:senses(p,feet,body,context.embodiment?.actors[context.resident])})
}
export function traverse(s,c){
  const moving=c.op==='move',to=moving?s.at:c.to
  const p=place(s.definition,s.at)
  let parts,next
  if(moving){
    if(!p||!finite(c.x)||!finite(c.y))throw Error('Move requires a greybox floor and finite X and Y')
    const start=position(s,p)
    next=[c.x,c.y,start[2]]
    if(same(start,next))throw Error('Already there')
    parts=[describe(s,p,s.at,start,next)]
  }else{
    parts=route(s,to)
    if(!parts.length)return
    next=place(s.definition,to)?.origin
  }
  const obstacle=parts.find(a=>a.blocked)
  if(obstacle)throw Error(obstacle.blocked)
  const history=s.motion?.history??[]
  history.push({tick:s.tick+1,from:s.at,to,parts:parts.map(({at,start,end,digest})=>({at,start,end,digest}))})
  s.motion={history,...(next?{position:next}:{})}
}
export function spatialSummary(space){
  if(!space)return []
  const lines=[]
  if(space.position)lines.push('Position · '+space.position.map(v=>Number(v.toFixed(2))).join(', ')+' m')
  for(const p of space.paths){
    lines.push(p.to+' · '+(p.blocked??'Geometry clear')+(p.previous?' · Crossed on turn '+p.previous:''))
  }
  const near=space.objects?.filter(b=>b.reachable).map(b=>b.label)
  if(near?.length)lines.push('Within reach · '+near.join(', '))
  return lines
}
export function checkFooting(s){
  const p=place(s.definition,s.at)
  if(!p&&!s.motion?.position)return
  const feet=p&&position(s,p)
  if(!p||sweep(p,feet,feet,bodyOf(s)).blocked)
    throw Error('Keep a clear floor under the resident')
}
export function validateMotion(s){
  if(s.motion===undefined)return
  const m=s.motion
  const fail=()=>{throw Error('Invalid spatial history')}
  const exact=(o,keys)=>o&&typeof o==='object'&&!Array.isArray(o)&&
    Object.keys(o).length===keys.length&&keys.every(k=>Object.hasOwn(o,k))
  if(!m||!exact(m,m.position===undefined?['history']:['history','position'])||!Array.isArray(m.history)||!m.history.length||m.history.length>s.tick)fail()
  let tick=0
  for(const e of m.history){
    if(!exact(e,['tick','from','to','parts'])||!Number.isInteger(e.tick)||e.tick<=tick||e.tick>s.tick||
      ![e.from,e.to].every(k=>typeof k==='string'&&/^[A-Za-z][A-Za-z0-9_-]{0,63}$/.test(k))||
      !Array.isArray(e.parts)||!e.parts.length||e.parts.length>2||e.parts.some(a=>!exact(a,['at','start','end','digest'])||typeof a.digest!=='string'||
        ![e.from,e.to].includes(a.at)||!point(a.start)||!point(a.end)||!/^sha256:[a-f0-9]{64}$/.test(a.digest)))fail()
    if(e.from===e.to&&(e.parts.length!==1||same(e.parts[0].start,e.parts[0].end)))fail()
    if(e.parts.length===2&&(e.parts[0].at!==e.from||e.parts[1].at!==e.to))fail()
    tick=e.tick
  }
  const last=m.history.at(-1)
  if((last.parts.at(-1).at===last.to)!==(m.position!==undefined))fail()
  if(m.position!==undefined){
    const e=last
    if(!point(m.position)||e.to!==s.at||!same(m.position,e.parts.at(-1).end))fail()
    checkFooting(s)
  }
}
