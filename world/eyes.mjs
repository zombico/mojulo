import {readGreybox,greyboxBlockFaces} from '../control/lib/graph/level/greybox-scene.js'
import {eyePoint} from './spatial.mjs'

const rad=Math.PI/180
export function residentCamera(space,focus,angle,pitch){
  const eye=eyePoint(space.position,space.body)
  const target=space.paths.find(p=>p.to===focus)?.end??eye
  const yaw=Math.atan2(target[0]-eye[0],target[1]-eye[1])+angle%360*rad
  const rise=pitch*rad
  const dir=[Math.sin(yaw)*Math.cos(rise),Math.cos(yaw)*Math.cos(rise),Math.sin(rise)]
  return {cameraPosition:eye,lookAt:eye.map((x,i)=>x+dir[i]),horizontalFov:103}
}

// Draw a temporary deckhand at the verified contact point. These faces
// belong to this view only and never enter the authored block list.
function deckhand(block,partner){
  const [x,y,z]=partner.feet,scale=partner.scale??1
  const [u,v]=block.at,angle=Math.atan2(y-v,u-x)+Math.PI/2
  const c=Math.cos(angle),s=Math.sin(angle),parts=[]
  function box(a,b,h,w,d,t,paint){
    parts.push({at:[x+(a*c-b*s)*scale,y+(a*s+b*c)*scale,z+(h>=1.31?h-.035:h)*scale],
      size:[w*scale,d*scale,t*scale],turn:angle*180/Math.PI,paint,tone:'prop'})
  }
  const coat='#f4ab36',boot='#202d43',band='#ffedbf',skin='#b67452'
  for(const side of [-1,1]){
    box(side*.11,side*.05,0,.17,.30,.13,boot)
    box(side*.11,side*.05,.13,.16,.18,.67,'#374f64')
  }
  box(0,0,.74,.43,.27,.57,coat)
  box(0,0,.9,.445,.28,.07,band)
  box(0,.05,1.31,.15,.13,.09,skin)
  box(0,.08,1.38,.265,.245,.25,skin)
  box(0,-.019,1.45,.28,.08,.18,boot)
  box(0,.08,1.59,.31,.29,.11,coat)
  box(0,.13,1.565,.33,.39,.045,boot)
  for(const side of [-1,1]){
    box(side*.082,.205,1.487,.034,.018,.035,boot)
    const a=side*.225
    box(a,.025,1.015,.125,.17,.27,coat)
    if(side===1&&partner.hands===1)continue
    const span=Math.max(.18,Math.hypot(u-x,v-y)/scale-Math.min(...block.size.slice(0,2))/(2*scale))
    box(a,.08+span/2,1.015,.115,span,.115,coat)
    box(a,span,.998,.125,.06,.13,band)
    box(a,span+.08,.975,.135,.13,.14,boot)
  }
  return parts
}

// Project only geometry. Never import a recipe's scripts, camera, entities or walk controls.
export function residentScene(blocks,camera,background,assist,cache=[]){
  if(assist)blocks=blocks.concat(deckhand(blocks[assist.block-1],assist))
  const {blocks:normalized}=readGreybox({kind:'greybox',walk:false,background,
    blocks:blocks.map(({at,size,turn,tone,paint})=>({at,size,turn:turn??0,
      tone:['floor','wall','edge','prop'].includes(tone)?tone:'floor',
      ...(typeof paint==='string'&&/^#[0-9a-f]{6}$/i.test(paint)?{paint}:{})}))})
  const bg=background??'#16171b'
  // The cache owns normalized geometry only. Return detached corners so a
  // consumer cannot change later frames by mutating one of its packets.
  cache.length=normalized.length
  const faces=normalized.flatMap((block,i)=>{
    const key=JSON.stringify(block)
    if(cache[i]?.key!==key)cache[i]={key,faces:greyboxBlockFaces(block,i)}
    return cache[i].faces.map(f=>({...f,corners:f.corners.map(v=>v.slice()),normal:f.normal.slice()}))
  })
  return {faces,bg,viewBox:{width:1200,height:620},cameras:[{name:'resident',worldFraming:camera}],walk:false}
}

// Share the exact projection and clipping arithmetic with CPU damage bounds.
// The GPU has its own precision guard and keeps the conservative replay.
export function projectedPolygon(camera,w,h){
  const {cameraPosition:eye,lookAt,horizontalFov}=camera
  const [a,b,c]=lookAt.map((v,i)=>v-eye[i]),d=Math.hypot(a,b)
  const focal=w/2/Math.tan(horizontalFov*rad/2)
  function local(point){
    const [x,y,z]=point.map((v,i)=>v-eye[i])
    return [(b*x-a*y)/d,d*z-c*(a*x+b*y)/d,a*x+b*y+c*z]
  }
  function clip(poly,plane,sign){
    const out=[]
    let p=poly.at(-1)
    for(const q of poly){
      const inside=v=>sign*(v[2]-plane)>=0
      if(inside(p)!==inside(q)){
        const t=(plane-p[2])/(q[2]-p[2])
        out.push(p.map((v,i)=>v+t*(q[i]-v)))
      }
      if(inside(q))out.push(q)
      p=q
    }
    return out
  }
  return corners=>clip(clip(corners.map(local),.1,1),8000,-1)
      .map(([x,y,z])=>[w/2+focal*x/z,h/2-focal*y/z,1/z])
}

// Offline and SVG backend for the same Z-up camera and pre-shaded 3.3 faces.
export function perspective({faces,cameras,bg,sampleSurface,deferred,visibilityOnly,viewBox:{width:w,height:h}},repair){
  const {cameraPosition:eye,lookAt,horizontalFov}=cameras[0].worldFraming
  const [a,b,c]=lookAt.map((v,i)=>v-eye[i]),d=Math.hypot(a,b)
  const focal=w/2/Math.tan(horizontalFov*rad/2)
  const project=projectedPolygon(cameras[0].worldFraming,w,h)
  // Clear depth and replay ALL occluders at damaged samples. A moved
  // foreground object can uncover surfaces which were hidden last frame.
  const depth=new Float32Array(w*h),rgb=visibilityOnly?null:repair?repair.rgb.slice():new Uint8Array(h*(3*w+1))
  // Preserve the original float depth test and the winning double precision
  // inverse depth. Reconstruct only the frontmost surface at each pixel.
  const owners=deferred?new Uint16Array(w*h):null
  const exact=deferred?new Float64Array(w*h):null
  let ordinal=0
  const mask=repair?.mask,probe=repair?.probe
  function put(i,color){
    const k=3*i+1+Math.floor(i/w)
    rgb[k]=color>>16;rgb[k+1]=color>>8;rgb[k+2]=color
  }
  const sky=parseInt(bg.slice(1),16)
  if(rgb)for(let i=0;i<w*h;i++)if(!mask||mask[i])put(i,sky)
  function resolveSample(k,i,j,inv,face,color){
    // Invert projection at the winning pixel centre, including clipped faces.
    const right=(i+.5-w/2)/focal,up=(h/2-j-.5)/focal,along=1-c*up/d
    const result=sampleSurface(face,eye[0]+(a*along+b*right/d)/inv,
      eye[1]+(b*along-a*right/d)/inv,eye[2]+(c+d*up)/inv,1/(inv*focal),color,k)
    if(rgb)put(k,result)
  }
  function triangle([x,y,z],[u,v,t],[l,m,n],color,face){
    const X=u-x,Y=v-y,U=l-x,V=m-y,D=X*V-Y*U
    if(Math.abs(D)<1e-9)return
    const left=Math.max(0,Math.floor(Math.min(x,u,l))),right=Math.min(w-1,Math.ceil(Math.max(x,u,l)))
    const top=Math.max(0,Math.floor(Math.min(y,v,m))),bottom=Math.min(h-1,Math.ceil(Math.max(y,v,m)))
    const x0=probe?Math.max(left,probe[0]):left,x1=probe?Math.min(right,probe[0]):right
    const y0=probe?Math.max(top,probe[1]):top,y1=probe?Math.min(bottom,probe[1]):bottom
    for(let j=y0;j<=y1;j++)for(let i=x0;i<=x1;i++){
      if(mask&&!mask[j*w+i])continue
      const dx=i+.5-x,dy=j+.5-y
      const r=(dx*V-dy*U)/D,s=(dy*X-dx*Y)/D
      if(r<0||s<0||r+s>1)continue
      const inv=z+r*(t-z)+s*(n-z),k=j*w+i
      if(inv<=depth[k])continue
      depth[k]=inv
      if(owners){owners[k]=ordinal;exact[k]=inv;continue}
      if(typeof sampleSurface!=='function'){put(k,color);continue}
      resolveSample(k,i,j,inv,face,color)
    }
  }
  for(const face of faces){
    ordinal++
    const polygon=project(face.corners)
    for(let i=2;i<polygon.length;i++)triangle(polygon[0],polygon[i-1],polygon[i],parseInt(face.fill.slice(1),16),face)
  }
  if(owners){
    const colors=faces.map(f=>parseInt(f.fill.slice(1),16))
    for(let k=0;k<owners.length;k++){
      if(!owners[k])continue
      const i=k%w,j=Math.floor(k/w),inv=exact[k],id=owners[k]-1
      resolveSample(k,i,j,inv,faces[id],colors[id])
    }
  }
  return {w,h,rgb}
}
