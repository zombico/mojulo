// The Sand head is a radial scan. Retain a closed loop under the jaw and
// behind the mastoids, preserving all original samples above the cut zone.
const A=160,baseRow=17,ring=A*baseRow
const mix=(x,y,t)=>x+(y-x)*t
const smooth=(a,b,v)=>{const u=Math.max(0,Math.min(1,(v-a)/(b-a)));return u*u*(3-2*u)}
export function adaptSkull07(person){
 const src=person.v,V=src.slice(0,person.n*10),F=[],used=new Map()
 for(let i=0;i<A;i++){
  const angle=Math.min(i,A-i)
  const start=17+5*smooth(19,39,angle)+17*smooth(39,53,angle)+5*smooth(50,75,angle)
  for(let j=baseRow;j<56;j++){
   const t=(j-17)/39,r=j+(start-17)*(1-t)**1.13
   const row=Math.floor(r),id=(j*A+i)*10,a=(row*A+i)*10
   for(let c=0;c<9;c++)V[id+c]=mix(src[a+c],src[a+1600+c],r-row)
  }
 }
 // Soften the one sharp change of sampling density below each ear.
 for(let pass=0;pass<5;pass++){
  const old=V.slice(0,56*1600)
  for(let j=17;j<52;j++)for(let i=0;i<A;i++){
   const k=(j*A+i)*10,angle=Math.min(i,A-i)
   const w=.42*smooth(30,42,angle)*(1-smooth(54,70,angle))*(1-smooth(28,52,j))
   for(let c=0;c<6;c++)V[k+c]=mix(old[k+c],.5*(old[k-10+c]+old[k+10+c]),w)
  }
 }
 const packed=[]
 function id(i){
  if(!used.has(i)){used.set(i,used.size);for(let j=0;j<10;j++)packed.push(V[i*10+j])}
  return used.get(i)
 }
 for(let j=0;j<A*14;j++)id(ring+j)
 for(let k=0;k<person.f.length;k+=3){
  const a=person.f[k],b=person.f[k+1],c=person.f[k+2]
  if(a<ring||b<ring||c<ring||V[a*10+9]===1)continue
  F.push(id(a),id(b),id(c))
 }
 return {v:new Float32Array(packed),f:F,n:used.size}
}
export function join07(skull,body){
 const W=192/body.step,n=skull.n,first=n-W
 const F=skull.f.slice(),top=F.length
 // Walk both circumferences in angular order. Use each boundary edge once.
 let i=0,j=0
 while(i<A||j<W){
  if((i+1)*W<=(j+1)*A){F.push(i%A,(i+1)%A,n+j%W);i++}
  else {F.push(i%A,n+(j+1)%W,n+j%W);j++}
 }
 const seamEnd=F.length
 for(let a=0;a<body.f.length;a+=3){
  if(body.f[a]<W||body.f[a+1]<W||body.f[a+2]<W)continue
  F.push(first+body.f[a],first+body.f[a+1],first+body.f[a+2])
 }
 const total=first+body.v.length/10

 const V=new Float32Array(total*10);V.set(skull.v)
 const p=body.p,original=p.slice(),step=body.step
 for(let i=0;i<W;i++){
  const at=i*A/W,l=Math.floor(at)*10,r=((Math.floor(at)+1)%A)*10
  const read=k=>mix(V[l+k],V[r+k],at%1)
  const x=read(0),y=read(1),z=-read(2)
  const angle=Math.min(at,A-at),front=1-smooth(15,38,angle)
  const jaw=1-smooth(40,55,angle),rear=1-jaw
  const topD=original[(50/step*W+i)*6+2]
  const xx=x-Math.sign(x)*2.7*smooth(33,61,Math.abs(x))*smooth(27,70,z)*(1-smooth(79,97,z))
  const chin=Math.exp(-((x/33)**2)-(((90-z)/15)**2))*smooth(30,73,y)
  const yy=y-3.4*chin
  const zz=z-1.55*chin-2.5*smooth(33,61,Math.abs(x))*smooth(27,70,z)*(1-smooth(79,97,z))
  const steps=50/step
  for(let k=0;k<steps;k++){
   const t=k/steps,m=(k*W+i)*6
   const d=mix(zz,topD,t)-jaw*3.6*Math.sin(Math.PI*t)*(1-t)
   let j=0
   while(j+1<steps&&original[((j+1)*W+i)*6+2]<d)j++
   const a=(j*W+i)*6,b=a+W*6
   const w=Math.max(0,Math.min(1,(d-original[a+2])/(original[b+2]-original[a+2])))
   const target=c=>mix(original[a+c],original[b+c],w)
   const f=1-(1-t)**(2.3+1.1*rear)
   const tuck=4.2*jaw*Math.sin(Math.PI*t)*(1-t)**2
   p[m]=mix(xx,target(0),f)-Math.sign(x)*tuck*smooth(8,38,angle)
   p[m+1]=mix(yy,target(1),f)-front*tuck+smooth(44,70,angle)*10.4*Math.sin(Math.PI*t)*(1-t)**2
   p[m+2]=d
  }
 }
 // Smooth longitudinally through the cut in resting coordinates. Working
 // in the posed mesh here would tie the join to a particular camera angle.
 const samples=[]
 for(let j=-13;j<=16;j++){
  const row=[]
  for(let i=0;i<A;i++){
   if(j<=0){
    const at=(-j*A+i)*10
    row.push([V[at],V[at+1],V[at+2]])
   }else{
    const col=i*W/A,lo=Math.floor(col),t=col-lo
    const a=(j*W+lo)*6,c=(j*W+(lo+1)%W)*6
    row.push([mix(p[a],p[c],t),mix(p[a+1],p[c+1],t),-mix(p[a+2],p[c+2],t)])
   }
  }
  samples.push(row)
 }
 for(let n=0;n<(step===1?16:10);n++){
  const temp=samples.map(row=>row.map(x=>x.slice()))
  for(let j=-11;j<=11;j++)for(let i=0;i<A;i++){
   const q=Math.min(i,A-i),blend=smooth(29,54,q)
   const w=.72*(1-smooth(2,11,Math.abs(j)))*(.16+.84*blend)
   const a=13+j
   for(let c=0;c<3;c++){
    const up=temp[a-1][i][c],down=temp[a+1][i][c],left=temp[a][(i+A-1)%A][c],right=temp[a][(i+1)%A][c]
    samples[a][i][c]=mix(temp[a][i][c],.45*(up+down)+.05*(left+right),w)
   }
  }
 }
 for(let j=0;j<=11;j++){
  for(let i=0;i<W;i++){
   const u=i*A/W,l=Math.floor(u),k=(j*W+i)*6
   const a=samples[13+j][l],b=samples[13+j][(l+1)%A]
   const fade=smooth(29,52,Math.min(u,A-u))
   for(let c=0;c<3;c++)p[k+c]=mix(p[k+c],mix(a[c],b[c],u-l)*(c===2?-1:1),fade)
  }
 }
 for(let j=-11;j<=0;j++)for(let i=0;i<A;i++){
  const a=13+j,idx=(-j*A+i)*10
  const L=samples[a][(i+A-1)%A],R=samples[a][(i+1)%A],U=samples[a-1][i],D=samples[a+1][i]
  const x=R[0]-L[0],y=R[1]-L[1],z=R[2]-L[2],u=D[0]-U[0],w=D[1]-U[1],h=D[2]-U[2]
  const N=[y*h-z*w,z*u-x*h,x*w-y*u],len=Math.hypot(...N)||1
  const fade=(1-smooth(2,11,-j))*(.46+.54*smooth(22,48,Math.min(i,A-i)))
  for(let c=0;c<3;c++){
   V[idx+c]=samples[a][i][c]
   V[idx+c+3]=mix(V[idx+c+3],N[c]/len,fade)
  }
 }
 body.joined=true
 return {v:V,f:new Uint32Array(F),top,seamEnd,n,W,body,skull}
}
export function finish07(mesh){
 const {v,f,body,skull,n,W}=mesh
 v.set(body.v.subarray(W*10),n*10)
 return mesh
}
