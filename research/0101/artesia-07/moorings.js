// A strand follows the visible clasp and the same plate used by gameplay.
// Animate the links and travelling glint from the same bowed centreline.
const clasp9=group(wyrm,0,.02,1.878)
mesh(clasp9,new T.TorusGeometry(.206,.053,10,32),gold,0,0,.01)
ball(clasp9,navy,0,0,-.04,.208,.207,.078)
ball(clasp9,amber,0,0,.044,.089,.09,.05)
const cords=pads.slice(3).map(([x,z])=>{
 const end=V(x,2.63,z),start=V(0,6.3,-40.7),len=start.distanceTo(end)
 const count=Math.ceil(len/.329),sag=Math.min(.61,.052*len)
 const strand=new T.InstancedMesh(geom('brass-link',()=>new T.TorusGeometry(1,.296,7,16)),new T.MeshPhongMaterial({color:0xea9e38,emissive:0x42200b,specular:0xffcb63,shininess:21}),count)
 vault.add(strand);strand.frustumCulled=false
 const part=new T.Object3D(),axis=V(1,0,0),delta=V()
 const sample=t=>{
  const p=start.clone().lerp(end,t);p.y-=4*t*(1-t)*sag
  return p
 }
 strand.userData.sample=sample
 strand.userData.hang=()=>{
  clasp9.getWorldPosition(start)
  for(let j=0;j<count;j++){
   const p=sample(j/count),q=sample((j+1)/count)
   part.position.lerpVectors(p,q,.5)
   delta.subVectors(q,p)
   part.scale.set(delta.length()*.664,.129,.129)
   part.quaternion.setFromUnitVectors(axis,delta.normalize())
   part.rotateX((j%2?1:-1)*.72)
   part.updateMatrix();strand.setMatrixAt(j,part.matrix)
  }
  strand.instanceMatrix.needsUpdate=true
 }
 return strand
})
