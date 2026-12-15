import {serialize} from 'node:v8';
import assert from 'node:assert/strict';
import {writeFileSync,mkdirSync} from 'node:fs';
import {heroRecord,expandLayeredManifest} from '@/lib/mcp/tools/layered.js';
import {validateRig,bindLayered,boneFrames} from '@/lib/graph/polygonizer/station-loft-rig.js';
import {compileLayered,auditLayered} from '@/lib/graph/polygonizer/station-loft.js';
import {poseLayered} from '@/lib/graph/polygonizer/hero-gesture.js';

const anime={cast:'male',head:'anime',animeStyle:'modern-anime',look:'lead',hair:'short',animeNeck:'segmented'};
const builds={
  Anime:anime,
  Saikyo:{...anime,muscleShirt:'saikyo'},
  Realistic:{cast:'male',form:'realistic',head:'relational',physique:{from:'athletic',laws:90}},
};
const dir=process.argv[2];
mkdirSync(dir,{recursive:true});
const name=process.argv[3];
const {recipe}=expandLayeredManifest({kind:'layered',hero:heroRecord(builds[name])});
const mesh=compileLayered(recipe);
assert(Object.values(auditLayered(mesh)).every(a=>a.pass));
const R=validateRig(recipe.rig),skin=bindLayered(mesh,recipe,R);
const poses={
  'Rest':{},
  'Forward curl':{spine:{curl:1},hinge:14},
  'Back arch':{spine:{arch:1}},
  'Side bend':{spine:{sideBend:['right',1]}},
  'Crouch and twist':{crouch:.34,spine:{curl:.76,twist:['left',.85]},hinge:12},
  'Hip hinge':{hinge:35}
};
const frames=Object.entries(poses).map(([label,pose])=>{
  const {nodes,mesh:posed}=poseLayered(mesh,recipe,pose,{R,skin});
  const bones=boneFrames(R,R.joints,nodes);
  return {label,nodes,vertices:posed.vertices,bones};
});
console.log(name,mesh.vertices.length,'vertices',frames.length,'poses');
const {vertices,faces,pointIds}=mesh;
writeFileSync(dir+'/'+name,serialize({vertices,faces,pointIds,frames,joints:R.joints,indices:R.boneIndex,skin}));
