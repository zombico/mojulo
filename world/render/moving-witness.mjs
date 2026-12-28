import {perspective} from '../eyes.mjs'
import {validateFrame} from './frame.mjs'
import {pixelWitness} from './pixel-witness.mjs'

function identities(packet){
  const ids=new Map()
  for(const [i,f] of packet.faces.entries()){
    if(typeof f.address!=='string'||!f.address||ids.has(f.address))
      throw Error('Expected unique stable face addresses')
    ids.set(f.address,i)
  }
  return ids
}
const stamp=f=>JSON.stringify([f.corners,f.group,f.surface,f.fill,f.ambient,f.shadows,f.ember])
const channel=(x,y,s)=>Math.abs(((x>>s)&255)-((y>>s)&255))
export const difference=(x,y)=>Math.max(channel(x,y,0),channel(x,y,8),channel(x,y,16))

// Capture yesterday only. A renderer retaining its winners could supply
// this evidence directly. Here we explicitly pay for a visibility replay.
export function rememberView(frame,{w,h,rgb},epoch){
  const packet=validateFrame(frame)
  if(epoch==null||w!==packet.viewBox.width||h!==packet.viewBox.height||
    !(rgb instanceof Uint8Array)||rgb.length!==h*(3*w+1))throw Error('Invalid history')
  const ids=identities(packet),n=w*h
  const owner=new Uint16Array(n),position=new Float64Array(n*3),color=new Uint32Array(n)
  perspective({...packet,deferred:true,visibilityOnly:true,sampleSurface(f,x,y,z,footprint,base,k){
    owner[k]=1+ids.get(f.address)
    position[3*k]=x;position[3*k+1]=y;position[3*k+2]=z
    const j=3*k+1+Math.floor(k/w)
    color[k]=(rgb[j]<<16)|(rgb[j+1]<<8)|rgb[j+2]
  }})
  return {w,h,epoch,owner,position,color,geometry:packet.faces.map(f=>JSON.stringify(f.corners)),keys:[...ids.keys()],stamps:packet.faces.map(stamp)}
}

export function moveView(history,frame,epoch){
  const packet=validateFrame(frame),ids=identities(packet)
  const {width:w,height:h}=packet.viewBox,n=w*h
  const {cameraPosition:eye,lookAt,horizontalFov}=packet.cameras[0].worldFraming
  const [a,b,c]=lookAt.map((v,i)=>v-eye[i]),d=Math.hypot(a,b)
  const focal=w/2/Math.tan(horizontalFov*Math.PI/360)
  const previous=history.keys.map((key,i)=>{
    const id=ids.get(key)
    return id!==undefined&&history.stamps[i]===stamp(packet.faces[id])?id+1:0
  })
  const owner=new Uint16Array(n),color=new Uint32Array(n),depth=new Float64Array(n)
  const risk=new Uint8Array(n)
  let rejected=0
  for(let k=0;k<history.owner.length;k++){
    if(!history.owner[k])continue
    const id=previous[history.owner[k]-1]
    if(!id||epoch==null||history.epoch!==epoch){rejected++;continue}
    const x=history.position[3*k]-eye[0],y=history.position[3*k+1]-eye[1],z=history.position[3*k+2]-eye[2]
    const distance=a*x+b*y+c*z
    if(distance<.1||distance>8000)continue
    const u=w/2+focal*(b*x-a*y)/d/distance,v=h/2-focal*(d*z-c*(a*x+b*y)/d)/distance
    if(u<0||v<0||u>=w||v>=h)continue
    const i=Math.floor(u),j=Math.floor(v),p=i+j*w
    if(owner[p]&&depth[p]<=distance)continue
    depth[p]=distance
    owner[p]=id
    color[p]=history.color[k]
    risk[p]=Math.round(100*Math.hypot(i+.5-u,j+.5-v))
  }
  // Unchanged receivers may now be hidden by a moved or newly added face.
  // Project bounds only. A near-plane crossing conservatively covers the view.
  const prior=new Map(history.keys.map((key,i)=>[key,history.geometry[i]]))
  const bounds=[]
  for(const f of packet.faces){
    if(prior.get(f.address)===JSON.stringify(f.corners))continue
    let left=w,right=-1,top=h,bottom=-1
    for(const point of f.corners){
      const [x,y,z]=point.map((v,i)=>v-eye[i]),s=a*x+b*y+c*z
      if(s<.1){left=top=0;right=w;bottom=h;break}
      const u=w/2+focal*(b*x-a*y)/d/s,v=h/2-focal*(d*z-c*(a*x+b*y)/d)/s
      left=Math.min(left,u);right=Math.max(right,u)
      top=Math.min(top,v);bottom=Math.max(bottom,v)
    }
    bounds.push({left,right,top,bottom})
  }
  const candidates=[],inside=[],outside=[]
  for(let k=0;k<n;k++)if(owner[k]){
    candidates.push(k)
    const x=k%w
    if(bounds.length){
      const u=x+.5,v=Math.floor(k/w)+.5
      const changed=bounds.some(r=>u>=r.left&&u<=r.right&&v>=r.top&&v<=r.bottom)
      if(changed)inside.push(k)
      else outside.push(k)
    }
    let edge=0
    for(const p of [x?k-1:k,x<w-1?k+1:k,k>=w?k-w:k,k<n-w?k+w:k]){
      edge=Math.max(edge,owner[p]!==owner[k]?128:Math.min(96,difference(color[k],color[p])))
    }
    risk[k]+=edge
  }
  return {frame,w,h,owner,color,risk,candidates,rejected,inside,outside}
}

// One sample per equal population stratum. The risk policy chooses the
// highest-risk prediction among up to eight offset alternatives per stratum.
export function selectChecks(view,gas,policy='risk',phase=0){
  if(!Number.isSafeInteger(gas)||gas<0||!['risk','uniform','motion'].includes(policy)||
    !Number.isInteger(phase)||phase<0||phase>=16)throw RangeError('Invalid audit')
  if(policy==='motion'&&view.inside.length&&view.outside.length){
    const count=Math.min(view.inside.length,Math.max(Math.ceil(gas/2),gas-view.outside.length))
    return [...selectChecks({...view,candidates:view.inside},count,'uniform',phase),
      ...selectChecks({...view,candidates:view.outside},gas-count,'risk',phase)]
  }
  const {candidates,risk}=view,n=candidates.length,m=Math.min(n,gas),out=[]
  for(let i=0;i<m;i++){
    const lo=Math.floor(i*n/m),len=Math.floor((i+1)*n/m)-lo
    const start=Math.floor((phase+.5)*len/16)
    let k=candidates[lo+start]
    if(policy!=='uniform')for(let j=1;j<8;j++){
      const p=candidates[lo+(start+Math.floor(j*len/8))%len]
      if(risk[p]>risk[k])k=p
    }
    out.push(k)
  }
  return out
}

export function auditView(view,materials,gas,policy='risk',phase=0){
  const checks=selectChecks(view,gas,policy,phase),failures=[]
  if(!checks.length)return {spent:0,failures}
  const witness=pixelWitness(view.frame,materials)
  for(const k of checks){
    const hit=witness.inspect(k)
    const wrongOwner=view.owner[k]!==((hit.face??-1)+1)
    const error=difference(hit.rgb,view.color[k])
    if(wrongOwner||error>4)failures.push({k,wrongOwner,error,rgb:hit.rgb})
  }
  return {spent:witness.stats().queries,failures}
}
