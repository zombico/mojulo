import {assembleGreyboxScene} from '../control/lib/graph/level/greybox-scene.js'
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

// Project only geometry. Never import a recipe's scripts, camera, entities or walk controls.
export function residentScene(blocks,camera,background){
  const {faces,bg}=assembleGreyboxScene({kind:'greybox',walk:false,background,
    blocks:blocks.map(({at,size,turn,tone,paint})=>({at,size,turn:turn??0,
      tone:['floor','wall','edge','prop'].includes(tone)?tone:'floor',
      ...(typeof paint==='string'&&/^#[0-9a-f]{6}$/i.test(paint)?{paint}:{})}))})
  return {faces,bg,viewBox:{width:1200,height:620},cameras:[{name:'resident',worldFraming:camera}],walk:false}
}

// Offline and SVG backend for the same Z-up camera and pre-shaded 3.3 faces.
export function perspective({faces,cameras,bg,viewBox:{width:w,height:h}}){
  const {cameraPosition:eye,lookAt,horizontalFov}=cameras[0].worldFraming
  const [a,b,c]=lookAt.map((v,i)=>v-eye[i]),d=Math.hypot(a,b)
  const focal=w/2/Math.tan(horizontalFov*rad/2)
  const depth=new Float32Array(w*h),rgb=new Uint8Array(h*(3*w+1))
  function put(i,color){
    const k=3*i+1+Math.floor(i/w)
    rgb[k]=color>>16;rgb[k+1]=color>>8;rgb[k+2]=color
  }
  const sky=parseInt(bg.slice(1),16)
  for(let i=0;i<w*h;i++)put(i,sky)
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
  function triangle([x,y,z],[u,v,t],[l,m,n],color){
    const X=u-x,Y=v-y,U=l-x,V=m-y,D=X*V-Y*U
    if(Math.abs(D)<1e-9)return
    const left=Math.max(0,Math.floor(Math.min(x,u,l))),right=Math.min(w-1,Math.ceil(Math.max(x,u,l)))
    const top=Math.max(0,Math.floor(Math.min(y,v,m))),bottom=Math.min(h-1,Math.ceil(Math.max(y,v,m)))
    for(let j=top;j<=bottom;j++)for(let i=left;i<=right;i++){
      const dx=i+.5-x,dy=j+.5-y
      const r=(dx*V-dy*U)/D,s=(dy*X-dx*Y)/D
      if(r<0||s<0||r+s>1)continue
      const inv=z+r*(t-z)+s*(n-z),k=j*w+i
      if(inv>depth[k]){depth[k]=inv;put(k,color)}
    }
  }
  for(const face of faces){
    const polygon=clip(clip(face.corners.map(local),.1,1),8000,-1)
      .map(([x,y,z])=>[w/2+focal*x/z,h/2-focal*y/z,1/z])
    for(let i=2;i<polygon.length;i++)triangle(polygon[0],polygon[i-1],polygon[i],parseInt(face.fill.slice(1),16))
  }
  return {w,h,rgb}
}
