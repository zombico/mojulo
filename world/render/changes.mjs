import {projectedPolygon} from '../eyes.mjs'
import {trailContinuity} from './pickups.mjs'
// Exact for the present opaque, locally shaded quads. A future pass with
// remote dependencies must invalidate until it has a complete dependency set.
const same=(x,y)=>JSON.stringify(x)===JSON.stringify(y)
export function bounds(packet,face,gpu=false){
  const {width:w,height:h}=packet.viewBox
  if(!gpu){
    const poly=projectedPolygon(packet.cameras[0].worldFraming,w,h)(face.corners)
    if(poly.length<3)return [0,0,0,0]
    let l=w,t=h,r=0,bottom=0
    for(const [u,v] of poly){
      if(!Number.isFinite(u)||!Number.isFinite(v))return null
      l=Math.min(l,Math.floor(u)-1);t=Math.min(t,Math.floor(v)-1)
      r=Math.max(r,Math.ceil(u)+1);bottom=Math.max(bottom,Math.ceil(v)+1)
    }
    return [Math.max(0,l),Math.max(0,t),Math.min(w,r),Math.min(h,bottom)]
  }
  const {cameraPosition:eye,lookAt,horizontalFov}=packet.cameras[0].worldFraming
  const [a,b,c]=lookAt.map((v,i)=>v-eye[i]),d=Math.hypot(a,b)
  const f=w/2/Math.tan(horizontalFov*Math.PI/360)
  let l=w,t=h,r=0,bottom=0
  for(const p of face.corners){
    const [x,y,z]=p.map((v,i)=>v-eye[i]),depth=x*a+y*b+z*c
    if(depth<=.1)return null
    const u=w/2+f*(b*x-a*y)/d/depth,v=h/2-f*(d*z-c*(a*x+b*y)/d)/depth
    // Leave room inside the one-pixel guard for f32 camera and vertex
    // rounding. Extreme scales or grazing depth require full replay.
    const error=2e-6*Math.max(1,...eye.map(Math.abs),...p.map(Math.abs))
    if(depth<=.1+error||error*(f+Math.abs(u-w/2)+Math.abs(v-h/2))/depth>.5)return null
    l=Math.min(l,Math.floor(u)-1);t=Math.min(t,Math.floor(v)-1)
    r=Math.max(r,Math.ceil(u)+1);bottom=Math.max(bottom,Math.ceil(v)+1)
  }
  return [Math.max(0,l),Math.max(0,t),Math.min(w,r),Math.min(h,bottom)]
}

function causes(before,after){
  const map=p=>new Map((p?.slots??[]).map(slot=>[slot.key,slot]))
  const old=map(before),next=map(after),changes=[]
  for(const part of new Set([...old.keys(),...next.keys()])){
    const a=old.get(part),b=next.get(part)
    const reasons=!a?['added']:!b?['removed']:
      ['pose','shape','material'].filter(k=>!same(a[k],b[k]))
    if(reasons.length){
      const cause=reasons.includes('pose')&&b.slide&&!same(a.slide,b.slide)?{slide:b.slide}:{}
      changes.push({part,reasons,...cause})
    }
  }
  return changes
}

// Compare the last actually consumed packet, never a tick guess or a
// producer's previous frame. Presentation can skip frames or change lenses.
export function changes(previous,frame,invalid,envelope=false){
  const a=previous?.packet,b=frame.packet
  const {width,height}=b.viewBox,total=width*height
  const parts=causes(a,b)
  const full=reason=>({reason,parts,rects:[],redraw:total,reuse:0})
  if(invalid||!a)return full(invalid||'cold')
  if(previous.region!==frame.region||previous.scope!==frame.scope)return full('scope')
  if(!same(a.viewBox,b.viewBox)||!same(a.cameras,b.cameras))return full('camera')
  if(a.bg!==b.bg)return full('background')
  if((a.trail||b.trail||a.slots?.[0]?.key?.startsWith('trail/')||b.slots?.[0]?.key?.startsWith('trail/'))&&
    !trailContinuity(a,b))return full('ownership')
  const keys=p=>p.faces.map(f=>f.address)
  const left=keys(a),right=keys(b)
  if(!same(left,right)||right.some(x=>!x)||new Set(right).size!==right.length)
    return full('topology')
  const rects=[],affected=new Set()
  for(let i=0;i<b.faces.length;i++){
    const old=a.faces[i],next=b.faces[i]
    if(same(old,next))continue
    const {shadows:leftShadows=[],...leftFace}=old
    const {shadows:rightShadows=[],...rightFace}=next
    let damage=[old,next]
    if(same(leftFace,rightFace)){
      // Both the abandoned footprint and the new one need repair, even
      // when the caster itself is off camera or a producer frame was skipped.
      const changed=(a,b)=>{
        const byPart=new Map(b.map(s=>[s.caster,s]))
        return a.filter(s=>!same(s,byPart.get(s.caster)))
      }
      damage=[...changed(leftShadows,rightShadows),...changed(rightShadows,leftShadows)]
    }else affected.add(next.part)
    for(const f of damage){
      const rect=bounds(b,f,envelope)
      if(!rect)return full('near plane')
      if(rect[0]<rect[2]&&rect[1]<rect[3])rects.push(rect)
    }
  }
  for(const part of affected)if(!parts.some(x=>x.part===part))
    parts.push({part,reasons:[part?.startsWith('helper/')?'helper':'shading']})
  if(!rects.length)return {reason:affected.size?'offscreen':'unchanged',parts,rects,redraw:0,reuse:total}
  // The GPU issues one ordered replay, so use one conservative scissor.
  if(envelope){
    const box=rects.reduce(([x,y,w,h],[l,t,r,b])=>
      [Math.min(x,l),Math.min(y,t),Math.max(w,r),Math.max(h,b)])
    const redraw=(box[2]-box[0])*(box[3]-box[1])
    return {reason:'surfaces',parts,rects,box,redraw,reuse:total-redraw}
  }
  const mask=new Uint8Array(total)
  for(const [l,t,r,h] of rects)for(let y=t;y<h;y++)mask.fill(1,y*width+l,y*width+r)
  let redraw=0
  for(let i=0;i<total;i++)redraw+=mask[i]
  return {reason:'surfaces',parts,rects,mask,redraw,reuse:total-redraw}
}

export function describe(change){
  const {mask,...report}=change
  return report
}

export function snapshot(frame){
  return JSON.parse(JSON.stringify({region:frame.region,scope:frame.scope,packet:frame.packet}))
}
