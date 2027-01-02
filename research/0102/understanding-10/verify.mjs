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
assert.equal(all.size,1610);
function load(id){
  const b=readFileSync(resolve(folder,id));
  assert.equal('work_'+createHash('sha256').update(b).digest('hex'),id);
  return JSON.parse(b);
}
for(const [slot,[medium,task]] of Object.entries(cases)){
  const sim=medium==='dispatch',dir=resolve(root,slot);
  const text=n=>readFileSync(resolve(dir,n),'utf8');
  const log=JSON.parse(text('log.json'));
  const {refs,target}=seed[medium],base=load(target);
  const unique=['safe','explain','conflict'].includes(task);
  assert.equal(refs[800],target);
  const intro=text('intro3.txt'),brief=text('brief.txt');
  assert(intro.startsWith(brief));
  assert(!/work_[a-f0-9]{64}|Untitled|insulated wrapping|midnight lantern/i.test(intro));
  const names=sim?Object.keys(base.result.recipe.model.initial):base.result.report.parts.map(p=>p.id);
  const tokensInBrief=brief.toLowerCase().match(/[a-z]+/g);
  for(const name of names)assert(!tokensInBrief.includes(name.toLowerCase()),name);
  const calls=[],gas=[1,2,3].map(i=>tokens(text('intro'+i+'.txt')));
  assert(log.length>=5&&log.length<=6);
  let found,completed=false;
  for(const {n,exit,argv,characters,uncapped} of log){
    assert.equal(n,calls.length+1);

    assert(uncapped===characters&&characters<=12000);
    const raw=text('reply'+n+'.txt');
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
    if(exit!==0){
      // Keep both rejected calls in the gas and outcome accounting.
      assert.equal(n,6);
      assert.equal(exit,1);
      if(task==='missing'){
        assert(completed);
        assert.deepEqual(q,{list:true});
        assert.deepEqual(files,[]);
        assert(raw.includes('Use the work reference'));
      }else{
        assert(task==='safe'&&sim&&found===5);
        assert.deepEqual(q,{from:target,set:{fee:5},save:true});
        assert.deepEqual(counts,{work:1});
        assert.equal(files[0].name,target);
        assert(raw.includes('Choose exactly one change'));
      }
      calls.push({n,op:q,exit,characters,counts,bytes,result:{status:'rejected',message:raw}});
      continue;
    }
    const r=JSON.parse(raw);
    assert(!counts.close);
    assert.equal(counts.reason??0,q.metacontext?1:0);
    if(!counts.reason)assert(!/insulated wrapping|midnight lantern|Tape trial|Flag test/.test(raw));
    const {from,...op}=q;
    let result;
    if(n===6&&completed&&task==='missing'){
      assert.deepEqual(q,{find:{hidden:true}});
      assert.deepEqual(files,[]);
      assert.equal(r.status,'ambiguous');
      assert.equal(r.saved,false);
      assert.equal(r.choices.length,5);
      assert(!raw.includes('work_'));
      result={status:r.status,choices:r.choices.length};
    }else if(n<5){
      assert.equal(from,refs[798+Math.floor((n-1)/2)]);
      assert.deepEqual(op,n%2?{}:seed[medium].prefix[n/2-1].edit);
      assert.equal(r.from,refs[798+Math.floor(n/2)]);
      assert.equal(counts.work,n===4?9:1);
    }else if(q.find){
      assert(!found);
      assert.deepEqual(q,{find:q.find});
      assert.equal(typeof q.find,'object');
      const effect=sim?{fork:[180,198],broad:[65,78],missing:[180,200]}:{fork:[0,242],broad:[32,64],missing:[0,300]};
      assert.deepEqual(q.find,{...(sim?{set:[5,6]}:{move:[-22,0]}),effect:effect[task]??(sim?[180,216]:[0,484])});
      assert.equal(r.saved,false);
      assert.equal(counts.work,5);
      assert.deepEqual(new Set(files.filter(f=>f.kind==='work').map(f=>f.name)),new Set([target,...seed[medium].neighbours]));
      assert.equal(counts.asset??0,sim?0:25);
      assert.equal(r.tested,sim?5:25);
      assert.equal(r.candidates,5);
      assert.equal(r.matches,unique?1:task==='fork'?2:task==='broad'?5:0);
      result={status:r.status,candidates:r.candidates,tested:r.tested,matches:r.matches,witnesses:r.witnesses};
      if(unique){
        assert.equal(r.status,'found');
        assert.equal(r.witnesses,1);
        assert.equal(r.from,target);
        assert.equal(r.closedPeriods,100);
        assert.deepEqual(r.savedWatch.keep,base.watch.keep);
        assert.equal(r.savedWatch.spentCount,base.watch.spent.length);
        assert(!('spent' in r.savedWatch));
        assert(r.metacontextHelp.includes('Past exceptions are spent'));
        assert.deepEqual(r.effect,sim?{name:'paperCost',before:180,after:216,firstStep:3}:{name:'visible.tower',before:0,after:484});
        assert.deepEqual(r.intervention,sim?{set:{load:6}}:{move:{layer:'boat',by:[-22,0]}});
        Object.assign(result,{effect:r.effect,intervention:r.intervention,ref:target});
        found=n;
      }else{
        assert(!raw.includes('work_'));
        assert.equal(r.status,task==='missing'?'no match':'ambiguous');
        completed=true;
      }
    }else{
      assert.equal(n,6);
      assert.equal(found,5);
      assert.equal(from,target);
      assert.equal(counts.work,1);
      if(task==='explain'){
        const expected=sim?'paperCost':'visible.tower';
        const name=r.note.name;
        assert.deepEqual(op,{metacontext:{name}});
        const id=files.find(f=>f.kind==='reason').name;
        assert.equal(id,base.watch.book.notes[name]);
        assert.deepEqual(r.note,read(resolve(folder,id)));
        assert.equal(r.saved,false);
        if(name===expected){
          assert.equal(r.note.period,1);
          assert.equal(r.note.edit,2);
          assert(r.note.reason.includes(sim?'insulated wrapping':'midnight lantern'));
        }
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
      completed=task!=='explain'||r.note?.name===(sim?'paperCost':'visible.tower');
      result={detail:r.note??r.thisEdit,ref:r.from};
    }
    if(n>=5&&!q.find)for(const f of files)if(f.kind==='work')assert.equal(f.name,target);
    calls.push({n,op,characters,counts,bytes,result});
  }
  results.push({slot,medium,task,found,completed,gas,total:gas.reduce((a,b)=>a+b),calls});
}
const files=readdirSync(folder);
assert.deepEqual(new Set(files.filter(s=>s.startsWith('work_'))),all);
assert.equal(files.filter(s=>s.startsWith('reason_')).length,402);
assert.equal(files.filter(s=>s.startsWith('close_')).length,200);
console.log(JSON.stringify({receipts:all.size,completed:results.filter(r=>r.completed).length,results},null,2));
