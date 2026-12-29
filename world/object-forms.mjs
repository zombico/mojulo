import {readDesign} from './object.mjs'
import {packBed} from '../control/lib/graph/tooling/print-bed.js'
import {greyboxBlockFaces} from '../control/lib/graph/level/greybox-scene.js'
import {facesToStl} from '../control/lib/graph/scene/scene-stl.js'

// Boxes have exact bounds. Put the shortest side upright for the print job.
// Quarter-turn packing uses the same component IDs as the assembly.
export function printLayout(source,bed=[220,220,250]){
  readDesign(source)
  const bodies=new Map(source.parts.map(({id,size})=>{
    const max=size.toSorted((a,b)=>b-a).map(x=>x/source.scale)
    return [id,{isEmpty:()=>false,boundingBox:()=>({min:[0,0,0],max})}]
  }))
  const plan=packBed(source,bodies,{bed})
  return {...plan,units:'mm',scale:source.scale,placements:plan.placements.map(row=>({
    ...row,height:bodies.get(row.part).boundingBox().max[2]
  }))}
}
export function printObject(report,plate=1,bed){
  const plan=printLayout(report.source,bed)
  const rows=plan.placements.filter(p=>p.plate===plate)
  if(!rows.length)throw Error('Choose a plate from 1 to '+plan.plateCount)
  const faces=rows.flatMap(({bounds:[x,y,X,Y],height},i)=>{
    const sides=greyboxBlockFaces({at:[(x+X)/2,(y+Y)/2,0],size:[X-x,Y-y,height],tone:'prop',turn:0},i)
    // Greybox decks deliberately omit their underside. Seal each occurrence
    // independently using the same corners in reverse order.
    return [...sides,{...sides[0],corners:sides[0].corners.map(([u,v])=>[u,v,0]).reverse(),normal:[0,0,-1]}]
  })
  const generator='Mojulo '+report.ref+' r'+report.revision+' plate '+plate+' mm'
  const mesh=facesToStl({faces},{generator})
  if(mesh?.triangleCount!==rows.length*12)throw Error('Incomplete object mesh')
  return {...mesh,plan}
}

const esc=x=>String(x).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
const fmt=x=>+x.toFixed(2)
export function objectPlate({ref,revision,source}){
  const {blocks,min,size:[w,d,h]}=readDesign(source)
  const k=Math.min(720/w,210/h,210/d,288/d)
  const out=[]
  const text=(x,y,t,px=16,align='start',font='monospace')=>out.push('<text x="'+x+'" y="'+y+'" font-size="'+px+'" text-anchor="'+align+'" font-family="'+font+'">'+esc(t)+'</text>')
  const line=(x,y,X,Y)=>out.push('<path d="M'+x+' '+y+' L'+X+' '+Y+'" stroke="#547675"/>')
  const dim=(x,y,X,Y,n)=>{
    line(x,y,X,Y)
    for(const [a,b] of [[x,y],[X,Y]])line(a-4,b+4,a+4,b-4)
    text((x+X)/2+(x===X?10:0),(y+Y)/2-7,fmt(n),16,x===X?'start':'middle')
  }
  function draw(a,b,depth,x,y,reverse){
    for(const block of blocks.toSorted((u,v)=>reverse*(v.at[depth]-u.at[depth]))){
      const [u,v,z]=block.at,[W,D,H]=block.size
      const s=block.turn%180?[D,W,H]:[W,D,H]
      const p=[u-s[0]/2-min[0],v-s[1]/2-min[1],z]
      out.push('<rect x="'+fmt(x+p[a]*k)+'" y="'+fmt(y-(p[b]+s[b])*k)+'" width="'+fmt(s[a]*k)+'" height="'+fmt(s[b]*k)+'" fill="'+block.paint+'" stroke="#183e41" stroke-width="1.25"/>')
    }
  }
  text(54,60,'MOJULO   /   OBJECT STUDIES   /   '+ref+'   ·   R'+revision,17)
  text(1144,60,'MM   /   01',17,'end')
  line(52,82,1148,82)
  text(52,140,source.title,source.title.length>30?30:45,'start','Georgia, serif')
  text(54,197,'01   FRONT')
  text(846,197,'02   END')
  draw(0,2,1,54,430,1)
  draw(1,2,0,846,430,-1)
  dim(54,463,54+w*k,463,w)
  dim(54+w*k+15,430,54+w*k+15,430-h*k,h)
  dim(846,463,846+d*k,463,d)
  line(52,492,1148,492)
  text(54,532,'03   PLAN')
  draw(0,1,2,54,767,-1)
  text(846,532,'04   ASSEMBLY')
  text(846,603,blocks.length+' components',25,'start','Georgia, serif')
  text(846,641,source.parts.length+' part types')
  text(846,676,'Anchor   /   Floor '+source.anchor.floor)
  text(846,710,'Model    /   1:'+source.scale)
  text(846,762,'Dimensions govern')
  for(const path of source.ink)out.push('<polyline stroke="#c94b23" stroke-width="3" fill="none" stroke-linecap="round" stroke-linejoin="round" points="'+path.map(([x,y])=>fmt(x*1200)+','+fmt(y*820)).join(' ')+'"/>')
  return '<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="820" viewBox="0 0 1200 820" fill="#183e41"><rect width="1200" height="820" fill="#faf8ed"/>'+out.join('')+'</svg>'
}
