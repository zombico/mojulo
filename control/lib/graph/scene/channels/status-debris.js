import { MATTER } from '../../rupa/matter.js';
import { solveLooseDebris,sampleLooseDebris } from '../../rupa/loose-debris.js';

export const chipMatter=Object.fromEntries(['stone','glass','steel','timber','ice','brick','concrete'].map(id=>{
  const {density,bounce}=MATTER[id];return [id,{density,bounce}];
}));

export function mountChips(T,scene,tracks,sample,kind,rgb){
  if(!tracks.length)return null;
  const metal=kind==='steel',glass=kind==='glass'||kind==='ice';
  const geometry=new T.IcosahedronGeometry(1,0);
  const mat=new T.MeshStandardMaterial({flatShading:true,roughness:metal?.34:.74,metalness:metal?.54:.09,
    emissive:new T.Color(...rgb),emissiveIntensity:0});
  const mesh=new T.InstancedMesh(geometry,mat,tracks.length);
  mesh.visible=false;mesh.frustumCulled=false;mesh.raycast=()=>{};
  const temp=new T.Object3D(),color=new T.Color();
  const tint=glass?0x9dd9ef:kind==='timber'?0x9e653e:kind==='brick'?0xa45442:metal?0x8096ae:0x756c60;
  scene.add(mesh);
  function draw(time,fade,show){
    mesh.count=0;
    if(show&&fade>0)tracks.forEach((track,i)=>{
      const q=sample(track,time);if(!q)return;
      temp.position.set(q.x,q.y,q.z);
      temp.rotation.set(q.angle,q.angle*.78,i*.83+q.angle*.41);
      temp.scale.set(1,glass?.37:.58+.29*(i%3)/2,metal?.34:.61).multiplyScalar(q.size*fade);
      temp.updateMatrix();
      mesh.setMatrixAt(mesh.count,temp.matrix);
      mesh.setColorAt(mesh.count++,color.setHex(tint).multiplyScalar(.52+(i%7)*.17));
    });
    mesh.visible=mesh.count>0;
    if(mesh.visible){
      mat.emissiveIntensity=.18*Math.exp(-time*1.45);
      mesh.instanceMatrix.needsUpdate=true;mesh.instanceColor.needsUpdate=true;
    }
  }
  function dispose(){scene.remove(mesh);mesh.dispose();geometry.dispose();mat.dispose()}
  return {draw,dispose};
}

export const debrisSrc=`
const __elChips=${mountChips.toString()};
const __elSolve=${solveLooseDebris.toString()};
const __elSample=${sampleLooseDebris.toString()};
const __elMatter=${JSON.stringify(chipMatter)};
`;
