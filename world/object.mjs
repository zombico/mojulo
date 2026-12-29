// The design is local and measured in mm. Only placement maps it into the
// world's metre frame. The suffix consists of ordinary 3.3 greybox props.
import {partsIndex,placements} from '../control/lib/graph/tooling/parts.js'
import {readGreybox} from '../control/lib/graph/level/greybox-scene.js'
import harbour from './harbour-recipe.json' with {type:'json'}

const id=s=>typeof s==='string'&&/^[a-zA-Z][a-zA-Z0-9_-]{0,39}$/.test(s)
const vector=(v,n,max)=>Array.isArray(v)&&v.length===n&&v.every(x=>Number.isFinite(x)&&Math.abs(x)<=max)
const colour=s=>typeof s==='string'&&/^#[a-f0-9]{6}$/i.test(s)
const round=x=>Math.round(x*1e9)/1e9
function check(ok,message='Invalid object source'){if(!ok)throw Error(message)}
function fields(o,keys){
  check(o&&typeof o==='object'&&!Array.isArray(o)&&Object.keys(o).length===keys.length&&keys.every(k=>Object.hasOwn(o,k)),'Unexpected object fields')
}
const turn=(x,y,a)=>{
  const c=Math.cos(a*Math.PI/180),s=Math.sin(a*Math.PI/180)
  return [x*c-y*s,x*s+y*c]
}
export function tideBench(){
  const parts=[],instances=[],layout=[]
  function part(id,size,paint,positions){
    parts.push({id,size,paint})
    positions.forEach((at,i)=>{
      const key=id+'-'+(i+1)
      instances.push({id:key,part:id})
      layout.push({id:key,at,yaw:0})
    })
  }
  const ends=[-560,560]
  part('foot',[108,472,36],'#233e42',ends.map(x=>[x,0,0]))
  part('leg',[82,76,292],'#315955',ends.flatMap(x=>[-156,156].map(y=>[x,y,36])))
  part('rail',[82,456,64],'#274843',ends.map(x=>[x,0,328]))
  part('stretcher',[1038,62,94],'#b66432',[[0,0,164]])
  part('brace',[82,236,94],'#315955',ends.map(x=>[x,0,164]))
  part('cap',[12,62,62],'#dca446',ends.map(x=>[x+Math.sign(x)*47,0,180]))
  part('slat',[1560,86,48],'#c58248',[-196,-98,0,98,196].map(y=>[0,y,392]))
  return {version:1,units:'mm',title:'Tide Bench',parts,instances,placements:layout,
    anchor:{floor:1,xy:[1.28,-.48],turn:0},scale:10,ink:[]}
}

export function readDesign(source){
  fields(source,['version','units','parts','instances','placements','title','anchor','scale','ink'])
  const {title,parts,instances,placements:layout,ink,scale,anchor}=source
  check(typeof title==='string'&&title.trim()&&title.length<=48&&!/[\x00-\x1f]/.test(title),'Invalid title')
  fields(anchor,['floor','xy','turn'])
  check(Number.isInteger(anchor.floor)&&anchor.floor>0&&vector(anchor.xy,2,1000)&&Number.isFinite(anchor.turn)&&Math.abs(anchor.turn)<=360,'Invalid anchor')
  check(Number.isInteger(scale)&&scale>=1&&scale<=100,'Use a print denominator between 1 and 100')
  check(Array.isArray(ink)&&ink.length<=32&&ink.every(line=>Array.isArray(line)&&line.length>=2&&line.length<=96&&
    line.every(p=>vector(p,2,1)&&p.every(x=>x>=0))),'Invalid drawing strokes')
  check([parts,instances,layout].every(a=>Array.isArray(a)&&a.length&&a.length<=40),'Expected 1–40 components')
  const index=partsIndex(source)
  check(index.bom.length===parts.length,'Unused part')
  for(const p of parts){
    fields(p,['id','size','paint'])
    check(id(p.id)&&colour(p.paint)&&vector(p.size,3,10000)&&p.size.every(n=>n>=1&&Number.isInteger(n)),'Expected positive whole millimetres and hex paint')
  }
  for(const r of instances){fields(r,['id','part']);check(id(r.id))}
  for(const r of layout){
    fields(r,['id','at','yaw'])
    check(vector(r.at,3,10000)&&r.at[2]>=0&&[0,90,180,270].includes(r.yaw),'Use quarter turns and nonnegative elevation')
  }
  const rows=placements(index,layout)
  const min=[Infinity,Infinity,Infinity],max=min.map(x=>-x)
  const blocks=rows.map(({id,part,at,yaw})=>{
    const {size,paint}=index.definitions.get(part)
    const [x,y,z]=at,[w,d,h]=size,[a,b]=yaw%180?[d/2,w/2]:[w/2,d/2]
    for(const [i,n] of [x-a,y-b,z].entries())min[i]=Math.min(min[i],n)
    for(const [i,n] of [x+a,y+b,z+h].entries())max[i]=Math.max(max[i],n)
    return {id,part,at,size,paint,turn:yaw,tone:'prop'}
  })
  check(min[2]===0,'Anchor the lowest face at z=0')
  return {blocks,min,max,size:max.map((x,i)=>round(x-min[i])),bom:index.bom.map(({part,quantity})=>{
    const {size,paint}=index.definitions.get(part)
    return {part,quantity,size,paint,volumeMm3:size.reduce((a,b)=>a*b)*quantity}
  })}
}

export function mounted(base,source){
  const {floor,xy,turn:yaw}=source.anchor
  const deck=base[floor-1]
  check(deck&&(deck.tone??'floor')==='floor'&&!deck.movable,'Anchor needs a fixed floor')
  const [x,y]=turn(...xy,deck.turn??0),angle=(deck.turn??0)+yaw
  const origin=[deck.at[0]+x,deck.at[1]+y,deck.at[2]+deck.size[2]]
  return readDesign(source).blocks.map(({at,size,paint,turn:t})=>{
    const [dx,dy]=turn(at[0]/1000,at[1]/1000,angle)
    return {at:[origin[0]+dx,origin[1]+dy,origin[2]+at[2]/1000].map(round),
      size:size.map(v=>v/1000),paint,turn:round(angle+t),tone:'prop'}
  })
}

export function validateObject(d,at,pin,canonical){
  const o=pin.object
  check(d.regions[at]==='place'&&d.shrine?.at!==at&&pin.kind==='greybox'&&pin.layout!==false,'Object requires an editable physical set')
  fields(o,['ref','revision','source',...(o?.revision>1?['previous']:[])])
  check(id(o.ref)&&Number.isSafeInteger(o.revision)&&o.revision>0,'Invalid object identity')
  if(o.revision>1)readDesign(o.previous)
  const {blocks}=pin.manifest
  readGreybox(pin.manifest)
  const n=readDesign(o.source).blocks.length
  check(canonical(mounted(blocks.slice(0,-n),o.source))===canonical(blocks.slice(-n)),'Object and set disagree')
}

// Test only box contact, without inferring fasteners, loads or stability.
// An attached component needs a face contact path to a grounded occurrence.
export function objectFit(blocks,anchor,deck){
  const boxes=blocks.map(({at:[x,y,z],size:[w,d,h],turn})=>{
    if(turn%180)[w,d]=[d,w]
    return [[x-w/2,y-d/2,z],[x+w/2,y+d/2,z+h]]
  })
  const connected=boxes.map(()=>[]),overlaps=[],grounded=new Set()
  for(const [i,[lo,hi]] of boxes.entries()){
    if(lo[2]===0)grounded.add(i)
    for(let j=0;j<i;j++){
      const lengths=lo.map((x,k)=>Math.min(hi[k],boxes[j][1][k])-Math.max(x,boxes[j][0][k]))
      if(lengths.some(n=>n< -1e-7)||lengths.filter(n=>n>1e-7).length<2)continue
      if(lengths.every(n=>n>1e-7))overlaps.push([blocks[j].id,blocks[i].id])
      else {connected[i].push(j);connected[j].push(i)}
    }
  }
  for(const i of grounded)for(const j of connected[i])grounded.add(j)
  const fit={overlaps,detached:blocks.filter((_,i)=>!grounded.has(i)).map(b=>b.id)}
  if(deck){
    fit.offDeck=blocks.filter(({at},i)=>{
      if(at[2]!==0)return false
      return boxes[i].some(([x])=>boxes[i].some(([,y])=>
        turn(x/1000,y/1000,anchor.turn).some((offset,j)=>Math.abs(offset+anchor.xy[j])>deck.size[j]/2+1e-8)))
    }).map(b=>b.id)
  }
  return fit
}

export function measureObject(d,region){
  const pin=d.recipes?.[region],o=pin?.object
  check(o,'No object in this region')
  const {ref,revision,source,previous}=o
  const {blocks,size,bom}=readDesign(source)
  const prior=previous&&readDesign(previous)
  const old=new Map(prior?.bom.map(r=>[r.part,r]))
  const changes=bom.map(r=>{
    const was=old.get(r.part)
    old.delete(r.part)
    const status=!was?'new':was.quantity!==r.quantity||was.size.some((n,i)=>n!==r.size[i])?'revised':'retained'
    return {...r,status,...(was?{previousSize:was.size,previousQuantity:was.quantity}:{})}
  })
  const start=pin.manifest.blocks.length-blocks.length
  return structuredClone({region,ref,revision,units:'mm',size,previousSize:prior?.size??null,parts:changes,fit:objectFit(blocks,source.anchor,pin.manifest.blocks[source.anchor.floor-1]),
    removed:[...old.keys()],anchor:source.anchor,scale:source.scale,source,
    collisions:blocks.map(({id,part},i)=>({id,part,block:start+i+1,metres:pin.manifest.blocks[start+i]}))})
}

// The first mount on an empty Quay is an explicit request for the harbour kit.
// All other mounts start with a pinned set. No renderer owns editable geometry.
export function objectDraft(input,region,change){
  const d=structuredClone(input)
  const {ref,op}=change??{}
  check(id(ref)&&typeof region==='string'&&Object.hasOwn(d.regions,region)&&d.regions[region]==='place','Choose an object ref and a place')
  let pin=d.recipes?.[region]
  if(op==='bench'&&!pin&&region==='Quay'){
    d.recipes??={}
    pin=d.recipes[region]={ref:'harbour-watch',kind:'greybox',manifest:structuredClone(harbour)}
  }
  check(pin?.kind==='greybox'&&pin.layout!==false&&d.shrine?.at!==region,'Pin an editable greybox set first')
  const old=pin.object,base=pin.manifest.blocks
  if(op==='bench'||op==='mount'){
    fields(change,op==='bench'?['op','ref']:['op','ref','source'])
    check(!old,'This set already has an object')
    check(!Object.values(d.recipes).some(p=>p.object?.ref===ref),'Duplicate object ref')
    pin.object={ref,revision:1,source:op==='bench'?tideBench():structuredClone(change.source)}
  }else{
    check(old&&ref===old.ref&&change.revision===old.revision,'Stale object revision')
    check(op==='revise'||op==='remove','Unknown object operation')
    fields(change,['op','ref','revision',...(op==='revise'?['source']:[])])
    base.splice(-old.source.instances.length)
    if(op==='remove')delete pin.object
    else pin.object={ref,revision:old.revision+1,source:structuredClone(change.source),previous:old.source}
  }
  if(pin.object)base.push(...mounted(base,pin.object.source))
  return d
}
