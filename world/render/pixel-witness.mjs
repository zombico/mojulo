import {validateFrame} from './frame.mjs'
import {materialize} from '../../research/rendering-24a/harbour.mjs'

const rad=Math.PI/180

// Keep the clipping order and arithmetic of eyes.mjs. Changing a boundary
// vertex by an ulp can change ownership on a shared edge.
function clip(poly,plane,sign){
  const out=[]
  let p=poly.at(-1)
  for(const q of poly){
    if((sign*(p[2]-plane)>=0)!==(sign*(q[2]-plane)>=0)){
      const t=(plane-p[2])/(q[2]-p[2])
      out.push(p.map((v,i)=>v+t*(q[i]-v)))
    }
    if(sign*(q[2]-plane)>=0)out.push(q)
    p=q
  }
  return out
}

// Borrow one immutable frame and its materials. No previous image,
// owner buffer, raster pass or screen-sized index is needed.
export function pixelWitness(frame,{field,rill,work}){
  const packet=validateFrame(frame)
  const {faces,cameras,bg,viewBox:{width:w,height:h}}=packet
  const {sampleSurface}=materialize(packet,field,rill,undefined,work)
  const {cameraPosition:eye,lookAt,horizontalFov}=cameras[0].worldFraming
  const [a,b,c]=lookAt.map((v,i)=>v-eye[i]),d=Math.hypot(a,b)
  const focal=w/2/Math.tan(horizontalFov*rad/2)
  const sky=parseInt(bg.slice(1),16),triangles=[]
  function local(point){
    const [x,y,z]=point.map((v,i)=>v-eye[i])
    return [(b*x-a*y)/d,d*z-c*(a*x+b*y)/d,a*x+b*y+c*z]
  }
  function add([x,y,z],[u,v,t],[l,m,n],id){
    const X=u-x,Y=v-y,U=l-x,V=m-y,D=X*V-Y*U
    if(Math.abs(D)<1e-9)return
    const left=Math.floor(Math.min(x,u,l)),right=Math.ceil(Math.max(x,u,l))
    const top=Math.floor(Math.min(y,v,m)),bottom=Math.ceil(Math.max(y,v,m))
    if(right<0||bottom<0||left>=w||top>=h)return
    triangles.push({left,right,top,bottom,x,y,z,X,Y,U,V,D,t,n,id})
  }
  faces.forEach((face,id)=>{
    const poly=clip(clip(face.corners.map(local),.1,1),8000,-1)
      .map(([x,y,z])=>[w/2+focal*x/z,h/2-focal*y/z,1/z])
    for(let i=2;i<poly.length;i++)add(poly[0],poly[i-1],poly[i],id)
  })
  let queries=0,tests=0,shades=0
  function inspect(k){
    if(!Number.isSafeInteger(k)||k<0||k>=w*h)throw RangeError('Pixel outside view')
    queries++
    const i=k%w,j=Math.floor(k/w)
    let depth=0,inv=0,id=-1
    for(const q of triangles){
      if(i<q.left||i>q.right||j<q.top||j>q.bottom)continue
      tests++
      const dx=i+.5-q.x,dy=j+.5-q.y
      const r=(dx*q.V-dy*q.U)/q.D,s=(dy*q.X-dx*q.Y)/q.D
      if(r<0||s<0||r+s>1)continue
      const candidate=q.z+r*(q.t-q.z)+s*(q.n-q.z)
      if(candidate<=depth)continue
      // Float32 determines replacement. The winner shades at full precision.
      depth=Math.fround(candidate)
      inv=candidate
      id=q.id
    }
    if(id<0)return {rgb:sky,face:null,position:null,inverseDepth:0}
    const face=faces[id],right=(i+.5-w/2)/focal,up=(h/2-j-.5)/focal,along=1-c*up/d
    const position=[eye[0]+(a*along+b*right/d)/inv,
      eye[1]+(b*along-a*right/d)/inv,eye[2]+(c+d*up)/inv]
    const footprint=1/(inv*focal)
    const rgb=sampleSurface(face,...position,footprint,parseInt(face.fill.slice(1),16),k)
    shades++
    return {rgb,face:id,position,inverseDepth:inv,footprint}
  }
  return {inspect,sample:k=>inspect(k).rgb,
    stats:()=>({faces:faces.length,triangles:triangles.length,queries,tests,shades})}
}
