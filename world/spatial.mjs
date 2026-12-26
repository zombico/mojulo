import {extension} from './humanji.mjs'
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
export function placedBlocks(s,at){
  const pin=s.definition.recipes[at]
  const blocks=pin.manifest.blocks.slice()
  for(const e of s.motion?.handling??[]){
    if(e.at!==at||e.digest!==pin.digest||!e.direction)continue
    const i=e.block-1
    blocks[i]=displaced(blocks[i],e.direction)
  }
  return blocks
}
function place(s,at){
  const d=s.definition
  const pin=d.regions[at]==='place'&&d.recipes?.[at]
  if(pin?.kind!=='greybox'||pin.layout===false)return
  const blocks=placedBlocks(s,at)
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
  const a=place(s,s.at),b=place(s,to)
  const parts=[]
  if(a)parts.push(describe(s,a,s.at,position(s,a),a.gate(to)))
  if(b)parts.push(describe(s,b,to,b.gate(s.at),b.origin))
  return parts
}
function senses(p,feet,body,actor,only){
  const eye=eyePoint(feet,body)
  const hand=[feet[0],feet[1],feet[2]+body.height*.62]
  const clamp=(v,lo,hi)=>Math.min(hi,Math.max(lo,v))
  return p.boxes.flatMap((b,i)=>{
    if((only!==undefined&&only!==i)||floor(p.blocks[i]))return []
    const [x,y,z]=b.local(hand)
    const near=b.world([clamp(x,-b.w,b.w),clamp(y,-b.d,b.d),clamp(z,0,b.h)])
    const distance=Math.hypot(...near.map((n,j)=>n-hand[j]))
    const clear=(a,target)=>!p.boxes.some((o,k)=>k!==i&&
      clip(o.local(a),o.local(target),[-o.w,-o.d,0],[o.w,o.d,o.h]))
    return [{block:i+1,label:label(p,i),distance,visible:clear(eye,b.world([0,0,b.h/2])),
      reachable:(actor?.hands??2)>0&&distance<=(actor?.reach??.65)&&clear(hand,near)}]
  })
}
// A grip lasts until the next paid action. Record relative actions, never
// caller-supplied destinations. Reapply them only to the matching snapshot.
const directions={east:[1,0],west:[-1,0],north:[0,1],south:[0,-1]}
function displaced(b,direction){
  const [x,y,z]=b.at,[dx,dy]=directions[direction]
  return {...b,movable:true,turn:0,at:[x+.85*dx,y+.85*dy,z]}
}
function movable(p,i){
  const b=p.blocks[i]
  if(!b||floor(b))return false
  // Phase 18/19 harbour saves predate the flag. Only migrate the original
  // crate slot in a matching harbour. Explicit false always locks a block.
  return b.movable??(p.starter&&i===7&&b.tone==='wall'&&b.turn===15&&
    p.blocks.slice(0,10).every((v,j)=>v.tone===harbour.blocks[j].tone))
}
// Cover the entire swept support rectangle by the union of level deck tiles.
// Subdivide at every tile boundary, including seams between adjacent decks.
function supported(p,x,y,z,w,d){
  const decks=p.blocks.filter(b=>floor(b)&&!(b.turn%180)&&Math.abs(b.at[2]+b.size[2]-z)<eps)
    .map(({at:[u,v],size:[a,b]})=>[u-a/2,u+a/2,v-b/2,v+b/2])
    .filter(([a,b,c,e])=>b>x-w&&a<x+w&&e>y-d&&c<y+d)
  const edges=[x-w,x+w,...decks.flatMap(([a,b])=>[a,b]).filter(a=>a>x-w&&a<x+w)].sort((a,b)=>a-b)
  for(let i=1;i<edges.length;i++){
    if(edges[i]-edges[i-1]<eps)continue
    const mid=(edges[i]+edges[i-1])/2
    let top=y-d
    for(const [a,b,c,e] of decks.filter(([a,b])=>a<=mid&&mid<=b).sort((a,b)=>a[2]-b[2])){
      if(c>top+eps)break
      top=Math.max(top,e)
    }
    if(top<y+d-eps)return false
  }
  return true
}
function clearance(p,i,feet,body,x,y,w,d){
  const b=p.blocks[i],z=b.at[2]
  // Keep the centre of mass over deck with a 10 cm margin on every
  // side (or the full half-width for small blocks). Edges may overhang.
  const [cx,cy]=b.at
  const supportX=Math.abs(x-cx)+Math.min(.1,b.size[0]/2)
  const supportY=Math.abs(y-cy)+Math.min(.1,b.size[1]/2)
  if(!supported(p,x,y,z,supportX,supportY))return 'Needs a level deck'
  if(Math.hypot(Math.max(0,Math.abs(x-feet[0])-w),Math.max(0,Math.abs(y-feet[1])-d))<=body.radius)return 'Stand clear'
  for(const [k,o] of p.blocks.entries()){
    if(k===i||o.at[2]+o.size[2]<=z+eps||o.at[2]>=z+b.size[2]-eps)continue
    // Separating axes of the slide envelope and the obstacle.
    const a=(o.turn??0)*Math.PI/180,c=Math.abs(Math.cos(a)),s=Math.abs(Math.sin(a))
    const box=p.boxes[k],[u,v]=box.local([x,y,z])
    if(Math.abs(x-o.at[0])<w+c*box.w+s*box.d&&Math.abs(y-o.at[1])<d+s*box.w+c*box.d&&
      Math.abs(u)<box.w+c*w+s*d&&Math.abs(v)<box.d+s*w+c*d)return 'Blocked by '+label(p,k)
  }
}
function gripReason(p,i,feet,body,actor){
  if(!movable(p,i))return 'Fixed or missing block'
  if(actor?.hands===0)return 'Needs a hand'
  if(Math.abs(p.blocks[i].at[2]-feet[2])>eps)return 'Different level'
  const obj=senses(p,feet,body,actor,i)[0]
  if(!obj.visible)return 'Out of sight'
  if(!obj.reachable)return 'Out of reach'
}
function slideReason(p,i,feet,body,actor,direction){
  const b=p.blocks[i],next=displaced(b,direction)
  const [x,y]=b.at,[u,v]=next.at,{w,d}=p.boxes[i]
  if(b.turn%360){
    // Conservative rectangle around the turning footprint, then an exact
    // rectangular sweep along one axis. No tunnelling through thin props.
    const arc=Math.abs(b.turn%360)*Math.PI/180
    function extent(a,b){
      const t=Math.min(arc,Math.atan2(b,a))
      return a*Math.cos(t)+b*Math.sin(t)
    }
    const blocked=clearance(p,i,feet,body,x,y,extent(w,d),extent(d,w))
    if(blocked)return blocked
  }
  const blocked=clearance(p,i,feet,body,(x+u)/2,(y+v)/2,w+Math.abs(u-x)/2,d+Math.abs(v-y)/2)
  if(blocked)return blocked
  const end={...p,blocks:p.blocks.slice(),boxes:p.boxes.slice()}
  end.blocks[i]=next
  end.boxes[i]=frame(next)
  return gripReason(end,i,feet,body,actor)
}
function options(s,p,feet,body,actor){
  const last=s.motion?.handling?.at(-1)
  const held=last?.tick===s.tick&&last.at===s.at&&!last.direction&&last.digest===s.definition.recipes[s.at].digest&&last.revision===s.authorRevision
  const interactions=[]
  for(const i of p.blocks.keys()){
    if(!movable(p,i))continue
    const block=i+1,name=label(p,i),reason=gripReason(p,i,feet,body,actor)
    if(held&&last.block===block){
      for(const direction of Object.keys(directions))interactions.push({
        label:'Slide '+name+' '+direction,action:{op:'slide',block,direction},
        blocked:reason||slideReason(p,i,feet,body,actor,direction)||null})
    }else interactions.push({label:'Reach for '+name,action:{op:'reach',block},blocked:reason??null})
  }
  return {interactions,holding:held?label(p,last.block-1):null}
}
export function interact(s,c,actor){
  const p=place(s,s.at)
  if(!p)throw Error('No local deck')
  const feet=position(s,p),body=bodyOf(s)
  const option=options(s,p,feet,body,actor).interactions.find(({action:a})=>
    a.op===c.op&&a.block===c.block&&a.direction===c.direction)
  if(!option)throw Error('Reach for a movable block before sliding it')
  if(option.blocked)throw Error(option.blocked)
  s.motion??={history:[]}
  const handling=s.motion.handling??=[]
  handling.push({tick:s.tick+1,revision:s.authorRevision,at:s.at,digest:s.definition.recipes[s.at].digest,
    block:c.block,direction:c.direction??null,feet,scale:actor?.scale??null})
}

export function spatialView(s,context){
  if(!s.definition.recipes)return
  const p=place(s,s.at)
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
    ...options(s,p,feet,body,context.embodiment?.actors[context.resident]),
    objects:senses(p,feet,body,context.embodiment?.actors[context.resident])})
}
export function traverse(s,c){
  const moving=c.op==='move',to=moving?s.at:c.to
  const p=place(s,s.at)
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
    next=place(s,to)?.origin
  }
  const obstacle=parts.find(a=>a.blocked)
  if(obstacle)throw Error(obstacle.blocked)
  const history=s.motion?.history??[]
  history.push({tick:s.tick+1,from:s.at,to,parts:parts.map(({at,start,end,digest})=>({at,start,end,digest}))})
  s.motion={history,...(s.motion?.handling?{handling:s.motion.handling}:{}),...(next?{position:next}:{})}
}
export function spatialSummary(space){
  if(!space)return []
  const lines=[]
  if(space.position)lines.push('Position · '+space.position.map(v=>Number(v.toFixed(2))).join(', ')+' m')
  for(const p of space.paths){
    lines.push(p.to+' · '+(p.blocked??'Geometry clear')+(p.previous?' · Crossed on turn '+p.previous:''))
  }
  if(space.holding)lines.push('Holding '+space.holding+' · Slide now or release on your next action')
  const near=space.objects?.filter(b=>b.reachable).map(b=>b.label)
  if(near?.length)lines.push('Within reach · '+near.join(', '))
  return lines
}
export function checkFooting(s){
  const p=place(s,s.at)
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
  const keys=['history',...(m?.position===undefined?[]:['position']),...(m?.handling===undefined?[]:['handling'])]
  if(!exact(m,keys)||!Array.isArray(m.history)||m.history.length>s.tick||
    (!m.history.length&&!m.handling)||m.handling!==undefined&&(!Array.isArray(m.handling)||!m.handling.length||m.history.length+m.handling.length>s.tick))fail()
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
  const prior=[]
  for(const e of m.handling??[]){
    const prev=prior.at(-1)
    if(!exact(e,['tick','revision','at','digest','block','direction','feet','scale'])||
      !Number.isSafeInteger(e.tick)||e.tick<=(prev?.tick??0)||e.tick>s.tick||m.history.some(h=>h.tick===e.tick)||
      !Number.isSafeInteger(e.revision)||e.revision<(prev?.revision??0)||e.revision>s.authorRevision||
      typeof e.at!=='string'||!/^[A-Za-z][A-Za-z0-9_-]{0,63}$/.test(e.at)||typeof e.digest!=='string'||!/^sha256:[a-f0-9]{64}$/.test(e.digest)||
      !Number.isInteger(e.block)||e.block<1||e.block>256||!point(e.feet)||
      e.scale!==null&&(!Number.isFinite(e.scale)||e.scale<.85||e.scale>1.15))fail()
    if(e.direction!==null&&(typeof e.direction!=='string'||!Object.hasOwn(directions,e.direction)||
      !prev||prev.direction||prev.tick!==e.tick-1||prev.at!==e.at||prev.block!==e.block||
      prev.digest!==e.digest||prev.revision!==e.revision||prev.scale!==e.scale||!same(prev.feet,e.feet)))fail()
    if(s.definition.recipes?.[e.at]?.digest===e.digest){
      const p=place({...s,motion:{handling:prior}},e.at)
      const step=m.history.findLast(h=>h.tick<e.tick)
      const feet=step?.parts.at(-1).at===e.at?step.parts.at(-1).end:p?.origin
      const scale=e.scale??1,body={radius:.3*scale,height:1.7*scale}
      const actor=e.scale===null?undefined:{hands:1,reach:extension(scale)}
      if(!p||!same(feet,e.feet)||sweep(p,feet,feet,body).blocked||gripReason(p,e.block-1,feet,body,actor)||
        e.direction&&slideReason(p,e.block-1,feet,body,actor,e.direction))fail()
    }
    prior.push(e)
  }
  const last=m.history.at(-1)
  if(!last){
    if(m.position!==undefined)fail()
    checkFooting(s)
    return
  }
  if((last.parts.at(-1).at===last.to)!==(m.position!==undefined))fail()
  if(m.position!==undefined){
    const e=last
    if(!point(m.position)||e.to!==s.at||!same(m.position,e.parts.at(-1).end))fail()
    checkFooting(s)
  }
}
