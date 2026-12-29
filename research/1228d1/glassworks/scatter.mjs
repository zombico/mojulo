// Scatter works on world-space fragments. Time is relative to the release cue.
import {contactMatter,contactResponse} from '../../../control/lib/graph/rupa/contact.js'
export const basinZ=.045
export const atZ=(p,v,g,t)=>[p[0]+v[0]*t,p[1]+v[1]*t,p[2]+v[2]*t-.5*g*t*t]
export function rng(s){
 return ()=>((s=Math.imul(s,1664525)+1013904223>>>0)/4294967296)
}
export function contact(p,v,g=9.81){
 // Horizontal decks, then check the containment screens in front of the columns.
 let best
 for(const [z,kind,within] of [
   [1.09,'brass',q=>Math.hypot(q[0],q[1])<=1.34],
   [.56,'stone',q=>Math.hypot(q[0],q[1])<=1.99],
   [.24,'stone',q=>Math.abs(q[0])>=3.46||Math.abs(q[1])>=6.3],
   [basinZ,'water',()=>true]]){
  if(p[2]<z-1e-6)continue
  const dt=(v[2]+Math.sqrt(Math.max(0,v[2]**2+2*g*(p[2]-z))))/g
  const q=atZ(p,v,g,dt)
  if(dt>.00001&&within(q)){best={dt,q,kind,n:[0,0,1]};break}
 }
 for(const [i,a,kind] of [[0,5.16,'brass'],[1,8.85,'stone']]){
  if(Math.abs(v[i])<1e-8)continue
  const sign=Math.sign(v[i]),dt=(sign*a-p[i])/v[i]
  if(dt<=.00001||dt>=(best?.dt??Infinity))continue
  const q=atZ(p,v,g,dt)
  if(q[2]<.23)continue
  const n=[0,0,0];n[i]=-sign
  best={dt,q,kind,n}
 }
 return best
}
export function traceFlight(fragment){
 const m=contactMatter[fragment.matter],g=9.81
 let {start:p,v,born:t}=fragment
 const legs=[]
 for(let k=0;k<6;k++){
  const hit=contact(p,v,g)
  if(!hit)break
  const {dt,q,kind,n}=hit
  const u=[v[0],v[1],v[2]-g*dt],closing=-u.reduce((s,x,i)=>s+x*n[i],0)
  const response=contactResponse(contactMatter[kind],{closing,mass:fragment.mass})
  legs.push({p,v,t,end:t+dt,hit,arrival:u,response})
  const bounce=Math.sqrt(m.bounce*contactMatter[kind].bounce)
  v=u.map((x,i)=>(x+n[i]*closing)*.58+n[i]*closing*bounce)
  p=q;t+=dt
  if(kind==='water'||(n[2]&&v[2]<.68))break
 }
 return {...fragment,legs,settled:t,finish:p}
}
export function sample(f,t){
 if(t<f.born)return {p:f.start,age:0,state:'attached'}
 const leg=f.legs.find(q=>t<q.end)
 return leg?{p:atZ(leg.p,leg.v,9.81,t-leg.t),age:t-f.born,state:'moving'}:
  {p:f.finish,age:f.settled-f.born,state:'settled'}
}
export function compileEvent(material='glass',seed=1228){
 const stream=rng(seed),pieces=[],pi2=Math.PI*2
 const materialSet={glass:[.023,1],timber:[.076,.73],brass:[.047,.61],stone:[.127,.54]}
 if(!Object.hasOwn(materialSet,material))throw Error('Unknown vessel')
 function addPiece(points,kind,group,delay=0){
  const start=[0,1,2].map(j=>points.reduce((s,p)=>s+p[j],0)/points.length)
  const angle=Math.atan2(start[1],start[0])
  const [thickness,pace]=materialSet[kind]
  const a=angle+(stream()-.5)*.64,rate=(4+stream()*6.6)*pace
  const z=start[2],spin=(stream()-.5)*12
  const born=delay+.014+.067*stream()+.047*Math.abs(z-2.54)
  const v=[Math.cos(a)*rate,Math.sin(a)*rate,(z-2.27)*2.09+stream()*4.3]
  const area=points.reduce((v,p,i)=>{
   const q=points[(i+1)%points.length],a=p.map((x,j)=>x-start[j]),b=q.map((x,j)=>x-start[j])
   return v+.5*Math.hypot(...a.map((_,j)=>a[(j+1)%3]*b[(j+2)%3]-a[(j+2)%3]*b[(j+1)%3]))
  },0)
  const mass=contactMatter[kind].density*area*thickness
  pieces.push(traceFlight({id:pieces.length,group,matter:kind,start,born,v,spin,angle,plane:(Math.floor(angle*16/pi2)+.5)*pi2/16,thickness,mass,points}))
 }
 const arc=(i,z,r=1.04)=>[r*Math.cos(pi2*i/16),r*Math.sin(pi2*i/16),z]
 // Eight cells cut each flat pane. A directional metric makes grain follow the timber.
 const cuts=rng(seed+47)
 for(let i=0;i<16;i++){
  const sites=Array.from({length:8},(_,j)=>[.017+.37*cuts(),(j+.18+.64*cuts())*.272])
  const skew={glass:1.31,stone:1,timber:5,brass:1.54}[material]
  const A=arc(i,0),B=arc(i+1,0)
  for(let j=0;j<8;j++){
   const [x,y]=sites[j]
   let poly=[[0,0],[.406,0],[.406,2.176],[0,2.176]]
   for(let k=0;k<8;k++)if(k!==j){
    const [a,b]=sites[k],side=([l,h])=>skew*skew*(a-x)*(l-(a+x)*.5)+(b-y)*(h-(b+y)*.5)
    const clipped=[]
    for(let h=0;h<poly.length;h++){
     const u=poly[h],v=poly[(h+1)%poly.length],d=side(u),e=side(v)
     if(d<=0)clipped.push(u)
     if((d<0&&e>0)||(e<0&&d>0))clipped.push(u.map((n,k)=>n+(v[k]-n)*d/(d-e)))
    }
    poly=clipped
   }
   addPiece(poly.map(([u,z])=>[A[0]+(B[0]-A[0])*u/.406,A[1]+(B[1]-A[1])*u/.406,1.43+z]),material,'vessel')
  }
  for(const h of [1.37,3.61])addPiece([arc(i,h,1.09),arc(i+1,h,1.09),arc(i+1,h+.103,1.09),arc(i,h+.103,1.09)],'brass','rim',.066)
 }
 const contacts=pieces.flatMap(f=>f.legs.map((leg,j)=>({id:f.id,bounce:j,...leg}))).sort((a,b)=>a.end-b.end)
 const first=kind=>contacts.find(c=>c.hit.kind===kind)
 const trigger=contacts.find(h=>h.hit.n[0]!==0&&h.hit.q[0]>0&&h.hit.q[2]>1)
 return {material,seed,pieces,contacts,firstWater:first('water')?.end,trigger,second:trigger?.end??Infinity,
  last:Math.max(...pieces.map(f=>f.settled)),duration:9}
}
