// Use the actual saved scene but never decode meshes, issue draw commands or initialize WebGPU.
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import assert from 'node:assert/strict';
import {runWorld,worldDefinition} from '../lib/graph/scene/world-clock.js';
import {bindPose} from '../lib/graph/scene/participant-world.js';
import {observeWorld} from '../lib/graph/scene/world-attachment.js';

const [values,keys]=JSON.parse(readFileSync(process.argv[2],'utf8').split(')(...')[1].split(');')[0]);
const scene=JSON.parse(Buffer.from(values[new Map(keys).get('packs/World/scene.json')],'base64'));
const source=worldDefinition(scene);
const digest=o=>createHash('sha256').update(JSON.stringify(o)).digest('hex');
const input=i=>({y:i>=150?1:0});
const hashes=[],legacy=[];
const baseline=runWorld(source,r=>{
  hashes.push(digest(r));
  legacy.push(digest([r.field,r.report,r.gate,r.people.map(p=>p.transform),r.marks]));
});
baseline.restart({sea:true});
baseline.advance(360,input);
const expected=baseline.read();
assert.equal(expected.report.plants,7);
assert.equal(expected.marks.length,7);
// Archived 02E seawater walk at 234db1c, projected onto the same observables.
assert.equal(digest(legacy),'cd8ec2f4ebe98ebccd8e82307a75841626c79b9df17ed768c2325a221e999226');
const trials=[];
for(const hz of [24,30,60,90,120,144]){
  let checks=0;
  const clock=runWorld(source,r=>assert.equal(digest(r),hashes[checks++]));
  clock.restart({sea:true});
  let observer;
  for(let frame=0;frame<hz*6;frame++){
    if(frame%17===0)observer=observeWorld(clock);
    if(frame%17===9)observer=null;
    if(observer){
      observer.swap();
      observer.revision.depth.fill(-1);
      observer.revision.people[0].transform.pos.fill(-100);
    }
    clock.elapsed(1/hz,input);
  }
  assert.equal(checks,360);
  assert.deepEqual(clock.read(),expected);
  trials.push({hz,checks});
}
// Attach a fresh pose projection at every tick, including both endpoints.
const clock=runWorld(source);
clock.restart({sea:true});
for(let i=0;i<=360;i++){
  const before=digest(clock.read(true));
  const view=observeWorld(clock);
  // Fresh render storage, no graphics device. The fixture's divider rest heights are positive.
  const rows=new Float32Array(scene.instances*12);
  for(const p of scene.participantWorld.apron.panels)for(const r of p.rows)rows[r*12+2]=.11;
  const draw=bindPose(scene,rows);
  draw(view.revision);
  const firstPanel=scene.participantWorld.apron.panels[0].rows[0];
  assert.equal(rows[firstPanel*12+2]<0,i>0);
  for(const body of view.people){
    const rig=scene.participants.find(p=>p.id===body.id);
    for(const row of [...rig.rows,...rig.proxyRows]){
      assert.deepEqual([...rows.slice(row*12,row*12+3)],body.transform.pos.map(Math.fround));
    }
  }
  assert.equal(view.revision.tick,i);
  assert.deepEqual(view.revision,clock.read());
  assert.equal(digest(clock.read(true)),before);
  if(i<360)clock.advance(1,input);
}
assert.deepEqual(clock.read(),expected);
console.log(JSON.stringify({hashes,legacyTrace:digest(legacy),trials,attachments:361,final:expected.report},null,2));
