// Measure memory without reading graphics or resetting the solver at drainage.
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import assert from 'node:assert/strict';
import {runWorld} from '../lib/graph/scene/world-clock.js';
import {memoryInput,memoryTrials} from '../lib/graph/scene/earth-study.js';

const html=readFileSync(process.argv[2],'utf8');
const [values,keys]=JSON.parse(html.split(')(...')[1].split(');')[0]);
const scene=JSON.parse(Buffer.from(values[new Map(keys).get('packs/World/scene.json')],'base64'));
const digest=o=>createHash('sha256').update(JSON.stringify(o)).digest('hex');
const results={};
for(const trial of memoryTrials){
  const hashes=[],samples=[],exposed=new Set();
  let error=0,maxPrints=0,firstPrint=null,lastPrint=null,marks=[];
  const clock=runWorld(scene,r=>{
    hashes.push(digest(r));
    const w=r.report;
    const removed=w.drained??0;
    error=Math.max(error,Math.abs(w.volume+removed-w.input));
    if(removed){
      assert.ok(r.depth.every(d=>d===0));
      assert.ok(r.field.fluid.q.every(q=>q===0));
    }
    const {nx,column}=scene.participantWorld.apron;
    r.depth.forEach((d,i)=>{if(i%nx>column&&d>=.001)exposed.add(i);});
    if(r.marks.length){
      firstPrint??=r.tick;lastPrint=r.tick;
      if(r.marks.length>maxPrints){maxPrints=r.marks.length;marks=r.marks;}
    }
    if(r.tick%6===0||[1,2,151,241,361].includes(r.tick))samples.push({
      tick:r.tick,free:w.volume*1000,removed:removed*1000,across:w.downstream*1000,wet:w.wetArea,
      failed:w.failed,contacts:w.plants,prints:r.marks.length,pose:digest(r.people.map(p=>p.transform))
    });
  });
  clock.restart({depth:.1272,...trial.options});
  clock.advance(1320,i=>memoryInput(trial,i));
  const end=clock.read();
  assert.ok(error<1e-9);
  assert.equal(end.report.volume,0);
  assert.equal(end.marks.length,0);
  results[trial.id]={error,report:end.report,marks,maxPrints,firstPrint,lastPrint,
    areaEver:exposed.size*scene.participantWorld.apron.cell**2,samples,hashes};
}
const {dry,brief,before,during,after,wait}=results;
for(const {id,drain:n} of memoryTrials.filter(t=>t.drain<360)){
  const x=results[id];
  assert.deepEqual(x.hashes.slice(0,n),after.hashes.slice(0,n));
  assert.notEqual(x.hashes[n],after.hashes[n]);
}
assert.deepEqual(during.hashes.slice(0,240),wait.hashes.slice(0,240));
assert.equal(dry.report.failed,0);
for(const x of [brief,before,during,after,wait])assert.equal(x.report.failed,32);
assert.ok(brief.areaEver<before.areaEver);
assert.equal(before.maxPrints,0);
assert.ok(during.maxPrints>after.maxPrints&&after.maxPrints>0);
assert.ok(during.marks.every(m=>m.born>4));
assert.equal(wait.maxPrints,0);
assert.equal(wait.report.plants,during.report.plants);
assert.equal(new Set(Object.values(results).map(x=>x.samples.find(s=>s.tick===720).pose)).size,1);
console.log(JSON.stringify(results));
