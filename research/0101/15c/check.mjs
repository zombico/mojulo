// Reproduce the agent-visible bytes, then swap only the orientation policy.
// Timing and peak RSS describe the original Linux visits, not this replay.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { desk } from './desk.mjs';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

// Match the meter. A parent holding verification code, old workers' pages and
// both archives would spend the memory budget before loading the controller.
function invoke(args) {
  const file=fileURLToPath(new URL('./desk.mjs',import.meta.url));
  const proc=spawnSync(process.execPath,[file],{input:JSON.stringify(args),encoding:'utf8'});
  assert.equal(proc.status,0,proc.stderr);
  const record=JSON.parse(proc.stdout);
  assert.equal(record.reply.error,undefined);
  return record;
}
import { revisionOf } from '../../../control/lib/machine/working-set.mjs';
import { rehearseSwordGame } from '../../../control/lib/world/sword-game.js';

const read = f => JSON.parse(readFileSync(new URL(f,import.meta.url)));
const archive = read('../15/visit.json');
const {anchor} = read('task.json');
const visits = read('visits.json');
const size = value => Buffer.byteLength(JSON.stringify(value));
const idle = '.'.repeat(24);
const strike = 'F'.repeat(24);
const tapes = [idle, '..R........', '.....R.....', strike];

function grade(steps, saved) {
  assert.equal(saved.status,'saved');
  assert.deepEqual(saved.recipe,{...anchor,health:21});
  const original = archive[1];
  assert.equal(saved.history,'h2');
  assert.equal(original.args.gameplay.distance,8);
  assert.equal(original.args.gameplay.lock,false);
  for(const key of ['AAAA','DDDD']){
    assert.deepEqual(saved[key],original.trials.find(t=>t.keys===key).last.position);
  }
  const candidate=steps.find(step=>step.reply.id===saved.run);
  assert.deepEqual(candidate.raw.recipe,saved.recipe);
  const runs=steps.filter(step=>step.reply.status==='run');
  const trial=(health,tape)=>runs.filter(step=>step.raw.recipe.health===health)
    .flatMap(step=>step.raw.results).find(t=>t.keys===tape);
  const drops = result => result.trace.filter((v,i,a)=>i && v.hp<a[i-1].hp).map(v=>v.hp);
  assert.deepEqual(drops(trial(20,idle)),[10,0]);
  assert.deepEqual(drops(trial(21,idle)),[11,1,0]);
  assert.equal(trial(21,idle).outcome,'loss');
  assert.equal(trial(21,idle).trace.at(-1).frame,124);
  assert.equal(trial(21,tapes[1]).trace.at(-1).hp,21);
  assert.equal(trial(21,tapes[2]).trace.at(-1).hp,11);
  assert.equal(trial(21,strike).outcome,'win');
  assert.equal(trial(21,strike).trace.at(-1).frame,53);
  for(const step of runs){
    assert.deepEqual(step.raw.recipe,{...anchor,health:step.request.run.health});
    assert.deepEqual(step.raw,rehearseSwordGame({...anchor,...step.request.run}));
  }
  return runs.flatMap(s=>s.raw.results);
}

async function replay({mode,events,saved}) {
  const steps=[];
  let expected, bytes=0, swapped=0, opening=0;
  assert.ok(events.length<=8);
  for(const [i,e] of events.entries()){
    const {request}=e;
    const stage=i<4?1:2;
    assert.equal(request===null,i===0||i===4);
    const args={mode,request,stage,steps,expected};
    const record=invoke(args);
    assert.equal(revisionOf(record.reply),e.digest);
    assert.equal(size(record.reply),e.output);
    bytes+=e.output;
    if(request===null){
      expected=record.revision;
      opening+=e.output;
      const other=await desk({...args,mode:mode==='focus'?'full':'focus'});
      swapped+=size(other.reply);
      if(stage===2 && mode==='focus'){
        assert.ok(record.reply.catalog.some(c=>c.id==='h2' && c.label==='other'));
        assert.ok(!JSON.stringify(record.reply).includes('1.656'));
      }
    } else {
      swapped+=e.output;
      steps.push({request,...record});
    }
  }
  assert.deepEqual(steps.at(-1).reply,saved);
  if(mode==='focus')assert.ok(steps.slice(3).some(s=>s.request.read==='h2'));
  if(mode==='focus'){
    for(const id of ['t2','h2']){
      const query={mode,stage:2,steps,expected,request:{observe:{id,keys:['AAAA','DDDD']}}};
      const {reply}=await desk(query);
      const whole=steps.find(s=>s.request.read===id).reply;
      const rows=whole.trials ?? whole.raw.results;
      assert.deepEqual(reply.recipe,whole.recipe);
      for(const {keys,position,frame} of reply.observations) {
        const match=rows.find(t=>t.keys===keys);
        const end=match.last ?? match.trace.at(-1);
        assert.deepEqual(position,end.position);
        assert.equal(frame,end.frame);
      }
      console.log(id,'position-only bytes',size(reply),'full read',size(whole));
      query.request.observe.keys=['~'];
      await assert.rejects(desk(query),/No such tape/);
    }
  }
  const trials=grade(steps,saved);
  const sum=key=>events.reduce((n,e)=>n+e[key],0);
  const full=mode==='full'?bytes:swapped;
  const focus=mode==='focus'?bytes:swapped;
  return {mode,calls:steps.length,trials:trials.length,keys:trials.reduce((n,t)=>n+t.keys.length,0),
    opening,bytes,peakKiB:Math.max(...events.map(e=>e.peakKiB)),processMs:sum('ms'),
    visitMs:events[3].elapsedMs+events.at(-1).elapsedMs,full,focus,
    reduction:((1-focus/full)*100).toFixed(1)+'%'};
}
assert.deepEqual(visits.map(x=>x.mode),['full','focus']);
for(const v of visits)console.log(JSON.stringify(await replay(v)));
assert.deepEqual(visits[0].saved.recipe,visits[1].saved.recipe);
await assert.rejects(desk({mode:'focus',steps:[],stage:2,request:null,expected:'stale'}),/Source changed/);
console.log('Both revisions verified, including the minimum, lost context and historical coordinates.');
