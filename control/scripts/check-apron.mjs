// Run on the standard HTML output. Report measured responses and matched controls.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {mountParticipants,fits} from '../lib/graph/scene/participant-world.js';
import {mountMemoryRuntime,mountStride} from '../lib/graph/rupa/material-memory.js';
import {sceneryActors} from '../lib/graph/rupa/actors.js';
import {apronRuntime} from '../lib/graph/rupa/apron.js';

const [values,keys]=JSON.parse(readFileSync(process.argv[2],'utf8').split(')(...')[1].split(');')[0]);
const read=file=>Buffer.from(values[new Map(keys).get('packs/World/'+file)],'base64');
const pack=JSON.parse(read('scene.json'));
const plan=pack.participantWorld.apron;
const mm=[120,125,126,126.1,126.5,127,127.1,128,129,130,140,160];
const states={
  fresh:{},sea:{sea:true},bonded:{sea:true,bonded:true},reinforced:{sea:true,reinforced:true},
  viscosityOnly:{viscosity:plan.liquids[1].viscosity},
  densityOnly:{sea:true,viscosity:plan.liquids[0].viscosity},
  extraHead:{depth:.1465},thinSea:{sea:true,depth:.12},
};
const sweep=mm.map(head=>{
  const row={mm:head};
  for(const [key,params] of Object.entries(states)){
    if(params.depth)continue;
    const tray=apronRuntime(plan);
    tray.reset({...params,depth:head/1000});
    tray.step(.1);row[key]=tray.report().failed;
  }
  return row;
});
function experiment(params,walk=true,deck=false){
  const s=structuredClone(pack);
  if(deck)s.participants[1].at=[0,-1.05,5];
  const rows=new Float32Array(Uint8Array.from(read('scene.bin').subarray(s.vertexBytes+s.indexBytes)).buffer);
  const w=mountParticipants(s,rows,mountMemoryRuntime,mountStride,sceneryActors,fits,apronRuntime);
  assert(w.resetTray(params));
  const samples=[];
  let arrived=null,maxError=0;
  for(let i=1;i<=360;i++){
    w.step(1/60,0,walk&&i>150?1:0);
    const r=w.water.report(),p=w.water.at(0,-2);
    maxError=Math.max(maxError,Math.abs(r.input-r.volume));
    if(arrived===null&&p.depth>=w.water.limit)arrived=i/60;
    if(i%60===0)samples.push({t:i/60,acrossL:r.downstream*1000,laneMm:p.depth*1000});
  }
  const r=w.water.report();
  assert(maxError<1e-9);
  const marks=w.marks.map(({kind,x,y,z})=>({kind,x,y,z}));
  assert(marks.every(m=>m.z<1));
  const row=s.participantWorld.apron.panels[0].rows[0];
  assert.equal(rows[12*row+2]<0,r.failed>0);
  return {arrived,maxError,samples,marks,at:w.people.map(p=>p.transform.pos),...r};
}
const runs=Object.fromEntries(Object.entries(states).map(([k,opts])=>[k,experiment(opts)]));
runs.unoccupied=experiment(states.sea,false);
runs.deck=experiment(states.sea,true,true);
for(const k of ['fresh','bonded','reinforced','thinSea','viscosityOnly']){
  assert.equal(runs[k].failed,0);
  assert.equal(runs[k].plants,0);
}
for(const k of ['sea','densityOnly','extraHead']){
  assert.equal(runs[k].failed,plan.ny);
  assert.ok(runs[k].marks.some(m=>m.kind==='wet'));
  assert.ok(runs[k].displaced>0);
}
assert.deepEqual(runs.fresh.at,runs.sea.at);
assert.equal(runs.unoccupied.displaced,0);
assert.deepEqual(runs.deck.marks,runs.sea.marks);
console.log(JSON.stringify({sweep,runs},null,2));
