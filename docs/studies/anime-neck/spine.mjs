import assert from 'node:assert/strict';
import {writeFileSync,readFileSync,mkdirSync} from 'node:fs';
import {gzipSync} from 'node:zlib';
import {heroRecord,expandLayeredManifest} from '@/lib/mcp/tools/layered.js';
import {validateRig,bindLayered,boneFrames} from '@/lib/graph/polygonizer/station-loft-rig.js';
import {compileLayered,auditLayered} from '@/lib/graph/polygonizer/station-loft.js';
import {poseLayered} from '@/lib/graph/polygonizer/hero-gesture.js';
import {cervicalSplit} from '@/lib/graph/polygonizer/figure-vajra.js';
import {locomotionClips,motionPlan} from '@/lib/graph/polygonizer/hero-motion.js';

const anime={cast:'male',head:'anime',animeStyle:'modern-anime',look:'lead',hair:'short',animeNeck:'segmented'};
const builds={
  Anime:anime,
  Saikyo:{...anime,muscleShirt:'saikyo'},
  Realistic:{cast:'male',form:'realistic',head:'relational',physique:{from:'athletic',laws:90}},
};
const dir=process.argv[2];
mkdirSync(dir,{recursive:true});
const encode=a=>gzipSync(Buffer.from(a.buffer),{level:3}).toString('base64');
const distance=(a,b)=>Math.hypot(...a.map((x,j)=>x-b[j]));
function aim(pitch,turn=0) {
  const [neck,head]=cervicalSplit({head:{pitch}});
  return {neck:{...neck,turn:turn*.34},head:{...head,turn:turn*.66}};
}
// Isolate the chain on the same geometry, including the law 90 head fit.
function single({segmentedNeck,joints,bones,...rig}) {
  const old={...joints};
  for(const key of ['cervicalLow','cervicalHigh','neckForward','lowForward','highForward']) delete old[key];
  return {...rig,joints:old,bones:bones.filter(b=>!['neckMiddle','neckUpper'].includes(b.id))
    .map(b=>b.id==='neck'?{id:'neck',head:'neckHub',tail:'headBase'}:b)};
}

function compare(name,spec) {
  const {recipe}=expandLayeredManifest({kind:'layered',hero:heroRecord(spec)});
  const mesh=compileLayered(recipe);
  assert(Object.values(auditLayered(mesh)).every(a=>a.pass));
  const rigs=[single(recipe.rig),recipe.rig].map(rig=>{
    const R=validateRig(rig);
    return {R,skin:bindLayered(mesh,{...recipe,rig},R)};
  });
  const R=rigs[1].R;
  assert(R.segmentedNeck);
  const run=locomotionClips(motionPlan({sprint:true}),R).clips.sprint;
  const poses=[{},aim(40),aim(-30),{...aim(15,52),shoulders:-9},
    {hinge:18,spine:{curl:.4},...aim(16)},
    {crouch:.32,spine:{curl:.5,twist:['left',.45]},...aim(10,26)},
    run(.13),run(.63)];
  const keep=new Map(),triangles=[];
  for(const tri of mesh.faces) {
    const part=mesh.provenance[tri[0]].part;
    if(/^(hair|brow|lid|lash|catch|iris|pupil|beard|scalp)/i.test(part)) continue;
    for(const i of tri) {
      if(!keep.has(i)) keep.set(i,keep.size);
      triangles.push(keep.get(i));
    }
  }
  const ids=[...keep.keys()];
  const frames=poses.map((pose,k)=>{
    const pair=rigs.map(opts=>poseLayered(mesh,recipe,pose,opts));
    const [a,b]=pair.map(x=>x.nodes);
    for(const key of ['pelvisHub','navel','neckHub','shoulderR','shoulderL','hipL','hipR','ankleR','ankleL'])
      assert(distance(a[key],b[key])<1e-7,key);
    const f=pair.map((x,i)=>boneFrames(rigs[i].R,rigs[i].R.joints,x.nodes));
    const q=f.map((v,i)=>v[rigs[i].R.boneIndex.head].q);
    assert(Math.abs(1-Math.abs(q[0].reduce((s,x,i)=>s+x*q[1][i],0)))<1e-7,'gaze');
    for(const id of ['neck','neckMiddle','neckUpper','head'])
      assert(Math.abs(f[1][R.boneIndex[id]].lengthError)<1e-7,id);
    const v=new Int16Array(ids.length*6);
    ids.forEach((id,i)=>{
      for(let j=0;j<3;j++){
        const x=pair[0].mesh.vertices[id][j],y=pair[1].mesh.vertices[id][j];
        assert(Number.isFinite(x+y)&&Math.max(Math.abs(x),Math.abs(y))<3.27);
        v[i*3+j]=Math.round(x*10000);
        v[(ids.length+i)*3+j]=Math.round(y*10000)-v[i*3+j];
      }
    });
    console.log(name,k,'skull displacement mm',(distance(a.headBase,b.headBase)*1000).toFixed(2));
    return {points:encode(v),neck:b.neckHub,hip:b.pelvisHub};
  });
  return {faces:encode(new Uint32Array(triangles)),frames};
}
for(const [name,spec] of Object.entries(builds)) {
  if(process.argv[3]&&process.argv[3]!==name) continue;
  writeFileSync(dir+'/'+name+'.json',JSON.stringify(compare(name,spec)));
}
if(!process.argv[3]||process.argv[3]==='viewer') {
  const data=Object.keys(builds).map(name=>JSON.parse(readFileSync(dir+'/'+name+'.json')));
  writeFileSync('Shared-Spine.html',readFileSync(new URL('./spine.html',import.meta.url),'utf8').replace('__DATA__',JSON.stringify(data)));
}
