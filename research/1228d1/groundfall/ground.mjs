import {roll13,rocker13} from './foot.mjs'
// World units are millimetres. Up is Z. The subject's left side is +X.
const g12=(()=>{
 const rad=Math.PI/180
 const sum=(a,b,k=1)=>[a[0]+k*b[0],a[1]+k*b[1],a[2]+k*b[2]]
 const dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2]
 const unit=a=>{const inv=1/Math.max(1e-9,Math.hypot(...a));return a.map(x=>x*inv)}
 const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]]
 const clamp=(n,a,b)=>Math.max(a,Math.min(b,n))
 const ease=(lo,hi,n)=>{let q=clamp((n-lo)/(hi-lo),0,1);return q*q*(3-2*q)}
 const mix=(a,b,t)=>sum(a,sum(b,a,-1),t)
 const len=v=>Math.hypot(...v)
 const dist=(a,b)=>len(sum(a,b,-1))
 const deg=(a,b)=>Math.acos(clamp(dot(a,b),-1,1))/rad
 const front=yaw=>[Math.sin(yaw),Math.cos(yaw),0]
 const right=yaw=>[Math.cos(yaw),-Math.sin(yaw),0]
 const axes=(yaw,pitch,roll)=>{
  const y=yaw*rad,p=pitch*rad,r=roll*rad
  const rotate=([x,b,z])=>{
   const a=x*Math.cos(y)+b*Math.sin(y),f=b*Math.cos(y)-x*Math.sin(y)
   const h=z*Math.cos(p)-f*Math.sin(p)
   return [a*Math.cos(r)+h*Math.sin(r),f*Math.cos(p)+z*Math.sin(p),h*Math.cos(r)-a*Math.sin(r)]
  }
  return {rotate,invert:v=>[[1,0,0],[0,1,0],[0,0,1]].map(q=>dot(rotate(q),v))}
 }
 return {rad,sum,dot,unit,cross,clamp,ease,mix,len,dist,deg,front,right,axes}
})()
export function ground12(m,cfg){
 const {rad,sum,dot,unit,cross,clamp,ease,mix,len,dist,deg,front,right,axes}=g12
 const planted=cfg.version!=='free',test=cfg.clip==='rise',stance=cfg.stance??1
 const width=cfg.actor==='Erik'?1.04:cfg.actor==='Anika'?1.025:1,depth=cfg.actor==='Erik'?1.035:cfg.actor==='Anika'?.963:1
 const cd=cfg.actor==='Anika'?726:744
 const L=cfg.actor==='Anika'?421:435,S=cfg.actor==='Anika'?418:431,H=88
 const base=-(cd+L+S-24+H)
 const wave=(1-Math.cos(2*Math.PI*cfg.t/4.4))*.5
 const lift=m.walk?0:(cfg.lift12??0)*(test?wave:1), pads=[Math.max(0,-lift),Math.max(0,lift)]
 const paired=cfg.clip==='push'||cfg.clip==='roll'
 const half=(paired?139:cfg.clip==='cut'?210:cfg.clip==='calf'?124:cfg.clip==='drive'?161:180)*stance
 const step=paired?(cfg.clip==='roll'?192:159)*(cfg.mirror?-1:1):cfg.clip==='drive'?88:0,angle=cfg.toe??14
 const authored={dip:m.dip,dx:m.dx,dy:m.dy,tilt:m.tilt}
 const W=m.walk
 const fixed=W?W.feet.map(q=>[...q.at,base+H+q.gap]):m.legs.map(({side},i)=>[side*half,-17+side*step,base+H+pads[i]])
 const feet=W?W.feet:[roll13(cfg,0,m),roll13(cfg,1,m)]
 const anchor=fixed.map((v,i)=>{
  const r=feet[i],pt=sum(v,front((i?1:-1)*angle*rad),r.forward)
  pt[2]+=r.up-H
  return pt
 })
 const contact=planted?1:0
 const bias=clamp(.5+m.dx/(2*half),.12,.88)
 // Share the change in support height between pelvic translation and roll.
 // Bound the height by the intersection of both leg reach envelopes.
 const mean=pads[0]*(1-bias)+pads[1]*bias
 const response=cfg.response??1
 m.tilt-=contact*response*.55*Math.atan2(lift,2*half)/rad
 m.dip-=contact*response*.87*mean
 // Transfer some of the ankle excursion into the pelvis. The support
 // opposite the pushing foot can still limit its vertical travel.
 if(m.action13&&planted){
  const two=cfg.clip==='calf',s=m.action13.sign
  const q=feet[s===1?0:1],k=response
  m.dy+=k*q.forward*(two?.75:cfg.clip==='cut'?.22:.63)
  m.dip-=k*(q.up-H)*(two?1.19:.875)
  if(!two)m.tilt+=s*k*(q.up-H)*.020
 }
 const R=axes(m.pelvis,m.tip,m.tilt)
 const hips=()=>m.legs.map(({side})=>sum([m.dx,m.dy,-620-m.dip],R.rotate([side*89*width,-21*depth,620-cd])))
 if(W&&cfg.version==="centre")m.dx-=R.rotate([0,-21*depth,620-cd])[0]
 const before=hips()
 let limit=0
 for(let j=0;j<2;j++){
  const [x,y,z]=sum(before[j],anchor[j],-1)
  const top=Math.sqrt(Math.max(1,(L+S-4)**2-x*x-y*y))
  const d=z-top-limit
  limit+=W&&Math.abs(d)<6?(d+6)**2/24:Math.max(0,d)
 }
 m.dip+=contact*limit
 const joints=hips()
 if(W){
  W.mid=mix(joints[0],joints[1],.5)
  W.offsetX=Math.abs(W.mid[0]-W.plant[0])
  W.distance=Math.hypot(W.mid[0]-W.plant[0],W.mid[1]-W.plant[1])
  W.forward=W.mid[1]+21
 }
 m.ground={walk:W,planted,base,pads,anchor,fixed,H,L,S,half,authored,limit:contact*limit,delta:authored.dip-m.dip,roll:m.tilt-authored.tilt,legs:[]}
 for(let i=0;i<2;i++){
  const leg=m.legs[i],side=leg.side,hip=joints[i],target=anchor[i]
  const yaw=side*angle*rad
  const kneeYaw=yaw+.18*m.pelvis*rad
  const pole=front(kneeYaw)
  let ankle,knee
  if(planted){
   const axis=unit(sum(target,hip,-1)),d=dist(hip,target)
   const travel=(L*L-S*S+d*d)/(2*d)
   const height=Math.sqrt(Math.max(0,L*L-travel*travel))
   const guide=unit(sum(pole,axis,-dot(pole,axis)))
   knee=sum(sum(hip,axis,travel),guide,height)
   ankle=target.slice()
   // Invert the pelvic and thigh bases in the same order as bridge11.
   const local=R.invert(unit(sum(knee,hip,-1)))
   const turn=kneeYaw-m.pelvis*rad*.92
   const across=local[0]*Math.cos(turn)-local[1]*Math.sin(turn)
   const ahead=local[0]*Math.sin(turn)+local[1]*Math.cos(turn)
   leg.yaw=m.pelvis+turn/rad
   leg.flex=Math.asin(clamp(ahead,-1,1))/rad-m.tip
   leg.abduct=Math.atan2(across*side,-local[2])/rad-m.tilt*side
  }else{
   // Retain the 11 thigh channels. An authored shank counter-swing has no
   // access to the ankle anchors, platform height or contact correction.
   const b=(leg.flex+m.tip)*rad,a=(leg.abduct+m.tilt*side)*rad,t=(leg.yaw-m.pelvis)*rad
   const lateral=side*Math.sin(a)*Math.cos(b),fwd=Math.sin(b)
   const down=R.rotate([lateral*Math.cos(t)+fwd*Math.sin(t),fwd*Math.cos(t)-lateral*Math.sin(t),-Math.cos(b)*Math.cos(a)])
   knee=sum(hip,down,L)
   const shin=(-9-.62*Math.max(leg.flex,0))*rad
   ankle=sum(knee,unit([side*.095*stance+Math.sin(shin)*Math.sin(yaw),Math.sin(shin)*Math.cos(yaw),-Math.cos(shin)]),S)
  }
  const upper=unit(sum(knee,hip,-1)),lower=unit(sum(ankle,knee,-1))
  const bend=deg(upper,lower)
  let x=unit(cross(lower,upper))
  if(dot(x,right(kneeYaw))<0)x=x.map(n=>-n)
  if(!planted||bend<2)x=right(kneeYaw)
  const frontU=unit(cross(x,upper)),frontD=unit(cross(x,lower))
  const sole=sum(ankle,[0,0,-H]),F=front(yaw),X=right(yaw)
  const foot=feet[i],origin=planted?sum(fixed[i],[0,0,-H]):sole
  const sample=(y,h=0)=>{
   const [u,v]=rocker13(y,h,foot),point=sum(origin,F,u)
   point[2]+=v
   return point
  }
  const heel=sample(-70),ball=sample(120),toe=sample(201)
  const path=[-70,0,69,85,101,117,133,149,165,201].map(y=>sample(y))
  const shin=Math.atan2(-dot(lower,F),-lower[2])/rad
  const ankleAngle=shin-foot.pitch/rad
  const q={foot,origin,heelPoint:sample(0),toe,path,ankleAngle,side,hip,knee,ankle,target,upper,lower,x,frontU,frontD,yaw,F,X,heel,ball,sole,bend,
   clearance:ankle[2]-target[2],drift:Math.hypot(ankle[0]-target[0],ankle[1]-target[1])}
  m.ground.legs.push(q)
 }
}

export {g12}
