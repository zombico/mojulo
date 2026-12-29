// Tube coordinates. +X points to the cap. +Z faces the registry mark.
const {sin,cos,hypot,PI}=Math,TAU=PI*2
const add=(a,b,k=1)=>[a[0]+b[0]*k,a[1]+b[1]*k,a[2]+b[2]*k],sub=(a,b)=>add(a,b,-1),mul=(a,k)=>a.map(x=>x*k)
const unit=a=>mul(a,1/(hypot(...a)||1)),cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]]
const rad=(x,r,t)=>[x,r*sin(t),r*cos(t)]
export const alloy04={
 shell:[.063,.222,.262,.52],bronze:[.48,.25,.099,.91],gold:[.91,.594,.26,.88],light:[.99,.795,.44,.77],ink:[.046,.089,.11,.52],glass:[.09,.66,.62,.58],
 green:[.026,.445,.426,.54],hide:[.47,.16,.069,.09],red:[.85,.17,.047,.13],rope:[.91,.76,.48,.05],paper:[.93,.823,.59,.08],metal:[.58,.665,.664,.85],white:[.95,.92,.78,.3],water:[.145,.67,.78,.61],glow:[1,.48,.043,2],fire:[1,.89,.43,2]}
export function tube04(q,open=0,lod=1,fixture=true){
 const {shell,bronze,gold,light,ink,glass,green,hide,red,rope,paper,metal,white,water,glow,fire}=alloy04
 const low=lod<1,n=low?24:80,V=[],F=[],parts=[]
 const has=x=>q.parts.includes(x)
 let mat=0
 function point(p,N,c){V.push(...p,...N,...c,mat)}
 function surface(a,b,fn,c){
  const o=V.length/11
  for(let j=0;j<=b;j++)for(let i=0;i<=a;i++){
   const [p,N]=fn(i/a,j/b)
   point(p,N,c)
   const k=o+j*(a+1)+i
   if(i&&j)F.push(k-a-2,k-a-1,k,k-a-2,k,k-1)
  }
 }
 function lathe(profile,c,N=n,start=0,span=TAU){
  for(let i=1;i<profile.length;i++){
   const [x,r]=profile[i-1],[y,s]=profile[i]
   surface(N,1,(u,v)=>{
    const t=start+span*u
    return [rad(v?y:x,v?s:r,t),unit(rad(r-s,y-x,t))]
   },Array.isArray(c[0])?c[i-1]:c)
  }
 }
 function ring(x,y,r,c,bevel=.28,d=2){
  const k=Math.min(bevel,(y-x)*.4)
  lathe([[x,r-d],[x,r-k],[x+k,r],[y-k,r],[y,r-k],[y,r-d]],c)
 }
 function ball(p,r,c){
  surface(low?7:12,low?4:8,(u,v)=>{
   const a=(v-.5)*PI,N=rad(sin(a),cos(a),u*TAU)
   return [add(p,N,r),N]
  },c)
 }
 function tube(path,r,c,m=low?6:10){
  const frames=[]
  for(let i=0;i<path.length;i++){
   const p=path[i],axis=unit(sub(path[Math.min(path.length-1,i+1)],path[Math.max(i-1,0)]))
   const a=unit(cross(axis,i?frames[i-1][1]:Math.abs(axis[2])<.84?[0,0,1]:[0,1,0]))
   const b=unit(cross(a,axis));frames.push([a,b])
  }
  surface(m,path.length-1,(u,v)=>{
   const j=Math.round(v*(path.length-1)),[a,b]=frames[j],N=add(mul(a,cos(u*TAU)),b,sin(u*TAU))
   return [add(path[j],N,r),N]
  },c)
 }
 const path=(count,fn)=>Array.from({length:count+1},(_,i)=>fn(i/count))
 const line=(a,b,r,c)=>tube([a,b],r,c)
 function part(name){parts.push({name,start:V.length/11})}
 part('TP–07')
 mat=1
 lathe([[-77,0],[-77,20],[-76,22.3],[66,22.3],[67,21.6],[67,19.8],[65,19.5],[-73,19.5]],[ink,bronze,shell,gold,bronze,ink,ink])
 mat=0
 for(const d of [-1,1]){
  const x=d*54
  ring(x-2.8,x+2.8,23.4,bronze)
  ring(x-1.9,x+1.9,23.65,gold)
  ring(x-.54,x+.54,23.74,ink)
  ring(d*58-1,d*58+1,23.1,gold)
  if(!low)for(let i=0;i<16;i++)ball(rad(x,23.54,i*TAU/16),.66,light)
 }
 // The original registry band and an eight-point brass rose.
 ring(-6,6,23.3,bronze);ring(-5.4,5.4,23.64,green)
 for(const x of [-5,5])ring(x-.49,x+.49,24,light)
 function seal(x,r,t,size){
  const p=rad(x,r,t),up=rad(0,1,t),Y=rad(0,1,t+PI/2)
  const at=(u,v,h=0)=>add(add(add(p,[1,0,0],u*size),Y,v*size),up,h)
  for(const [R,z,c] of [[1.16,0,bronze],[1.08,.64,gold],[.97,1,ink]]){
   tube(path(32,u=>at(R*cos(u*TAU),R*sin(u*TAU),z)),.48,c)
   surface(32,1,(u,v)=>[at(R*v*cos(u*TAU),R*v*sin(u*TAU),z),up],c)
  }
  for(let i=0;i<16;i++){
   const a=i*PI/8,b=a+PI/8,r1=i%2?.32:i%4?.69:.96,r2=(i+1)%2?.32:(i+1)%4?.69:.96
   const A=at(r1*cos(a),r1*sin(a),1.2),B=at(r2*cos(b),r2*sin(b),1.2),O=at(0,0,2.87)
   const k=V.length/11
   for(const pt of [O,A,B])point(pt,up,i%2?gold:light)
   F.push(k,k+1,k+2)
  }
  ball(at(0,0,2.5),size*.235,glass)
 }
 seal(0,24,.15,7.2)
 function cap(x,dir){
  const X=k=>x+k*dir,R=(a,b,r,c)=>ring(Math.min(X(a),X(b)),Math.max(X(a),X(b)),r,c)
  R(-10,7,24.1,bronze);R(-9,-7,25,gold);R(-6,3,24.38,ink)
  for(let j=0;j<(low?24:48);j++){
   const a=j*TAU/(low?24:48)
   lathe([[X(-5.75),24.22],[X(-5.4),24.9],[X(2.6),24.9],[X(2.95),24.22]].sort((a,b)=>a[0]-b[0]),gold,2,a,(low?.167:.09))
  }
  R(3.2,5.5,25,gold);R(6,8,23.9,light)
  lathe([[X(7),23.6],[X(10),20],[X(10),0]].sort((a,b)=>a[0]-b[0]),dir===1?[bronze,ink]:[ink,bronze])
  R(9,10.7,18,bronze);R(10,11,12,gold)
  for(let i=0;i<8;i++)ball(rad(X(10),15,i*PI/4),.86,metal)
 }
 cap(-68.04,-1)
 const move=57*open
 const lamp=q.job===3
 part('Cap')
 if(!lamp)cap(68.04+move,1)
 else{
  const x=move+67
  ring(x-9,x+2,24.52,bronze);ring(x-6,x-3,25,gold);ring(x+1,x+4,24.9,light)
  lathe([[x+3,19],[x+6,21],[x+23,20],[x+28,14],[x+29,0]],[red,glow,fire,glow])
  for(let i=0;i<8;i++){
   const t=TAU*i/8
   tube([rad(x+3,23,t),rad(x+23,22,t),rad(x+28,18,t)],1.27,bronze)
  }
  ring(x+24,x+28,22,bronze);ring(x+26,x+28,22.5,gold)
  lathe([[x+28,21],[x+32,16],[x+32,0]],[gold,ink])
  ring(x+31,x+32.7,13,bronze);ring(x+32,x+34,8,fire)
 }
 if(q.job!==null&&open>0){
  part('Insert')
  const y=64+44*open
  if(q.job===0||q.job===1){
   ring(y-52,y,15.7,paper,.6,15.7)
   for(let k=1;k<=6;k++)ring(y-.4,y+.3,k*2.2,bronze,.1,.24)
   if(q.job===0){
    for(const k of [5,14,29,35])ring(y-k,y-k+.46,15.88,green,.08,.21)
    for(let j=0;j<9;j++)tube(path(22,u=>rad(y-41+u*40,15.86,TAU*j/9+.165*sin(9*u+j))),.21,green,5)
   }else{
    ring(y-16,y-13,16.1,red);ring(y-14.1,y-13.65,16.26,light);ball(rad(y-15,15,.22),3.1,red)
   }
  }else if(q.job===2){
   ring(y-52,y,15.45,water,.8,15.45)
   ring(y-7,y+.2,16.2,metal);ring(y-6,y-2,16.46,ink)
   for(let k=10;k<42;k+=3)lathe([[y-k,15.6],[y-k+.48,15.6]],white,10,-.25,k%2?.48:.88)
  }else{
   ring(y-52,y,13,ink,.5,13)
   for(let k=1;k<45;k+=4)ring(y-k-2,y-k,15.6,k<10?glow:bronze)
  }
 }
 if(has('Safety line')){
  part('Safety line')
  for(const d of [-1,1]){
   const a=-68+d*4
   tube(path(26,u=>[a+4*cos(u*TAU),-24+4.8*sin(u*TAU),8]),1.14,light)
  }
  const cord=(u,ph=0,r=0)=>[-68+6*cos(PI*u)-9*sin(PI*u)+12*sin(2*PI*u)*sin(PI*u)+r*cos(ph),-26-26*sin(PI*u)+2*sin(PI*2*u)+r*sin(ph),8+10*sin(PI*u)+r*cos(ph+.4)]
  if(low)tube(path(29,u=>cord(u)),1.8,rope)
  else for(let k=0;k<3;k++)tube(path(150,u=>cord(u,k*TAU/3+u*TAU*11,.98)),.98,k===1?green:rope,7)
  for(let j=0;j<4;j++)line(cord(.036+.015*j),cord(.051+.015*j),2.15,j%2?red:bronze)
 }
 if(has('Leather guards')){
  part('Leather guards')
  for(const x of [-42,42]){
   ring(x-7,x+7,24.7,hide,.64,2.55)
   for(const d of [-1,1]){
    ring(x+6*d-.52,x+6*d+.52,24.93,bronze)
    if(!low)for(let j=0;j<40;j++)line(rad(x+d*4.62,24.77,TAU*j/40),rad(x+d*4.62,24.77,TAU*(j+.58)/40),.28,rope)
   }
   for(const a of [.92,-1.07])ball(rad(x,24.41,a),1.65,gold)
  }
 }
 if(has('Rivet patch')){
  part('Rivet patch')
  const [x,a]=q.patch
  lathe([[x-9,22.19],[x-8.2,23.37],[x+8.2,23.37],[x+9,22.19]],metal,16,a-.421,.842)
  for(const j of [-1,1])for(const k of [-1,1])ball(rad(x+j*6.4,23.45,a+.31*k),1.11,bronze)
  for(let j=-1;j<=1;j++)line(rad(x-3.2,23.51,a+.14*j),rad(x+3.2,23.51,a+.14*j+.045),.37,bronze)
 }
 if(has('Red gasket')){
  part('Red gasket')
  ring(56.8,62.2,25.5,red,.8,3.6);ring(59.3,59.9,25.62,hide);ring(61.5,62.5,25.86,metal)
 }
 if(has('Lamp cage')&&!lamp){
  part('Stowed cage')
  for(let i=0;i<6;i++)ring(-33+i*2.04,-31.8+i*2.04,23.57,bronze)
 }
 if(has('Docking rail')&&fixture){
  part('Docking rail')
  for(const j of [-1,1]){
   line([-47,-10*j,-24.3],[47,-10*j,-24.3],2.18,metal)
   for(const x of [-42,42])line([x,0,-21],[x,-10*j,-25],3.2,bronze)
  }
 }
 return {v:new Float32Array(V),f:new Uint32Array(F),parts}
}
