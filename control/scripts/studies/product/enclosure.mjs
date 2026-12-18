import {mkdirSync,writeFileSync} from 'node:fs';
import {join} from 'node:path';
import {loadManifold} from '../../../lib/graph/scene/manifold-union.js';
import {solveEnclosure,toolStudy} from '../../../lib/graph/product/enclosure.js';
import {integrationStudy} from '../../../lib/graph/product/integration.js';
import {DRONE_ODM} from '../../../lib/graph/craft-shelf/drone-odm.js';
import {readMaster,toolingStl,solidFaces} from '../../../lib/graph/tooling/mould-io.js';
import {packBed} from '../../../lib/graph/tooling/print-bed.js';
import {facesTo3mf} from '../../../lib/graph/scene/scene-3mf.js';

const dir=process.argv[2];
if(!dir) throw Error('Supply a new output directory');
const w=await loadManifold();
if(!w)throw Error('Requires optional manifold-3d');
const study=integrationStudy(),boxes=study.layouts[2].boxes;
const frame=DRONE_ODM['frame-shell-camera'];
const {solids,outer,toolVoid,report}=solveEnclosure(w,{frame,boxes});
if(report.collisions.length||report.service.afterCarrierRemoval.length)throw Error('Blocked assembly');
mkdirSync(dir);
const save=(name,bytes)=>writeFileSync(join(dir,name),bytes);
const bodies=new Map(),parts=[],meshes={};
report.notice='Fit study only. Millimetres. Check supports, slicing, retention, clearances and material independently. No flight or manufacturing approval.';
report.volumeMm3={};
report.tools={};
for(const [id,b] of Object.entries(solids)){
  const bytes=toolingStl(b),decoded=readMaster(w,bytes);
  report.volumeMm3[id]=decoded.volume();
  save(id+'.stl',bytes);
  const {vertProperties,triVerts}=decoded.getMesh();
  meshes[id]={v:Array.from(vertProperties,x=>+x.toFixed(5)),t:Array.from(triVerts)};
  const flip=id==='lower';
  bodies.set(id,flip?decoded.rotate([180,0,0]):decoded);
  parts.push({id,source:id+'.stl',printRotationX:flip?180:0});
  if(id==='bridge')continue;
  const tool=toolStudy(w.Manifold,outer,toolVoid,b,flip);
  report.tools[id]=tool.report;
  for(const k of ['core','cavity']) {
    const data=toolingStl(tool[k]);
    if(tool.report.sampledClear)readMaster(w,data).delete();
    save('study-'+id+'-'+k+'.stl',data);
  }
}
const design={version:1,units:'mm',parts,instances:parts.map(({id})=>({id,part:id}))};
report.print=packBed(design,bodies,{bed:[220,220,250],margin:5,gap:4});
for(let plate=1;plate<=report.print.plateCount;plate++){
  const repeats=report.print.placements.filter(r=>r.plate===plate).map(({id,at,yaw})=>
    ({group:id,template:solidFaces(bodies.get(id)),transforms:[{pos:at,rotZ:yaw*Math.PI/180,scale:1}]}));
  const result=facesTo3mf({repeats},{title:'D4 enclosure fit study'});
  if(result.itemCount!==repeats.length)throw Error('Missing parts');
  save('plate-'+plate+'.3mf',result.bytes);
}
const power=[study,integrationStudy({resistance:.04})].map(s=>s.dynamic.results.map(({name,peakA,minV,flags,tempC})=>({name,peakA,minV,flags,tempC})));
save('assembly.json',JSON.stringify({design,boxes,report,meshes,power}));
save('report.json',JSON.stringify({design,boxes,report},null,2));
console.log(JSON.stringify(report));
