// All modes reference the same sample array. A coarse four-metre fan keeps every
// edge vertex where it meets another tile. Its centre and rim lie on the fine mesh.
function coarseIndex(rows) {
 const output=[],step=4
 for(let j=0;j<rows;j+=step)for(let i=0;i<64;i+=step){
   const a=j*65+i,center=a+132,rim=[]
   const side=(first,delta,edge)=>{
     rim.push(first)
     if(edge)for(let k=1;k<step;k++)rim.push(first+delta*k)
   }
   side(a,65,i===0)
   side(a+260,1,j+4===rows)
   side(a+264,-65,i===60)
   side(a+4,-1,j===0)
   for(let k=0;k<rim.length;k++)output.push(center,rim[k],rim[(k+1)%rim.length])
 }
 return output
}
const terrainPatches=[]
for(let z=0;z<544;z+=64)for(let x=0;x<256;x+=64){
 const pos=[],idx=[],rows=min(64,544-z)
 for(let j=z;j<=z+rows;j++)for(let i=x;i<=x+64;i++){
   const k=pos.length/3;pos.push(i-128,relief[i+j*257]/256,j-224)
   if(i>x&&j>z)idx.push(k-66,k-1,k-65,k-65,k-1,k)
 }
 const fine=buf(pos,idx),coarse=new T.BufferGeometry()
 coarse.setAttribute('position',fine.getAttribute('position'))
 coarse.setIndex(coarseIndex(rows))
 fine.computeBoundingBox()
 // Probe the error of the coarse x edges between the shared grid corners.
 let variance=0
 const y=(i,j)=>pos[(j*65+i)*3+1]
 for(let j=0;j<rows;j+=4)for(let i=0;i<64;i+=4)
   variance+=(y(i+2,j)-(y(i,j)+y(i+4,j))*.5)**2
 terrainPatches.push({fine,coarse,box:fine.boundingBox,variance:variance/(4*rows),
   object:mesh(fine,landMat,terrainGroup),last:-1})
}
const frustum=new T.Frustum(),viewMatrix=new T.Matrix4()
let lastCut=null,report=null,viewLimit=recipe.pages
function present(cut){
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
 const plan=surfaceBudget(offers,viewLimit,{previous,penalty:.04})
 candidates.forEach((patch,i)=>{
   const mode=patch.last=plan.modes[i],object=patch.object
   object.geometry=mode===2?patch.fine:patch.coarse
   object.material=mode===0?baseLand:landMat
   triangles+=object.geometry.index.count/3
 })
 lastCut=cut
 report={limit:viewLimit,spent:plan.spent,base:plan.counts[0],shaded:plan.counts[1],
   fine:plan.counts[2],hidden,fixed,triangles}
 renderer.render(world,cam)
}
