// The same fine field serves physical contact, terrain detail and sun occlusion.
const terrainPatches=[]
const {detail:field}=mission
for(let z=0;z<field.depth-1;z+=64)for(let x=0;x<field.width-1;x+=64){
 const tile=field.tile(x,z,64,min(64,field.depth-1-z))
 const fine=buf(tile.positions,tile.fine),coarse=new T.BufferGeometry()
 coarse.setAttribute('position',fine.getAttribute('position'))
 coarse.setIndex(tile.coarse)
 fine.computeBoundingBox()
 terrainPatches.push({fine,coarse,box:fine.boundingBox,variance:tile.variance,
   object:mesh(fine,landMat,terrainGroup),last:-1})
}
const frustum=new T.Frustum(),viewMatrix=new T.Matrix4()
let lastCut=null,report=null,viewLimit=recipe.pages
function present(cut,seat=false){
 frustum.setFromProjectionMatrix(viewMatrix.multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse))
 const offers=[],candidates=[],previous=[]
 const actors=[hero,cole,rhino].filter(a=>a.parent.visible)
 let fixed=0,hidden=0,triangles=0
 for(const patch of terrainPatches){
   const {box,object,fine}=patch
   object.visible=frustum.intersectsBox(box)
   if(!object.visible){hidden++;patch.last=-1;continue}
   // The viewer and every occupied foot patch get their exact contact geometry.
   // These are mandatory and reported separately from optional surface work.
   const range=box.distanceToPoint(cam.position)
   if(range<16||actors.some(a=>box.distanceToPoint(a.base)<9)){
     fixed++;object.geometry=fine;object.material=landMat;patch.last=-1
     triangles+=fine.index.count/3;continue
   }
   const scale=shared.px.value/(range+24)
   const shapeError=patch.variance*scale*scale
   const colorError=4*ease(scale,1.35,5.2)
   offers.push([colorError+shapeError,shapeError,0])
   candidates.push(patch);previous.push(lastCut===cut?patch.last:-1)
 }
 // The same observer compares terrain tiles and complete articulated machines.
 // Spend a first page on local wear, a second on silhouette fittings.
 const groundCount=offers.length,seen=[]
 const scouts=drones.filter(d=>d.visible).map(d=>d.hull)
 for(const m of [...actors,...scouts]){
   const aim=m.aerial?m.base:m.base.clone().add(V(0,m.span*.5,0))
   const dist=max(1,cam.position.distanceTo(aim))
   const size=frustum.intersectsSphere(new T.Sphere(aim,m.span*.88))?m.span*shared.px.value/dist:0
   const metal=14*ease(size,31,173),parts=11*ease(size,81,249)
   offers.push([metal+parts,parts,0])
   previous.push(lastCut===cut&&size>0?m.last??-1:-1)
   seen.push({m,size})
 }
 const plan=surfaceBudget(offers,viewLimit,{previous,penalty:.04})
 candidates.forEach((patch,i)=>{
   const mode=patch.last=plan.modes[i],object=patch.object
   object.geometry=mode===2?patch.fine:patch.coarse
   object.material=mode===0?baseLand:landMat
   triangles+=object.geometry.index.count/3
 })
 const frames=[],counts=[0,0,0]
 let hardware=0
 for(let i=0;i<seen.length;i++){
  const {m,size}=seen[i],mode=m.last=plan.modes[groundCount+i]
  counts[mode]++;hardware+=mode
  const finish=mode?m.style.detail:m.style.base
  for(const e of m.bones)e.material=finish
  for(const {e} of m.fittings)e.material=finish
  for(const {g,low,full} of m.extra)g.setDrawRange(0,mode===2?full:low)
  frames.push({id:m.designation??m.id,pixels:Math.round(size),mode})
 }
 nearSoil()
 const prints=footfalls(shared.clock.value,cut,actors)
 daylight.update()
 sun.draw(actors)
 lastCut=cut
 report={limit:viewLimit,spent:plan.spent,base:plan.counts[0]-counts[0],shaded:plan.counts[1]-counts[1],
   fine:plan.counts[2]-counts[2],frames,hardware,prints,hidden,fixed,triangles}
 if(seat)renderFromSeat()
 else renderer.render(world,cam)
 native?.resolve()
}
