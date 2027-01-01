import {residentShape} from './participation.mjs'
import {replay} from './production.mjs'
import {moment,validateCounters} from './time.mjs'
import {harbourParts} from './shrine.mjs'
import {reciprocity,replyFor,describeReply,verifyReply} from './agency.mjs'
import {extension} from './humanji.mjs'
import harbour from './harbour-recipe.json' with {type:'json'}
export const eyePoint=(feet,body)=>[feet[0],feet[1],feet[2]+body.height*.91]
// Labels only. No names, sketch refs or starter dimensions drive collision.
const names=['Quay','Pier','Landing','Tower','Gallery','Lantern','Roof','Crate','Bollard','Lamp']
function label(p,index){
  const b=p.blocks[index]
  if(p.object){
    const rows=p.object.source.placements
    const row=rows[index-p.blocks.length+rows.length]
    if(row)return p.object.ref+'/'+row.id
  }
  if(p.parts?.[index]==='pass-v1/offering')return 'Offering chest'
  if(p.parts?.[index]==='cargo')return 'Crate'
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
  const hazards=s.definition.environments?.[at]?.keeper?maintenanceNeeds(s,at,blocks):[]
  return {hazards,blocks,object:pin.object,boxes:blocks.map(frame),origin,gate,starter,parts:d.shrine?.at===at?harbourParts(d):null}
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
  if(!same(start,end))for(const job of p.hazards??[]){
    const box=p.boxes[job.block-1],a=box.local(start),b=box.local(end)
    if(Math.abs(a[2]-box.h)>.25)continue
    const pad=job.kind==='repair'?0:body.radius+job.spread
    const hit=clip(a,b,[-box.w-pad,-box.d-pad],[box.w+pad,box.d+pad])
    if(!hit||hit[1]-hit[0]<eps)continue
    if(job.kind==='drain'&&Math.hypot(a[0]-b[0],a[1]-b[1])<=1+eps)continue
    if(job.kind==='repair'&&job.capacity>=100*(body.height/1.7)**3+(body.load??0))continue
    return {block:job.block,stop:mix(start,end,hit[0]),blocked:job.reason}
  }
  return {blocked:null}
}
function bodyOf(s){
  const inherited=residentShape(s.definition)
  if(inherited)return inherited
  const e=s.definition.embodiment
  const scale=e?.bodies[s.physical?.fits[s.definition.resident]]?.scale??1
  return {radius:.3*scale,height:1.7*scale,...(s.definition.cosmos?.freight?{load:loadKg(s,s.definition.resident)}:{})}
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
// Simple game rule for a level deck. Scale follows the cross-section of
// the fitted body. A massless legacy recipe keeps the old handling rules.
const strength=(scale,hands)=>Math.round(25*(scale??1)**2*hands)
const profileOf=a=>({scale:a?.scale??null,hands:a?.hands??2})
function stance(p,i,feet,body,partner,heading){
  const scale=partner.scale??1
  const fit={radius:.3*scale,height:1.7*scale}
  const actor={hands:partner.hands,reach:partner.scale===null ? .65 : extension(scale)}
  const [x,y,z]=p.blocks[i].at,[dx,dy]=directions[heading]
  const half=dx?p.boxes[i].d:p.boxes[i].w
  const gap=body.radius+fit.radius
  // A local helper approaches from the deck entrance. Try both sides,
  // keeping separate footprints and hand contact through the slide.
  for(const side of [-1,1])for(const along of [gap+.06,.85,.5]){
    const offset=side*(half+fit.radius+.14)
    const spot=[x+dx*along-dy*offset,y+dy*along+dx*offset,z]
    const bend=[dx?spot[0]:p.origin[0],dy?spot[1]:p.origin[1],z]
    const free=(a,b)=>{
      const local=v=>[v[0]-feet[0],v[1]-feet[1]]
      return !sweep(p,a,b,fit).blocked&&contact(local(a),local(b),0,0,gap)>1
    }
    if(free(p.origin,bend)&&free(bend,spot)&&!gripReason(p,i,spot,fit,actor)&&
      !slideReason(p,i,spot,fit,actor,heading))return spot
  }
}
function helperReason(here,who,partner){
  if(!here.nearby.includes(who))return 'Helper unavailable'
  if(!partner.hands)return 'Needs a hand'
  const actor=here.embodiment?.actors[who]
  return actor?.controls.find(r=>['slide','reach'].includes(r.op)&&r.blocked)?.blocked
}
function options(s,p,feet,body,here){
  const actor=here.embodiment?.actors[here.resident]
  const {scale,hands}=profileOf(actor),solo=strength(scale,hands)
  const log=s.motion?.handling??[],last=log.at(-1)
  const local=e=>e.at===s.at&&e.digest===s.definition.recipes[s.at].digest
  const held=last?.tick===s.tick&&local(last)&&!last.direction&&last.revision===s.authorRevision
  const partner=held?last.effort?.partner:null
  const replies=log.filter(e=>e.reply&&local(e)).map(e=>describeReply(e,log,s.work,s.upkeep))
  const reply=replies.at(-1)
  const onDuty=partner&&Object.values(here.time?.duties??{}).includes(partner.who)
  const interactions=[]
  let effort
  for(const i of p.blocks.keys()){
    if(!movable(p,i))continue
    const block=i+1,name=label(p,i),reason=gripReason(p,i,feet,body,actor)
    const mass=p.blocks[i].massKg
    const known=mass&&log.findLast(e=>local(e)&&e.block===block&&e.effort)
    const gripping=held&&last.block===block
    if(known&&(gripping||!effort)){
      const {kind,partner:help}=known.effort
      effort={block,name,massKg:mass,solo,kind,tick:known.tick,who:help?.who??null,
        total:strength(known.scale,known.effort.hands)+(help?strength(help.scale,help.hands):0)}
    }
    if(!gripping){
      interactions.push({label:'Reach for '+name,action:{op:'reach',block},blocked:reason??null})
      continue
    }
    if(known&&mass>solo&&!partner){
      const headings=[...new Set([known.effort.heading,...Object.keys(directions)])]
      for(const who of here.nearby){
        const ally=profileOf(here.embodiment?.actors[who])
        const total=solo+strength(ally.scale,ally.hands)
        const reasonToRefuse=reason||helperReason(here,who,ally)||(total<mass?'Too heavy together':null)
        const heading=!reasonToRefuse&&headings.find(dir=>!slideReason(p,i,feet,body,actor,dir)&&stance(p,i,feet,body,ally,dir))
        const blocked=reasonToRefuse||(!heading?'No clear working position':null)
        interactions.push({label:'Ask '+who+' for help · '+total+' kg together'+(heading?' · '+heading:''),
          action:{op:'recruit',block,who},blocked,heading:heading||null})
      }
    }
    for(const direction of Object.keys(directions)){
      if(partner&&direction!==last.effort.heading)continue
      const blocked=reason||slideReason(p,i,feet,body,actor,direction)||
        (partner?helperReason(here,partner.who,partner)||(onDuty?'Helper on duty':null):known&&mass>solo?'Too heavy alone':null)
      interactions.push({label:'Slide '+name+' '+direction+(partner?' with '+partner.who:''),
        action:{op:'slide',block,direction},blocked:blocked??null})
    }
  }
  const assist=partner&&!onDuty&&here.nearby.includes(partner.who)?{...partner,block:last.block}:null
  if(s.definition.cosmos?.freight)for(const item of interactions){
    if(body.load||item.action.who&&loadKg(s,item.action.who))item.blocked='Put down supplies before handling a prop'
  }
  return {...(reply?{reply,replies}:{}),...(assist?{assist}:{}),interactions,holding:held?label(p,last.block-1):null,...(effort?{effort}:{})}
}
export function interact(s,c,here){
  const p=place(s,s.at)
  if(!p)throw Error('No local deck')
  const feet=position(s,p),body=bodyOf(s)
  const option=options(s,p,feet,body,here).interactions.find(({action:a})=>
    a.op===c.op&&a.block===c.block&&a.direction===c.direction&&a.who===c.who)
  if(!option)throw Error(c.op==='recruit'?'No eligible helper for this grip':'Reach for a movable block before sliding it')
  if(option.blocked)throw Error(option.blocked)
  s.motion??={history:[]}
  const handling=s.motion.handling??=[]
  const {scale,hands}=profileOf(here.embodiment?.actors[here.resident])
  const e={tick:s.tick+1,revision:s.authorRevision,at:s.at,digest:s.definition.recipes[s.at].digest,
    block:c.block,direction:c.direction??null,feet,scale}
  const mass=p.blocks[c.block-1].massKg
  if(mass&&c.op==='slide'){
    const partner=handling.at(-1).effort?.partner??null
    const enough=strength(scale,hands)+(partner?strength(partner.scale,partner.hands):0)>=mass
    e.effort={kind:enough?'moved':'strain',hands,heading:c.direction,partner}
    if(!enough)e.direction=null
  }
  if(c.op==='recruit'){
    const heading=option.heading
    e.reply=replyFor(s,c.who,handling)
    if(e.reply.decision==='accept'){
      const partner={who:c.who,...profileOf(here.embodiment?.actors[c.who])}
      partner.feet=stance(p,c.block-1,feet,body,partner,heading)
      e.effort={kind:'joined',hands,heading,partner}
    }else e.effort={kind:'declined',hands,heading,partner:null}
  }
  handling.push(e)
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
  const sites=[...new Set([s.at,...context.exits])].map(at=>grounds(s,at)).filter(Boolean)
  if(sites.length){
    context.space.grounds=sites
    context.space.interactions=[]
    for(const {at,jobs} of sites)for(const j of jobs){
      const name={drain:'Drain basin',repair:'Repair deck',prune:'Prune bank'}[j.kind]
      const title=j.manual?.trade?.startsWith('shape ')?'Shape repair stock':name
      context.space.interactions.push({label:title+' #'+j.block+' · '+at,blocked:j.manual?.reason,
        action:{op:'maintain',at,block:j.block}})
    }
  }
  if(!p)return
  const feet=position(s,p),body=bodyOf(s)
  const moves=[['North',0,1],['South',0,-1],['East',1,0],['West',-1,0]].map(([label,x,y])=>{
    const end=[feet[0]+x,feet[1]+y,feet[2]]
    return {label,x:end[0],y:end[1],blocked:sweep(p,feet,end,body).blocked}
  })
  const upkeep=context.space.interactions??[]
  Object.assign(context.space,{position:feet,body,moves,
    ...options(s,p,feet,body,context),
    objects:senses(p,feet,body,context.embodiment?.actors[context.resident])})
  if(s.definition.cosmos?.freight&&s.definition.cosmos.at===s.at){
    const {actions,goods,load}=supplyView(s,p,feet)
    context.space.freight={goods,load}
    context.space.interactions.push(...actions)
    if(load.count)for(const path of paths)if(path.to!==s.at)path.blocked='Put down supplies before leaving'
  }
  context.space.interactions.push(...upkeep)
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
  const lines=space.grounds?.map(site=>site.message)??[]
  if(space.freight){
    const {kg,limit,count,hands}=space.freight.load
    lines.push('Carrying '+kg+'/'+limit+' kg · '+count+'/'+hands+' hands')
  }
  if(space.position)lines.push('Position · '+space.position.map(v=>Number(v.toFixed(2))).join(', ')+' m')
  for(const p of space.paths){
    lines.push(p.to+' · '+(p.blocked??'Geometry clear')+(p.previous?' · Crossed on turn '+p.previous:''))
  }
  if(space.holding)lines.push('Holding '+space.holding)
  const f=space.effort
  if(f){
    const load=f.name+' · '+f.massKg+' kg'
    if(f.kind==='moved')lines.push(load+' · Moved '+(f.who?'with '+f.who:'alone')+' on turn '+f.tick)
    else if(f.kind==='joined'&&space.assist)lines.push(load+' · '+f.who+' joined · '+f.total+' kg together')
    else lines.push(load+' · '+f.solo+' kg alone'+(f.massKg>f.solo?' · Needs help':''))
  }
  if(space.reply){
    const r=space.reply
    for(const a of space.replies.slice(-3))
      lines.push('Turn '+a.tick+' · '+a.who+' · '+(a.accepted?'Yes':'No')+' · '+a.reason)
    lines.push(r.who+' · '+r.remaining+' gas left · '+r.reserve+' reserved')
  }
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
function verifyEffort(s,e,prev,prior,p,body,actor,exact,fail){
  const f=e.effort
  const mass=p?.blocks[e.block-1]?.massKg
  if(!f){
    if(e.direction&&(mass||prev?.effort))fail()
    return
  }
  if(!exact(f,['kind','heading','hands','partner'])||!['moved','strain','joined','declined'].includes(f.kind)||
    typeof f.heading!=='string'||!Object.hasOwn(directions,f.heading)||![1,2].includes(f.hands)||
    (e.scale===null&&f.hands!==2)||e.direction!==(f.kind==='moved'?f.heading:null)||
    !prev||prev.direction||prev.tick!==e.tick-1||prev.at!==e.at||prev.block!==e.block||
    prev.digest!==e.digest||prev.revision!==e.revision||prev.scale!==e.scale||!same(prev.feet,e.feet))fail()
  const a=f.partner
  if(a!==null){
    if(!exact(a,['who','feet','hands','scale'])||typeof a.who!=='string'||!/^[A-Za-z][A-Za-z0-9_-]{0,63}$/.test(a.who)||
      !point(a.feet)||![1,2].includes(a.hands)||(a.scale===null?a.hands!==2:!Number.isFinite(a.scale)||a.scale<.85||a.scale>1.15))fail()
    if(e.revision===s.authorRevision&&(a.who===s.definition.resident||s.definition.inhabitants[a.who]?.at!==e.at))fail()
  }
  if(f.kind==='joined'||f.kind==='declined'){
    const known=prior.findLast(v=>v.at===e.at&&v.digest===e.digest&&v.block===e.block&&v.effort)
    if(!!a!==(f.kind==='joined')||prev.effort?.partner||!known)fail()
  }else if(a){
    const joined=prev.effort
    if(joined?.kind!=='joined'||joined.heading!==f.heading||joined.hands!==f.hands||
      joined.partner.who!==a.who||joined.partner.scale!==a.scale||joined.partner.hands!==a.hands||
      !same(joined.partner.feet,a.feet))fail()
  }else if(prev.effort)fail()
  if(!p)return
  if(e.revision===s.authorRevision){
    const validFit=(scale,hands)=>s.definition.embodiment?
      Object.values(s.definition.embodiment.bodies).some(b=>b.scale===scale&&b.hands===hands):
      scale===null&&hands===2
    if(!validFit(e.scale,f.hands)||a&&!validFit(a.scale,a.hands))fail()
    if(e.tick===s.tick&&s.definition.embodiment){
      const fitted=who=>s.definition.embodiment.bodies[s.physical?.fits?.[who]]
      const sameBody=(who,scale,hands)=>fitted(who)?.scale===scale&&fitted(who)?.hands===hands
      if(!sameBody(s.definition.resident,e.scale,f.hands)||a&&!sameBody(a.who,a.scale,a.hands))fail()
    }
  }
  const solo=strength(e.scale,f.hands)
  if(!mass||slideReason(p,e.block-1,e.feet,body,actor,f.heading))fail()
  if(a){
    const spot=stance(p,e.block-1,e.feet,body,a,f.heading)
    if(!spot||!same(spot,a.feet)||solo>=mass||solo+strength(a.scale,a.hands)<mass||f.kind==='strain')fail()
  }else if((solo<mass)!==['strain','declined'].includes(f.kind))fail()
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
    if(!exact(e,['tick','revision','at','digest','block','direction','feet','scale',...(e.effort?['effort']:[]),...(e.reply?['reply']:[])])||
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
      verifyEffort(s,e,prev,prior,p,body,actor,exact,fail)
    }else verifyEffort(s,e,prev,prior,null,null,null,exact,fail)
    verifyReply(s,e,prior)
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

// A turn wears a deck once, even if its path includes several segments.
export function crossedDeck(block,parts){
  if(!floor(block))return false
  const box=frame(block)
  return parts.some(({start,end})=>{
    const a=box.local(start),b=box.local(end)
    if(Math.abs(a[2]-box.h)>eps||Math.hypot(a[0]-b[0],a[1]-b[1])<eps)return false
    const span=clip(a,b,[-box.w,-box.d],[box.w,box.d])
    return span&&span[1]-span[0]>eps
  })
}

export function identities(s,at){
  const seen=new Map()
  return s.definition.recipes[at].manifest.blocks.map(b=>{
    const key=JSON.stringify([at,b.at,b.size,b.turn??0,b.paint??null,b.tone??'floor',!!b.movable])
    const n=seen.get(key)??0
    seen.set(key,n+1)
    return key+'#'+n
  })
}

export function surfaceHistory(s,at){
  const old=new Map(s.land?.map(([key,...values])=>[key,values]))
  return identities(s,at).map(key=>old.get(key)??[0,0,0,0])
}

// Ratings are gameplay units. The same tests serve path previews and dispatch.
function maintenanceNeeds(s,at,blocks){
  return surfaceHistory(s,at).flatMap(([water,age,growth,wear],i)=>{
    const block=i+1
    const capacity=150-8*age-3*wear
    if(floor(blocks[i])&&age)
      return [{kind:'repair',block,capacity,priority:capacity<100?4:capacity<120?2:0,
        reason:'Weak timber #'+block+' · repair before crossing'}]
    if(growth>=5)return [{kind:'prune',block,spread:growth*.49,priority:3,
      reason:'Overgrown bank #'+block+' · prune the crossing'}]
    if(water>=4)return [{kind:'drain',block,spread:water*.08,priority:1,
      reason:'Wet footing #'+block+' · take steps of 1 m or less'}]
    return []
  }).sort((a,b)=>b.priority-a.priority||a.block-b.block)
}

export function grounds(s,at){
  const env=s.definition.environments?.[at]
  if(!env?.keeper)return
  const who=env.keeper,clock=env.weather.clock
  const jobs=maintenanceNeeds(s,at,placedBlocks(s,at))
  const time=moment(s),phase=time.clocks[clock],rain=phase.active&&env.weather.rain.includes(phase.phase)
  const r=replyFor(s,who,s.motion?.handling??[])
  const remaining=Math.max(0,r.budget-r.spent)
  const latest=s.upkeep?.findLast(e=>e.at===at)
  if(env.joinery)for(const j of jobs)if(j.kind==='repair'){
    j.manual=repairStep(s,at,s.definition.resident,j,env.joinery,time)
    j.worker=repairStep(s,at,who,j,env.joinery,time)
  }
  const job=jobs.find(j=>j.priority&&!(rain&&j.kind==='drain'))
  const reason=!jobs.length?'no outstanding work':!job?(rain&&jobs.some(j=>j.kind==='drain')?'waiting for the rain to stop':'watching the timber'):
    !r.worldGas?'no time left':time.dormant.includes(who)?'asleep':r.duty?'on '+r.duty+' duty':
    r.stock===0?'needs '+r.need:remaining<=r.reserve?'keeping gas in reserve':job.worker?.reason??null
  const plan=reason?null:job
  const last=env.joinery&&s.work.findLast(e=>e.site||e.trade.startsWith('shape '))
  const report=last?' · T'+last.turn+' '+last.who+' · '+last.trade+(last.site?.witness?' · witnessed':''):''
  const message=who+' · '+remaining+' gas · '+(reason??('will '+(job.worker?.seeking?'approach '+job.worker.seeking:job.worker?.trade??job.kind)+' for deck #'+job.block+' on wait'))+report+
    (latest?' · Turn '+latest.tick+' · '+latest.who+' · '+latest.kind+' #'+latest.block:'')
  return {at,who,remaining,reason,plan,jobs,message}
}

// The approach uses the same swept path as resident movement. A crouching
// worker must still reach the deck edge without reaching through another box.
function repairStep(s,at,who,job,rule,time){
  const d=s.definition,resident=who===d.resident,p=place(s,at)
  const body=d.embodiment.bodies[s.physical.fits[who]]
  const skills=[...d.inhabitants[who].has,...(resident?s.learned:s.physical.trained[who]??[])]
  const digest=d.recipes[at].digest
  if(!p)return {reason:'no local deck'}
  const prior=s.work.findLast(e=>e.who===who&&e.site&&(d.cosmos.freight||e.site.digest===digest))
  const side=[p.origin[0]-.65,p.origin[1],p.origin[2]]
  const start=sweep(p,p.origin,side,{radius:.3*body.scale,height:1.7*body.scale}).blocked?p.origin:side
  const feet=resident?position(s,p):prior?.site.feet??start
  const stop=reason=>({reason,feet})
  if(sweep(p,feet,feet,{radius:.3*body.scale,height:1.7*body.scale}).blocked)return stop('no safe stance')
  if(s.at!==at)return stop('come to '+at)
  if(!skills.includes(rule.skill))return stop('requires '+rule.skill)
  if(body.hands<2)return stop('requires two hands')
  const index=job.block-1,b=p.boxes[index]
  const clamp=(x,n)=>Math.max(-n,Math.min(n,x))
  function deck(a){
    const [x,y]=b.local(a)
    return b.world([clamp(x,b.w),clamp(y,b.d),b.h+.01])
  }
  const target=deck(feet)
  const clear=(start,end)=>!p.boxes.some((o,i)=>i!==index&&clip(o.local(start),o.local(end),[-o.w,-o.d,0],[o.w,o.d,o.h]))
  const hand=[feet[0],feet[1],feet[2]+.32*body.scale]
  const dist=(a,b)=>Math.hypot(...a.map((v,i)=>v-b[i]))
  const reach=extension(body.scale)
  const site={feet,digest,block:job.block,witness:false}
  let route
  if(d.cosmos.freight){
    if(resident){
      const held=supplies(s).filter(a=>a.carrier===who)
      const need=[rule.timber,rule.fastener].filter(n=>!held.some(a=>a.name===n))
      if(!held.some(a=>a.generation)&&need.length)return stop('pick up '+need.join(' and '))
    }else{
      const step=freightPlan(s,p,who,site,body,rule,skills,deck,a=>{
        const h=[a[0],a[1],a[2]+.32*body.scale],t=deck(a)
        return dist(h,t)<=reach&&clear(h,t)
      })
      if(step.reason)return teamPlan(s,p,who,site,body,rule,skills,deck)??step
      if(step.reason||step.trade)return step
      route=step.route
    }
  }
  if(dist(hand,target)>reach){
    if(resident)return stop('move closer to the deck')
    const gap=Math.hypot(target[0]-feet[0],target[1]-feet[1])
    const step=Math.min(1,gap-.36)
    if(step<=0)return stop('deck beyond reach')
    const next=mix(feet,target,step/gap)
    next[2]=feet[2]
    const route=sweep(p,feet,next,{radius:.3*body.scale,height:1.7*body.scale,load:d.cosmos.freight?loadKg(s,who):0})
    if(route.blocked)return stop(route.blocked)
    return {trade:'approach',site:{...site,feet:next},feet}
  }
  if(!clear(hand,target))return stop('reach obstructed')
  const {lots,live,stock}=replay(d.cosmos,s.work,s.tick,s.memory)
  if(!stock[who])return stop('needs rest')
  const available=[...live].map(id=>lots.get(id)).filter(a=>(!a.owner||a.owner===who)&&(!d.cosmos.freight||a.carrier===who))
  const contains=(a,name)=>a.name===name||a.parents.some(id=>contains(lots.get(id),name))
  const ready=available.find(a=>a.generation&&a.strength>=rule.strength&&
    contains(a,rule.timber)&&contains(a,rule.fastener))
  if(!ready){
    const canUse=a=>a.generation||skills.includes(a.name)
    for(const a of available)for(const b of available){
      if(a===b||!canUse(a)||!canUse(b)||a.cost!==b.cost||a.relieves!==b.relieves)continue
      if(contains(a,rule.timber)&&contains(b,rule.fastener)&&a.strength+b.strength>=rule.strength)
        return {trade:'shape '+a.id+' '+b.id,feet,route}
    }
    return stop('needs suitable '+rule.timber+' and '+rule.fastener)
  }
  const eye=eyePoint(position(s,p),bodyOf(s))
  site.witness=!resident&&time.awake.includes(d.resident)&&dist(eye,target)<=3&&clear(eye,target)
  return {trade:'install '+ready.id,site,feet,route}
}

// Lot custody comes only from replay. A carried point follows its body,
// while the ledger stores the last actual placement of a loose lot.
function loadKg(s,who){
  return supplies(s).filter(a=>a.carrier===who).reduce((kg,a)=>kg+a.kg,0)
}
function supplies(s){
  const {lots,live}=replay(s.definition.cosmos,s.work,s.tick,s.memory)
  return [...live].map(id=>lots.get(id))
}
function fitFor(s,who){
  return s.definition.embodiment.bodies[s.physical.fits[who]]
}
function capacity(items,fit){
  const kg=items.reduce((n,a)=>n+a.kg,0)
  return {kg,limit:strength(fit.scale,fit.hands),hands:fit.hands,count:items.length}
}
function checkLoad(items,fit){
  const {kg,limit,hands,count}=capacity(items,fit)
  if(count>hands)return 'No free hand'
  if(kg>limit)return 'Load '+kg+' kg exceeds '+limit+' kg'
}
export function validateLoad(s){
  const c=s.definition.cosmos
  if(!c?.freight)return
  const goods=supplies(s)
  const p=place(s,c.at)
  if(!p)throw Error('Supplies need a deck')
  // Check the pickup against the body's recorded position. Previous recipe
  // revisions may have different origins and cannot use today's floor.
  const digest=s.definition.recipes[c.at].digest
  let worker
  for(const e of s.work){
    if(!e.site)continue
    const local=e.site.digest===digest
    if(e.site.team){
      const team=e.site.team,install=e.trade.startsWith('install ')
      const fail=()=>{throw Error('Invalid joint carry')}
      const entry=s.motion?.history.find(m=>m.tick===e.turn)
      if(install!==!!entry||e.site.witness!==install)fail()
      if(entry){
        const part=entry.parts[0]
        if(entry.from!==c.at||entry.to!==c.at||part.digest!==e.site.digest||
          !same(part.start,team.partner)||!same(part.end,team.end))fail()
      }
      const prev=s.motion?.history.findLast(m=>m.tick<e.turn)?.parts.at(-1)
      if(local){
        if((!prev||prev.digest===digest)&&!same(team.partner,prev?.end??p.origin))fail()
        // A later storm or prop slide cannot invalidate a completed stride.
        const prior=(s.motion?.handling??[]).filter(m=>m.tick<e.turn)
        const past=place({...s,motion:{handling:prior}},c.at)
        past.hazards=[]
        const finish=teamPath(past,team,e.site.block,team.mass)
        if(!finish||!same(e.site.feet,install?finish:team.start))fail()
        const side=[p.origin[0]-.65,p.origin[1],p.origin[2]]
        const body={radius:.3*team.lead.scale,height:1.7*team.lead.scale}
        const initial=sweep(past,p.origin,side,body).blocked?p.origin:side
        if(!same(worker??initial,team.start))fail()
      }
      const {revision,clocks}=e.site
      if(!Number.isSafeInteger(revision)||revision<0||revision>s.authorRevision)fail()
      if(revision===s.authorRevision){
        const d=s.definition
        for(const v of [team.lead,team.mate])
          if(!Object.values(d.embodiment.bodies).some(b=>b.scale===v.scale&&b.hands===v.hands))fail()
        const then={...s,tick:e.turn-1,clocks,at:c.at,work:s.work.filter(a=>a.turn<e.turn)}
        validateCounters(d,clocks,then.tick)
        const time=moment(then)
        const r=replyFor(then,e.who,(s.motion?.handling??[]).filter(m=>m.tick<e.turn))
        if(!time.awake.includes(team.other)||!time.awake.includes(e.who)||
          Object.values(time.duties).includes(team.other)||teamDecision(r,install)!=='accept')fail()
      }
    }
    if(local&&/^(collect|drop) /.test(e.trade)){
      if(e.who===s.definition.resident){
        const move=s.motion?.history.findLast(m=>m.tick<e.turn)
        const part=move?.parts.at(-1)
        if((!part||part.digest===digest)&&!same(e.site.feet,part?.end??p.origin))
          throw Error('Supply action away from resident')
      }else if(worker&&!same(worker,e.site.feet))throw Error('Supply action away from worker')
    }
    if(e.who!==s.definition.resident)worker=e.site.feet
  }
  for(const a of goods)if(a.point&&!supplyFloor(p,a.point))throw Error('Supply needs a supporting floor')
  for(const who of new Set(goods.map(a=>a.carrier).filter(Boolean))){
    const blocked=checkLoad(goods.filter(a=>a.carrier===who),fitFor(s,who))
    if(blocked)throw Error(blocked)
    if(who===s.definition.resident&&s.at!==c.at)throw Error('Put down supplies before leaving')
  }
}
function supplyFloor(p,point){
  return 1+p.boxes.findIndex((b,i)=>{
    const [u,v,h]=b.local(point)
    return floor(p.blocks[i])&&Math.abs(h-b.h)<eps&&Math.abs(u)<=b.w+eps&&Math.abs(v)<=b.d+eps
  })
}
function pickup(p,feet,fit,item,held){
  const blocked=checkLoad([...held,item],fit)
  if(blocked)return blocked
  const [x,y,z]=item.point
  const hand=[feet[0],feet[1],feet[2]+.32*fit.scale],target=[x,y,z+.08]
  if(Math.hypot(...target.map((v,i)=>v-hand[i]))>extension(fit.scale))return 'Out of reach'
  if(!supplyFloor(p,item.point))return 'No supporting floor'
  if(p.boxes.some(b=>clip(b.local(hand),b.local(target),[-b.w,-b.d,0],[b.w,b.d,b.h])))return 'Reach obstructed'
}
function supplyView(s,p,feet){
  const d=s.definition,who=d.resident,fit=fitFor(s,who)
  const goods=supplies(s),held=goods.filter(a=>a.carrier===who)
  const actions=[]
  for(const a of goods){
    if(a.carrier&&a.carrier!==who||a.owner&&a.owner!==who)continue
    const op=a.carrier?'drop':'collect'
    const blocked=a.carrier?null:pickup(p,feet,fit,a,held)
    const distance=a.point?Math.hypot(a.point[0]-feet[0],a.point[1]-feet[1]):0
    const label=(a.carrier?'Put down ':'Pick up ')+a.id+' · '+a.kg+' kg'+(distance?' · '+distance.toFixed(1)+' m':'')
    actions.push({action:{op,lot:a.id},label,blocked})
  }
  return {actions,goods,load:capacity(held,fit)}
}
export function handleSupply(s,c){
  const d=s.definition,who=d.resident,p=place(s,s.at)
  if(!d.cosmos?.freight||s.at!==d.cosmos.at||!p)throw Error('No local supplies')
  const feet=position(s,p)
  const item=supplyView(s,p,feet).actions.find(x=>x.action.op===c.op&&x.action.lot===c.lot)
  if(!item||item.blocked)throw Error(item?.blocked??'Unavailable lot')
  const site={feet,block:supplyFloor(p,feet),digest:d.recipes[s.at].digest,witness:false}
  if(c.op==='collect')site.fit=fitFor(s,who)
  s.work.push({who,to:who,trade:c.op+' '+c.lot,turn:s.tick+1,units:0,site})
}
// Try a straight walk first. If it fails, search a half-metre lattice
// rooted at the current stance. Every edge uses the live movement solver.
function walkLeg(p,start,fit,load,goal,arrived,margin){
  const body={radius:.3*fit.scale,height:1.7*fit.scale,load}
  const safe=(a,b)=>!sweep(p,a,b,body).blocked
  const path=[]
  let a=start
  for(let n=0;n<=24;n++){
    if(arrived(a))return path
    const target=goal(a),gap=Math.hypot(a[0]-target[0],a[1]-target[1])
    if(gap<=margin)break
    const b=mix(a,target,Math.min(1,gap-margin)/gap)
    b[2]=a[2]
    if(!safe(a,b))break
    path.push(b)
    a=b
  }
  const queue=[{x:0,y:0,a:start,path:[]}],seen=new Set(['0,0'])
  const offsets=[[2,0],[-2,0],[0,2],[0,-2],[1,1],[1,-1],[-1,1],[-1,-1],[1,0],[-1,0],[0,1],[0,-1]]
  for(let i=0;i<queue.length&&i<512;i++){
    const node=queue[i]
    if(node.path.length>=24)continue
    for(const [dx,dy] of offsets){
      const x=node.x+dx,y=node.y+dy,key=x+','+y
      if(seen.has(key))continue
      const b=[start[0]+x/2,start[1]+y/2,start[2]]
      if(!safe(node.a,b))continue
      seen.add(key)
      const path=[...node.path,b]
      if(arrived(b))return path
      queue.push({x,y,a:b,path})
    }
  }
}

// Forecast only. The next wait commits one action, never a cached route.
function freightPlan(s,p,who,site,fit,rule,skills,deck,canInstall){
  const goods=supplies(s),held=goods.filter(a=>a.carrier===who)
  const loose=goods.filter(a=>!a.carrier&&(!a.owner||a.owner===who))
  const need=[rule.timber,rule.fastener].filter(n=>!held.some(a=>a.name===n))
  const plans=[]
  if(held.some(a=>a.generation)||!need.length)plans.push([])
  else{
    for(const a of loose){
      if(a.generation){
        if(!held.length&&a.strength>=rule.strength)plans.push([a])
        continue
      }
      if(!need.includes(a.name)||!skills.includes(a.name))continue
      const partners=held.length?held:loose
      for(const b of partners){
        if(b.name!==(a.name===rule.timber?rule.fastener:rule.timber)||!skills.includes(b.name))continue
        if(a.strength+b.strength>=rule.strength&&a.cost===b.cost&&a.relieves===b.relieves)
          plans.push(held.length?[a]:[a,b])
      }
    }
  }
  const {feet}=site
  const distance=a=>Math.hypot(...a.point.map((v,i)=>v-feet[i]))
  plans.sort((a,b)=>distance(a[0])-distance(b[0]))
  let reason,best
  // Limit pair trials as inventories can contain 32 lots.
  for(const items of plans.slice(0,16)){
    const load=checkLoad([...held,...items],fit)
    if(load){reason??=load;continue}
    const cargo=[...held],points=[feet],steps=[]
    function travel(goal,arrived,margin,seeking){
      const leg=walkLeg(p,points.at(-1),fit,capacity(cargo,fit).kg,goal,arrived,margin)
      if(!leg)return false
      for(const next of leg){
        steps.push({trade:'approach',site:{...site,feet:next},seeking})
        points.push(next)
      }
      return true
    }
    if(!items.every(item=>{
      if(!travel(()=>item.point,a=>!pickup(p,a,fit,item,cargo),.28,item.id))return false
      steps.push({trade:'collect '+item.id,site:{...site,feet:points.at(-1),fit}})
      cargo.push(item)
      return true
    })||!travel(deck,canInstall,.36,'deck #'+site.block)){
      reason??='no safe route found'
      continue
    }
    const cost=steps.length+(cargo.some(a=>a.generation)?1:2)
    if(!best||cost<best.route.cost)best={feet,...steps[0],route:{points,cost}}
    if(cost===items.length+2)break
  }
  if(!best)return {feet,reason:reason??'no compatible pair'}
  const r=replyFor(s,who,s.motion?.handling??[])
  const gas=r.budget-r.spent-r.reserve,cost=best.route.cost
  if(cost>r.worldGas||cost>gas)best.reason='needs '+cost+' actions · '+gas+' spendable gas · '+r.worldGas+' turns left'
  return best
}

// A short team carry is a rigid translation. Use the same contact tests
// for both walkers and sweep the stock between their hands.
function teamPath(p,team,block,mass){
  const {start,partner,end,lead,mate,point}=team
  const delta=end.map((v,i)=>v-partner[i])
  const shift=a=>a.map((v,i)=>v+delta[i])
  const finish=shift(start),drop=shift(point)
  if(!point.every(Number.isFinite)||point.length!==3)return
  const gap=Math.hypot(...start.map((v,i)=>v-partner[i]))
  if(gap<.3*(lead.scale+mate.scale)||Math.abs(delta[2])>eps||
    Math.hypot(...delta)>1+eps||same(partner,end))return
  const total=strength(lead.scale,lead.hands)+strength(mate.scale,mate.hands)
  const deck=p.boxes[block-1]
  if(!deck||!floor(p.blocks[block-1]))return
  for(const [from,fit] of [[start,lead],[partner,mate]]){
    const body={radius:.3*fit.scale,height:1.7*fit.scale,load:mass*strength(fit.scale,fit.hands)/total}
    if(sweep(p,from,shift(from),body).blocked)return
    // Both grips must be clear, independently of how the mass is shared.
    if(pickup(p,from,fit,{point,kg:0},[]))return
    const [x,y,z]=deck.local(shift(from))
    const hand=shift(from)
    hand[2]+=.32*fit.scale
    const edge=deck.world([Math.max(-deck.w,Math.min(deck.w,x)),Math.max(-deck.d,Math.min(deck.d,y)),deck.h+.01])
    if(p.boxes.some((o,i)=>i!==block-1&&clip(o.local(hand),o.local(edge),[-o.w,-o.d,0],[o.w,o.d,o.h])))return
    if(Math.hypot(Math.max(0,Math.abs(x)-deck.w),Math.max(0,Math.abs(y)-deck.d),
      z+.32*fit.scale-deck.h-.01)>extension(fit.scale))return
  }
  if(sweep(p,point,drop,{radius:.15,height:.55,load:mass}).blocked)return
  return finish
}

function teamDecision(r,ready){
  return ready?reciprocity({...r,spent:r.spent-1,worldGas:r.worldGas+1}):r.decision
}
function teamPlan(s,p,who,site,lead,rule,skills,deck){
  const d=s.definition,other=d.resident,partner=position(s,p),start=site.feet
  if(d.inhabitants[who].at!==s.at||who===other)return
  const mate=fitFor(s,other),goods=supplies(s)
  if(goods.some(a=>a.carrier===other||a.carrier===who))return
  const loose=goods.filter(a=>!a.owner&&!a.carrier)
  const first=strength(lead.scale,lead.hands),second=strength(mate.scale,mate.hands)
  const time=moment(s),r=replyFor(s,who,s.motion?.handling??[])
  const stop=reason=>({feet:start,reason})
  const candidates=[]
  for(const a of loose){
    if(a.generation&&a.strength>=rule.strength)candidates.push([a])
    if(a.name===rule.timber&&skills.includes(a.name))for(const b of loose){
      if(b.name===rule.fastener&&skills.includes(b.name)&&a.cost===b.cost&&a.relieves===b.relieves&&
        a.strength+b.strength>=rule.strength)candidates.push([a,b])
    }
  }
  let failure
  for(const [a,b] of candidates){
    const mass=a.kg+(b?.kg??0)
    if(mass>first+second){failure??=stop('Load '+mass+' kg exceeds combined '+(first+second)+' kg');continue}
    if(b&&pickup(p,start,lead,b,[]))continue
    const target=deck(start),dx=target[0]-start[0],dy=target[1]-start[1]
    const length=Math.hypot(dx,dy)
    if(length<=eps)continue
    const fraction=Math.min(1,length-.4)/length
    if(fraction<=0)continue
    const end=[partner[0]+dx*fraction,partner[1]+dy*fraction,partner[2]]
    const team={other,start,partner,end,lead,mate,point:a.point,mass}
    const finish=teamPath(p,team,site.block,mass)
    if(!finish){failure??=stop('Both carriers need a clear grip and route');continue}
    const last=s.work.at(-1)
    const ready=!b&&last?.turn===s.tick&&last.trade==='brace '+a.id&&last.site.digest===site.digest&&
      last.site.block===site.block&&JSON.stringify(last.site.team)===JSON.stringify(team)
    const cost=b?3:ready?1:2
    const route={points:[start,finish],cost,team}
    // The brace paid the first of the two turns covered by reciprocity.
    // Re-evaluate current obligations and relationship at the actual lift.
    const decision=teamDecision(r,ready)
    const reason=time.dormant.includes(other)?other+' asleep':
      Object.values(time.duties).includes(other)?other+' on duty':
      decision!=='accept'?'joint lift declined · '+decision:
      r.worldGas<cost?'not enough turns for joint lift':
      r.budget-r.spent-r.reserve<cost?'not enough gas for joint lift':
      b&&r.stock<=1?'needs rest before assembly':null
    if(reason)return {...stop(reason),route}
    const trade=b?'prepare '+a.id+' '+b.id:(ready?'install ':'brace ')+a.id
    return {feet:start,trade,route,site:{...site,team,revision:s.authorRevision,clocks:structuredClone(s.clocks),feet:ready?finish:start,witness:ready}}
  }
  return failure
}
