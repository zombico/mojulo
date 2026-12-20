const {PI,sin,cos,hypot,abs,min,max,round,floor,sqrt,atan2}=Math,tau=2*PI,cl=(x,a,b)=>max(a,min(b,x))
let seed=18893
const R=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296),rand=(a,b)=>a+(b-a)*R()
const plus=(a,b)=>a.map((x,i)=>x+b[i]),sub=(a,b)=>a.map((x,i)=>x-b[i]),mul=(a,n)=>a.map(x=>x*n),mix=(a,b,t)=>plus(a,mul(sub(b,a),t)),up=(p,h)=>[p[0],p[1]+h,p[2]],cross=([x,y,z],[a,b,c])=>[y*c-z*b,z*a-x*c,x*b-y*a],unit=a=>mul(a,1/(hypot(...a)||1)),at=(p,ax,u,bx,v)=>plus(plus(p,mul(ax,u)),mul(bx,v)),X=[1,0,0],Z=[0,0,1],Y=[0,1,0],dir=a=>[cos(a),0,sin(a)],side=d=>[-d[2],0,d[0]]
const triangles=[],tones=[],surfaces=[],blocks=[],areas={},queries=[],counts={},solid=[],bins=new Map()
let group='ground',grade=1,record=true
function tr(a,b,c,t=grade){
 triangles.push(...a,...b,...c);tones.push(t)
 if(record)solid.push([a,b,c,group])
}
function quad(a,b,c,d,t=grade){tr(a,b,c,t);tr(a,c,d,t)}
function band(r,s,t=grade,closed=true){for(let i=0;i<r.length-(closed?0:1);i++){let j=(i+1)%r.length;quad(r[i],r[j],s[j],s[i],t)}}
function cap(a,t=grade){for(let j=1;j<a.length-1;j++)tr(a[0],a[j],a[j+1],t)}
function rectangle(p,d,w,l){let n=side(d);return [[-1,-1],[-1,1],[1,1],[1,-1]].map(([x,z])=>at(p,d,x*w/2,n,z*l/2))}
function box(p,w,h,l,d=X,t=grade,b=.0){
 const foot=rectangle(p,d,w,l),top=foot.map(v=>up(v,h))
 if(b){const lip=top.map(v=>up(v,-b)),r=rectangle(up(p,h),d,w-2*b,l-2*b);band(foot,lip,t);band(lip,r,t);cap(r,t)}
 else{cap(top,t);band(foot,top,t)}
 cap(foot.slice().reverse(),t)
}
function detail(f){let old=record;record=false;f();record=old}
function ring(p,w,l,n=12,a=0){return Array.from({length:n},(_,i)=>[p[0]+w*cos(i*tau/n+a),p[1],p[2]+l*sin(i*tau/n+a)])}
function rod(a,b,w,v=w,n=8,t=grade){
 let d=unit(sub(b,a)),u=unit(cross(d,abs(d[1])>.91?X:Y)),r=cross(d,u)
 const loop=(p,s)=>Array.from({length:n},(_,i)=>at(p,u,s*cos(tau*i/n),r,s*sin(tau*i/n)))
 let q=loop(a,w),h=loop(b,v);band(q,h,t);cap(q,t);cap(h,t)
}
function beam(a,b,w,h=w,t=grade){
 const d=unit(sub(b,a)),n=unit(cross(d,Y)),k=cross(n,d),end=p=>[[-1,-1],[1,-1],[1,1],[-1,1]].map(([i,j])=>at(p,n,w*i/2,k,h*j/2))
 let r=end(a),s=end(b);band(r,s,t);cap(r,t);cap(s,t)
}
function obstacle(p,w,l,d=X,h=2){blocks.push({p,w,l,d,h,n:side(d)})}
function face(points,kind='walk'){
 let [a,b,c,d]=points,normal=cross(sub(b,a),sub(c,a))
 if(normal[1]<0)points=[...points].reverse()
 const surface={points,kind,group,id:group+'/'+(counts[group]=(counts[group]||0)+1)}
 surfaces.push(surface)
 areas[group]=(areas[group]||0)+hypot(...normal)*(d?1:.5)
 return surface
}
function deck(p,d,w,l,depth=.35,t=grade){
 const a=rectangle(p,d,w,l);face(a)
 let s=a.map(v=>up(v,-depth));band(a,s,t);cap(s,t)
 detail(()=>cap(a,t))
}
function plate(poly,y,depth,t=grade){
 let r=poly.map(([x,z])=>[x,y,z]),s=r.map(p=>up(p,-depth))
 const indices=T.ShapeUtils.triangulateShape(poly.map(p=>new T.Vector2(...p)),[])
 for(let ids of indices){const a=ids.map(i=>r[i]);detail(()=>tr(...a,t));tr(...ids.map(i=>s[i]),t)}
 // Slice along footprint vertices, then split each trapezoid into a receiver and edge wedges.
 const heights=[...new Set(poly.map(p=>p[1]))].sort((a,b)=>a-b)
 const wedge=(a,b,c)=>{if(hypot(...cross(sub(a,c),sub(b,c)))>1e-8)face([a,b,c])}
 for(let j=1;j<heights.length;j++){
  let a=heights[j-1],b=heights[j],z=(a+b)*.5,edges=[]
  poly.forEach(([x,u],i)=>{
   let [l,v]=poly[(i+1)%poly.length]
   if((u-z)*(v-z)<0)edges.push(t=>x+(l-x)*(t-u)/(v-u))
  })
  edges.sort((l,r)=>l(z)-r(z))
  for(let i=0;i<edges.length;i+=2){
   let l=edges[i],r=edges[i+1],x=max(l(a),l(b)),w=min(r(a),r(b))
   let u=[l(a),y,a],v=[l(b),y,b],p=[r(b),y,b],q=[r(a),y,a]
   if(w<=x+1e-6){wedge(u,v,p);wedge(p,q,u);continue}
   face([[x,y,a],[x,y,b],[w,y,b],[w,y,a]])
   wedge(u,v,[x,y,x===u[0]?b:a]);wedge(p,q,[w,y,w===q[0]?b:a])
  }
 }
 band(r,s,t)
}
function fence(a,b,h=.8,gap=1.65,th=.13){
 let n=Math.ceil(hypot(...sub(b,a))/gap)
 for(let i=0;i<=n;i++){
  let p=mix(a,b,i/n)
  box(p,th,h,th,X,.94);detail(()=>box(up(p,h),th*1.35,.075,th*1.35,X,1,.02))
 }
 beam(up(a,h-.09),up(b,h-.09),th*.68,th*.8,.97)
}
function rock(p,w,h,l,t=.91,N=8){
 let angle=rand(0,.9),base=ring(p,w,l,N,angle).map(q=>mix(p,q,rand(.82,1.16)))
 let prev
 for(let [y,k] of [[-.04,.74],[.21,1],[.74,.94],[.96,.69]]){
  let row=base.map(q=>up(mix(p,q,k*rand(.91,1.07)),h*(y+rand(-.059,.059))))
  if(prev)band(prev,row,t);else cap(row,t);prev=row
 }
 cap(prev,t)
}
