// Compare published histories with the same physical inputs used by the
// exported controller. Never read a render buffer or invoke a GPU.
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import assert from 'node:assert/strict';
import {runWorld} from '../lib/graph/scene/world-clock.js';
import {earthInput,trials} from '../lib/graph/scene/earth-study.js';

const html=readFileSync(process.argv[2],'utf8');
const [values,keys]=JSON.parse(html.split(')(...')[1].split(');')[0]);
const scene=JSON.parse(Buffer.from(values[new Map(keys).get('packs/World/scene.json')],'base64'));
const digest=o=>createHash('sha256').update(JSON.stringify(o)).digest('hex');
const results={};
for(const trial of trials){
  const hashes=[],samples=[];
  let arrival=null,error=0;
  const clock=runWorld(scene,r=>{
    hashes.push(digest(r));
    const w=r.report;
    const p=scene.participantWorld.apron;
    const lane=r.depth[Math.round((p.north+2)/p.cell)*p.nx+Math.round(-p.west/p.cell)];
    if(arrival===null&&lane>=.001)arrival=r.tick;
    error=Math.max(error,Math.abs(w.volume-w.input));
    if(r.tick%6===0||r.tick===1||r.tick===241)samples.push({tick:r.tick,across:w.downstream*1000,
      head:w.head*1000,lane:lane*1000,failed:w.failed,contacts:w.plants,prints:r.marks.length});
  });
  clock.restart({depth:.127,...trial.options});
  clock.advance(360,i=>earthInput(trial,i));
  const end=clock.read();
  assert.equal(end.report.liquid,'water');
  assert.ok(error<1e-9);
  results[trial.id]={arrival,error,report:end.report,marks:end.marks,pose:digest(end.people.map(p=>p.transform)),samples,hashes};
}
const {base,early,late,bond,heavy,viscous}=results;
assert.deepEqual(late.hashes.slice(0,240),base.hashes.slice(0,240));
assert.notEqual(late.hashes[240],base.hashes[240]);
assert.deepEqual([base,early,late,bond,heavy,viscous].map(x=>x.report.failed),[0,32,32,0,0,32]);
assert.deepEqual([early,late].map(x=>x.marks.length),[7,0]);
assert.equal(early.report.input,late.report.input);
assert.equal(new Set(Object.values(results).map(x=>x.pose)).size,1);
console.log(JSON.stringify(results));
