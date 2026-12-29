import {extend12,legSurface12} from './leg.mjs'
// The trunk ends on ring 222. Each half inherits one side of that loop
// and shares the same 20 edges across the saddle with the other half.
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
export function forkPattern11(P,faces,step){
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
export function bridge11(mesh,m,cfg){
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
