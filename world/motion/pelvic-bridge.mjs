// The compiled carrier keeps the original fork11 material coordinates.
// Columns 0 and 64 and the short inner arc are shared by BOTH sides.
const clamp=x=>Math.min(1,Math.max(0,x))
function ease(a,b,x){const u=clamp((x-a)/(b-a));return u*u*(3-2*u)}
export function compileBridge(c,start){
 return {base:start+c.fork.base,step:c.step,tracks:c.fork.tracks.map(({side,rows})=>({side,rows:rows.map(ids=>Array.from(ids,i=>i+start))}))}
}
export function bindBridge(mesh,b){
 if(!b)return
 const {step,base}=b,flags=new Uint8Array(mesh.v.length/10),surface=[],normals=[]
 const tracks=b.tracks.map(({side,rows})=>{
  const index=(a,k)=>k>=222?rows[(k-222)/step][a/step]:base+((k-130)/step-1)*128/step+((96+side*a+128)%128)/step
  const strips=[]
  for(let a=0;a<84;a+=step){
   const rear=ease(19,51,a),inner=a>64
   const outside=Math.exp(-(((a-32)/13)**2))
   const front=1-ease(13,35,a)
   const band=[]
   for(let k=inner?222:194;k<=242;k+=step){
    const id=index(a,k),shared=!!flags[id]
    if(!flags[id])surface.push(id*10)
    flags[id]=1
    if(k<=194||k>=242||shared)continue
    const r=k-222
    // Character 11 separates the front, rear and shared fold at the fork.
    const ramp=inner?ease(0,13,r):ease(0,16,Math.min(a,64-a)+Math.max(0,r))
    const w=((1-rear)*ease(204,230,k)+rear*ease(211,239,k))*ramp
    const fade=inner?0:ease(0,12,Math.min(a,64-a)+Math.max(0,r))
    const t=(k-194)/48
    band.push({i:id*10,k,w,fade,t,ramp})
   }
   strips.push({a,front,rear,outside,inner,band,anchor:[194,208,232,242].map(k=>index(inner?0:a,k)*10)})
  }
  return {side,strips}
 })
 // Reuse the surface neighbours for a local, symmetric fairing pass.
 const adj=new Map(surface.map(i=>[i,new Set()]))
 const f=mesh.indices
 for(let j=0;j<f.length;j+=3)for(let k=0;k<3;k++){
  const row=adj.get(10*f[j+k])
  if(row)row.add(10*f[j+(k+1)%3]).add(10*f[j+(k+2)%3])
 }
 const smooth=[]
 for(const tr of tracks)for(const strip of tr.strips)for(const {i,k} of strip.band){
  const w=.62*ease(194,205,k)*(1-ease(232,242,k))
  if(w>0&&adj.get(i).size)smooth.push({i,w,adj:[...adj.get(i)]})
 }
 for(let k=0;k<f.length;k+=3)if(flags[f[k]]||flags[f[k+1]]||flags[f[k+2]])normals.push(f[k]*10,f[k+1]*10,f[k+2]*10)
 return {tracks,surface,smooth,flags,ref:new Float32Array(mesh.v.length),normals:new Uint32Array(normals),sums:new Float32Array(mesh.v.length)}
}
function flex(p,s){
 const h=p['hip'+s],n=p.navel,c=p.pelvisHub,k=p['knee'+s]
 return Math.atan2(k[1]-h[1],h[2]-k[2])+Math.atan2(n[1]-c[1],n[2]-c[2])
}
export function applyBridge(mesh,out,p,ms){
 const node=mesh.bridge
 if(!node)return
 const gains=node.tracks.map(({side})=>ease(.24,1.70,flex(p,side>0?'R':'L')))
 const active=1-(1-gains[0])*(1-gains[1])
 if(!active)return
 const v=mesh.v,ref=node.ref
 // A shared vertex always sees both legs. The centre of the fork
 // stays on the pelvis and the sides pick up femur rotation gradually.
 for(let j=0;j<2;j++)for(const strip of node.tracks[j].strips){
  const {side}=node.tracks[j]
  for(const {i,ramp} of strip.band){
   if(ramp===1)continue
   const q=v[i+8]/1024
   if(v[i+6]===0&&(v[i+7]===9||v[i+7]===12)){
    const l=ms[12],r=ms[9],a=ms[0],x=v[i]*.25,y=v[i+1]*.25,z=v[i+2]*.25
    const share=side*ramp*.5+.5
    const newQ=q*(.40+.60*ramp)
    for(let d=0;d<3;d++){
     const base=a[d]*x+a[d+3]*y+a[d+6]*z+a[d+9]
     const left=l[d]*x+l[d+3]*y+l[d+6]*z+l[d+9]
     const right=r[d]*x+r[d+3]*y+r[d+6]*z+r[d+9]
     const dest=base+newQ*((left-base)*(1-share)+(right-base)*share)
     out[i+d]+=(dest-out[i+d])*active
    }
   }
  }
 }
 for(const i of node.surface){ref[i]=out[i];ref[i+1]=out[i+1];ref[i+2]=out[i+2]}
 for(let j=0;j<2;j++){
  const {side,strips}=node.tracks[j],amount=gains[j]
  if(!amount)continue
  for(const strip of strips){
   const {band,anchor:[A,B,C,D],front,rear,outside,inner}=strip
   if(inner)continue
   for(const {i,k,w,fade,t} of band){
    if(!fade)continue
    const u=t+(.04*(w-.5)-.108)*Math.sin(Math.PI*t),h=1-u
    const gain=amount*fade*Math.min(.96,.98*front+.48*outside+.08*rear)
    for(let d=1;d<3;d++){
     const a=ref[A+d],b=ref[B+d],c=ref[C+d],e=ref[D+d]
     const curve=a*h*h*h+3*b*u*h*h+3*c*u*u*h+e*u*u*u
     out[i+d]+=(curve-ref[i+d])*gain
    }
    out[i]+=side*amount*outside*4*Math.sin(Math.PI*t)**2
   }
  }
 }
 // Same six local passes as the step-2 carrier. Each pass reads the
 // whole previous surface, so traversal order cannot steer the pose.
 for(let pass=0;pass<6;pass++){
  for(const {i,w,adj} of node.smooth){
   let x=0,y=0,z=0
   for(const n of adj){x+=out[n];y+=out[n+1];z+=out[n+2]}
   ref[i]=out[i]+active*w*(x/adj.length-out[i])
   ref[i+1]=out[i+1]+active*w*(y/adj.length-out[i+1])
   ref[i+2]=out[i+2]+active*w*(z/adj.length-out[i+2])
  }
  for(const {i} of node.smooth){out[i]=ref[i];out[i+1]=ref[i+1];out[i+2]=ref[i+2]}
 }
 // Distribute the available length along the front of a compressed fold
 // in proportion to its neutral edge lengths, keeping both ends fixed.
 for(let j=0;j<2;j++)for(const strip of node.tracks[j].strips){
  const {a,band,front}=strip
  const blend=.58*gains[j]*front*ease(0,10,a)
  if(!blend)continue
  let total=0,rest=0
  for(let n=0;n<band.length;n++){
   const {i}=band[n]
   if(n){
    const prev=band[n-1].i
    total+=Math.hypot(out[i]-out[prev],out[i+1]-out[prev+1],out[i+2]-out[prev+2])
    rest+=Math.hypot(v[i]-v[prev],v[i+1]-v[prev+1],v[i+2]-v[prev+2])
   }
   ref[i]=out[i];ref[i+1]=out[i+1];ref[i+2]=out[i+2]
   ref[i+3]=total;ref[i+4]=rest
  }
  let next=1
  for(let n=1;n<band.length-1;n++){
   const i=band[n].i,target=ref[i+3]+blend*(ref[i+4]*total/rest-ref[i+3])
   while(next<band.length-1&&ref[band[next].i+3]<target)next++
   const lo=band[next-1].i,hi=band[next].i,u=(target-ref[lo+3])/Math.max(1e-6,ref[hi+3]-ref[lo+3])
   for(let d=0;d<3;d++)out[i+d]=ref[lo+d]+u*(ref[hi+d]-ref[lo+d])
  }
 }
 surfaceNormals(node,out,active)
}
function surfaceNormals({surface,normals:f,sums:v},o,gain){
 for(const i of surface)v[i]=v[i+1]=v[i+2]=0
 for(let j=0;j<f.length;j+=3){
  const a=f[j],b=f[j+1],c=f[j+2]
  const x=o[b]-o[a],y=o[b+1]-o[a+1],z=o[b+2]-o[a+2],u=o[c]-o[a],w=o[c+1]-o[a+1],h=o[c+2]-o[a+2]
  const nx=y*h-z*w,ny=z*u-x*h,nz=x*w-y*u
  for(let k=j;k<j+3;k++){const i=f[k];v[i]+=nx;v[i+1]+=ny;v[i+2]+=nz}
 }
 for(const i of surface){
  const l=Math.sqrt(v[i]**2+v[i+1]**2+v[i+2]**2)
  if(l>1e-6)for(let d=0;d<3;d++)o[i+3+d]+=gain*(v[i+d]/l-o[i+3+d])
 }
}
