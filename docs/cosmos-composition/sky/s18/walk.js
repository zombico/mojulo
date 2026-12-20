const key=(x,z)=>floor(x)*10000+floor(z)
function index(pts,walkable,tag){
 const [a,b,c]=pts,u=sub(b,a),v=sub(c,a),det=u[0]*v[2]-u[2]*v[0]
 if(abs(det)<1e-9)return
 let item={a,u,v,det,walkable,tag}
 let xs=pts.map(p=>p[0]),zs=pts.map(p=>p[2])
 for(let x=floor(min(...xs));x<=max(...xs);x++)for(let z=floor(min(...zs));z<=max(...zs);z++){
  const k=key(x,z);if(!bins.has(k))bins.set(k,[]);bins.get(k).push(item)
 }
}
for(let s of surfaces)if(s.kind==='walk'){
 let p=s.points;index(p,true,s.group);if(p.length===4)index([p[0],p[2],p[3]],true,s.group)
}
for(let [a,b,c,g] of solid)index([a,b,c],false,g)
function sample(x,z,fn){
 for(let {a,u,v,det,walkable,tag} of bins.get(key(x,z))||[]){
  let i=((x-a[0])*v[2]-(z-a[2])*v[0])/det,j=(u[0]*(z-a[2])-u[2]*(x-a[0]))/det
  if(i>=-1e-7&&j>=-1e-7&&i+j<=1.0000001)fn(a[1]+i*u[1]+j*v[1],walkable,tag)
 }
}
function ground(x,z,y){let r=-Infinity;sample(x,z,(h,w)=>{if(w&&abs(h-y)<.207)r=max(r,h)});return r}
function ceiling(x,z,y){let r=100;sample(x,z,h=>{if(h>y+.215)r=min(h,r)});return r}
function valid(x,z,y){
 if(!isFinite(y))return false
 for(let {p,w,l,d,n,h,radius} of blocks){
  if(y>p[1]+h||y+1.76<p[1])continue
  let a=x-p[0],b=z-p[2]
  if(radius?hypot(a,b)<radius+.26:hypot(max(0,abs(a*d[0]+b*d[2])-w/2),max(0,abs(a*n[0]+b*n[2])-l/2))<.26)return false
 }
 for(let [u,v] of [[0,0],[.215,0],[-.215,0],[0,.215],[0,-.215]]){
  if(!isFinite(ground(x+u,z+v,y))||ceiling(x+u,z+v,y)<y+1.78)return false
 }
 return true
}
function step(p,x,z){let y=ground(x,z,p[1]);return valid(x,z,y)?[x,y,z]:null}
function physical(){
 const patches=[],ord={}
 function emit(points,tag,role,id){
 let a=points[0],u=sub(points[1],a),v=sub(points.at(-1),a),outward=unit(cross(u,v))
 if(!outward.every(Number.isFinite)||hypot(...outward)<.99)return
 let key='bellwater/'+tag.replaceAll(' ','-')+'/'+(ord[tag]=(ord[tag]||0)+1)
 patches.push({id:key,stateKey:key+'@18',parentClaim:tag,substrate:tag,materialRef:['market','bridge','plaza','ascent','terrace','water stair','trail','undercroft'].includes(tag)?'stone':tag,role,kind:'solidBoundary',origin:a,u,v,outward,corners:points,areaM2:hypot(...cross(u,v))*(points.length===4?1:.5)})
 }
 for(let s of surfaces)emit(s.points,s.group,s.points.length===4?'receiver':'occluder')
 for(let [a,b,c,g] of solid)emit([a,b,c],g,'occluder')
 return {schema:'sky.physical/1',physicalRevision:'bellwater/18',frame:{units:'m',axes:['east','up','south'],gravity:[0,-1,0],toEarth:'[x,-z,y]'},patches}
}
