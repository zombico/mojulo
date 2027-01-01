// Shared by the recipe preview and offline inspection. No imports or side effects.
export const keys=(obj,list)=>obj&&typeof obj==='object'&&!Array.isArray(obj)&&Object.keys(obj).every(k=>list.includes(k))
export const point=at=>Array.isArray(at)&&at.length===3&&at.every(n=>Number.isFinite(n)&&Math.abs(n)<=256)
// A deliberately small admission surface for the first gen-7 interiors.
// More elaborate sets continue to use their normal standalone authoring path.
function furniture(m,r,extra){
  if(m.dress!==undefined&&m.dress!==false)return false
  if(m.props===undefined)return true
  const ids=new Set()
  return Array.isArray(m.props)&&m.props.length<=24&&m.props.every(p=>{
    if(!keys(p,['id','kind','room','at','facing','scale','finish'])||
       typeof p.id!=='string'||!/^[\w-]{1,48}$/.test(p.id)||ids.has(p.id))return false
    ids.add(p.id)
    return ['workbench','press','tool-chest',...extra].includes(p.kind)&&p.room===r.id&&
      Array.isArray(p.at)&&p.at.length===2&&p.at.every(Number.isFinite)&&
      ['+x','-x','+y','-y'].includes(p.facing)&&
      (p.scale===undefined||Number.isFinite(p.scale)&&p.scale>=.25&&p.scale<=4)&&
      [undefined,'kit','oak','steel'].includes(p.finish)
  })
}
export function stageEligible(m){return supported(m,[])}
function supported(m,extra){
  if(!keys(m,['kind','geocube','rooms','links','lights','props','dress'])||m.kind!=='stage'||
    !keys(m.geocube,['from','era','palette'])||m.geocube.era!=='gen-7'||
    typeof m.geocube.from!=='string'||!/^[a-z0-9-]{1,48}$/.test(m.geocube.from)||!Array.isArray(m.rooms)||m.rooms.length!==1||
    !Array.isArray(m.links)||m.links.length||!Array.isArray(m.lights)||!m.lights.length||m.lights.length>8)return false
  const r=m.rooms[0]
  return keys(r,['id','x','y','w','d','h'])&&typeof r.id==='string'&&/^[\w-]{1,48}$/.test(r.id)&&
    [r.x,r.y,r.w,r.d].every(Number.isInteger)&&Math.abs(r.x)<=128&&Math.abs(r.y)<=128&&
    r.w>=2&&r.w<=32&&r.d>=2&&r.d<=32&&Number.isFinite(r.h)&&r.h>=2.5&&r.h<=16&&
    furniture(m,r,extra)&&m.lights.every(l=>keys(l,['at','color','intensity','radius','cast'])&&point(l.at)&&
      (l.cast===undefined||l.cast==='authored')&&
      (l.color===undefined||typeof l.color==='string'&&/^#[0-9a-f]{6}$/i.test(l.color))&&
      [l.intensity??1,l.radius??1].every(n=>Number.isFinite(n)&&n>=0&&n<=128))
}

// This verified profile is limited to the single-room Gothic night emitter.
// It uses half of the 0.50 m wall on the inside of each boundary. Changes
// to the kit must pass the independent emitted-wall check in research/1231/14.
const inset=.25
const mm=n=>Math.round(n*1000)
const axes=[0,1,2]
const sub=(a,b)=>a.map((v,i)=>v-b[i])
const dot=(a,b)=>a.reduce((v,x,i)=>v+x*b[i],0)
const unit=a=>a.map(x=>x/Math.hypot(...a))
const cross=(a,b)=>axes.map(i=>a[(i+1)%3]*b[(i+2)%3]-a[(i+2)%3]*b[(i+1)%3])
function bounds(points){
  const edge=fn=>axes.map(i=>fn(...points.map(p=>p[i])))
  return {min:edge(Math.min),max:edge(Math.max)}
}
function plane(corners,id){
  const {min,max}=bounds(corners)
  const axis=axes.find(i=>max[i]===min[i])
  if(axis===undefined||corners.length!==4)return null
  const area=axes.reduce((n,i)=>i===axis?n:n*(max[i]-min[i]),1)
  return {min,max,id,axis,area,center:min.map((x,i)=>(x+max[i])/2)}
}
function distance(box,p){
  return Math.hypot(...p.map((x,i)=>Math.max(box.min[i]-x,x-box.max[i],0)))
}

// Test the sightline through the centre of the largest apparent in-frame
// face, against actual axis-aligned furniture planes, including self-cover.
// The shell, actors, cutaways and decorative trim are outside this test.
function probe(faces,planes,camera){
  const {pos,target,vfov,width,height}=camera
  const forward=unit(sub(target,pos)),right=unit(cross(forward,[0,0,1])),up=cross(right,forward)
  const focal=height/2/Math.tan(vfov*Math.PI/360)
  let best
  for(const f of faces){
    const d=sub(f.center,pos),z=dot(d,forward)
    if(z<=0)continue
    const u=width/2+dot(d,right)*focal/z,v=height/2-dot(d,up)*focal/z
    if(u<0||u>=width||v<0||v>=height)continue
    const size=f.area*Math.abs(d[f.axis])/(z*z*z)
    if(!best||best.size<size)best={size,x:Math.floor(u),y:Math.floor(v)}
  }
  if(!best)return {status:'no sampled face in view'}
  const {x,y}=best
  const dir=forward.map((a,i)=>a+((x+.5-width/2)*right[i]-(y+.5-height/2)*up[i])/focal)
  let first=Infinity,hit
  for(const f of planes){
    if(Math.abs(dir[f.axis])<1e-10)continue
    const t=(f.min[f.axis]-pos[f.axis])/dir[f.axis]
    if(t<=0||t>=first)continue
    const p=dir.map((d,i)=>pos[i]+d*t)
    if(p.every((n,i)=>n>=f.min[i]-1e-7&&n<=f.max[i]+1e-7)){
      first=t
      hit=f.id
    }
  }
  return {x,y,hit,status:!hit?'uncertain':hit===faces[0].id?'clear sample':'blocked sample'}
}

export function assessRoom(m,{camera}={},load){
  const format='mojulo.stage-review/1'
  const unknown=reason=>({format,status:'unknown',reason})
  if(!supported(m,['shelves','crate'])||m.geocube.from!=='gothic-night')
    return unknown('No verified single-room profile for this stage')
  const r=m.rooms[0],cx=r.x+r.w/2
  camera={width:840,height:585,...(camera??{pos:[cx,r.y+inset+1.5,1.7],target:[cx,r.y+r.d-inset,1.8],
    vfov:Math.atan(Math.tan(75*Math.PI/360)*780/1120)*360/Math.PI})}
  if(!point(camera.pos)||!point(camera.target)||!(Number.isFinite(camera.vfov)&&camera.vfov>0&&camera.vfov<180)||
    ![camera.width,camera.height].every(v=>Number.isSafeInteger(v)&&v>0&&v<=16384)||
    Math.hypot(...sub(camera.pos,camera.target).slice(0,2))<1e-8)return unknown('Unsupported camera')
  let kit
  try{kit=load()}catch{return unknown('Room geometry or live lamp policy unavailable in this installation')}
  if(!Number.isInteger(kit?.capacity)||kit.capacity<1||typeof kit.propFaces!=='function')
    return unknown('Unsupported room geometry or live lamp policy')
  const {propFaces,capacity}=kit
  const findings=[],objects=[],all=[]
  const flag=(code,object,detail={})=>findings.push({code,object,...detail})
  const resident=stageEligible(m)
  if(!resident)flag('studio-only',r.id)
  for(const p of m.props??[]){
    const faces=propFaces({rooms:m.rooms},[p],()=>({scale:1})).faces
    if(!faces.length)return unknown('Unsupported shape')
    const box=bounds(faces.flatMap(f=>f.corners))
    const planes=faces.map(f=>plane(f.corners,p.id))
    if(planes.some(f=>!f))return unknown('Unsupported prop face')
    const {min,max}=box
    const outer=Math.min(min[0]-r.x,min[1]-r.y,r.x+r.w-max[0],r.y+r.d-max[1])
    const finish=p.finish&&p.finish!=='kit'?p.finish:null
    const o={id:p.id,kind:p.kind,finish,...box,outerMm:mm(outer),wallMm:mm(outer-inset),ceilingMm:mm(r.h-max[2])}
    if(outer<inset-1e-8)flag('wall',p.id,{overlapMm:mm(inset-outer)})
    if(o.ceilingMm<0)flag('ceiling',p.id,{overlapMm:-o.ceilingMm})
    for(const other of objects){
      const gap=Math.max(...axes.map(i=>Math.max(min[i]-other.max[i],other.min[i]-max[i])))
      if(gap< -1e-8)flag('bounds-overlap',p.id,{against:other.id,overlapMm:mm(-gap)})
    }
    if(!finish)flag('finish-unassigned',p.id)
    objects.push(o)
    all.push(planes)
  }
  const planes=all.flat()
  for(const [i,o] of objects.entries()){
    o.sample=probe(all[i],planes,camera)
    if(o.sample.status==='blocked sample')flag('sightline',o.id,{against:o.sample.hit})
    if(o.sample.status==='no sampled face in view')flag('framing',o.id)
    // Only explicit positive lights can support a quantitative range test.
    const certain=m.lights.every(l=>l.radius>0&&l.intensity>0)
    o.candidates=certain?m.lights.flatMap((l,j)=>distance(o,l.at)<l.radius?[j]:[]):null
    if(!o.candidates?.length&&certain)flag('no-direct-reach',o.id)
  }
  for(const [i,l] of m.lights.entries()){
    if(l.color&&l.cast!=='authored'&&new Set(l.color.toLowerCase().slice(1).match(/../g)).size>1)
      flag('palette-cast',i,{color:l.color})
  }
  const ranked=m.lights.map(({at},i)=>({i,d:Math.hypot(...sub(at,camera.pos))}))
    .sort((a,b)=>a.d-b.d||a.i-b.i).map(l=>l.i)
  const resources={lamps:ranked.length,capacity,live:ranked.slice(0,capacity),outside:ranked.slice(capacity)}
  if(resources.outside.length)flag('live-capacity',r.id,{outside:resources.outside})
  return {format,status:'reviewed',resident,camera,room:{id:r.id,insetMm:mm(inset)},objects,findings,resources,
    limits:'Furniture bounds and one sightline per object. Lamp range ignores shadow and ambient. Live slots exclude baked light. A finish does not establish physical substance.'}
}
