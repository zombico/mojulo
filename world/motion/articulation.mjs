// Preserve the carrier's actual joints and section addresses at compile time.
// The gameplay skeleton controls motion. Its convenient abstract pivots need
// not coincide with the landmarks on a posed, proportioned source mesh.
import {add,sub,mul,dot,len,unit,mix,cross,clamp} from './math.mjs'
const X=[1,0,0],smooth=(l,h,t)=>{const u=clamp((t-l)/(h-l),0,1);return u*u*(3-2*u)}
const bell=x=>Math.exp(-x*x)
export function compileJoints(c,start,ground){
 const {step,fork}=c,n=32/step
 return fork.tracks.map(({side,rows,extension})=>{
  const {hip,knee,ankle,x}=ground.legs[side===1?1:0]
  const leg=[]
  for(let r=-12;r<=58;r+=step){
   const ids=r<=0?rows[(26+r)/step]:extension.rows[r/step-1]
   const d=r<=0?-35+15*r:r<14?-35+5*r:35+(ground.S-105)*(r-14)/38
   leg.push({r,d,ids:Array.from(ids,i=>i+start)})
  }
  const sleeve=start+fork.base-(side===1?2:1)*108/step*n
  const arm=[]
  for(let r=step;r<=76;r+=step)arm.push({r,ids:Array.from({length:n},(_,j)=>sleeve+(r/step-1)*n+j)})
  return {s:side>0?'R':'L',leg,arm,hip,knee,ankle,x}
 })
}
const pos=(v,i)=>[v[i]*.25,v[i+1]*.25,v[i+2]*.25]
const centre=(v,ids)=>mul(ids.reduce((p,i)=>add(p,pos(v,i*10)),[0,0,0]),1/ids.length)
function section(dir,x){
 const forward=unit(cross(x,dir))
 return [unit(cross(dir,forward)),forward]
}
function bake(row,v,origin,dir,x){
 const [lat,front]=section(dir,x)
 const local=[]
 for(const id of row.ids){
  const delta=sub(pos(v,id*10),origin)
  local.push({i:id*10,u:dot(lat,delta),w:dot(front,delta),h:dot(dir,delta)})
 }
 return local
}
export function bindJoints(mesh,m){
 if(!m.joints)return
 const {v,indices:f}=mesh
 const active=new Set()
 const parts=m.joints.map(({s,leg,arm,hip,knee,ankle,x})=>{
  const upper=unit(sub(knee,hip)),lower=unit(sub(ankle,knee))
  // Preserve the original upper join. Resolve the remaining thigh's
  // pre-bend across the whole segment instead of just above the kneecap.
  const upperRows=m.bridge.tracks.find(tr=>tr.side===(s==='R'?1:-1)).rows
  const leading=upperRows.slice(0,-leg.filter(q=>q.r<=0).length).map((ids,i)=>({ids,r:i*m.bridge.step-26,d:-41+12.6*(i*m.bridge.step-26)})).filter(row=>row.r>=-22)
  const legs=leading.concat(leg).map(row=>{
   const {r,d}=row,t=smooth(-114,114,d)
   const dir=unit(mix(upper,lower,t))
   const ctr=add(add(knee,mul(d<0?upper:lower,d)),mul(sub(lower,upper),Math.max(0,34-Math.abs(d))**2/136))
   const local=bake(row,v,ctr,dir,x)
   const gain=smooth(-22,-12,r)*(1-smooth(42,58,r))
   if(gain)for(const q of local)active.add(q.i)
   if(r< -2){
    for(const q of local)q.h=0
    const pivot=centre(v,row.ids)
    const [ax,fy]=section(upper,x)
    const offset=dot(fy,sub(pivot,ctr)),lateral=dot(ax,sub(pivot,ctr))
    const fore=5*bell((r+10)/7)
    for(const q of local){
     q.w+=fore-offset
     q.u-=lateral
    }
    return {r,d:-41+12.6*r,local,gain}
   }
   return {r,d,local,gain}
  })
  const center=r=>centre(v,arm.find(q=>q.r===r).ids)
  const root=center(arm[0].r),E=center(32),W=center(76)
  const U=unit(sub(E,root)),L=unit(sub(W,E))
  const arms=arm.map(row=>{
   const {r}=row,C=centre(v,row.ids)
   const dir=unit(mix(U,L,smooth(24,40,r)))
   const d=r<32?-len(sub(C,E))/len(sub(E,root)):len(sub(C,E))/len(sub(W,E))
   const local=bake(row,v,C,dir,X)
   // A terminal sleeve ring can overlap the fitted hand. Keep its full
   // bind section for the centre and axes, but leave rigid points under
   // the sole control of the wrist matrix (bone 5 on R, 8 on L).
   const gain=smooth(2,16,r)
   const sleeve=local.filter(({i})=>!((v[i+7]===5||v[i+7]===8)&&v[i+8]===1024))
   // Recompute normals across the entire ring, including its rigid boundary.
   if(gain)for(const q of local)active.add(q.i)
   return {r,d,local:sleeve,gain}
  })
  return {s,legs,arms,restBend:Math.acos(clamp(dot(upper,lower),-1,1))}
 })
 const girdle=bindGirdle(m.girdle,v,active)
 const ids=[...active],faces=[],flag=new Uint8Array(v.length/10)
 for(const i of ids)flag[i/10]=1
 for(let k=0;k<f.length;k+=3)if(flag[f[k]]||flag[f[k+1]]||flag[f[k+2]])faces.push(f[k]*10,f[k+1]*10,f[k+2]*10)
 return {parts,ids,girdle,flag,faces:new Uint32Array(faces),sum:new Float32Array(v.length)}
}
// The half-angle frame carries the patella or the elbow point. Extend the
// outer arc while leaving room on the inner fold as the two segments meet.
function limb(out,p,s,rows,leg,restBend){
 const A=p[(leg?'hip':'shoulder')+s],K=p[(leg?'knee':'elbow')+s],B=p[(leg?'ankle':'wrist')+s]
 const u=sub(K,A),l=sub(B,K),a=len(u),b=len(l),U=unit(u),L=unit(l)
 const bend=Math.acos(clamp(dot(U,L),-1,1))
 const mid=unit(add(U,L)),pole=cross(U,L)
 const axis=leg?X:unit(mix(X,unit(pole),smooth(.06,.28,len(pole))))
 const heel=p['heel'+s],toe=p['toe'+s]
 const pitch=leg&&heel&&toe?clamp((heel[2]-toe[2]+22)/213,0,1):0
 const strength=smooth(.65,2.45,bend),pinch=smooth(.48,1.72,bend)

 for(const row of rows){
  const {gain,r,local}=row
  if(!gain)continue
  const d=leg?row.d:row.d*(row.d<0?a:b)
  const radius=leg?96:60
  const phase=smooth(-radius,radius,d)
  const q=unit(mix(U,L,phase))
  const roll=leg?0:smooth(42,76,r)
  const lateral=leg||len(axis)<.01?X:mix(axis,X,roll)
  const [lat,fore]=section(q,lateral)

  const origin=add(K,mul(d<0?U:L,d))
  for(const {i,u:x,w:y,h} of local){
   const outer=leg?y:-y
   const t=smooth(-8,leg?36:28,outer)
   const f=leg?y-pitch*smooth(0,36,-y)*(8*bell((d-132)/56)-5*bell((d-225)/62))+(bend-restBend)*2.23*bell((d+10)/31)*t*bell(x/30)
    +3*strength*bell((d+80)/49)*t:y

   const width=x*(1+.069*pitch*bell((d-138)/62)+strength*(leg?.04:.026)*bell(d/55))

   // Clamp the inner surface against a shared separating plane. The
   // allowance scales with depth, keeping successive rows in order.
   const distance=dot(sub(origin,K),mid)+dot(lat,mid)*width+dot(fore,mid)*f+dot(q,mid)*h
   const sign=d<0?-1:1
   const gap=.095*Math.abs(d)-sign*distance
   const smoothGap=Math.max(0,gap)+Math.max(0,8-Math.abs(gap))**2/32
   const along=sign*smoothGap*pinch*(1-t)*(1-smooth(.63,.89,Math.abs(d)/(d<0?a:b)))
   for(let j=0;j<3;j++){
    const target=origin[j]+lat[j]*width+fore[j]*f+q[j]*h+mid[j]*along
    out[i+j]+=gain*(target-out[i+j])
   }
  }
 }
}
function normals({ids,faces:f,sum:v},out){
 for(const i of ids)v[i]=v[i+1]=v[i+2]=0
 for(let j=0;j<f.length;j+=3){
  const a=f[j],b=f[j+1],c=f[j+2]
  const x=out[b]-out[a],y=out[b+1]-out[a+1],z=out[b+2]-out[a+2],u=out[c]-out[a],w=out[c+1]-out[a+1],h=out[c+2]-out[a+2]
  const nx=y*h-z*w,ny=z*u-x*h,nz=x*w-y*u
  for(let k=j;k<j+3;k++){const i=f[k];v[i]+=nx;v[i+1]+=ny;v[i+2]+=nz}
 }
 for(const i of ids){
  const a=1/(Math.sqrt(v[i]**2+v[i+1]**2+v[i+2]**2)||1)
  for(let d=0;d<3;d++)out[i+3+d]=v[i+d]*a
 }
}
export function articulate(g,v,p){
 if(!g.joints)return
 for(const {s,legs,arms,restBend} of g.joints.parts){
  limb(v,p,s,legs,true,restBend)
  limb(v,p,s,arms,false,0)
 }
 shoulderSurface(g.joints,v,p)
 normals(g.joints,v)
}

import {compileBridge} from './pelvic-bridge.mjs'
export function compileCarrier(c,start,ground){
 if(!c.attachmentMasks?.length)throw new Error('Compile from the anatomical carrier with captureJoints enabled')
 const group=rows=>rows.filter(r=>r.weight>.001&&r.ns.length).map(r=>[r.index/10+start,Math.round(1024*r.weight),...r.ns.map(x=>x/10+start)])
 const masks=c.attachmentMasks.map(([id,...weights])=>[id+start,...weights])
 return {bridge:compileBridge(c,start),joints:compileJoints(c,start,ground),girdle:{masks,patches:group(c.patches),zone:group(c.shoulderZone)}}
}
function bindGirdle(meta,v,active){
 if(!meta)return
 const bind=group=>group.map(([id,w,...ns])=>{
  active.add(id*10)
  return {i:id*10,w:w/1024,ns:ns.map(x=>x*10)}
 })
 const masks=meta.masks.map(([id,a,b,c])=>{
  const i=id*10
  active.add(i)
  return {i,s:v[i]>0?1:0,collar:a/1024,blade:b/1024,cap:c/1024}
 })
 return {masks,patches:bind(meta.patches),zone:bind(meta.zone)}
}
function shoulderSurface({girdle:g,sum},out,p){
 if(!g)return
 // Feed the carrier's clavicle, scapula and socket masks from actual arm
 // motion in the moving rib frame. Leave gameplay sockets and hands alone.
 const axis=unit(sub(p.shoulderR,p.shoulderL)),up=unit(sub(p.neckHub,p.navel)),forward=unit(cross(up,axis))
 const arms=['L','R'].map(s=>{
  const arm=unit(sub(p['elbow'+s],p['shoulder'+s]))
  return {reach:dot(arm,forward),lift:clamp(1+dot(arm,up),0,1.2)}
 })
 for(const {i,s,collar,blade,cap} of g.masks){
  const {reach,lift}=arms[s]
  const dx=(s?1:-1)*blade*reach*5,dy=(cap*4+collar*2)*reach-blade*lift*2,dz=(cap*4+blade*2+collar*2.55)*lift
  for(let j=0;j<3;j++)out[i+j]+=dx*axis[j]+dy*forward[j]+dz*up[j]
 }
 // The carrier's existing shoulder saddle and armhole fairing neighbourhoods.
 for(let pass=0;pass<9;pass++){
  const patch=pass<4?g.patches:g.zone
  for(const {i,w,ns} of patch){
   let x=0,y=0,z=0
   for(const id of ns){x+=out[id];y+=out[id+1];z+=out[id+2]}
   sum[i]=out[i]+w*(x/ns.length-out[i])
   sum[i+1]=out[i+1]+w*(y/ns.length-out[i+1])
   sum[i+2]=out[i+2]+w*(z/ns.length-out[i+2])
  }
  for(const {i} of patch)for(let j=0;j<3;j++)out[i+j]=sum[i+j]
 }
}
