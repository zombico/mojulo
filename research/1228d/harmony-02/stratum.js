// Stable world placements. Record the arguments of the existing random stream
// without drawing from it. The high geometry also supplies the static sun pass.
const deposits=[],rubble=[]
let highRung=opt.get('rock')!=='old'
function deposit(a,geo,p,scale,colour,angles){
 a.add(geo,p,scale,colour,angles)
 const [x,,z]=p,r=scale[0],id=deposits.length
 const seed=Math.sin(id*137.62+44)*4513.378
 const weight=r/(1+Math.abs(x)*.008+Math.max(0,Math.abs(z+10)-180)*.012)
 deposits.push({x,z,r,scale,colour,angles,id,k:seed-Math.floor(seed),weight})
}
function geology(){
 const chosen=new Set(deposits.filter(a=>Math.abs(a.x)<126 && a.z>=-220 && a.z<311)
   .sort((a,b)=>b.weight-a.weight||a.id-b.id).slice(0,96).map(a=>a.id))
 const unit=[peb,new T.IcosahedronGeometry(1,1)]
 let inverted=0,added=0
 for(const [i,m] of debris.children.entries()){
  const p=[],n=[],colour=[],type=[],meta=[],smooth=[]
  const prev=m.geometry
  for(const e of deposits.slice(i*350,i*350+350)){
   const {x,z,r,k,scale,angles}=e,y=ground(x,z)
   const high=chosen.has(e.id)
   const vertices=unit[+high].attributes.position
   const spin=Q().setFromEuler(new T.Euler(...angles)),tint=col(e.colour)
   const center=V(x,y-.27*r,z)
   const point=idx=>{
    const d=V().fromBufferAttribute(vertices,idx).applyQuaternion(spin)
    const a=carve(d.x,d.y,d.z,k)
    if(!(Math.hypot(...a)<=1.45001))throw Error('Invalid carve at '+e.id)
    return V(...a).multiply(V(...scale)).add(center)
   }
   for(let j=0;j<vertices.count;j+=3){
    const a=point(j),b=point(j+1),c=point(j+2)
    const normal=V().subVectors(b,a).cross(V().subVectors(c,a)).normalize()
    if(normal.dot(V().subVectors(a,center))<=0)inverted++
    for(const v of [a,b,c]){
     const radial=V().subVectors(v,center).divide(V(...scale).multiply(V(...scale))).normalize()
     p.push(...v.toArray());n.push(...normal.toArray())
     smooth.push(...radial.toArray());type.push(0)
     meta.push(r,(v.y-ground(v.x,v.z))/r)
     colour.push(tint.r,tint.g,tint.b)
    }
   }
  }
  const g=geometry(p,n,colour,type,type.map((_,j)=>j))
  attr(g,'stamp',smooth);attr(g,'shelter',meta,2)
  g.userData.craft=-1
  added+=p.length/9-prev.index.count/3
  rubble.push({m,prev,g})
 }
 if(added!==5760||deposits.length!==4900)throw Error('Geology limit')
 if(capture||opt.has('verify'))window.rockStats={added,inverted,count:deposits.length}
 selectRock(highRung)
}
function selectRock(on){
 highRung=on
 for(const {m,prev,g} of rubble)m.geometry=on?g:prev
 daylight.invalidate()
}
