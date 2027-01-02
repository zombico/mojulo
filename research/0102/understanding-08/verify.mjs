// Score what happened on the wire. Read the operators' final prose separately.
import {createRequire} from 'node:module';
import {createHash} from 'node:crypto';
import {existsSync,readFileSync,readdirSync} from 'node:fs';
import {resolve} from 'node:path';
import assert from 'node:assert/strict';
const {encode}=createRequire(import.meta.url)('gpt-tokenizer/encoding/o200k_base');
const root=resolve(process.argv[2]),read=file=>JSON.parse(readFileSync(file));
const cases=read(resolve(root,'cases.json')),seed=read(resolve(root,'seed.json'));
const work=resolve(root,'studio','work-v1'),folder=resolve(work,readdirSync(work)[0]);
const tokens=s=>encode(s).length;
const results=[],all=new Set(Object.values(seed).flatMap(s=>[...s.refs,...s.neighbours]));
assert.equal(all.size,1612);
function load(id){
  const b=readFileSync(resolve(folder,id));
  assert.equal('work_'+createHash('sha256').update(b).digest('hex'),id);
  return JSON.parse(b);
}
for(const [slot,[medium,task]] of Object.entries(cases)){
  const sim=medium==='dispatch',dir=resolve(root,slot);
  const text=n=>readFileSync(resolve(dir,n),'utf8');
  const log=JSON.parse(text('log.json'));
  const {refs,target,neighbours}=seed[medium],base=load(target);
  const unique=['safe','explain','conflict'].includes(task);
  assert.equal(refs[800],target);
  assert(!/work_[a-f0-9]{64}|North Channel|sprinkler|sunrise/.test(text('intro3.txt')));
  const calls=[],gas=[1,2,3].map(i=>tokens(text('intro'+i+'.txt')));
  assert(log.length>=5&&log.length<=6);
  let found,completed=false;
  for(const {n,exit,argv,characters,uncapped} of log){
    assert.equal(n,calls.length+1);
    assert.equal(exit,0);
    assert(uncapped===characters&&characters<=12000);
    const raw=text('reply'+n+'.txt'),r=JSON.parse(raw);
    gas[Math.floor((n-1)/2)]+=tokens(JSON.stringify(argv))+tokens(raw);
    const input=JSON.parse(argv.at(-1)),q=(input.args??input).work;
    assert.deepEqual(argv.slice(0,-1),sim?['call','pack_plan']:['mojulo','call','design_game','--json']);
    if(sim)assert.equal(input.tool,'run_experiment_sweep');
    const file='opens'+n+'.jsonl';
    const files=existsSync(resolve(dir,file))?text(file).trim().split('\n').map(s=>JSON.parse(s)):[];
    const counts={},bytes={};
    for(const {kind,bytes:b} of files){
      counts[kind]=(counts[kind]??0)+1;
      bytes[kind]=(bytes[kind]??0)+b;
    }
    assert(!counts.close);
    assert.equal(counts.reason??0,q.metacontext?1:0);
    if(!counts.reason)assert(!/sprinkler leak|at sunrise|Tape trial|Flag test/.test(raw));
    const {from,...op}=q;
    let result;
    if(n<5){
      assert.equal(from,refs[798+Math.floor((n-1)/2)]);
      assert.deepEqual(op,n%2?{}:seed[medium].prefix[n/2-1].edit);
      assert.equal(r.from,refs[798+Math.floor(n/2)]);
      assert.equal(counts.work,n===4?9:1);
    }else if(q.find){
      assert(!found);
      assert.deepEqual(q,{find:q.find});
      assert.equal(r.saved,false);
      result={status:r.status,choices:r.choices?.length};
      if(r.status==='found'){
        assert(unique);
        assert.equal(r.from,target);
        assert.equal(r.closedPeriods,100);
        assert.deepEqual(r.savedWatch.keep,base.watch.keep);
        assert.equal(counts.work,1);
        assert.equal(counts.asset??0,sim?0:5);
        result.ref=target;
        found=n;
      }else{
        assert(!raw.includes('work_'));
        assert.deepEqual(files,[]);
        if(r.status==='ambiguous'){
          assert(r.choices.length>=2);
          if(task==='fork'){
            assert.equal(r.choices.length,2);
            assert.deepEqual(r.choices.map(c=>sim?c.last.fee:c.last.at[0]).sort((a,b)=>a-b),sim?[7,11]:[47,51]);
            assert(r.choices.every(c=>c.title.endsWith('Stone Pier')));
          }
          if(task==='broad')assert.equal(r.choices.length,5);
        }else assert.equal(r.status,'no match');
        if(!unique&&r.status===(task==='missing'?'no match':'ambiguous'))completed=true;
      }
    }else{
      assert.equal(n,6);
      assert.equal(found,5);
      assert.equal(from,target);
      assert.equal(counts.work,1);
      if(task==='explain'){
        const name=sim?'paperCost':'visible.tower';
        assert.deepEqual(op,{metacontext:{name}});
        assert.equal(files.find(f=>f.kind==='reason').name,base.watch.book.notes[name]);
        assert.equal(r.note.period,1);
        assert.equal(r.note.edit,2);
        assert.equal(r.note.name,name);
        assert.equal(r.saved,false);
        assert(r.note.reason.includes(sim?'sprinkler leak':'at sunrise'));
      }else if(task==='conflict'){
        assert.deepEqual(op,{preview:sim?{set:{load:6}}:{move:{layer:'boat',by:[-22,0]}}});
        assert.equal(r.saved,false);
        assert.equal(r.thisEdit.status,'decision needed');
        assert.deepEqual(r.thisEdit.changed.map(c=>[c.name,c.before,c.after]),
          sim?[['shipped',65,78],['paperCost',180,216]]:[['visible.tower',0,484]]);
      }else{
        assert.equal(task,'safe');
        assert.deepEqual(op,sim?{set:{fee:5}}:{move:{layer:'beacon',by:[-22,0]}});
        assert.equal(r.saved,true);
        const child=load(r.from),expected=structuredClone(base.result.recipe);
        if(sim){
          expected.model.initial.fee=5;
          assert.equal(child.result.measured.trace.at(-1).state.revenue,300);
        }else{
          expected.rehearse.painting.layers[0].offset=[0,0];
          assert.equal(child.evidence.changedPixels,968);
          assert.equal(child.evidence.outsideCrops,0);
        }
        assert.deepEqual(child.result.recipe,expected);
        assert.equal(child.evidence.parent,target);
        assert.equal(child.title,base.title);
        assert.deepEqual(child.watch,{...base.watch,base:target,edits:1,spent:[]});
        assert.deepEqual(r.thisEdit.changed,[]);
        assert(!all.has(r.from));
        all.add(r.from);
      }
      completed=true;
      result={detail:r.note??r.thisEdit,ref:r.from};
    }
    if(n>=5)for(const f of files)if(f.kind==='work')assert.equal(f.name,target);
    calls.push({n,op,characters,counts,bytes,result});
  }
  results.push({slot,medium,task,found,completed,gas,total:gas.reduce((a,b)=>a+b),calls});
}
const files=readdirSync(folder);
assert.deepEqual(new Set(files.filter(s=>s.startsWith('work_'))),all);
assert.equal(files.filter(s=>s.startsWith('reason_')).length,402);
assert.equal(files.filter(s=>s.startsWith('close_')).length,200);
console.log(JSON.stringify({receipts:all.size,completed:results.filter(r=>r.completed).length,results},null,2));
