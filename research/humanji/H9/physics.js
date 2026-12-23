const plus=(a,b)=>a.map((v,i)=>v+b[i]),minus=(a,b)=>a.map((v,i)=>v-b[i]),times=(a,s)=>a.map(v=>v*s),len=a=>Math.hypot(...a),unit=a=>times(a,1/len(a)),between=(a,b,t)=>plus(a,times(minus(b,a),t)),cross=([x,y,z],[u,v,w])=>[y*w-z*v,z*u-x*w,x*v-y*u],dot=(a,b)=>a.reduce((s,x,i)=>s+x*b[i],0)
const get=i=>data.poses[Math.min(360,Math.max(0,i))].j.wristR
const route=['wristR','elbowR','shoulderR','neckHub','navel','pelvisHub']
const gravity=[0,0,-9.81],zero=[0,0,0]
const step=t=>{let x=Math.min(1,Math.max(0,t));return x**2*(3-2*x)}
function belly(j){
 let a=j.shoulderR,b=j.elbowR,d=j.wristR,u=unit(minus(b,a)),axis=unit(cross(u,minus(d,b))),anterior=unit(cross(axis,u))
 let start=plus(between(a,b,.05),times(anterior,.025)),finish=plus(between(b,d,.15),times(anterior,.012))
 return {start,finish,L:len(minus(finish,start))}
}
const base=belly(data.poses[0].j),radius0=data.ratio*len(minus(data.poses[0].j.elbowR,data.poses[0].j.shoulderR))*.67
const profile=[.18,.4,.71,.91,1,.98,.85,.63,.32,.14]
function cells(L,r){
 return profile.slice(1).map((v,i)=>Math.PI*L*r*r*(v*v+v*profile[i]+profile[i]**2)/(3*(profile.length-1)))}
const total=a=>a.reduce((x,y)=>x+y,0)
const stock=cells(base.L,radius0)
function calc(i,m=2,speed=1,lock=true){
 const {j,q,strands}=data.poses[i],dt=1/(60*speed),p=get(i)
 const vel=times(minus(get(i+1),get(i-1)),.5/dt)
 const acc=times(plus(minus(get(i+1),p),minus(get(i-1),p)),1/(dt*dt))
 const grip=step(i/24)*step((360-i)/24)
 const support=times(gravity,-m*(1-grip))
 const applied=minus(times(minus(acc,gravity),m),support)
 const F=times(applied,-1),moments=[zero]
 for(let n=1;n<route.length;n++)moments.push(plus(moments.at(-1),cross(minus(j[route[n-1]],j[route[n]]),F)))
 const shape=belly(j),radius=radius0*(lock?Math.sqrt(base.L/shape.L):1)
 const volumes=cells(shape.L,radius),change=total(volumes)/total(stock)-1
 return {i,j,q,strands,grip,support,F,applied,vel,acc,moments,shape,radius,volumes,change,power:dot(applied,vel),height:p[2]-get(0)[2],energy:m*(9.81*(p[2]-get(0)[2])+dot(vel,vel)/2)}
}
