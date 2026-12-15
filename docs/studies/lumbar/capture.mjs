import {fitLumbarLayers} from '@/lib/graph/polygonizer/garment-transitions.js';
import {serialize} from 'node:v8';
import assert from 'node:assert/strict';
import {writeFileSync,mkdirSync} from 'node:fs';
import {heroRecord,heroPlanOf,expandLayeredManifest} from '@/lib/mcp/tools/layered.js';
import {validateRig,bindLayered} from '@/lib/graph/polygonizer/station-loft-rig.js';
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
const dressed=process.argv.includes('--clothes');
const dress=name==='Anime';
const top={family:'woven',fit:'fitted',cloth:'cotton',sleeve:'short',hem:'waist'};
const outfit={type:'outfit',style:dress?'sundress':'casual',language:{
  head:false,top,tuck:true,...(dress?{dress:true,bottom:{kind:'skirt',leg:'midi',cut:'aline'}}:
    {bottom:{family:'woven',fit:'fitted',leg:'long',cloth:'twill'}})
}};
const spec=dressed?{...builds[name],outfit,...(dress?{cast:'female',look:'heroine'}:{})}:builds[name];
const hero=heroRecord(spec),plan=dressed&&dress?heroPlanOf(hero):null;
if(dressed&&dress)plan.tailoring={...plan.tailoring,transitions:{waist:true,bodice:true}};
const {recipe}=!plan?expandLayeredManifest({kind:'layered',hero}):expandLayeredManifest({kind:'layered',hero,plan},{from:'plan'});
if(dressed)fitLumbarLayers(recipe.parts);
const mesh=compileLayered(recipe);
const failures=Object.entries(auditLayered(mesh)).filter(([,a])=>!a.pass);
// Law 90's crew trim can contain zero-area faces before posing. Report
// that known exception separately and reject any other audit failure.
for(const [part,issue] of failures){
  assert(dressed && name==='Realistic' && part==='topRib_neck' &&
    issue.boundaryValid && !issue.nonManifold && !issue.windingErrors && issue.degenerate===32, JSON.stringify({part,issue}));
  console.warn('Existing collar issue',part,issue);
}
const R=validateRig(recipe.rig),skin=bindLayered(mesh,recipe,R);
if(process.argv.includes('--motion-cache')){
  const {faces,pointIds,groups,vertices}=mesh;
  writeFileSync(dir+'/'+name,serialize({mesh:{faces,pointIds,groups,vertices},recipe:{rig:recipe.rig,correctives:recipe.correctives},skin}));
  process.exit(0);
}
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
  const {mesh:bent,nodes:afterNodes}=poseLayered(mesh,recipe,pose,{R,skin,lumbar:true});
  assert.deepEqual(nodes,afterNodes);
  return {after:bent.vertices,normals:bent.lumbarNormals,label,nodes,vertices:posed.vertices};
});
console.log(name,mesh.vertices.length,'vertices',frames.length,'poses');
const {faces,pointIds,groups}=mesh;
writeFileSync(dir+'/'+name,serialize({faces,pointIds,frames,groups,dressed}));
