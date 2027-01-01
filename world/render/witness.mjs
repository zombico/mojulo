// Node-side measurement only. Both cameras use the installed resident renderer.
// Never insert an inspection camera into the world or move the player to film it.
import {hash} from 'node:crypto'
import {createProjection,createMaterials,cpuFrame,inspectPixel} from './frame.mjs'
import {changes} from './changes.mjs'
import {stillwater} from './stillwater.mjs'
import {pickupKey} from './pickups.mjs'
import {perspective} from '../eyes.mjs'
import {png} from '../virtual-gpu.mjs'

let materials
const width=840,height=434
export function inspection(a,b){
  const x=(a.at[0]+b.at[0])/2,y=(a.at[1]+b.at[1])/2
  const span=Math.hypot(a.at[0]-b.at[0],a.at[1]-b.at[1])
  const d=Math.max(1.6,span*.59)
  // Look across the edit, keeping both endpoints at equal depth.
  const angle=span?Math.atan2(b.at[1]-a.at[1],a.at[0]-b.at[0]):0
  return {eye:[x-d*.76*Math.sin(angle),y-d*.76*Math.cos(angle),.24+d*.65],angle:angle*180/Math.PI,pitch:-Math.atan2(.65,.76)*180/Math.PI}
}

export function take(state,part,lens,project=createProjection()){
  const s=structuredClone(state)
  if(lens?.eye){
    const space=s.context.space
    space.position=lens.eye.slice()
    space.position[2]-=space.body.height*.91
    space.paths=[]
  }
  const frame=project(s,lens??{})
  const p=frame.packet
  p.viewBox={width,height}
  if(!materials)materials=createMaterials(stillwater())
  const {rgb}=cpuFrame(frame,materials)
  // An independent depth pass resolves the last winning fragment, including
  // occlusion. Matching a colour or a projected bounding box would be unsafe.
  const mask=new Uint8Array(width*height)
  perspective({...p,visibilityOnly:true,sampleSurface(face,x,y,z,footprint,color,pixel){
    mask[pixel]=Number(face.part===part)
    return color
  }})
  let count=0,left=width,right=-1,top=height,bottom=-1
  for(let k=0;k<mask.length;k++)if(mask[k]){
    const x=k%width,y=Math.floor(k/width)
    left=Math.min(left,x);right=Math.max(right,x);top=Math.min(top,y);bottom=Math.max(bottom,y)
    count++
  }
  let sample=null
  if(count){
    let distance=Infinity,index
    for(let k=0;k<mask.length;k++)if(mask[k]){
      const d=(2*(k%width)-left-right)**2+(2*Math.floor(k/width)-top-bottom)**2
      if(d<distance){index=k;distance=d}
    }
    const x=index%width,y=Math.floor(index/width)
    const hit=inspectPixel(frame,x,y,materials)
    const i=3*index+1+y
    if(hit.part!==part || hit.rgb!==(rgb[i]*65536+rgb[i+1]*256+rgb[i+2]))throw Error('Pixel replay disagrees')
    sample={x,y,address:hit.address,rgb:'#'+hit.rgb.toString(16).padStart(6,'0')}
  }
  const bytes=png(width,height,rgb)
  return {frame,mask,rgb,bytes,camera:p.cameras[0].worldFraming,summary:{faces:p.faces.length,
    pixels:count,bounds:count?[left,top,right,bottom]:null,sample,image:hash('sha256',bytes)}}
}
export function compare(a,b){
  if(JSON.stringify(a.camera)!==JSON.stringify(b.camera))throw Error('Comparison camera changed')
  let changed=0,attributed=0
  for(let k=0;k<a.mask.length;k++){
    const i=3*k+1+Math.floor(k/width)
    if(a.rgb[i]===b.rgb[i]&&a.rgb[i+1]===b.rgb[i+1]&&a.rgb[i+2]===b.rgb[i+2])continue
    changed++
    if(a.mask[k]||b.mask[k])attributed++
  }
  const {reason,redraw,reuse}=changes(a.frame,b.frame)
  return {plan:{reason,redraw,reuse},before:a.summary,after:b.summary,changed,attributed,other:changed-attributed}
}
export function witnessViews(before,after,ref,id,a,b){
  const part=pickupKey(ref,id),lens=inspection(a,b)
  const images=[],views={}
  const began=performance.now()
  materials??=createMaterials(stillwater())
  const prepareMs=Math.round((performance.now()-began)*100)/100
  for(const [name,view] of [['resident',null],['down',{pitch:-72}],['inspection',lens]]){
    const project=createProjection()
    const first=take(before,part,view,project)
    const next=take(after,part,view,project)
    views[name]=compare(first,next)
    if(name!=='resident')images.push(first.bytes,next.bytes)
  }
  return {images,prepareMs,screen:{part,width,height,lens,views}}
}
