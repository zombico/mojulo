const add=(a,b)=>a.map((v,i)=>v+b[i]),sub=(a,b)=>a.map((v,i)=>v-b[i]),mul=(a,k)=>a.map(v=>v*k),norm=a=>Math.hypot(...a),dist=(a,b)=>norm(sub(a,b)),mix=(a,b,f)=>add(a,mul(sub(b,a),f)),dot=(a,b)=>a.reduce((s,x,i)=>s+x*b[i],0),unit=a=>mul(a,1/norm(a)),cross=([a,b,c],[x,y,z])=>[b*z-c*y,c*x-a*z,a*y-b*x]
const ref=rig[0],U=dist(ref.shoulderR,ref.elbowR),V=dist(ref.elbowR,ref.wristR),thigh=dist(ref.hipR,ref.kneeR),calf=dist(ref.kneeR,ref.ankleR)
function ik(A,B,u,v,pole){
 const d=dist(A,B),e=unit(sub(B,A)),f=unit(sub(pole,mul(e,dot(pole,e))))
 const along=(u*u-v*v+d*d)/(2*d)
 return add(mix(A,B,along/d),mul(f,Math.sqrt(Math.max(0,u*u-along*along))))
}
const setup={shoulder:23,elbow:17,grip:83,body:60,g:9.81,low:1.04,high:1.36}
const floors=[{base:0,foot:0,label:'Stay'},{base:.052,foot:.104,label:'Split'},{base:.104,foot:.164,label:'Step in'}]
const all=[]
for(let hands of [1,2])for(let stance=0;stance<3;stance++)for(let lean=0;lean<3;lean++)for(let draw of [0,.06,.12,.18])for(let duration of [1,1.5,2]){
 const s=floors[stance],body=Object.fromEntries(Object.entries(rig[lean]).map(([k,p])=>[k,add(p,[0,s.base,0])]))
 for(let side of ['L','R']){
 const ankle=body['ankle'+side]=[body['hip'+side][0],side==='R'?s.foot:s.base*.5,.045]
 body['knee'+side]=ik(body['hip'+side],ankle,thigh,calf,[0,1,0])
 }
 all.push({hands,stance,lean,draw,duration,body,id:all.length})
}
function pose(plan,t){
 const {hands,body,draw,duration}=plan
 const h=t*t*t*(10+t*(-15+6*t)),b=60*t*(1-t)*(1-2*t)/(duration*duration)
 const y=.42-draw,z=setup.low+(setup.high-setup.low)*h
 const pos=[0,y,z],acc=[0,0,(setup.high-setup.low)*b]
 const wrist=[hands===1?0:.138,y,z],shoulder=body.shoulderR
 const elbow=ik(shoulder,wrist,U,V,[.16,-.38,-1])
 return {pos,acc,wrist,elbow,shoulder}
}
function demand(plan,t){
 const p=pose(plan,t),{wrist,elbow,shoulder,acc,pos}=p,d=dist(shoulder,wrist)
 const a=add(acc,[0,0,setup.g]),f=mul(a,1/plan.hands)
 const lengthBad=pos[1]-plan.body.neckHub[1]<.203||d>U+V||d<Math.sqrt(U*U+V*V+2*U*V*Math.cos(limit*Math.PI/180))
 // Front/back floor balance, body treated as stationary ballast during the lift.
 const s=floors[plan.stance],front=(s.foot+s.base*.5)*.5+.125,rear=(s.foot+s.base*.5)*.5-.078,com=s.base+.016*plan.lean
 const grav=setup.g*setup.body,torque=pos[1]*a[2]-pos[2]*a[1]
 // Grip, moment and floor bounds expressed as fractions per kg
 return [norm(f)/setup.grip,norm(cross(sub(wrist,elbow),f))/setup.elbow,norm(cross(sub(wrist,shoulder),f))/setup.shoulder,
 Math.max(0,(torque-front*a[2])/((front-com)*grav),(rear*a[2]-torque)/((com-rear)*grav)),lengthBad?Infinity:0]
}
const names=['Grip','Elbow','Shoulder','Floor','Geometry']
function sample(plan,N){
 let max=[0,0,0,0,0],at=[0,0,0,0,0]
 for(let i=0;i<=N;i++){
 let row=demand(plan,i/N)
 for(let k=0;k<5;k++)if(row[k]>max[k]){max[k]=row[k];at[k]=i/N}
 }
 return {max,at,peak:Math.max(...max)}
}
function cost(p){return .42*(p.hands-1)+[0,.066,.165][p.stance]+.046*p.lean+.72*p.draw+.062*(p.duration-1)}
function rank(m,{both=true,room=2,scale=1,travel=.18}={}){
 const subset=all.filter(p=>(both||p.hands===1)&&p.stance<=room&&p.draw<=travel)
 const rows=subset.map(p=>{
 let ratios=p.stat.max.map((x,k)=>x*m/(k<3?scale:1)),peak=Math.max(...ratios)
 return {p,peak,ratios,score:.45*peak**2+.33*ratios.slice(0,4).reduce((n,x)=>n+x*x,0)+cost(p),k:ratios.indexOf(peak)}
 }).sort((a,b)=>a.score-b.score||a.p.id-b.p.id)
 const ok=rows.filter(r=>r.peak<=1)
 return {winner:ok[0],nearest:rows.slice().sort((a,b)=>a.peak-b.peak)[0],count:ok.length,tries:rows.length}
}
function name(p){return [p.hands,p.stance,p.lean,Math.round(p.draw*100),p.duration].join('/')}
// Same nine-section constant-volume rule as Humanji 09.
const profile=[.18,.4,.71,.91,1,.98,.85,.63,.32,.14]
function spindle(S,E,W){
 const u=unit(sub(E,S)),axis=unit(cross(u,sub(W,E))),anterior=unit(cross(axis,u))
 const a=add(mix(S,E,.05),mul(anterior,.025)),b=add(mix(E,W,.15),mul(anterior,.012))
 return {a,b,L:dist(a,b)}
}
const L0=spindle(ref.shoulderR,ref.elbowR,ref.wristR).L,R0=upperRatio*U*.67
function cells(L,r){return profile.slice(1).map((v,i)=>Math.PI*L*r*r*(v*v+v*profile[i]+profile[i]**2)/(3*(profile.length-1)))}
const volumes=cells(L0,R0)
function material(frame){const {a,b,L}=spindle(frame.shoulder,frame.elbow,frame.wrist);return {a,b,L,r:R0*Math.sqrt(L0/L)}}
