// Mojulo 1228c CLOSE 02. Modified from the recovered 05D.2 study. See NOTICE.
import {fitFrame07} from '../../../1228d1/groundfall/shape.mjs'
import {adaptSkull07,join07,finish07} from '../../../1228d1/groundfall/join.mjs'
import {fairJaw} from '../../../1228d1/groundfall/band.mjs'
import {roll13,rocker13} from '../../../1228d1/groundfall/foot.mjs'
import {waist10} from '../../../1228d1/groundfall/waist.mjs'
import {step14} from '../../../1228d1/groundfall/step.mjs'
import {center08} from '../../../1228d1/groundfall/performance.mjs'
import {groundfall15} from '../origin/steps.mjs'
import {settle03} from '../origin/memory.mjs'
const b11=x=>Math.exp(-x*x), s11=(a,b,v)=>{let t=Math.min(1,Math.max(0,(v-a)/(b-a)));return t*t*(3-2*t)}
const mix11=(a,b,t)=>a+(b-a)*t
function curve11(points,t){
 let i=0
 while(i<points.length-2&&t>points[i+1][0])i++
 const a=points[i],b=points[i+1],p=points[i-1]||a,q=points[i+2]||b
 const h=b[0]-a[0],u=(t-a[0])/h
 return [1,2,3].map(k=>mix11(a[k],b[k],u*u*(3-2*u))+h*u*(1-u)*((1-u)*(b[k]-p[k])/(b[0]-p[0])-u*(q[k]-a[k])/(q[0]-a[0])))
}
const edge11=[[0,0,38,806],[4,32,64,796],[11,78,83,785],[18,122,76,778],[25,154,44,772],[32,167,-14,769],[38,160,-75,772],[46,135,-124,780],[53,87,-153,790],[59,43,-149,797],[64,0,-98,808]]
const upper11=[[0,0,90,696],[8,58,84,696],[17,115,59,694],[25,148,26,692],[32,157,-16,691],[40,148,-78,690],[48,118,-124,689],[55,72,-143,689],[61,25,-139,690],[64,0,-136,691]]
const thigh11=[[0,25,32,898],[5,48,58,898],[12,89,77,898],[20,138,64,898],[27,165,32,898],[32,172,-8,898],[39,163,-59,898],[47,134,-94,898],[54,89,-107,898],[60,49,-97,898],[64,28,-80,898],[70,12,-47,898],[76,10,-11,898],[81,17,17,898],[84,25,32,898]]
function fork11(a){
 if(a<=64)return curve11(edge11,a)
 const t=(a-64)/20
 return [0,mix11(-98,38,t),808-2*t+17*Math.sin(Math.PI*t)]
}
function leg11(a,r){
 const start=fork11(a),end=curve11(thigh11,a)
 const x=end[0],y=end[1],d=808+9.2*r+1.17*r*r*.105
 const u=s11(0,1,r/11),w=s11(8,28,r),wide=1-.24*w
 const inner=a>64
 const t=Math.min(1,r/11)
 const amt=inner?t*.74+u*.26:u*.65+t*.35
 return [mix11(start[0],97+(x-91)*wide-6*(1-w),amt),mix11(start[1],-13+(y+13)*(1-.27*w)+7*w,amt),d+(start[2]-808)*(1-s11(0,12,r))]
}
function forkPattern11(P,faces,step){
 const W=128/step,base=P.length/6-108/step*W,stop=base+92/step*W
 P.length=stop*6
 while(faces.length&&faces.at(-1)>=stop)faces.length-=6
 const row=(a,side)=>stop-W+((96+side*a+128)%128)/step
 function put(x,y,d,s,a,k){
  const idx=P.length/6
  P.push(x*s,y,d,0,k,0)
  return idx
 }
 const shared=new Map(),tracks=[]
 for(const side of [-1,1]){
  let prev=[]
  for(let a=0;a<84;a+=step){
   if(a<=64)prev.push(row(a,side))
   else {
    if(!shared.has(a))shared.set(a,put(...fork11(a),1,a,222))
    prev.push(shared.get(a))
   }
  }
  const rows=[prev]
  for(let r=step;r<=26;r+=step){
   const ring=[]
   for(let a=0;a<84;a+=step)ring.push(put(...leg11(a,r),side,a,222+r))
   for(let i=0;i<ring.length;i++){
    const next=(i+1)%ring.length
    const u=side>0?i:next,v=side>0?next:i
    faces.push(prev[u],prev[v],ring[u],prev[v],ring[v],ring[u])
   }
   rows.push(ring)
   prev=ring
  }
  const extension=extend12(P,faces,step,side,prev)
  tracks.push({side,rows,extension})

 }
 const first=base+(66/step)*W, all=Array.from({length:P.length/6-first},()=>new Set())
 for(let i=faces.length-3;i>=0;i-=3){
  if(faces[i]<first-W)break
  for(let j=0;j<3;j++){
   let a=faces[i+j],b=faces[i+(j+1)%3]
   if(a>=first)all[a-first].add(b)
   if(b>=first)all[b-first].add(a)
  }
 }
 const smooth=all.map((row,j)=>{
  const id=first+j,k=P[id*6+4], w=s11(196,205,k)*(1-s11(233,244,k))
  return {i:id*10,adj:[...row].map(a=>a*10),w:.62*w}
 }).filter(q=>q.w>0)
 return {base,stop,tracks,smooth}
}
function bridge11(mesh,m,cfg){
 const {v,p,step,fork}=mesh,{base,tracks}=fork
 const rad=Math.PI/180,sy=Math.sin(rad*m.pelvis),cy=Math.cos(rad*m.pelvis),sp=Math.sin(rad*m.tip),cp=Math.cos(rad*m.tip),sl=Math.sin(rad*m.tilt),cl=Math.cos(rad*m.tilt)
 const width=cfg.actor==='Erik'?1.04:cfg.actor==='Anika'?1.025:1,depth=cfg.actor==='Erik'?1.035:cfg.actor==='Anika'?.963:1
 const dz=cfg.actor==='Anika'?0:18
 const world=(x,y,d)=>{
  const h=620-d,u=x*cy+y*sy,q=y*cy-x*sy,r=q*cp+h*sp,z=h*cp-q*sp
  return [m.dx+u*cl+z*sl,m.dy+r,-620-m.dip+z*cl-u*sl]
 }
 const get=(id)=>Array.from(v.subarray(id*10,id*10+3))
 if((cfg.finish==='bridge'||cfg.finish==='leg'))for(let n=0;n<v.length;n+=10){
  v[n+6]=0;v[n+7]=0;v[n+8]=0
  if(n/10>=base&&n/10<fork.stop){
   const j=(n/10-base)%(128/step)
   v[n+6]=Math.abs((j*step+96)%128-64)
   v[n+7]=130+step*(1+Math.floor((n/10-base)/(128/step)))
   v[n+8]=m.legs[(j*step+96)%128<64?0:1].load
  }
 }
 const results=[]
 for(const {side,rows} of tracks){
  const femur=m.legs[side>0?1:0]
  const bend=(femur.flex+m.tip)*rad
  const spread=(femur.abduct+m.tilt*side)*rad
  const turn=(femur.yaw-m.pelvis)*rad
  const cx=side*89*width,cy0=-21*depth,cd=726+dz
  const gain=cfg.form??1

  function pose(id,a,k,x,y,d){
   const i=id*10,r=k-222
   let weight=s11(196,210,k)
   const front=b11((a-14)/15),rear=b11((a-52)/13)
   const ramp=a>64?s11(0,13,r):s11(0,16,Math.min(a,64-a)+Math.max(0,r))
   const outer=b11((a-33)/11)
   const force=Math.max(0,bend)
   // Pressure spreads across the upper gluteal plane. The fold shortens
   // laterally and releases as the femur comes forward.
   const seat=b11((a-52)/11)*b11((k-217)/10)
   const pocket=b11((k-225+(a-54)*.30)/1.68)*b11((a-55)/8)
   const hollow=b11((a-38)/4.7)*b11((k-217)/6)
   const tendon=b11((a-26-.2*(k-216))/5.8)*b11((k-216)/12)
   const crease=b11((k-(221-.48*a))/2.1)*b11((a-14)/12)
   const seatForce=10.5+6.5*femur.load-3.8*force
   x+=gain*(outer*(6*b11((k-211)/7)-3*b11((k-217)/4.8)) +3.5*tendon-3.2*hollow)
   y+=gain*(-seatForce*seat+(10.5-5*force)*pocket-(4.8+4*force)*crease+4.2*tendon)
   if(a>64){x-=gain*(3.5*tendon-3.2*hollow);y-=gain*(-seatForce*seat+(10.5-5*force)*pocket-(4.8+4*force)*crease+4.2*tendon)}
   const thigh=s11(217,233,k)
   const axis=30-.21*(k-221)
   x+=gain*thigh*(3*b11((a-axis)/5.1)-2.4*b11((a-axis-7)/3.5)+2.6*b11((a-41)/5))
   y+=gain*thigh*(5.2*b11((a-12-.2*(k-230))/6.5)-2.2*b11((a-22)/3.6)-4*b11((a-49)/6)+2*b11((a-55)/3))
   x*=width*side;y*=depth;d+=dz
   const frontWeight=s11(204,230,k),backWeight=s11(211,239,k)

   const w=mix11(frontWeight,backWeight,s11(19,51,a))*ramp
   const B=bend*w,A=spread*w,T=turn*w
   const l=x-cx,b=y-cy0,h=cd-d
   const uy=b*Math.cos(B)-h*Math.sin(B),uz=b*Math.sin(B)+h*Math.cos(B)
   const ux=l*Math.cos(A)-side*uz*Math.sin(A),vz=uz*Math.cos(A)+side*l*Math.sin(A)
   const localX=cx+ux*Math.cos(T)+uy*Math.sin(T),localY=cy0+uy*Math.cos(T)-ux*Math.sin(T)
   const dest=world(localX,localY,cd-vz)
   for(let j=0;j<3;j++)v[i+j]=weight===1?dest[j]:mix11(v[i+j],dest[j],weight)
   if(k>=210){v[i+6]=140;v[i+7]=Math.min(a,64-a);v[i+8]=k;v[i+9]=2}
   if((cfg.finish==='bridge'||cfg.finish==='leg')){v[i+6]=a;v[i+7]=k;v[i+8]=femur.load}
  }
  for(let a=0;a<=64;a+=step){
   const col=((96+side*a+128)%128)/step
   const start=base+(66/step-1)*128/step+col
   const upper=curve11(upper11,a),edge=fork11(a)
   const knots=[[196,Math.abs(p[start*6])/width,p[start*6+1]/depth,p[start*6+2]-dz],[208,...upper],[222,...edge]]
   for(let k=196+step;k<=222;k+=step){
    if(side>0&&(a===0||a===64))continue
    const point=curve11(knots,k)
    pose(base+((k-130)/step-1)*128/step+col,a,k,...point)
   }
  }
  for(let j=0;j<rows.length;j++){
   for(let a=j?0:64+step;a<84;a+=step){
    if(!j&&side>0)continue
    const id=rows[j][a/step],i=id*6
    pose(id,a,222+j*step,Math.abs(p[i]),p[i+1],p[i+2])
   }
  }
  const at=(a,k)=>k>=222?rows[(k-222)/step][a/step]:base+((k-130)/step-1)*128/step+((96+side*a+128)%128)/step
  results.push({side,joint:world(cx,cy0,cd),axis:world(cx+side*228*Math.sin(spread)*Math.cos(bend)*Math.cos(turn)+228*Math.sin(bend)*Math.sin(turn),cy0+228*Math.sin(bend)*Math.cos(turn)-side*228*Math.sin(spread)*Math.cos(bend)*Math.sin(turn),cd+228*Math.cos(bend)*Math.cos(spread)),flex:femur.flex,relative:femur.flex+m.tip,load:femur.load,crest:get(at(30,180)),at})
 }
 for(let pass=0;pass<(step===1?12:6);pass++){
  for(const {i,adj,w} of fork.smooth){
   let x=0,y=0,z=0
   for(const id of adj){x+=v[id];y+=v[id+1];z+=v[id+2]}
   v[i+3]=mix11(v[i],x/adj.length,w)
   v[i+4]=mix11(v[i+1],y/adj.length,w)
   v[i+5]=mix11(v[i+2],z/adj.length,w)
  }
  for(const {i} of fork.smooth){
   for(let c=0;c<3;c++){v[i+c]=v[i+c+3];v[i+c+3]=0}
  }
 }
 for(const entry of results){
  const {at}=entry
  delete entry.at
  const path=[]
  for(let k=180;k<=246;k+=step){
   const angular=30+6*s11(188,214,k)-4*s11(216,242,k)
   const lo=Math.floor(angular/step)*step,hi=lo+step
   const a=get(at(lo,k)),b=get(at(hi,k))
   path.push(a.map((v,j)=>mix11(v,b[j],(angular-lo)/step)))
  }
  let length=0
  for(let j=1;j<path.length;j++)length+=Math.hypot(...path[j].map((q,c)=>q-path[j-1][c]))
  Object.assign(entry,{path,length})
 }
 legSurface12(mesh,m,cfg)
 mesh.bridge=results
}

// Coordinates on the original waist loops. k increases from chest to pelvis.
// a=0 at sternum, a=32 at the flank, a=64 at spine. Positive side = left.
// Local coordinates in the rib frame, x lateral, y forward, z up.
// The medial anchor stays on the sternum. The lateral end of the clavicle
// follows a constant-length arc. The scapula tracks the curved rib wall.
function girdle09(cfg,m,side){
 const rad=Math.PI/180,{sin,cos}=Math
 const scale=cfg.actor==='Anika'? .91:cfg.actor==='Erik'?1.035:1
 const t=cfg.t,pulse=(a,b,c,d)=>{
   const ramp=(a,b)=>{const u=Math.min(1,Math.max(0,(t-a)/(b-a)));return u*u*(3-2*u)}
   return ramp(a,b)-ramp(c,d)
 }
 const right=side<0,sweep=cfg.clip==='sweep'
 const wind=pulse(.23,1.74,2.53,4.04),follow=pulse(.38,1.93,2.71,4.31)
 const pull=pulse(.14,.63,.8,1.35),returning=pulse(2.64,3.2,3.52,4.26)
 const f=cfg.clip==='reach'?(right? .6*wind+.4*m.push-.125*pull:-.36*follow):
   cfg.clip==='brace'?(right?.42:.67)*(.74*m.brace+.26*wind):
   cfg.clip==='turn'? -side*.245*follow:
   cfg.clip==='settle'?(.27-side*.08)*m.load:
   sweep?(right?wind-.60*returning:0):.032*m.inhale
 const drive=(cfg.travel??1)*(m.walk?.19*side*(m.walk.arm+(m.habit?.swing||0))+(m.habit?.forward||0):f)
 const up=side*(m.habit?.asym||0)+(m.habit?.lift||0)+(cfg.lift??1)*(sweep?(right?11*follow:0):cfg.clip==='reach'?(right?5.9*follow:-1.2*wind):
   cfg.clip==='brace'?(right?4.1:6.7)*m.brace:cfg.clip==='settle'?-2.5*m.load:cfg.clip==='turn'?side*1.3*follow:.74*m.inhale)
 const length=166*scale,anchor=[side*17*scale,62,-174],base=-23
 function tip(a,e){return [anchor[0]+side*length*cos(a*rad)*cos(e*rad),anchor[1]+length*sin(a*rad)*cos(e*rad),anchor[2]+length*sin(e*rad)]}
 const rest=tip(base,6),end=tip(base+19*drive,6+up)
 const delta=end.map((q,i)=>q-rest[i])
 const arc=(31+15*drive)*rad
 const blade=[side*157*scale*sin(arc),-11-130*cos(arc),-221+delta[2]*.62]
 const spin=rad*(4+10.2*drive+.69*up)
 return {right,scale,drive,up,length,anchor,rest,end,delta,blade,spin}
}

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
function ground12(m,cfg){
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
 if(cfg.repair&&!cfg.actionArms&&cfg.actor==='Erik'&&cfg.anime05){
  // Use the existing reach limiter and planted anchors after lifting the root.
  // The lookout uses a static Groundfall sample, so distinguish by clip.
  m.dip-=cfg.clip==='wait03'?32+Math.min(6,m.dip*.18):23
 }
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



// Continue each original thigh boundary into a knee, shin, ankle and closed shoe.
function extend12(P,faces,step,side,prev){
 const rows=[]
 for(let row=step;row<=76;row+=step){
  const ring=[]
  for(let a=0;a<84;a+=step){
   ring.push(P.length/6)
   P.push(side*(96+44*Math.sin((a-12)*Math.PI/42)),40*Math.cos((a-12)*Math.PI/42),1129+row*7,0,248+row,0)
  }
  for(let i=0;i<prev.length;i++){
   const j=(i+1)%prev.length,u=side>0?i:j,v=side>0?j:i
   faces.push(prev[u],prev[v],ring[u],prev[v],ring[v],ring[u])
  }
  rows.push(ring);prev=ring
 }
 // Pair medial and lateral points at equal distances along the sole.
 // No triangle spans the bend from heel to toe.
 const at=k=>prev[(k+12/step+prev.length)%prev.length]
 const tri=(a,b,c)=>faces.push(a,side>0?b:c,side>0?c:b)
 for(let k=0;k<42/step;k++){
  if(k)tri(at(k),at(k+1),at(-k))
  if(k<42/step-1)tri(at(k+1),at(-k-1),at(-k))
 }
 return {rows}
}
const shin12=[[-225,79,87,94],[-159,70,80,82],[-108,62,68,69],[-66,54,59,56],[-39,52,56,52],[-16,53,57,48],[5,51,54,46],[24,47,47,46],[51,46,43,50],[90,48,42,61],[130,50,40,74],[161,48,38,77],[196,44,36,70],[245,36,32,56],[293,31,31,42],[325,30,30,37],[363,31,32,32]]
// Row, radius, fore extent, heel extent, height above sole.
const boot12=[[52,31,32,34,158],[54,34,37,39,140],[56,36,40,43,127],[58,37,44,47,111],[60,40,51,54,96],[62,41,66,60,84],[64,43,91,65,74],[66,47,122,68,64],[68,51,175,70,55],[70,53,197,70,43],[72,54,203,71,28],[74,55,205,72,17],[76,54,201,70,0]]
function lookup12(K,u){
 let i=0
 while(i<K.length-2&&K[i+1][0]<u)i++
 let a=K[i],b=K[i+1],l=K[i-1]||a,r=K[i+2]||b
 let h=b[0]-a[0],t=Math.max(0,Math.min(1,(u-a[0])/h))
 return a.slice(1).map((x,k)=>x+(b[k+1]-x)*t*t*(3-2*t)+h*t*(1-t)*((1-t)*(b[k+1]-l[k+1])/(b[0]-l[0])-t*(r[k+1]-a[k+1])/(r[0]-a[0])))
}
function legSurface12(mesh,m,cfg){
 const {unit,cross,dot,mix,ease,sum}=g12
 const {step,v}=mesh,G=m.ground
 const B=x=>Math.exp(-x*x),size=cfg.actor==='Erik'?1.04:cfg.actor==='Anika'?.952:1
 for(const tr of mesh.fork.tracks){
  const {side,extension}=tr,leg=G.legs[side===1?1:0]
  const {upper,lower,knee,x,ankle,X,F,sole}=leg
  const lane=[]
  for(let a=0;a<84;a+=step){
   const angle=(a-12)*Math.PI/42,lat=Math.sin(angle),fore=Math.cos(angle)
   lane.push({lat,fore})
  }
  for(let row=-12;row<=76;row+=step){
   const ring=row<=0?tr.rows[(row+26)/step]:extension.rows[row/step-1]
   const d=row<=0?-35+15*row:row<14?-35+5*row:35+(G.S-105)*(row-14)/38
   const blend=ease(-12,-2,row)
   const t=ease(-114,114,d),D=unit(mix(upper,lower,t))
   const top=unit(cross(x,D)),out=unit(cross(D,top))
   const round=Math.max(0,34-Math.abs(d))**2/136
   const ctr=sum(sum(knee,d<0?upper:lower,d),sum(lower,upper,-1),round)
   const [rx,rf,rb]=lookup12(shin12,d)
   const boot=lookup12(boot12,row)
   const heel=ease(39,55,row)
   const load=leg.bend/90
   for(let a=0;a<ring.length;a++){
    const {lat,fore}=lane[a],i=ring[a]*10
    // A broad inner quad, the patella, paired calf heads and a shin ridge.
    const kneecap=B((d+10)/31)*B(lat/.49)*Math.max(0,fore)
    const med=B((lat+.6)/.34)*Math.max(0,fore)
    const bulge=(5*B((d+63)/43)*med+3.8*B((d-10)/26)*Math.abs(lat)+4*B((d-121+22*lat)/66)*Math.max(0,-fore))
    let u=side*lat*(rx+bulge)*size
    let w=fore*(fore>=0?rf:rb)*size
    w+=(7.3+3.5*load)*kneecap+6*B((d+62)/44)*med
    w+=Math.max(0,fore)*(3.9*B((d-146)/119)*B((lat+.12)/.22)-3.2*B((d-21)/9))
    w+=Math.max(0,-fore)*((3+4*load)*B(d/23)-4.7*B((d-147-20*lat)/68)*B((lat+.42)/.45))
    u+=side*(3.5*B((d-90)/55)-4*B((d-185)/86))
    // Shortening the calf moves its fullest section up the shin.
    const tension=leg.foot.load*Math.sin(leg.foot.pitch)
    w-=tension*Math.max(0,-fore)*(8*B((d-132)/56)-5*B((d-225)/62))
    u*=1+.069*tension*B((d-138)/62)
    if(cfg.repair&&!cfg.actionArms&&cfg.actor==="Erik"&&cfg.anime05){
     const mass=.065*B((d+139)/102)+.076*B((d-140)/82)-.035*B((d-17)/43)
     u*=1+mass
     w*=1+.62*mass
     w+=fore*(fore>0?2*B((d+103)/61):3*B((d-109)/66))
    }
    let pos=sum(sum(ctr,out,u),top,w)
    if(row>39){
     const [radius,toe,back,h]=boot
     const flat=ease(60,72,row)
     const power=.99-.38*flat
     const y=(toe-back)*.5+(toe+back)*.5*Math.sign(fore)*Math.pow(Math.abs(fore),power)
     const lateral=radius*Math.sign(lat)*Math.pow(Math.abs(lat),power)*(1+flat*(.08*B((y-136)/40)-.19*B((y+40)/64)-.13*B((y-33)/43)))
     const r=leg.foot
     const stretch=1+.055*r.load*flat*B((y-128)/56)
     const lateralFit=side*(lateral*stretch-4*flat*ease(122,197,y))*size*(cfg.alien?1+flat*(cfg.traits?cfg.traits.sole-1:cfg.line===1?.32:cfg.line===2?.16:.015):1)
     const height=h+Math.max(0,52-row)*(G.S-105)/38
     const cushion=r.compression*ease(0,29,height)*(1-.62*ease(143,200,y))
     const arch=ease(62,68,row)*(1-ease(72,76,row))*4.4*ease(152,200,y)
     const [yy,zz]=rocker13(y,height+arch-cushion,r)
     const sh=sum(sum(leg.origin,X,lateralFit),F,yy)
     sh[2]+=zz
     // Turn the cuff onto the shin axis above the articulated ankle.
     const follow=ease(72,160,height)
     const collar=sum(sum(sum(ankle,lower,88-height),out,lateralFit),top,y)
     pos=mix(pos,mix(sh,collar,follow),heel)
    }
    for(let c=0;c<3;c++)v[i+c]+=blend*(pos[c]-v[i+c])
    if(row>=-8){
     v[i+6]=lat;v[i+7]=row;v[i+8]=fore;v[i+9]=2
    }
   }
  }
  leg.minZ=Math.min(...extension.rows.at(-1).map(i=>v[10*i+2]))
 }
}

// Independent tracks in anatomical millimetres and degrees. Stateless sampling.
const {pattern06,pose06}=(()=>{// The neck, rib cage and arms share the same index buffer and vertex positions.
// Coordinates in mm. Positive Y faces forward. Section depth increases downward.
const {sin,cos,exp,hypot,abs,PI,min,max,sqrt}=Math
const mix6=(x,y,t)=>x+(y-x)*t
const s6=(a,b,v)=>{let k=min(1,max(0,(v-a)/(b-a)));return k*k*(3-2*k)}
const g6=x=>exp(-x*x)
const q6=48,split6=32
const cat6=(a,b,c,d,t)=>b+.5*t*(c-a+t*(2*a-5*b+4*c-d+t*(3*b-3*c+d-a)))
function curve6(knots,u,mirror=0){
 const n=knots.length-1,i=min(n-1,Math.floor(u)),t=u-i
 return knots[i].map((_,j)=>{
  const b=knots[i][j],c=knots[i+1][j]
  let a=i?knots[i-1][j]:mirror===1&&j!==0?c:2*b-c
  let d=i+2<=n?knots[i+2][j]:mirror===1&&j!==1?b:2*c-b
  return cat6(a,b,c,d,t)
 })
}
// Each control record is [lateral distance, front, back, front drop, back drop].
// Width, rib depth and height change independently through the acromion.
const levels6=[
 [[0,45,-78,142,116],[21,42,-76,140,116],[39,33,-70,137,118],[51,23,-58,132,119],[58,13,-46,128,120],[61,2,-32,125,121],[62,-15,-15,123,123]],
 [[0,53,-93,159,131],[31,50,-90,157,130],[57,41,-84,151,129],[78,30,-73,145,129],[88,18,-56,139,130],[93,3,-38,136,132],[94,-17,-17,134,134]],
 [[0,64,-108,179,152],[42,61,-106,175,149],[79,53,-101,166,145],[109,43,-89,156,141],[130,27,-70,149,139],[139,7,-48,144,139],[141,-20,-20,141,141]],
 [[0,76,-120,204,179],[51,74,-118,198,174],[92,67,-111,189,165],[126,53,-99,177,155],[153,37,-82,164,150],[174,13,-56,157,149],[180,-19,-19,153,153]],
 [[0,88,-126,232,211],[52,88,-126,229,207],[94,81,-118,222,196],[125,59,-102,207,184],[153,47,-92,190,174],[185,29,-71,182,171],[201,-18,-18,176,176]],
 [[0,97,-131,263,249],[50,103,-130,261,247],[94,89,-111,255,244],[124,59,-87,246,238],[145,36,-75,235,226],[190,32,-72,226,217],[213,-17,-17,218,218]],
 [[0,104,-131,286,282],[53,106,-126,285,281],[99,84,-106,283,279],[128,45,-67,278,274],[137,9,-35,266,263],[181,33,-67,263,262],[219,-13,-13,259,259]]
]
function upper6(j,front){
 const a=PI*j/(2*q6),X=sin(a),Y=cos(a)*(front?1:-1),fr=max(0,Y)
 const neck=(w,f,b,d)=>[X*w,-6+Y*(Y>0?f+6:b-6),d]
 const p=[neck(42,39,78,13+10*fr),neck(46,40,61,36+9*fr),neck(43,41,54,61+7*fr),neck(40.6,39,52,83+6*fr),neck(41,36,54,100+7*fr),neck(45,37,61,111+12*fr)]
 for(const row of levels6){
  const k=row.map(r=>[r[0],r[front?1:2],r[front?3:4]])
  p.push(curve6(k,j/8,1))
 }
 return p
}
// Two underarm saddles turn each circumferential row into three loops.
// No separate sleeve caps or floating shoulder pieces.
function lower6(j,front,t,arm){
 const s=s6,b=g6,a=arm?(j-32)*PI/16:j*PI/64
 const c=cos(a),sn=sin(a),sign=front?1:-1
 const v=308+t*534-24*b((j-32)/5)*(1-s(0,.116,t))
 if(arm){
  const h=t*108
  const d=308+h*5.05-24*b((j-32)/5)*(1-s(0,.116,t))
  const ax=182+23*s(308,456,v)-5*s(457,716,v)
  const radius=44-12*s(310,474,d)+2*b((d-356)/40)+6.4*b((d-526)/52)-11*s(548,698,d)+1.9*b((d-696)/7)
  const glove=s(710,761,d),taper=Math.sqrt(max(.0001,1-max(0,(d-784)/69.41)**2))
  const round=(radius+glove*17)*taper
  const thumb=26*b((d-766)/28)*b((c-.70)/.32)*max(sign*sn,0)
  return [ax-round*c-thumb,-11+sign*sn*(round+(5+glove*7)*taper),d]
 }
 const width=138-28*s(317,508,v)+39*s(503,699,v)-5*s(713,819,v)
 const x=width*sn
 const center=-11+8*s(315,478,v)-16*s(506,728,v)
 const frontDepth=110+15*b((v-321)/52)-27*s(354,486,v)+20*s(490,678,v)-11*s(690,836,v)
 const backDepth=121-30*s(352,522,v)+54*s(520,751,v)-13*s(750,839,v)
 const shape=front?(frontDepth+20*b((x-67)/49)*b((v-321)/53)-5*b(x/33)*b((v-320)/45)):backDepth
 const angle=Math.pow(Math.max(0,c),.86)
 return [x,center+sign*shape*angle,v]
}
function pattern06(step=1){
 const faces=[],P=[]
 const put=(x,y,d,j,k,arm)=>{
  const id=P.length/6
  P.push(x,y,d,j,k,arm)
  return id
 }
 const W=192/step,split=130,rows=108
 const xy=Array.from({length:W},(_,index)=>{
  const i=index*step
  const front=i<=48||i>=144,j=min(i,abs(i-96),192-i)
  const side=i<=96?1:-1,arm=j>32
  const path=upper6(j,front)
  path.push(lower6(j,front,0,arm),lower6(j,front,.057,arm))
  return {side,j,path,arm,front}
 })
 const quad=(a,b,c,d)=>faces.push(a,b,c,b,d,c)
 let last=[]
 for(let k=0;k<=split;k+=step){
  const ring=[]
  for(let i=0;i<W;i++){
   if(k===split&&(i*step===64||i*step===160)){ring.push(ring[i-32/step]);continue}
   const {side,j,path,arm}=xy[i]
   let [x,y,d]=curve6(path,k/10)
   const sleeve=s6(20,44,j)*s6(73,119,k)
   ring.push(put(side*x,y,d,i*step,k,sleeve))
  }
  if(k)for(let i=0;i<W;i++)quad(last[i],last[(i+1)%W],ring[i],ring[(i+1)%W])
  last=ring
 }
 for(const [begin,arm] of [[32,true],[128,true],[64,false]]){
  const indices=(arm?Array.from({length:32},(_,j)=>j+begin):Array.from({length:128},(_,i)=>i<64?64+i:(160+i-64)%192)).filter(i=>i%step===0)
  let prev=indices.map(i=>last[i/step])
  for(let l=step;l<=rows;l+=step){
   let next=indices.map(i=>{
    const {side,j,front}=xy[i/step]
    const [x,y,d]=lower6(j,front,l/rows,arm)
    return put(side*x,y,d,i,split+l,mix6(s6(20,44,j),arm?1:0,s6(0,20,l)))
   })
   const n=next.length
   for(let i=0;i<n;i++)quad(prev[i],prev[(i+1)%n],next[i],next[(i+1)%n])
   prev=next
  }
 }
 // Smooth down individual longitudinal tracks across the axilla. At the two
 // shared saddles the two tracks have identical positions and motion weights.
 const map=new Int32Array(192*239)
 for(let i=0;i<P.length;i+=6)map[P[i+4]*192+P[i+3]]=i
 map[130*192+64]=map[130*192+32];map[130*192+160]=map[130*192+128]
 for(let pass=0;pass<2;pass++){
  const before=P.slice()
  for(let i=0;i<P.length;i+=6){
   const idx=P[i+3],k=P[i+4],width=2+6*s6(83,113,k)
   if(k<25||k>212)continue
   let sum=0,x=0,y=0,z=0
   for(let r=-Math.floor(2*width/step)*step;r<=2*width;r+=step){
    const l=map[(k+r)*192+idx],w=g6(r/width)
    sum+=w;x+=before[l]*w;y+=before[l+1]*w;z+=before[l+2]*w
   }
   const keep=1-.68*g6((k-130)/6)*g6((Math.min(idx,Math.abs(idx-96),192-idx)-32)/4)
   P[i]=mix6(before[i],x/sum,keep);P[i+1]=mix6(before[i+1],y/sum,keep);P[i+2]=mix6(before[i+2],z/sum,keep)
  }
 }
 for(let i=0;i<P.length;i+=6){
  const w=abs(P[i]),d=P[i+2]
  P[i+2]+=s6(48,177,w)*(14.8+3.7*g6((w-111)/28))*s6(103,138,d)*(1-s6(170,277,d))
  P[i]*=1-.039*s6(60,156,w)
 }
 // Relax the saddle neighbourhood on the actual topology after posing.
 const neighbors=new Map(),strip=new Map()
 for(let i=0;i<P.length;i+=6){
  const lane=min(P[i+3],abs(P[i+3]-96),192-P[i+3])
  if(lane>=20&&P[i+4]>79&&P[i+4]<144)strip.set(i/6,new Set())
  if(abs(lane-32)<7&&abs(P[i+4]-130)<15)neighbors.set(i/6,new Set())
 }
 for(let i=0;i<faces.length;i+=3)for(let j=0;j<3;j++){
  const a=faces[i+j],b=faces[i+(j+1)%3]
  strip.get(a)?.add(b);strip.get(b)?.add(a)
  neighbors.get(a)?.add(b);neighbors.get(b)?.add(a)
 }
 const patches=Array.from(neighbors,([id,near])=>{
   const i=id*6,lane=min(P[i+3],abs(P[i+3]-96),192-P[i+3])
   const weight=.68*g6((lane-32)/3.7)*g6((P[i+4]-130)/8)
   return {index:id*10,ns:Array.from(near,j=>j*10),weight}
 })
 const shoulderZone=Array.from(strip,([id,near])=>{
   const i=id*6,k=P[i+4],lane=min(P[i+3],abs(P[i+3]-96),192-P[i+3])
   return {index:id*10,ns:Array.from(near,j=>j*10),weight:.68*s6(79,105,k)*(1-s6(127,144,k))*s6(20,33,lane)}
 })
 const fork=forkPattern11(P,faces,step)
 return {fork,shoulderZone,patches,step,p:new Float32Array(P),f:new Uint32Array(faces),v:new Float32Array(P.length/6*10)}
}
// Sections are in carrier coordinates, before the final normal calculation.
// Retain shoulder movement, derive elbow and wrist from the performed swing.
function adjustLimbs(mesh,m,cfg){
 const {v,step,fork}=mesh
 const add=(a,b,k=1)=>a.map((x,i)=>x+k*b[i]),sub=(a,b)=>add(a,b,-1),dot=(a,b)=>a.reduce((x,z,i)=>x+z*b[i],0)
 const norm=a=>a.map(x=>x/(Math.hypot(...a)||1)),cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]]
 const lerp=(a,b,t)=>add(a,sub(b,a),t),ease=s6,G=g6
 const N=32/step,span=108/step*N
 mesh.sleeveStart=fork.base-2*span
 mesh.handFrames=[]
 const separation=[0,0,0]
 if(cfg.actionArms&&cfg.clip==='brace')for(let k=0;k<N;k++){
  const j=(mesh.sleeveStart+(2/step-1)*N+k)*10
  for(let d=0;d<3;d++)separation[d]+=(v[j+d]-v[j+d+10*span])/N
 }
 const halfSpan=Math.hypot(...separation)/2
 for(const side of [1,-1]){
  const start=fork.base-(side===1?2:1)*span
  const id=(r,k)=>(start+(r/step-1)*N+k)*10
  const pts=r=>Array.from({length:N},(_,j)=>[v[id(r,j)],v[id(r,j)+1],v[id(r,j)+2]])
  const center=r=>pts(r).reduce((c,p)=>add(c,p,1/N),[0,0,0])
  const root=center(2),joint=center(32),end=center(76)
  const a=m.chest*Math.PI/180,right=[side*Math.cos(a),-side*Math.sin(a),0]
  const through=sub(joint,root),base=sub(end,joint)
  let upper=norm(add(through,right,18-dot(through,right)))
  let lower=norm(add(base,right,-16+(cfg.balance||0)*(11+5*cfg.art.grace)-dot(base,right)))
  if(cfg.actionArms){
   // Blend directions in the moving chest frame. Keep both bone lengths fixed.
   const aim=(out,front,up)=>norm(add(add([0,0,up],right,out),[Math.sin(a),Math.cos(a),0],front))
   const guide=(vec,target,w)=>{
    const angle=Math.acos(Math.max(-1,Math.min(1,dot(vec,target))))
    if(angle<1e-5)return vec
    return norm(add(vec.map(x=>x*Math.sin((1-w)*angle)),target,Math.sin(w*angle)))
   }
   if(cfg.clip==='brace'){
    const g=m.brace,lead=side>0
    // The original arm has already flexed. Recover a resting orientation
    // before applying the guard arc so the elbow does not accelerate twice.
    const recover=ease(0,.32,g)
    upper=guide(guide(upper,aim(.1,-.06,-1),recover),aim(.06,lead?.72:.61,-.75),g)
    lower=guide(lower,aim(-.02,.135,-1),recover)
    // Reserve a gap between the gloves on narrower carriers.
    const closure=cfg.actor==='Erik'?1:Math.max(.4,Math.min(1,(halfSpan-61)/(.43*Math.hypot(...base)+65)))
    lower=guide(lower,aim((lead?-.54:-.45)*closure,lead?.46:.37,.86),g)
   }else if(side<0){
    upper=guide(upper,norm(through),m.push)
    lower=guide(lower,norm(base),m.push)
   }
  }
  // Preserve each carrier's upper and lower reach. The Xeno extension is
  // already present in the source sections. Use the same palm frame at the wrist.
  const tuned=cfg.actor==='Erik'
  const length=v=>Math.hypot(...v)
  const U=tuned?181:length(through),L=tuned?251:length(base)
  const glove=tuned?1:Math.min(1,L/283)
  const elbow=add(root,upper,U),wrist=add(elbow,lower,L)
  const transverse=norm(add(right,lower,-dot(lower,right)))
  const facing=cross(transverse,lower).map(x=>side*x)
  // The long axis of the knuckles turns slightly toward the thigh.
  const palm=norm(add(lower,transverse,-.045))
  const out=norm(cross(palm,facing)).map(x=>x*side)
  const width=norm(add(out,facing,-.29)),forward=norm(add(facing,out,.29))
  const at=r=>r<32?lerp(root,elbow,(r-2)/30):r<=76?lerp(elbow,wrist,(r-32)/44):add(wrist,palm,(r-76)*3.28*glove)
  const scale=(tuned?1:.84)*(1+cfg.art.frame*.07+cfg.art.guard*.055-cfg.art.grace*.021)*(1-.042*(cfg.balance||0))
  for(let r=step;r<=108;r+=step){
   const along=norm(lerp(upper,lower,ease(24,40,r)))
   const crossX=norm(add(right,along,-dot(along,right)))
   const crossY=cross(crossX,along).map(x=>x*side)
   const twist=ease(49,79,r)
   const u=norm(lerp(crossX,width,twist)),f=norm(lerp(crossY,forward,twist))
   const C=at(r),relax=ease(1,17,r)
   const bias=r<32?G((r-10)/11):G((r-45)/10)
   const sleeve=scale*(46+7.6*bias-6*G((r-32)/6)-4.8*ease(31,42,r)+3*ease(54,67,r)-16*ease(43,75,r)+3.8*G((r-69)/1.9))
   let rx=sleeve,ry=sleeve*(1+.095*G((r-14)/11))
   if(r>73){
    const w=ease(73,91,r),e=ease(101,108,r)
    rx=(sleeve*(1-w)+22*w*glove)*(1-.97*e)
    ry=(sleeve*(1-w)+45*w*glove)*(1-.96*e)
   }
   for(let k=0;k<N;k++){
    const j=id(r,k),theta=k*2*Math.PI/N,med=-Math.cos(theta),front=side*Math.sin(theta)
    const muscle=1+.08*front*G((r-16)/11)+.075*med*G((r-42)/11)
    let pos=add(add(C,u,med*rx*muscle),f,front*ry*muscle)
    if(r>83)pos=add(pos,palm,front*4*ease(84,99,r))
    for(let d=0;d<3;d++)v[j+d]+=relax*(pos[d]-v[j+d])
   }
  }
  mesh.handFrames.push({side,wrist,palm,width,forward,elbow,root,glove})
 }
}

function pose06(mesh,m,h,cfg){
 const {p,f,v}=mesh,{chest,clavicle,reach,surge,rise,expand,neck}=m
 const rad=PI/180,s=s6,b=g6


 // Store a neutral reference in this actor, mesh density and surface mode.
 const refKey=[cfg.version,cfg.link,cfg.plain,cfg.build02,cfg.balance,cfg.repair,JSON.stringify(cfg.traits),JSON.stringify(cfg.art)].join('/')
 if(!cfg.zero10&&mesh.refKey!==refKey){
  const rest={...cfg,t:0,clip:'twist',ribs:0,hips:0,lock:false,zero10:true}
  const pose=performance08(rest)
  pose06(mesh,pose.body,pose.h,rest)
  mesh.refKey=refKey
  mesh.neutral10=mesh.paths.map(r=>[r.diagonal.length,r.opposite.length])
 }
 const breath=expand
 const modern09=cfg.version!=='08'
 const [right09,left09]=[-1,1].map(side=>girdle09(cfg,m,side))
 mesh.girdle=[right09,left09]
 const [yaw,pitch,roll]=h.head.map(x=>x*rad)
 const yawRel=yaw+rad*chest,local=true
 const trig=[]
 for(let k=0;k<192;k++){
  const a=k*PI/96
  trig.push([sin(a),cos(a),min(a,2*PI-a),min(k,abs(k-96),192-k)])
 }
 for(let i=0,j=0;i<mesh.fork.stop*6;i+=6,j+=10){
  let x=p[i],y=p[i+1],d=p[i+2],idx=p[i+3],k=p[i+4],arm=p[i+5]
  const [X,Y,theta,lane]=trig[idx]
  const mid=abs(x),side=Math.sign(x),fr=max(Y,0),bk=max(-Y,0)
  const band=s(39,168,d),slope=mix6(1.82,.16,band)+.07*sin(band*PI)
  const cord=theta-slope,act=max(-1,min(1,(1.65*yawRel+2.1*roll)*side))
  const fade=s(22,53,d)*(1-s(145,175,d))
  const forward=s(-7,46,y),rear=s(-13,-92,y)
  const weight=s(42,146,d)*(mesh.joined?s(0,44,k):1),anchor=s(170,490,d)
  const shoulder=s(60,169,mid)*s(103,175,d)*(1-s(225,400,d))
  const blade=rear*b((mid-87)/49)*b((d-218)/61)
  const sternum=forward*b(x/20)
  const trap=b((theta-1.93)/.46)*b((d-125)/24)
  const frontNeck=fr*fr*fade
  const under=mesh.joined?0:16.4*b((d-85)/16)+6.7*b((d-95)/11)
  const tendon=(2.25-.95*act)*b(cord/.226)+1.2*b((cord-.32)/.3)-1.52*b((cord-.56)/.39)*b((d-120)/34)
  const throat=1.65*b(x/10)*b((d-122)/14)
  const collarD=171-.11*mid+2.4*sin(.073*mid-.45)+1.4*s(90,160,mid)
  const shelf=forward*s(5,23,mid)*(1-s(133,164,mid))
  const clav=shelf*b((d-collarD)/5.45)
  const recess=shelf*b((d-collarD+11)/10)
  const hollow=sternum*b((d-168)/9.5)

  const neckPass=modern09?1-.72*s(93,151,d):1
  const muscle=(mesh.joined?s(0,21,k):1)*cfg.relief*(fade*(tendon+throat)+(2.25*clav-1.52*recess)*neckPass-3.4*hollow)
  x+=X*muscle
  y+=Y*muscle+fr*(.39+.61*fr*fr)*under+(mesh.joined?s(0,25,k):1)*frontNeck*14*pitch*b((d-96)/18)
  d-=cfg.relief*(2.2*clav*neckPass+3.4*trap-.91*recess)
  // The upper sleeve stays attached to its shoulder. The elbow rotates its
  // own distal rings, and the armpit shares the proximal rotation.
  const dist=p[i+2],neg=side<0?1:0,positive=1-neg
  const press=m.push*neg,back=m.push*positive,guard=m.brace,load=m.load
  const flow08=(clavicle*(-side)+press*16+guard*7)*s(12,160,mid)
  const flow=modern09?flow08*s(282,338,dist)*(1-arm):flow08
  const rootB=mesh.faired?s(0,23,k):1,girdle=rootB*s(93,159,d)*(1-s(245,376,d))
  const breathe=rootB*s(90,216,d)*(1-s(350,489,d))
  const frontPec=forward*b((mid-70)/67)*b((dist-277-6*press)/48)
  const pecBase=forward*b((mid-78)/66)*b((dist-327+mid*.09)/15)
  const breast=cfg.actor==='Anika'
  if(!breast)y+=(1-arm)*(8.8*frontPec-2.6*pecBase-3.1*sternum*b((dist-271)/65))
  const delta=chest-m.pelvis,abd=s(332,429,d)*(1-s(560,665,d))*(1-arm)
  const bellows=b((d-453)/110)*(1-arm)
  const flank=side*(m.lean-m.tilt),bend=(m.flex-m.tip)*Y+flank*abs(X)
  const crush=(m.squash/15+.063*bend)*abd
  const loadSide=Math.max(0,crush),stretch=Math.max(0,-crush)
  const braceMass=guard*abd
  const plane=d-463+side*delta*.35+(mid-75)*(.4+.007*delta*side)
  const groove=forward*b((mid-67)/14)*b((d-478)/98)
  const rectus=forward*b((mid-35)/33)*b((d-488)/116)
  const centre=forward*b(x/10)*b((d-474)/127)
  const oblique=b((mid-96)/30)*b((plane-37)/80)*(1-arm)
  const flankFold=(b((plane-29)/14)-.62*b((plane-42)/9))*b((mid-75)/43)
  const crest=b((d-580+mid*.33)/23)*b((mid-99)/26)
  const backLine=rear*b(x/14)*b((d-375)/190)
  const fullness=2.4*oblique+2.1*crest+4.7*rectus-2.25*groove-2.1*centre-3.8*backLine
  const volume=loadSide*3.8-stretch*2.7+braceMass*3.3+fullness*(1-arm)
  const compression=cfg.plain?0:(1.75*loadSide+.36*abs(delta)/28)*flankFold
  x+=side*(breathe*breath*.92*s(18,125,mid)*(1-arm)+s(28,123,mid)*(volume+compression)+.042*delta*side*abd*Y)
  const keep=modern09?s(280,338,dist):1
  y+=girdle*flow+forward*breathe*breath*1.13-rear*blade*(6.5-press*3)*keep
  y+=forward*bellows*(4.7*m.inhale+guard*3.2)+Y*(volume+compression)
  d-=.67*breath*breathe+girdle*(flow*.81+guard*6*shoulder*keep)
  const foldAxis=d-269+(130-mid)*.58+1.35*sin(mid*.092)+8*press
  const folds=b((mid-126)/39)*(b(foldAxis/6)-.62*b((foldAxis-8)/7)+.32*b((foldAxis+18)/8))
  y+=(modern09&&dist<338?.13+.87*keep:1)*(cfg.plain?.36:1)*(forward*(2.4+2*press)*folds-rear*1.86*folds)
  y-=Math.sign(Y)*2.4*b((lane-32)/2.8)*b((k-122)/18)
  if(arm>0){
   if(cfg.alien){
    const palm=s(682,733,dist)
    const ext=cfg.traits?(.94+cfg.traits.reach*.245):cfg.line===1?1.12:cfg.line===2?.95:1.025
    x+=side*(cfg.traits?cfg.traits.shoulder:cfg.line===2?24:cfg.line===1?-13:0)*s(142,264,dist)
    d+=(ext-1)*Math.max(0,d-245)
    x+=side*(cfg.line===2?10:cfg.line===1?4:0)*palm
    y*=1+(cfg.traits?cfg.traits.palm-1:cfg.line===2?.26:cfg.line===1?-.14:.05)*palm
   }
   const elbow=477+(cfg.actor==='Anika'?0:11)
   const swing=rad*((m.walk?12*(m.walk.arm+(m.habit?.swing||0))*side-(m.habit?.sweep||0):0)-4+press*41-back*12+guard*(16+14*positive)+load*12)
   const bendElbow=rad*((m.walk?5+5*(m.walk.arm+(m.habit?.swing||0))*side+(m.habit?.bend||0):0)+12+press*48+back*16+guard*(108-12*positive)+load*39)
   const cross=rad*(press*45+guard*(15+positive*6)+load*17)
   const elbowMix=s(elbow-43,elbow+41,dist)
   const c=bendElbow*elbowMix,cy=y+11,cd=d-elbow
   const ey=cy*cos(c)+cd*sin(c),ed=cd*cos(c)-cy*sin(c)+elbow-207
   const sy=ey*cos(swing)+ed*sin(swing),sd=ed*cos(swing)-ey*sin(swing)
   const ax=side*(cfg.actor==='Anika'?187:cfg.actor==='Erik'?213:205)
   const inward=side*cross
   const f=arm*(modern09?s(151,316,dist):s(154,320,dist))
   const xx=ax+(x-ax)*cos(inward)-sy*sin(inward)+side*(28*press+guard*19)*s(212,390,dist)
   const yy=-11+sy*cos(inward)+(x-ax)*sin(inward)+flow
   x=mix6(x,xx,f);y=mix6(y,yy,f);d=mix6(d,sd+207,f)
  }
  const frontAxis=s(-9,49,p[i+1]),backAxis=1-s(-85,4,p[i+1])
  const area=(1-s(279,339,dist))*s(76,148,dist)*s(39,73,k)
  const rig=side<0?right09:left09
  let maskClav=0,maskBlade=0,maskSocket=0
  if(modern09&&(area>0||arm>0)){
   const {scale,drive,up,delta:shift,spin}=rig
   const lateral=mid/scale
   const across=s(14,174,lateral)
   const trapezius=s(26,153,lateral)*s(88,159,dist)
   const support=area*s(55,185,lateral)
   const outer=s(110,191,lateral)
   const follow=mix6(support,1,arm*s(196,291,dist))
   const u=(lateral-17)/151
   const bar=175-19*u-5.2*sin(u*4.3)
   maskClav=area*frontAxis*s(3,21,lateral)*(1-s(133,173,lateral))*b((dist-bar)/8)
   const groove09=area*frontAxis*s(14,45,lateral)*(1-s(129,171,lateral))*b((dist-bar+11)/11)
   const cross=s(10,169,lateral)*(1-s(173,290,dist))*area
   const upper=s(82,136,dist)*(1-s(189,278,dist))
   const depthMix=frontAxis*cross+backAxis*trapezius*area*.83
   const liftMix=mix6(follow,Math.max(follow,depthMix),upper)
   // The scapula glides laterally and its inferior angle sweeps outward.
   const B=Math.abs(rig.blade[0])/scale,dx=lateral-B,z=dist-223
   const U=dx*cos(spin)-z*sin(spin),V=z*cos(spin)+dx*sin(spin)
   const medial=U+25-.047*V
   const width=50-29*s(-32,57,V)
   const rim=1-s(.57,1.19,Math.hypot((U-3)/width,(V+4)/79))
   const spine=b((V+24+.31*U)/8.6)*b(((U-14)/47))
   const bladeEdge=b(medial/7)*b((V-3)/42)
   const tip09=b((U+3)/16)*b((V-46)/19)
   maskBlade=area*backAxis*s(18,47,lateral)*(1-s(131,167,lateral))
   const sculpture=maskBlade*((5.3-1.25*drive)*rim+2.48*spine-.86*bladeEdge+1.95*tip09)
   const deltoid=b((lateral-183)/44)*b((dist-211)/63)*area
   const seam=frontAxis*area*b((lateral-139+(dist-203)*.32)/9)*b((dist-214)/41)
   const frontFan=area*frontAxis*b((lateral-113)/56)*b((dist-239+(lateral-125)*.35)/34)
   const axilla=area*b((lane-32)/6.2)*b((dist-264)/39)
   const lat=area*backAxis*b((lateral-132)/31)*b((dist-259+(lateral-119)*.63)/35)
   const fold09=area*frontAxis*b((dist-255+(lateral-124)*.48)/10)*b((lateral-127)/33)
   maskSocket=Math.min(1,.95*deltoid+.84*axilla+.39*frontFan+.46*lat)
   // Carry the entire arm from the displaced socket. The narrow collar
   // over the sternum and the bottom of the ribs remain independent.
   x+=shift[0]*follow+side*(1-s(109,161,lateral))*maskBlade*drive*5
   y+=shift[1]*(follow+.20*(1-follow)*depthMix-.20*frontAxis*deltoid)
   d-=shift[2]*liftMix
   x+=side*(5.2*deltoid+2.6*lat-1.35*seam)
   d-=3.2*deltoid+2.55*maskClav+.34*shift[2]*area*b((lateral-93)/48)*b((dist-146)/30)
   y+=3.18*maskClav-2.4*groove09-sculpture-4.2*lat
   y+=frontAxis*(3.4*deltoid-2.25*seam)+(2.6+5.5*drive)*frontFan
   y+=Math.sign(Y)*(1.9*axilla+1.4*deltoid)-1.85*fold09*(1+.45*drive)
   maskBlade*=Math.min(1,.78*rim+spine+.45*tip09)
  }
  if(m.open&&arm>0){
   const w=arm*s(188,373,dist),u=m.open*rad*w*(cfg.repair&&cfg.actor==="Erik"?.63:1)
   const xx=side*x-186,z=d-211
   x=side*(186+xx*cos(u)+z*sin(u))
   d=211+z*cos(u)-xx*sin(u)
  }
  const collarRow=cfg.high?40.5:72.5+10.25*fr**5-3.2*bk*bk
  const edge=k-collarRow
  const sewn=cfg.plain?0:1
  const trim=sewn*(1.65*b((edge-1.22)/1.04)+.65*b((edge-4.95)/.54)+.45*s(0,1.2,edge))
  x+=trim*X*.52;y+=trim*Y*.8;d-=trim*(.83-.44*fr)
  const belt=sewn*(1-arm)*(2.8*b((dist-612)/6)+3.1*b((dist-639)/7)-2.6*b((dist-626)/10))
  x+=side*belt*abs(X);y+=belt*Y
  // Shape only the torso and upper arms. Neck endpoints and lower seam remain unchanged.
  const guided=cfg.actor==='Erik'&&cfg.repair&&cfg.anime05
  const carryArm=guided?arm*s(205,359,dist):0
  if(guided){
   // Decouple the waist taper from the adjacent tracks of the sleeve.
   x-=side*(15.7*s(295,490,dist)*(1-s(545,680,dist)))*carryArm
  }
  if(cfg.build02){
   const widen=s(91,197,dist)*(1-s(346,593,dist))
   const waist=s(335,465,dist)*(1-s(510,606,dist))
   const limb=s(286,355,dist)*(1-s(495,680,dist))*arm
   x+=cfg.build02*((x-side*182*carryArm*.54)*(.103*widen+.086*waist*(1-arm))+limb*(side*(guided?3:13)+.08*(x-side*200)))
   y+=cfg.build02*(y*.093*(widen+waist)*(1-arm)+limb*(y+10)*.058)
  }
  if(cfg.anime05){
    const id=cfg.who05,band=b((dist-452)/119)*(1-arm),yoke=b((dist-212)/102)*(guided?.67:1),neck05=1-s(102,166,dist)
    const {power:P,grace:G,guard:M,frame:B}=cfg.art
    x*=1+(.119*P-.089*G+.14*M+.124*B)*yoke+(.103*M-.063*G-.05*P+.06*B)*band+(.114*M-.073*G+.04*B)*neck05
    y*=1+(.075*M-.043*G+.04*P+.075*B)*(yoke+.64*band)
    x*=1+[-.105,-.14,.055][id]*neck05+[-.068,-.102,.083][id]*yoke-([.12,.14,.034][id])*band
    y*=1-.074*band+[-.082,-.12,.054][id]*neck05
   }
   if(guided&&cfg.balance){
     // The cel and print builds already contain a large shoulder gain.
     // Reduce it more than Pearl Drift's softer tailoring.
     const strong=s(.68,1.92,cfg.build02)
     const acromion=s(54,213,abs(x))
     const cap=s(93,174,dist)*(1-s(212,361,dist))
     const chestBand=s(110,205,dist)*(1-s(340,520,dist))
     const cut=cfg.balance
     x*=1-cut*((.025+.054*strong)*chestBand+(.016+.037*strong)*acromion*cap)
     y*=1-cut*(.026+.033*strong)*chestBand
     d+=cut*acromion*s(85,135,dist)*(1-s(174,331,dist))*(13+13*strong)
     // Give the belt a fuller landing without altering the leg solve.
     x*=1+cut*.04*b((dist-601)/97)*(1-arm)
   }
   const depth=mix6(dist,230,arm*s(205,328,dist))
  const hip=s(355,620,depth)
  const turn=-(1-weight)*yaw+rad*(mix6(chest,m.pelvis,hip)*weight+neck*4*weight*(1-weight))
  const tilt=(local?-1:1)*pitch*(1-weight),lean=roll*(1-weight)
  let up=-d+26,fore=y+7
  const lifted=up*cos(tilt)+fore*sin(tilt)
  fore=-up*sin(tilt)+fore*cos(tilt)
  up=x*sin(lean)+lifted*cos(lean)
  x=x*cos(lean)-lifted*sin(lean)
  y=fore-7
  const origin=center08(m,depth),pitchT=rad*mix6(m.flex,m.tip,hip)*weight,leanT=rad*mix6(m.lean,m.tilt,hip)*weight
  const off=up-26+depth
  let xx=cos(turn)*x+sin(turn)*y,yy=cos(turn)*y-sin(turn)*x
  const zz=off*cos(pitchT)-yy*sin(pitchT)
  yy=yy*cos(pitchT)+off*sin(pitchT)
  const localZ=zz*cos(leanT)-xx*sin(leanT)
  xx=xx*cos(leanT)+zz*sin(leanT)
  const blend=s(72,200,depth)*s(0,46,k)
  v[j]=xx+mix6(reach,origin[0],blend)
  v[j+1]=yy+mix6(surge,origin[1],blend)
  v[j+2]=localZ-depth+mix6(rise,origin[2],blend)
  v[j+3]=v[j+4]=v[j+5]=0
  v[j+6]=edge;v[j+7]=lane;v[j+8]=k;v[j+9]=2
  if(cfg.finish==='map'){v[j+6]=maskClav;v[j+7]=maskBlade;v[j+8]=maskSocket}
 }
 const passes=mesh.step===1?12:4
 const relax=modern09?(mesh.step===1?16:5):0
 for(let pass=0;pass<passes+relax;pass++){
  const group=pass<passes?mesh.patches:mesh.shoulderZone
  for(const a of group){
   let x=0,y=0,z=0
   for(const o of a.ns){x+=v[o];y+=v[o+1];z+=v[o+2]}
   const i=a.index,r=1/a.ns.length
   v[i+3]=mix6(v[i],x*r,a.weight);v[i+4]=mix6(v[i+1],y*r,a.weight);v[i+5]=mix6(v[i+2],z*r,a.weight)
  }
  for(const a of group){
   const i=a.index
   v[i]=v[i+3];v[i+1]=v[i+4];v[i+2]=v[i+5];v[i+3]=v[i+4]=v[i+5]=0
  }
 }
 if(cfg.finish==='paths')for(let i=6;i<v.length;i+=10){v[i]=0;v[i+1]=110;v[i+2]=0}
 v.fill(0,mesh.fork.stop*10)
 waist10(mesh,m,cfg)
 bridge11(mesh,m,cfg)
 mesh.handFrames=null
 if(cfg.repair&&(cfg.actor==='Erik'||cfg.actionArms)&&cfg.anime05)adjustLimbs(mesh,m,cfg)

 for(let j=0;j<f.length;j+=3){
  const a=f[j]*10,b=f[j+1]*10,c=f[j+2]*10
  const x=v[b]-v[a],y=v[b+1]-v[a+1],z=v[b+2]-v[a+2],u=v[c]-v[a],w=v[c+1]-v[a+1],h=v[c+2]-v[a+2]
  const nx=y*h-z*w,ny=z*u-x*h,nz=x*w-y*u
  v[a+3]+=nx;v[a+4]+=ny;v[a+5]+=nz
  v[b+3]+=nx;v[b+4]+=ny;v[b+5]+=nz
  v[c+3]+=nx;v[c+4]+=ny;v[c+5]+=nz
 }
 for(let j=3;j<v.length;j+=10){
  const mag=sqrt(v[j]*v[j]+v[j+1]*v[j+1]+v[j+2]*v[j+2])||1
  v[j]/=mag;v[j+1]/=mag;v[j+2]/=mag
 }
 // Measure abdominal material lines against the original sampled surface.
 // The last 128/step vertices per lower ring are the five connected torso sectors.
 const width=128/mesh.step,count=108/mesh.step,first=mesh.fork.base
 const measures=[]
 for(let r=1;r<count-1;r++){
  const K=130+(r+1)*mesh.step
  if(K<134||K>209)continue
  const trace=[],sample=K===138||K===166||K===194
  let sum=0,left=0,right=0,ln=0,rn=0,perim=0
  for(let j=0;j<width;j++){
    const q=first+r*width+j,c=q*10,a=(q-width)*10,b=(q+width)*10,u=(q-width)*6,w=(q+width)*6
    const now=hypot(v[b]-v[a],v[b+1]-v[a+1],v[b+2]-v[a+2])
    const len=hypot(p[w]-p[u],p[w+1]-p[u+1],p[w+2]-p[u+2])||1
    const strain=now/len-1
    if(cfg.finish==='grid')v[c+6]=strain
    if(sample){
     const z=(q+(j+1===width?1-width:1))*10
     perim+=hypot(v[c]-v[z],v[c+1]-v[z+1],v[c+2]-v[z+2])
     trace.push([v[c],v[c+1],v[c+2]])
     sum+=strain
     if(p[q*6]<-72){left+=strain;ln++}else if(p[q*6]>72){right+=strain;rn++}
    }
  }
  if(sample)measures.push({K,trace,mean:sum/width,left:left/ln,right:right/rn,perim})
 }
 mesh.measures=measures
 return mesh
}
return {pattern06,pose06}})();
function performance08(cfg){
 if(cfg.clip==='wait03')return perform07(wait03(cfg),cfg)
 const {clip,t}=cfg,S=(a,b,t)=>{let u=Math.min(1,Math.max(0,(t-a)/(b-a)));return u*u*(3-2*u)}
 const pulse=(a,b,c,d,delay=0)=>S(a,b,t-delay)-S(c,d,t-delay)
 const eye=pulse(.19,.42,2.61,2.96),head=pulse(.36,1.48,2.79,4.09)
 const r=pulse(.52,1.96,2.66,4.26),p=pulse(.25,1.58,2.5,4.04)
 const glide=pulse(.32,1.77,2.61,4.13),slower=pulse(.82,2.11,2.83,4.32)
 const blink=x=>pulse(x,x+.062,x+.096,x+.214)
 const breath=(.5-.5*Math.cos(t*Math.PI*2/4.4))*cfg.breath
 let chest=0,pelvis=0,flex=0,lean=0,tilt=0,tip=0,dx=0,dy=0,dip=0,push=0,brace=0,load=0
 const walk=cfg.clip==="pair15"?groundfall15(cfg):['first','long','diagonal','soft'].includes(clip)?step14(cfg):null
 let action13=null
 let yaw=0,nod=0,roll=0,focus=0,inhale=breath,squash=0
 const study=['twist','bend','spiral'].includes(clip)
 const wave=Math.sin(2*Math.PI*t/4.4)
 const pelvic=['squat','shift','drive'].includes(clip)
 const amp=cfg.depth11??1,gate=cfg.version==='fixed'?0:cfg.pivot??1
 const squat=(.5-.5*Math.cos(t*2*Math.PI/4.4))*amp
 const str=wave*amp
 const legs=[-1,1].map(side=>({side,load:.5,flex:0,abduct:2,yaw:0}))
 if(walk){
  ;({chest,pelvis,tip,tilt,lean,flex,dx,dy,dip}=walk.posture)
  roll=-lean*.46;nod=-flex*.44;inhale=breath*.32
 }else if(['push','calf','roll','cut'].includes(clip)){
  const sign=cfg.mirror?-1:1
  const preload=pulse(.06,.94,1.05,2.26),settle=pulse(2.58,3.42,3.45,4.4)
  const press=pulse(.32,1.38,2.48,3.96),go=pulse(.92,2.36,2.57,4.22)
  const release=pulse(1.02,2.35,2.55,3.64)
  const bend=preload+.68*settle
  action13={load:press,release,sign}
  if(clip==='calf'){
   dip=24*bend;dy=14*press;flex=3*bend;tip=2*bend
  }else if(clip==='cut'){
   dx=sign*(86*go-47*bend);dip=67*bend+49*go
   dy=18*go;tilt=-sign*(4*bend-3*go);lean=sign*(9*go-4*bend)
   tip=6*bend;flex=11*bend+6*go;chest=sign*11*go;pelvis=-sign*9*go
  }else{
   const long=clip==='roll'
   dy=(long?152:116)*go-26*bend;dx=sign*(36*go-18*bend)
   dip=85*bend+49*go;tip=8*bend+3*go;flex=16*bend+10*go
   tilt=sign*3*go;pelvis=sign*(10*go-4*bend);chest=-sign*12*go
   nod=-8*bend-4*go;push=go*.52;brace=.4*preload
  }
  inhale=.22*bend;load=press*.54
 }else if(clip==='rise'){inhale=0}
 else if(pelvic){
  const stance=cfg.stance??1
  if(clip==='squat'){
   tip=12*gate*squat;flex=23*squat;dip=138*squat;dy=-91*squat;inhale=.3*squat;squash=7*squat;nod=-10*squat
   for(const leg of legs){leg.flex=46*squat;leg.abduct=stance*(3+10*squat);leg.yaw=leg.side*10*stance*squat;leg.load=.5+.44*squat}
  }else if(clip==='shift'){
   tilt=-10*gate*str;lean=6*str;dx=62*str;dip=12*str*str;pelvis=5*gate*str;chest=-6*str;roll=-4*str;inhale=0
   for(const leg of legs){leg.abduct=stance*6-9*leg.side*str;leg.flex=11*Math.max(0,-leg.side*str);leg.load=.5+.48*leg.side*str}
  }else{
   pelvis=24*str*gate;chest=-13*str;tip=6*gate*str*str;flex=13*str*str;tilt=-5*str*gate;lean=4*str;dx=32*str;dy=-31*str*str;dip=64*str*str;inhale=0;yaw=-25*str
   for(const leg of legs){leg.flex=17*str*str+21*leg.side*str;leg.abduct=stance*(5+4*str*str);leg.yaw=8*str;leg.load=.5+.42*leg.side*str}
  }
 }else if(study){
  const twist=clip==='bend'?0:wave*(cfg.turnAmount??32)
  const bend=clip==='twist'?0:wave*(cfg.bendAmount??15)
  chest=twist*.68;pelvis=-twist*.32;lean=bend*.75;tilt=-bend*.25
  dx=-1.7*bend;dy=0;squash=.018*bend*bend;inhale=0
  yaw=.85*chest;roll=-lean*.3
 }else if(clip==='sweep'){inhale=0}
 else if(clip==='breath'){
  chest=1.8*r;pelvis=-1.2*p;flex=-1.2*inhale;tip=.8*p;nod=-1.8*inhale;roll=-.8*r;yaw=3*head;focus=4*eye
 }else if(clip==='turn'){
  chest=33*r;pelvis=6*slower;flex=-2*r;lean=4*r;tilt=-2*p;dx=-12*p
  yaw=67*head-4*slower;nod=-5*glide;roll=-3*glide;focus=16*eye-11*head;inhale*=.56
 }else if(clip==='reach'){
  chest=28*r;pelvis=-6*p;flex=10*r;lean=7*r;tilt=-3*p;dx=23*p;dy=-14*p;dip=11*p;squash=6*r
  push=pulse(.54,2.08,2.55,4.17);yaw=39*head;nod=7*glide;roll=4*glide;focus=12*eye-7*head;inhale*=.59
 }else if(clip==='brace'){
  brace=pulse(.32,1.55,2.79,4.16)
  chest=-24*glide;pelvis=10*p;flex=8*r;lean=-6*r;tilt=3*p;dx=-31*p;dy=-16*p;dip=28*p;squash=10*r
  yaw=4*head;nod=7*glide;roll=-3*r;focus=-6*eye;inhale*=.35
 }else{
  load=glide;chest=12*r;pelvis=-9*p;flex=15*r;lean=-8*r;tilt=4*p;tip=7*p;dx=-36*p;dy=-44*p;dip=66*glide;squash=13*r
  yaw=19*head;nod=5*glide;roll=3*r;focus=7*eye;inhale*=.53
 }
 chest+=cfg.ribs;pelvis+=cfg.hips
 if(cfg.lock){pelvis=chest;tilt=lean;tip=flex;squash=0}
 if(!pelvic)for(const leg of legs){
  leg.flex=load*26+brace*(11+leg.side*8)
  leg.abduct=3+load*7+brace*5
  leg.yaw=.66*pelvis
 }
 const body={legs,action13,walk,open:walk?7:action13||pelvic||clip==='rise'?15:study?29:0,chest,pelvis,flex,lean,tip,tilt,dx,dy,dip,push,brace,load,inhale,squash}
 if(walk&&cfg.take)habit02(cfg,body)
 ground12(body,cfg)
 const c=center08(body,0)
 Object.assign(body,{neck:(yaw+(body.habit?.yaw||0)-body.chest)*.042,clavicle:chest*.13+8*push-5*brace,reach:c[0],surge:c[1],rise:c[2],expand:4.8*inhale})
 const h={head:[-yaw-.27*cfg.ribs,nod,roll],gaze:[-focus,2*r+2*brace],stage:t<.2?'Start':t<1.94?'Move':t<2.58?'Hold':t<4.15?'Release':'Rest',
 state:{AU45:blink(2.89)+blink(.09)*.65,AU7:.09+.22*load+.25*brace+.09*push,AU4:.3*brace+.19*push+.14*load,AU1:.08*head,AU12R:.04*head,AU25:.05*inhale,AU24:.13*brace}}
 if(body.habit)face02(cfg,body,h)
 return perform07({body,h},cfg)
}
// Integrate a smooth tangent field along the spine. The angular interpolation
// also moves the centre of each section, so bending does not shear the ribs.
const bell02=2.65
const takes02=[
 {id:'pilot',actor:'Anika',role:'Ferry pilot',delay:.08,turn:48,follow:.28,pitch:-2,drop:3,carry:4,reach:1.04,scan:17,build:.35,smile:.08,guard:0,release:1.86},
 {id:'runner',actor:'Ren',role:'Roof runner',delay:.23,turn:29,follow:.79,pitch:10,drop:8,carry:31,reach:1.42,scan:0,build:-.86,smile:.67,guard:0,release:.97},
 {id:'keeper',actor:'Erik',role:'Lock keeper',delay:.79,turn:39,follow:.93,pitch:4,drop:34,carry:10,reach:.44,scan:-4,build:.92,smile:0,guard:1,release:2.16}
]
function cues02(cfg,m){
 const {t,take:q}=cfg
 const soften=(a,b,x)=>{let s=Math.min(1,Math.max(0,(x-a)/(b-a)));return s*s*(3-2*s)}
 const on=(a,b)=>soften(a,b,t),pulse=(a,b,c,d)=>on(a,b)-on(c,d)
 const gain=cfg.gain02??1,ring=cfg.bell02??bell02
 const load=pulse(2.42,3.07,3.22,4.14)+pulse(5.47,6.12,6.27,7.19)
 const step=on(.02,.94)-on(6.1,7.45),turn=ring+q.delay,fall=turn+q.release
 const eyes=pulse(turn,turn+.16,fall-.14,fall+.16)
 const head=pulse(turn+.12,turn+.67+.18*q.guard,fall,fall+.76)
 const ribs=pulse(turn+.22,turn+.86,fall+.08,fall+.87)
 const scan=pulse(.27,.94,ring+.07,ring+.55)
 const watch=pulse(.17,.45,ring,ring+.21)
 const glance=(watch-scan)*q.scan,turnAngle=q.turn*head
 const hold=on(ring+.13,ring+.65)-on(turn+.59,turn+1.27)
 const relief=pulse(turn+.44,turn+.99,fall+.18,fall+.87)
 const foot=m.walk.arm
 const breath=.5-.5*Math.cos((t*(1.35+.011*q.carry)+.12)*Math.PI/2.2)
 const upper=q.follow*q.turn*ribs
 const lookDown=q.guard*(7+10*hold-5*head)
 return {load,turnAngle,head,ribs,eye:eyes,breath,
  yaw:gain*(turnAngle-q.scan*scan),focus:gain*(14.6*(eyes-head)-glance),
  nod:gain*(lookDown+q.pitch*.42+2.7*load-(2+4*q.smile)*head),
  roll:gain*((q.follow-.68)*10*head+1.75*foot),
  chest:gain*(upper-4.5*scan*q.scan/17-4*foot*(q.reach-1)),
  pelvis:gain*(.17*upper),lean:gain*((q.follow-.48)*10*head+foot*(1-q.reach)*2),
  dip:gain*q.drop*(.41+.24*step+.49*load+.32*hold*q.guard),
  flex:gain*(q.pitch*(.31+.69*step)+.8*load-2.55*head),
  swing:gain*(q.reach-1)*foot,
  bend:gain*(q.carry*(.6+.4*step)+q.guard*14*hold),
  sweep:gain*(q.guard*7.5*load+q.carry*.23*step),
  lift:gain*(q.guard*2.45*load-2.05*head*(1-q.follow)),
  forward:gain*(q.guard*(.22+.13*hold)+.11*step*q.smile),
  squint:gain*(.32*q.guard*hold+.12*head+.14*q.smile*step),
  smile:gain*q.smile*relief,recognize:gain*head,
  blink:pulse(turn+.02,turn+.101,turn+.124,turn+.245)+pulse(fall+.31,fall+.40,fall+.416,fall+.54)
 }
}
function habit02(cfg,m){
 const a=m.habit=cues02(cfg,m)
 for(const k of ['chest','pelvis','lean','dip','flex'])m[k]+=a[k]
 m.inhale+=(cfg.gain02??1)*(.35*a.breath-.23*m.inhale)
}
function face02(cfg,m,h){
 const a=m.habit,g=cfg.gain02??1
 h.head[0]-=a.yaw;h.head[1]+=a.nod;h.head[2]+=a.roll
 h.gaze[0]-=a.focus;h.gaze[1]+=g*(cfg.take.guard*(4+4*a.load)-3*a.head)
 const f=h.state
 f.AU45=f.AU45*(1-g)+g*a.blink;f.AU4+=.13*g*cfg.take.guard+.21*a.squint
 f.AU7+=a.squint;f.AU1+=.17*a.recognize;f.AU2L=.20*a.recognize
 f.AU12R+=a.smile;f.AU12L=.78*a.smile;f.AU6=.36*a.smile;f.AU25+=.22*a.smile
 f.AU24+=g*.26*cfg.take.guard
}

function wait03(cfg){
 const a=settle03(cfg.memory,cfg.t,cfg.amount03)
 const walk=groundfall15({...cfg,t:0})
 const {dx,dy,dip,tilt,lean,chest,pelvis,flex,tip,inhale,habit}=a
 const legs=[-1,1].map(side=>({side,load:.5+side*dx/190,flex:0,abduct:2,yaw:0}))
 const m={walk,legs,habit,dx,dy,dip,tilt,lean,chest,pelvis,flex,tip,inhale,squash:dip*.046,
  push:0,brace:0,load:0,open:6,action13:null}
 ground12(m,cfg)
 const c=center08(m,0)
 Object.assign(m,{neck:(a.head-chest)*.042,clavicle:chest*.13,reach:c[0],surge:c[1],rise:c[2],expand:4.8*inhale})
 const h={head:[-a.head,a.chin,a.roll],gaze:[a.gazeX,a.gazeY],state:a.face}
 return {body:m,h}
}

function perform07(p,c){
 const {h}=p,t=c.t
 if(c.art){
   const {power:P,grace:G,guard:M,acting:A}=c.art
   const beat=Math.exp(-(((t-3.1)/.47)**2))
   h.head[0]+=A*(P*7*beat+G*3*Math.sin(2*t)-M*3)
   h.head[1]+=A*(M*7+P*(4-7*beat)-G*3)
   h.head[2]+=A*(G*(5+3*Math.sin(2*t))-P*3-M*2)
 }
 const u=c.act07??0
 if(u===1){h.state.AU12R=.58;h.state.AU12L=.35;h.state.AU6=.42;h.state.AU25=.16;h.head[2]+=3}
 if(u===2){h.state.AU4=.75;h.state.AU7=.61;h.state.AU24=.5;h.head[1]-=6}
 if(u===3){h.state.AU1=.73;h.state.AU2L=.64;h.state.AU2R=.72;h.state.AU25=.55;h.head[1]+=3}
 if(u===4){h.state.AU45=.99}
 if(c.still07){h.head=[0,0,0];h.gaze=[0,0]}
 return p
}

export {pattern06,fitFrame07,adaptSkull07,join07,fairJaw,pose06,finish07,performance08,g12,takes02}
