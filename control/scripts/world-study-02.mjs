// Read-only capability probes. Keep this separate from both contestants.
import assert from 'node:assert/strict';
import {registerMojuloLoader} from './register-loader.mjs';
process.env.SQLITE_PATH=':memory:';
process.env.MOJULO_SEMANTIC_INDEX_DISABLED='1';
await registerMojuloLoader();
const {manifest}=await import('./world-study-01.mjs');
const {webgpuPage}=await import('../lib/graph/scene/webgpu-page.js');
const {mountParticipants,fits}=await import('../lib/graph/scene/participant-world.js');
const {mountMemoryRuntime,mountStride}=await import('../lib/graph/rupa/material-memory.js');
const {sceneryActors}=await import('../lib/graph/rupa/actors.js');

async function trial(edit=()=>{}){
  const m=JSON.parse(JSON.stringify(manifest));
  edit(m,m.participantWorld);
  const {bytes}=await webgpuPage({ref:'world02',title:'Probe',manifest:m});
  const [files,index]=JSON.parse(bytes.toString().split(')(...')[1].split(');')[0]);
  const get=k=>Buffer.from(files[new Map(index).get('packs/World/'+k)],'base64');
  const s=JSON.parse(get('scene.json'));
  const rows=new Float32Array(Uint8Array.from(get('scene.bin').subarray(s.vertexBytes+s.indexBytes)).buffer);
  const w=mountParticipants(s,rows,mountMemoryRuntime,mountStride,sceneryActors,fits);
  const at=()=>w.people.find(p=>p.id===w.pilot).transform.pos.map(n=>+n.toFixed(3));
  const report={initial:at(),initialGap:w.gate.z,lamps:s.lights.length,
    floorCandidates:s.materials.filter(m=>m.surface?.version===1&&m.name?.startsWith('stage:floor:')).length,
    pool:s.participantWorld.pool};
  w.step(2,0,1);
  report.stopped=at();
  report.traces=w.marks.map(m=>m.kind);
  w.toggle();w.step(1,0,0);w.step(1,0,1);
  report.crossed=at();
  return report;
}
async function attempt(edit){
  try{return await trial(edit);}catch(e){return {error:e.message};}
}
const base=await trial();
assert.ok(base.stopped[1]<.66&&base.crossed[1]>1.5&&base.traces.includes('wet'));
const movedWater=await trial((m,p)=>{p.pool=[1,2,-2.48,-1.32];});
assert.deepEqual(movedWater.stopped,base.stopped);
assert.deepEqual(movedWater.traces,[]);
const probes={
  base,movedWater,
  fourLamps:await attempt((m,p)=>{p.lamps.push({...p.lamps[0],at:[0,5,3]},{...p.lamps[1],at:[2,1,3]});}),
  overheadDeck:await attempt(m=>{m.faces.push({group:"landing",fill:"#302f22",corners:[[-2,-1,5],[2,-1,5],[2,2,5],[-2,2,5]]});}),
  assembly:await attempt(m=>{m.kind='mesh-assembly';}),
  elevated:await attempt(m=>{m.entities[0].transform.pos[2]=5;}),
  fiveLamps:await attempt((m,p)=>{p.lamps.push(...p.lamps,{...p.lamps[0],at:[0,6,3]});}),
  startOpen:await attempt((m,p)=>{p.gate.initialGap=3;}),
  raisedWater:await attempt((m,p)=>{p.waterLevel=.535;}),
  raisedMesh:await attempt(m=>{
    for(const f of m.faces)if(f.group==='shutter')for(const v of f.corners)v[2]+=3;
  })
};
assert.equal(probes.fourLamps.lamps,4);
assert.deepEqual(probes.overheadDeck.crossed,base.crossed);
console.log(JSON.stringify(probes,null,2));
