// Independent of the renderer. Metres, seconds and a right-handed Z-up frame.
export const plus=(a,b,k=1)=>a.map((x,i)=>x+b[i]*k)
export const times=(a,k)=>a.map(x=>x*k)
export const delta=(a,b)=>plus(a,b,-1)
export const direction=a=>times(a,1/Math.max(1e-9,Math.hypot(...a)))
export const tween=(a,b,u)=>plus(a,delta(b,a),u)
export const sat=x=>Math.min(1,Math.max(0,x))
export const smooth=(a,b,x)=>{const u=sat((x-a)/(b-a));return u*u*(3-2*u)}
export function randomStream(seed){
 let v=seed>>>0
 return ()=>((v=Math.imul(1664525,v)+1013904223>>>0)/4294967296)
}
const curve=([a,b,c,d],u)=>{
 const x=tween(a,b,u),y=tween(b,c,u),z=tween(c,d,u)
 return tween(tween(x,y,u),tween(y,z,u),u)
}
const tangent=(path,u)=>direction(delta(curve(path,u+.001),curve(path,u-.001)))
const ratio=(n,min,max,label)=>{
 if(!Number.isFinite(n)||n<min||n>max)throw RangeError(label)
}
const vector=(a,l,h,k)=>{if(!Array.isArray(a)||a.length!==3)throw TypeError(k);for(const x of a)ratio(x,l,h,k)}
export function validate(r){
 if(!r||r.version!==1||typeof r.title!=='string'||r.title.length>64)throw TypeError('Unknown recipe')
 if(!Number.isSafeInteger(r.seed))throw TypeError('Missing seed')
 if(!Array.isArray(r.paths)||!r.paths.length||r.paths.length>90)throw RangeError('Path count')
 for(const path of r.paths){
  if(!Array.isArray(path.points)||path.points.length!==4)throw TypeError('Cubic path')
  for(const p of path.points){vector(p,-12,12,'Position');ratio(p[2],1.62,10,'Height')}
  ratio(path.lag,0,1,'Lag');ratio(path.weight,.05,2,'Weight')
 }
 const {motion:m,release:v,material:b}=r
 for(let [k,l,h] of [['rise',.45,4],['hold',.15,3],['spin',-2,2],['wave',0,.38]])ratio(m[k],l,h,k)
 for(let [k,l,h] of [['push',-3,4],['lift',-.5,4],['gravity',3,17],['gust',-3,3],['carry',0,1],['delay',0,1.7],['order',-1,1]])ratio(v[k],l,h,k)
 for(const col of [b.inner,b.outer])vector(col,.001,1,'Palette')
 for(let [k,l,h] of [['size',.035,.38],['aspect',.45,5],['glow',0,3],['retention',.3,3.3],['splinters',0,9]])ratio(b[k],l,h,k)
 if(!Number.isInteger(b.splinters)||!Number.isInteger(r.samples))throw TypeError('Integer count required')
 ratio(r.samples,4,30,'Samples')
 return r
}
// Horizontal receiving discs from top to bottom. Take the earliest descending intersection.
// This contract intentionally excludes vertical scenery, the dial, and the crystal.
export const basin=[
 [0.77,1.544,'metal'],[1.16,.75,'stone'],[1.54,.73,'stone'],[1.65,.68,'metal'],
 [1.82,.61,'stone'],[2.15,.5,'stone'],[2.39,.28,'stone'],[2.66,.14,'stone'],[Infinity,0,'water']
]
export function locate(start,velocity,acceleration,seconds){
 return plus(plus(start,velocity,seconds),acceleration,.5*seconds*seconds)
}
export function collision(start,v,g,receivers=basin){
 for(const [radius,z,material] of receivers){
  const k=v[2]**2+2*g*(start[2]-z)
  if(k<0)continue
  const dt=(v[2]+Math.sqrt(k))/g
  if(dt<0)continue
  const position=locate(start,v,[0,0,-g],dt)
  if(Math.hypot(...position.slice(0,2))<=radius){
   position[2]=z
   return {dt,position,velocity:plus(v,[0,0,-g],dt),material}
  }
 }
 throw RangeError('No receiver')
}
const pivot=[0,0,2.58]
export function buildPaths(recipe){
 const r=validate(recipe),m=r.motion,stream=randomStream(r.seed)
 return r.paths.flatMap((path,lane)=>Array.from({length:r.samples},(_,j)=>{
  const u=(j+.5)/r.samples
  return {id:lane*r.samples+j,lane,u,weight:path.weight,center:curve(path.points,u),
   axis:tangent(path.points,u),phase:stream()*6.2831853,random:stream(),skew:stream()-.5,
   birth:m.rise*(.3*path.lag+.34*u),seed:Math.floor(stream()*4294967296)}
 }))
}
export function attached(r,node,t){
 const m=r.motion,local=t-node.birth
 const open=smooth(0,m.rise*.35,local),p=tween(pivot,node.center,open)
 const a=m.spin*t,turn=([x,y,z])=>[x*Math.cos(a)-y*Math.sin(a),x*Math.sin(a)+y*Math.cos(a),z]
 const drift=m.wave*Math.sin(t*3.1+node.u*4.8+node.lane*.48)*node.u*open
 return {point:turn(plus(p,[.22,.8,1],drift)),axis:turn(node.axis),open}
}
export function handoff(r,node,receivers=basin){
 const v=r.release
 const rank=.68*node.u+.32*node.random
 const birth=r.motion.rise+r.motion.hold+v.delay*(.5+v.order*(rank-.5))
 const at=attached(r,node,birth)
 const parentVelocity=times(delta(at.point,attached(r,node,birth-.0001).point),10000)
 const out=direction([at.point[0]+.15*Math.cos(node.phase),at.point[1]+.15*Math.sin(node.phase),0])
 const impulse=plus([v.gust+node.skew*.29,.54*Math.sin(node.phase),v.lift*(.65+.63*node.random)],out,v.push)
 const velocity=plus(impulse,parentVelocity,v.carry)
 const landing=collision(at.point,velocity,v.gravity,receivers)
 return {...node,start:at.point,parentVelocity,velocity,releaseAxis:at.axis,release:birth,landing,
  contact:birth+landing.dt}
}
export function compileMotion(recipe,earlier=null,receivers=basin){
 const r=structuredClone(validate(recipe))
 const sourceKey=JSON.stringify([r.paths,r.samples,r.seed,r.motion.rise])
 const launchKey=JSON.stringify([sourceKey,r.motion,r.release,receivers])
 const reuseSource=earlier?.sourceKey===sourceKey
 const reuseFlight=reuseSource&&earlier.launchKey===launchKey
 const sources=reuseSource?earlier.sources:buildPaths(r)
 const nodes=reuseFlight?earlier.nodes:sources.map(n=>handoff(r,n,receivers))
 const impact=r.motion.rise+r.motion.hold
 const first=Math.min(...nodes.map(x=>x.contact)),last=Math.max(...nodes.map(x=>x.contact))
 const total=last+r.material.retention+.05
 return {r,nodes,sources,sourceKey,launchKey,reuseSource,reuseFlight,impact,first,last,total,
  hero:impact-Math.min(.16,r.motion.hold*.45)}
}
export function atTime(plan,node,t){
 const r=plan.r
 if(t<node.birth)return {stage:'waiting'}
 if(t<node.release)return {stage:'forming',...attached(r,node,t)}
 if(t<node.contact){
  const age=t-node.release
  const a=[0,0,-r.release.gravity]
  return {stage:'flight',age,point:locate(node.start,node.velocity,a,age),
   axis:direction(plus(node.velocity,a,age)),open:1}
 }
 const age=t-node.contact
 if(age>=r.material.retention)return {stage:'spent'}
 return {stage:'response',age,point:node.landing.position,axis:direction(node.landing.velocity),
  open:1-smooth(0,r.material.retention,age)}
}
