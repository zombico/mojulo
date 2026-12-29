// Smoke in the central bay. One equal-weight sample is either waiting, in
// the hall, passing through a duct, or exhausted. Exited samples never return.
export const hood={z:7.4,top:9.6,x:2.4,half:.86,depth:1.35,side:5.16,rail:1.88}
export const grid=[48,32,48], parcels=4096, rate=10, seconds=9
export function gateAt(mode,time,delay){
 return time>=delay?mode:0 // bit 0 east, bit 1 west
}
export function plume(mode=1,wind=.12,delay=3.5,seed=1228){
 const {abs,cos,sin,max,min,sqrt}=Math
 const rnd=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
 const frames=[new Float32Array(parcels*3)],params=new Float32Array(4*parcels)
 const H=hood.z,limit=rate*seconds
 for(let j=0;j<parcels;j++){
  const a=rnd()*Math.PI*2,r=.34+1.48*sqrt(rnd()),b=rnd(),w=4*j
  params.set([.21+.91*b*b,a,.87+rnd()*1.74,rnd()*6.283],w)
  frames[0].set([cos(a)*r,sin(a)*r*.86,1.89+rnd()*1.55+.32*sin(a*3)],j*3)
 }
 const bound=(x,lo,hi)=>max(lo,min(x,hi))
 for(let k=1;k<=limit;k++){
  const t=(k-1)/rate,open=gateAt(mode,t,delay),p=frames[k-1],q=p.slice()
  for(let j=0;j<parcels;j++){
   const i=3*j,w=4*j,age=t-params[w]
   if(age<0)continue
   let x=p[i],y=p[i+1],z=p[i+2]
   if(z>=hood.top-.00001)continue
   const a=params[w+1],lift=params[w+2],phase=params[w+3]
   const eddy=sin(1.78*x+phase*.35-t*1.27)+.58*sin(3*y+1.2*t)
   const swirl=cos(1.69*y-.86*t+.3*phase)+.44*cos(z*3.2+phase)
   const flip=sin(a*3+.43*t+phase)
   if(z>=H){
    const c=x>0?hood.x:-hood.x
    x=bound(x+.045*swirl,c-.76,c+.76)
    y=bound(y+.036*eddy,-1.23,1.23)
    z=min(hood.top,z+.16+.051*lift)
   }else{
    const meet=bound((z-4.9)*.62,0,1)
    const s=x>=0?1:-1
    const dest=open===1?hood.x:open===2?-hood.x:hood.x*s
    const draw=open?meet*bound((t-delay)*2,0,1):0
    const lateral=.69*swirl+.48*flip+wind*.79+meet*s*.74*(1-abs(x)/4)
    const dx=lateral*(1-.75*draw)+draw*bound((dest-x)*1.82,-2.38,2.38)
    const dy=.58*eddy-.31*y-.85*y*draw+.3*cos(phase+t)+.21*sin(a)
    x=bound(x+.1*dx,-hood.side+.1,hood.side-.1)
    y=bound(y+.1*dy,-hood.rail+.08,hood.rail-.08)
    const throat=!!(open&(s>0?1:2))&&abs(x-s*hood.x)<hood.half-.09&&abs(y)<hood.depth-.12
    const dz=lift+.41*eddy+.27*flip
    const level=H-.15-(.95+.97*sin(phase)+.68*cos(a*3)+.104*age)*(.95+.28*swirl)
    const drift=dz*(1-meet)+meet*((level-z)*1.82+.45*eddy+.21*flip)
    z+=.1*(throat?dz+.8:drift)
    if(!throat)z=min(z,H-.055)
   }
   q[i]=x;q[i+1]=y;q[i+2]=z
  }
  frames.push(q)
 }
 return {frames,params,mode,wind,delay}
}
// Deposit onto cell centers, then compute downward optical depth. Retain
// the upward and downward discontinuity at the metal ceiling.
export function atmosphere(plan,secondsNow){
 const [nx,ny,nz]=grid,row=nx*ny,n=row*nz
 const u=Math.max(0,Math.min(secondsNow,seconds)*rate),i=Math.floor(u),a=plan.frames[i],b=plan.frames[i+1]||a,f=u-i
 const q=new Float32Array(n),vox=new Uint8Array(n*2)
 let waiting=0,hall=0,east=0,west=0,duct=0,upper=0
 for(let j=0;j<parcels;j++){
  const k=j*3
  if(secondsNow<plan.params[j*4]){waiting++;continue}
  const x=a[k]+(b[k]-a[k])*f,y=a[k+1]+(b[k+1]-a[k+1])*f,z=a[k+2]+(b[k+2]-a[k+2])*f
  if(z>=hood.top-.00001){if(x>0)east++;else west++;continue}
  if(z>=hood.z)duct++;else{hall++;if(z>=5.4)upper++}
  const X=x/.225+nx/2-.5,Y=y/.225+ny/2-.5,Z=Math.min(nz-1.001,z/.2-.5)
  const l=Math.floor(X),m=Math.floor(Y),h=Math.floor(Z),r=X-l,s=Y-m,t=Z-h
  for(let z1=0;z1<2;z1++)for(let y1=0;y1<2;y1++){
   const addr=l+(m+y1)*nx+(h+z1)*row,w=(z1?t:1-t)*(y1?s:1-s)
   q[addr]+=w*(1-r);q[addr+1]+=w*r
  }
 }
 const tmp=new Float32Array(n)
 for(let stride of [1,nx,row]){
  for(let j=0;j<n;j++){
   const prior=j>=stride?q[j-stride]:0,next=j+stride<n?q[j+stride]:0
   tmp[j]=.5*q[j]+.25*(prior+next)
  }
  q.set(tmp)
 }
 let probe=0,area=0
 for(let k=0;k<row;k++){
  const x=Math.abs((k%nx+.5-nx/2)*.225),y=Math.abs((Math.floor(k/nx)+.5-ny/2)*.225)
  const inDuct=Math.abs(x-hood.x)<hood.half&&y<hood.depth
  let depth=0
  for(let h=nz-1;h>=0;h--){
   const j=k+h*row
   if(h===36)depth=0
   const density=h>=37&&!inDuct?0:q[j]*2.05
   vox[2*j]=Math.min(255,Math.round(65*density))
   vox[2*j+1]=Math.round(255*Math.exp(-depth-.1*density))
   depth+=.2*density
  }
  if(x<1.23&&y<1.35){probe+=vox[2*k+1]/255;area++}
 }
 return {vox,waiting,hall,duct,upper,east,west,transmission:probe/area}
}
