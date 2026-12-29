// Single shared rendering vocabulary. All positions are world space.
function sampleFrame(plan,t,hidden,trace){
 const units=[],shapes=[],counts={waiting:0,forming:0,flight:0,response:0,spent:0}
 const stroke=(p,q,w,c,s=1,k=0)=>units.push(...p,...q,c[0]*s,c[1]*s,c[2]*s,w,k)
 const dot=(p,w,c,s)=>stroke(p,p,w,c,s,1)
 const rand=randomStream(387),frac=n=>n-floor(n)
 for(let P of hearths){
  for(let i=0;i<37;i++){
   let a=rand()*T,v=frac(t*(.8+rand()*.71)+rand())
   let p=around(a,rand()*.38*(1.-v*.54),v*.72,P)
   p[0]+=v*.16+.062*sin(v*7+t*6)
   dot(p,(.17+rand()*.16)*(1.-v*.58),[1,.223+.31*(1-v),.017],1.21*(1-v))
  }
  dot(P,1.55,[1,.24,.033],.162)
 }
 for(let i=0;i<520;i++){
  let x=rand()*18-9,y=rand()*17-8.6,z=frac((rand()*12+180-t*(8+rand()*3))/12)*12
  let p=[x-z*.13,y,z]
  stroke(p,add(p,[-.032,0,.225]),.006,[.32,.51,.7],.06)
 }
 const b=plan.r.material,lamps=[],flux=[],hue=tween(b.inner,b.outer,.55)
 const clusters=Array.from({length:8},()=>({p:[0,0,0],c:[0,0,0],weight:0}))
 let prev,energy=0
 for(const n of plan.nodes){
  const state=atTime(plan,n,t),{point:p,axis,open,stage,age}=state
  counts[stage]++
  const last=prev
  prev=null
  if(!p||open<.001)continue
  const c=tween(b.inner,b.outer,n.u)
  const pulse=.56+.44*cos(10*n.u-5*t+.2*n.lane)
  const weight=b.glow*open*n.weight*(.61+.39*pulse)*(stage==='response'?.56:1)
  const bucket=clusters[+(p[0]>0)+2*(p[1]>0)+4*(p[2]>3)]
  bucket.p=add(bucket.p,p,weight);bucket.c=add(bucket.c,c,weight);bucket.weight+=weight
  energy+=weight
  if(stage==='response'){
   const q=add(p,Z,.023),type=n.landing.material,water=type==='water'
   const speed=min(1,hypot(...n.landing.velocity)/9)
   dot(q,.14+.16*age,c,weight*(water?.29:.47))
   if(water&&age<1.28){
    const radius=.034+sqrt(age)*(.36+.39*speed)
    let a=add(q,X,radius)
    for(let j=1;j<=14;j++){
     const end=around(j*T/14,radius,0,q)
     stroke(a,end,.014,c,.21*weight*(1-age/1.28));a=end
    }
   }
   const rng=randomStream(n.seed)
   if(age<.85)for(let j=0;j<b.splinters;j++){
    const theta=T*rng(),v=(type==='metal'?2.71:water?.85:1.54)*rng()
    const vz=(water?3.3:type==='metal'?3.9:2.31)*speed*(.24+.76*rng())
    if(age*4.905>vz)continue
    const vel=plus([cos(theta)*v,sin(theta)*v,vz],[...n.landing.velocity.slice(0,2),0],.17)
    const spot=u=>locate(q,vel,[0,0,-9.81],u)
    stroke(spot(max(0,age-(water?.017:.045))),spot(age),.023,c,weight*.96)
   }
   continue
  }
  if(hidden)continue
  const free=stage==='flight',spin=n.phase+t*(free?5:1.3)
  const width=b.size*n.weight*open*(.52+.44*n.random)*(free?.61:1)
  const length=width*b.aspect*(.69+.47*n.u)
  shapes.push(...p,...(hypot(...axis)>.0001?axis:Z),...times(c,.59+.29*pulse),width,length,spin)
  if(free){
   const back=locate(n.start,n.velocity,[0,0,-plan.r.release.gravity],max(0,age-.079))
   stroke(p,back,width*.79,c,weight*1.66)
  }else{
   if(last&&last.lane===n.lane)stroke(last.p,p,.036*open,c,weight*1.36)
   prev={lane:n.lane,p}
  }
  const tip=add(p,axis,length)
  dot(tip,width*2.9,c,.23*weight)
  if(n.random>.7){
   const k=pow(.5+.5*cos(n.phase+t*6),9)
   dot(tip,.084,c,weight*k*6)
   for(let d of [X,Z])stroke(add(tip,d,-.21*k),add(tip,d,.21*k),.013,c,weight*k)
  }
 }
 for(const l of clusters){
  lamps.push(...times(l.p,1/max(1e-8,l.weight)))
  flux.push(...times(l.c,29/plan.nodes.length))
 }
 if(trace>=0){
  const n=plan.nodes[trace],a=[0,0,-plan.r.release.gravity],mark=[.53,1,.79]
  let last=n.start
  for(let i=1;i<=64;i++){
   const q=locate(n.start,n.velocity,a,n.landing.dt*i/64)
   if(i%3)stroke(last,q,.023,mark,4)
   last=q
  }
  const end=add(last,Z,.045)
  for(const d of [X,Y,Z])stroke(add(end,d,-.28),add(end,d,.28),.026,mark,4)
  for(const p of [atTime(plan,n,t).point,n.start,end])if(p)dot(p,.19,mark,5)
 }
 return {units,shapes,counts,hue,amp:9*energy/plan.nodes.length,flux,lamps}
}
