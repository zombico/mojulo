const center=[0,0,2.52]
const ramp=(a,b,v)=>{const u=clamp((v-a)/(b-a));return u*u*(3-2*u)}
const paint={glass:[0x76d0d9,5],timber:[oak,6],brass:[gold,2],stone:[0xc3ad97,0]}
const contactColors={water:[.4,.82,1],brass:[1,.34,.052],stone:[.69,.48,.29]}
function drawPiece(f,pose,selected){
 const {p,age}=pose,rest=ramp(f.settled-.105,f.settled,t),turn=f.plane+f.spin*age*.71
 const tilt=f.spin*age*(1-rest)+rest*PI*.5
 const u=[-sin(turn),cos(turn),0],r=[cos(turn),sin(turn),0],v=add(mul(Z,cos(tilt)),r,sin(tilt))
 const n=cross(u,v),tan=[-sin(f.plane),cos(f.plane),0]
 const water=f.legs.at(-1)?.hit.kind==='water'
 const mid=add(p,Z,rest*(water?-.026:f.thickness*.54))
 const a=f.points.map(q=>{
  const d=sub(q,f.start)
  return add(add(mid,u,d[0]*tan[0]+d[1]*tan[1]),v,d[2])
 })
 const b=a.map(q=>add(q,n,-f.thickness*.5)),c=a.map(q=>add(q,n,f.thickness*.5))
 const [col,k]=selected?[0x67ffb7,10]:paint[f.matter]
 const side=selected?10:f.matter==='glass'?11:f.matter==='brass'?2:0
 for(let pts of [b,c])for(let j=2;j<pts.length;j++)face(pts[0],pts[j-1],pts[j],pts[j],col,k)
 for(let i=0;i<b.length;i++){
  const j=(i+1)%b.length
  face(b[i],b[j],c[j],c[i],selected?col:f.matter==='glass'?0xceffff:f.matter==='brass'?0xe5a969:0xa07852,side)
 }
}
function sceneAt(plan,prior){
 const units=[],counts={attached:0,moving:0,settled:0}
 verts=[]
 function stroke(a,b,w,c,g=1,k=0){units.push(...a,...b,c[0]*g,c[1]*g,c[2]*g,w,k)}
 const dot=(p,w,c,g)=>stroke(p,p,w,c,g,1)
 const count=[104,310,580][budget]
 for(const f of plan.pieces){
  const state=sample(f,t)
  counts[state.state]++
  if(!prior)drawPiece(f,state,trace===f.id)
  if(f.id===trace){
   const c=[.16,1,.67]
   for(const leg of f.legs){
    let last=leg.p
    for(let j=1;j<=30;j++){
     const end=atZ(leg.p,leg.v,9.81,leg.hit.dt*j/30)
     if(j%3)stroke(last,end,.021,c,3)
     last=end
    }
    dot(last,.118,c,5)
   }
   dot(state.p,.27,c,5)
  }
 }
 if(!prior&&t<.055){
  drum(0,0,1.55,.48,1.76,ice,9,.47,16)
  for(let j=0;j<8;j++)line(polar(j*T/8,1.045,1.43),polar(j*T/8,1.045,3.68),.023,bronze,2,6)
 }
 const stream=rng(plan.seed)
 if(showTraces){
  for(let j=0;j<count;j++){
   const f=plan.pieces[(j*37)%plan.pieces.length],age=t-f.born-.087*stream()
   const a=f.angle+.37*(stream()-.5),sp=4+stream()*13,life=.36+.92*stream(),v=polar(a,sp,stream()*13-3.43)
   const drag=1.7+stream()*1.14,b=.012+stream()*.024,d=.01+stream()*.053
   if(age<0||age>=life)continue
   const loc=u=>add(add(f.start,v,(1-exp(-drag*u))/drag),Z,-4.59*u*u)
   let p=loc(age)
   if(p[2]<.12||abs(p[0])>5.15||abs(p[1])>8.85)continue
   const col=[1,.141+.53*(1-age/life),.038]
   stroke(p,loc(max(0,age-d)),b,col,(1-age/life)*4.3)
   if(j%3===0)dot(p,b*3,col,(1-age/life)*1.7)
  }
 }
 if(showHits){
  for(const h of plan.contacts){
   const a=t-h.end
   if(a<0)break
   if(a>1.55||!h.response)continue
   const m=h.hit.kind,col=contactColors[m],p=h.hit.q
   const r=rng(h.id*131+h.bounce),w=h.response.intensity
   if(m==='water'){
    let radius=.035+.92*sqrt(a)
    for(let j=0;j<14;j++){
     const q=k=>add(p,polar(k*T/14,radius,.009))
     stroke(q(j),q(j+1),.018,col,.38*w*(1-a/1.55))
    }
   }
   if(a<.55){
    const num=Math.ceil(h.response.count*[.19,.42,.76][budget])
    for(let j=0;j<num;j++){
     const v=add(polar(r()*T,h.response.speed*.44*r(),.3+r()*2.6),h.hit.n,.45+r()*.73)
     const end=atZ(p,v,11,a)
     if(end[2]<p[2])continue
     stroke(end,atZ(p,v,11,max(0,a-.023)),.017,col,(m==='brass'?3:.73)*w*(1-a/.55))
    }
   }
  }
  if(plan.trigger&&t>plan.second&&t<plan.second+.67){
   const q=plan.trigger.hit.q,age=t-plan.second,s=rng(97)
   for(let j=0;j<76;j++){
    const v=[-6*s(),(s()-.5)*7,(s()-.56)*7],p=atZ(q,v,9.81,age)
    if(p[2]>.24)stroke(p,atZ(q,v,9.81,max(age-.047,0)),.024,[.41,.87,1],3*(1-age/.67))
   }
  }
 }
 return {body:prior?.body??new Float32Array(verts),units:new Float32Array(units),counts}
}
