// Measure visible meshes in world space so a scaled or posed rig carries its
// own dome. The top of an affine box only needs the Z row of each matrix.
export function wardHeight(body,entity,footZ,radius){
  let top=-Infinity;
  if(body){
    body.updateWorldMatrix(true,true);
    body.traverseVisible(o=>{
      if(!o.isMesh||o.userData.coat||o.userData.ink||o.material?.visible===false)return;
      const source=o.isSkinnedMesh||o.isInstancedMesh?o:o.geometry;
      if(!source.boundingBox||o.isSkinnedMesh)source.computeBoundingBox();
      const b=source.boundingBox;
      if(!b||b.isEmpty())return;
      const m=o.matrixWorld.elements;
      const z=m[14]+m[2]*(m[2]>0?b.max.x:b.min.x)
        +m[6]*(m[6]>0?b.max.y:b.min.y)+m[10]*(m[10]>0?b.max.z:b.min.z);
      if(Number.isFinite(z))top=Math.max(top,z);
    });
  }
  const height=top-footZ;
  if(height>.01)return height*1.13;
  const fallback=entity.body?.size?.[2]??(entity.body?.radius!=null?2*entity.body.radius:entity.rule?.eye*1.1);
  return Number.isFinite(fallback)&&fallback>0?fallback*1.13:radius;
}
