if(capture){
const machine=site(16,106,.12)
const cell=name=>rhino.fittings.find(x=>x.e.name===name).e
// Frozen physical receipt. Select the outer wall with a ray through its actual triangles.
function pick(name,centre,normal,energy){
 const ray=new T.Raycaster(centre.clone().addScaledVector(normal,3),normal.clone().negate())
 const hits=ray.intersectObjects(rhino.fittings.map(f=>f.e),false)
 const hit=hits.find(h=>h.object.name===name)
 if(!hit) throw Error('no surface')
 const part=hit.object
 return {part:part.name,xyz:part.worldToLocal(hit.point.clone()).toArray(),normal:hit.face.normal.toArray(),energy}
}
function advance(energy,dt){
 // Only the authored sensor observes the load. Integrate at 120 Hz.
 let core=energy,dose=0,trip=-1,shoe=0
 for(let i=0;i<Math.round(120*dt);i++){
   dose+=(core-dose)*.0135
   if(dose>=.535&&trip<0)trip=i/120
   if(trip>=0)shoe=clamp(shoe+.011)
   core*=exp(-(.43+3.8*smooth(shoe))/120)
 }
 return {core,dose,trip,shoe:smooth(shoe)}
}
let root,seal,seat,port,slag,railA,railB,cacheKey
function parts(hit){
 const k=JSON.stringify(hit)
 if(cacheKey===k)return
 if(root)world.remove(root)
 root=group()
 cacheKey=k
 const coal=0x161820,grey=0x373c46,edge=0xaab4ba,brass=0xf58e26,ox=0x51241e
 let a=makeParts()
 function tile(x,y,z,w,d,h,c,m=1,r=0){a.box([x,y,z],[w,d,h],c,[0,0,r],m)}
 function round(x,y,z,r,h,c,m=1){a.cyl([x,y,z],[r,h,r],c,[PI/2,0,0],m)}
 function band(r,w,z,h,n,c){
  for(let i=0;i<n;i++){const t=tau*i/n;tile(r*cos(t),r*sin(t),z,w,tau*r/n*1.02,h,c,1,t)}
 }
 function bake(){
  const m=mesh(a.bake(),steel,root);m.layers.enable(4);a=makeParts();return m
 }
 round(0,0,-.13,.42,.05,0x0e0c10)
 for(let i=-2;i<3;i++)tile(0,.044*i,-.086,.21,.017,.025,i%2?brass:grey,2,.28)
 for(let i=0;i<24;i++){
  const t=tau*i/24,b=.5+.5*sin(i*41.168),z=.015+.048*b
  a.box([.179*cos(t),.179*sin(t),z],[.087+.061*b,.059,.052+.036*b],i%4?grey:ox,[.24,-.86*b,t],2)
  a.box([.213*cos(t),.213*sin(t),z+.012],[.066+.07*b,.015,.012],i%3?0x9a7253:0xead6b4,[0,-.94*b,t],2)
 }
 slag=bake()
 for(let i=0;i<14;i++){const t=tau*i/14;tile(.158*cos(t),.158*sin(t),.047,.068,.039,.021,i%2?0xff951a:0xff4e0a,3,t)}
 port=bake()
 // Bolted isolation collar and a pair of half shields on guides.
 band(.346,.124,.112,.118,16,coal);band(.389,.047,.177,.042,16,edge)
 band(.31,.047,.181,.065,16,grey);band(.345,.049,.179,.029,16,brass)
 for(const s of [-1,1]){
  for(const u of [-1,1]){
   tile(.426*s,.259*u,.094,.19,.135,.19,grey)
   tile(.421*s,.256*u,.191,.154,.113,.026,brass)
   round(.458*s,.254*u,.22,.072,.054,coal);round(.458*s,.254*u,.253,.036,.021,edge)
   tile(.313*s,.26*u,.212,.069,.042,.035,edge)
  }
  tile(.489*s,0,.106,.076,.405,.158,coal)
  for(let i=-3;i<=3;i++)tile(.491*s,i*.048,.198,.073,.022,.049,edge)
  tile(0,s*.38,.17,.236,.088,.102,grey)
  tile(0,s*.381,.224,.17,.036,.012,0x55edff,3)
 }
 for(let i=0;i<12;i++){
  const t=tau*(i+.5)/12
  round(.345*cos(t),.345*sin(t),.208,.049,.039,coal)
  round(.345*cos(t),.345*sin(t),.226,.023,.013,edge)
 }
 seal=bake()
 function slide(s){
  for(let i=-5;i<=5;i++){
   let h=.292*sqrt(1-(i/5.65)**2)
   tile(s*h*.5,i*.051,.152,h,.053,.041,grey)
   tile(s*(h*.5+.012),i*.051,.179,h-.023,.034,.026,i%3===0?0x797e7a:0x525459)
  }
  tile(.032*s,0,.207,.039,.5,.042,coal)
  tile(.079*s,0,.208,.021,.27,.012,0x65e4ff,3)
  return bake()
 }
 railA=slide(-1);railB=slide(1)
}
function carry(hit,turn,age,lock){
 const part=cell(hit.part)
 const loc=V(...hit.xyz),p=part.localToWorld(loc.clone()),n=V(...hit.normal).transformDirection(part.matrixWorld)
 const basis=new T.Matrix4(),u=V(0,0,1).transformDirection(part.matrixWorld),across=u.clone().cross(n).normalize()
 basis.makeBasis(across,n.clone().cross(across),n)
 let q=Q().setFromRotationMatrix(basis)
 const anchor=lock?V(...lock.point):p.clone()
 if(lock)q.fromArray(lock.q)
 const axis=V(0,0,1).applyQuaternion(q)
 const sim=advance(hit.energy,age)
 const temp=turn<2?0:turn<3?hit.energy*exp(-age*.43):sim.core
 window.wound=turn?part:null
 const lift=anchor.clone().addScaledVector(axis,.52)
 window.strikeFrame=[...anchor.toArray(),temp,...lift.toArray(),0]
 parts(hit);root.visible=turn>0
 root.position.copy(anchor);root.quaternion.copy(q);root.scale.setScalar(rhino.scale)
 port.visible=temp>.19
 const repair=turn>=3&&sim.trip>=0
 seal.visible=railA.visible=railB.visible=repair
 seal.position.z=railA.position.z=railB.position.z=repair?.57*(1-sim.shoe):0
 railA.position.x=-.25*(1-sim.shoe);railB.position.x=-railA.position.x
 if(repair&&sim.shoe>.7)flash(anchor.clone().addScaledVector(axis,.35),0x4ccaff,.97,.36)
 if(temp>.018){
  flash(anchor.clone().addScaledVector(axis,.23),0xff4909,2.39,temp*1.5)
  flash(anchor.clone().addScaledVector(axis,.16),0xffaf28,1.04,temp*2.25)
  if(age<.95){
   for(let i=1;i<=86;i++){
    const a=i*2.399,speed=1.45+10*(.5+.5*sin(i*491.1))**2
    const travel=age-.127*(.5+.5*sin(481*i))
    if(travel<0)continue
    const dv=V(cos(a)*speed,sin(a)*speed,.77+speed*(.53+.4*sin(i*17))).applyQuaternion(q)
    const at=anchor.clone().addScaledVector(dv,travel)
    at.y-=.47*travel*travel
    const f=temp*(1-ease(travel,.13,.35+.39*(.5+.5*sin(i*4))))
    if(f<.02)continue
    beam(at,at.clone().addScaledVector(dv,-min(travel,.016+.017*(i%4))),i%2?0xff861a:0xffdf77,(.006+.004*(i%3))*f,f)
    if(i%3===0)flash(at,0xff7120,.41,f*.7)
   }
  }
 }
 return {position:p.toArray(),anchor:anchor.toArray(),q:q.toArray(),temperature:temp,sim,repair,delta:anchor.distanceTo(p)}
}

window.shot=function({side='cellR',angle=.96,zoom=13,y=.12,t=1.3,sun=2,bias=.74,turn=0,save=null,age=0,lock=false,hitY=.88,shift=0}={}){
  daylight.select(sun)
  beginScene(t);rose.visible=false
  braceRhino(machine,PI+shift,t,2.25,4.04,5.58)
  rhino.parent.updateMatrixWorld(true)
  if(save)side=save.part;const part=cell(side),sign=side==='cellL'?-1:1
  const centre=part.localToWorld(save?V(...save.xyz):V(sign*.94,hitY,.08)),normal=V(sign,0,0).transformDirection(part.matrixWorld)
  const base=relative(machine,0,7.46,0)
  const look=base.clone().lerp(centre,bias)
  const eye=relative(look,-sign*zoom*sin(angle)*cos(y),zoom*sin(y),zoom*cos(angle)*cos(y))
  lens(eye,look,34)
  cam.updateMatrixWorld()
  const project=v=>{let a=v.clone().project(cam);return [(a.x*.5+.5)*W,(.5-a.y*.5)*H,a.z]}
  const hit=save||pick(side,centre,normal,1)
  const response=carry(hit,turn,age,lock)
  const point=V(...response.position)
  window.trial={hit,response,observed:project(V(...response.anchor)),part:part.name,point:point.toArray(),normal:normal.toArray(),screen:project(point),eye:eye.toArray(),cam:cam.matrixWorld.toArray()}
  present('reinspect')
  return canvas.toDataURL('image/jpeg',.97).split(',')[1]
}
}
