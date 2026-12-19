// Measure memory without reading graphics or resetting the solver at drainage.
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import assert from 'node:assert/strict';
import {runWorld} from '../lib/graph/scene/world-clock.js';
import {retentionInput,retentionTrials} from '../lib/graph/scene/earth-study.js';

const html=readFileSync(process.argv[2],'utf8');
const [values,keys]=JSON.parse(html.split(')(...')[1].split(');')[0]);
const scene=JSON.parse(Buffer.from(values[new Map(keys).get('packs/World/scene.json')],'base64'));
const digest=o=>createHash('sha256').update(JSON.stringify(o)).digest('hex');
const results={};
for(const trial of retentionTrials){
  const hashes=[],samples=[];
  let error=0;
  const clock=runWorld(scene,r=>{
    const w=r.report;
    const held=w.retained.reduce((s,x)=>s+x.volume,0);
    error=Math.max(error,Math.abs(w.volume+(w.drained??0)+w.evaporated+held-w.input));
    if(r.tick>trial.drain)assert.equal(w.volume,0);
    if(r.tick<=720)hashes.push(digest(r));
    if(r.tick%30===0||r.tick===trial.drain+1)samples.push({
      tick:r.tick,free:w.volume*1000,drained:(w.drained??0)*1000,evaporated:w.evaporated*1000,
      litres:w.retained.map(x=>x.volume*1000),damp:w.dampPlants,wet:w.plants,prints:r.marks.length,
      pose:digest(r.people.map(p=>p.transform))
    });
  });
  clock.restart({depth:.1272,...trial.options});
  clock.advance(trial.id==='hold'?2760:720,i=>retentionInput(trial,i));
  assert.ok(error<1e-9);
  results[trial.id]={hashes,samples,error};
}
const {hold,walk,control,off,short}=results;
const sample=(trial,tick)=>trial.samples.find(x=>x.tick===tick);
assert.deepEqual(hold.hashes.slice(0,420),walk.hashes.slice(0,420));
assert.deepEqual(off.hashes.slice(0,420),control.hashes.slice(0,420));
assert.deepEqual(short.hashes.slice(0,60),hold.hashes.slice(0,60));
const a=sample(walk,720),b=sample(control,720);
assert.equal(a.pose,b.pose);
assert.equal(a.wet+b.wet,0);
assert.ok(a.damp>0&&a.prints>0);
assert.equal(b.damp+b.prints,0);
assert.deepEqual(sample(hold,2760).litres,[0,0,0]);
assert.ok(sample(hold,600).litres[0]>sample(short,420).litres[0]);
assert.ok(sample(hold,1080).litres[0]>0);
assert.equal(sample(hold,1080).litres[1],0);
assert.equal(sample(hold,600).litres[2],0);
console.log(JSON.stringify(results));
