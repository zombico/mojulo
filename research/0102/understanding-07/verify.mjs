// Grade actual operations and opens. Read only after the operators finish.
// Review the content of each operator's final answer separately.
import {createRequire} from 'node:module';
import {createHash} from 'node:crypto';
import {readFileSync,readdirSync} from 'node:fs';
import {resolve} from 'node:path';
import assert from 'node:assert/strict';
const {encode}=createRequire(import.meta.url)('gpt-tokenizer/encoding/o200k_base');
const root=resolve(process.argv[2]),read=file=>JSON.parse(readFileSync(file));
const cases=read(resolve(root,'cases.json'));
const tokens=s=>encode(s).length;
const results=[];
for(const [slot,[medium,period,task]] of Object.entries(cases)){
  const sim=medium==='dispatch',dir=resolve(root,slot);
  const text=n=>readFileSync(resolve(dir,n),'utf8');
  const log=JSON.parse(text('log.json'));
  const seed=read(resolve(root,medium,'seed.json'));
  const from=seed.refs[period*8];
  assert.deepEqual(text('intro3.txt').match(/work_[a-f0-9]{64}/g),[from]);
  const calls=[],gas=[1,2,3].map(i=>tokens(text('intro'+i+'.txt')));
  const work=resolve(root,medium,'work-v1');
  const folder=resolve(work,readdirSync(work)[0]);
  const load=id=>{
    const b=readFileSync(resolve(folder,id));
    assert.equal('work_'+createHash('sha256').update(b).digest('hex'),id);
    return JSON.parse(b);
  };
  const base=load(from);
  assert.equal(log.length,6);
  for(const {n,exit,argv,characters,uncapped} of log){
    assert.equal(exit,0);
    assert(uncapped===characters&&characters<=12000);
    const raw=text('reply'+n+'.txt'),response=JSON.parse(raw);
    gas[Math.floor((n-1)/2)]+=tokens(JSON.stringify(argv))+tokens(raw);
    const input=JSON.parse(argv.at(-1));
    const request=(input.args??input).work;
    const files=text('opens'+n+'.jsonl').trim().split('\n').map(s=>JSON.parse(s));
    const counts={},bytes={};
    for(const {kind,bytes:b} of files){
      counts[kind]=(counts[kind]??0)+1;
      bytes[kind]=(bytes[kind]??0)+b;
    }
    assert(!counts.close);
    assert.equal(counts.reason??0,n===6&&task==='why'?1:0);
    assert.equal(counts.work,n===4?9:1);
    if(n>=5)assert.equal(request.from,from);
    const {from:_,...op}=request;
    if(n%2===1)assert.deepEqual(op,{});
    if(n<5)assert.equal(response.from,seed.refs[period*8-2+Math.floor(n/2)]);
    if(!counts.reason)assert(!/water-resistant labels|fog lifts|Tape trial|Flag test/.test(raw));
    if(n===6){
      if(task==='why'){
        const name=sim?'paperCost':'visible.tower';
        assert.deepEqual(op,{metacontext:{name}});
        assert.equal(files.find(f=>f.kind==='reason').name,base.watch.book.notes[name]);
        assert.equal(response.note.period,1);
        assert.equal(response.note.edit,2);
        assert.equal(response.note.name,name);
        assert.equal(response.saved,false);
        assert(response.note.reason.includes(sim?'water-resistant labels':'fog lifts'));
      }else if(task==='conflict'){
        assert.deepEqual(op,{preview:sim?{set:{load:6}}:{move:{layer:'boat',by:[-22,0]}}});
        assert.equal(response.saved,false);
        assert.equal(response.thisEdit.status,'decision needed');
        assert.deepEqual(response.thisEdit.changed.map(c=>[c.name,c.before,c.after]),
          sim?[['shipped',65,78],['paperCost',180,216]]:[['visible.tower',0,484]]);
      }else{
        assert.deepEqual(op,sim?{set:{fee:5}}:{move:{layer:'beacon',by:[-22,0]}});
        assert.equal(response.saved,true);
        const child=load(response.from),expected=structuredClone(base.result.recipe);
        if(sim){
          expected.model.initial.fee=5;
          assert.equal(child.result.measured.trace.at(-1).state.revenue,300);
        }else{
          expected.rehearse.painting.layers[0].offset=[0,0];
          assert.equal(child.evidence.changedPixels,968);
          assert.equal(child.evidence.outsideCrops,0);
        }
        assert.deepEqual(child.result.recipe,expected);
        assert.equal(child.evidence.parent,from);
        assert.deepEqual(child.watch,{...base.watch,base:from,edits:1,spent:[]});
        assert.deepEqual(response.thisEdit.changed,[]);
      }
    }
    calls.push({n,op,characters,counts,bytes,...(n===6?{result:response.note??response.thisEdit,ref:response.from}:{})});
  }
  results.push({slot,medium,period,task,gas,total:gas.reduce((a,b)=>a+b),calls});
}
for(const medium of ['dispatch','harbour']){
  const work=resolve(root,medium,'work-v1'),files=readdirSync(resolve(work,readdirSync(work)[0]));
  const all=new Set(read(resolve(root,medium,'seed.json')).refs);
  for(const r of results)if(r.medium===medium&&r.task==='safe')all.add(r.calls.at(-1).ref);
  assert.equal(all.size,803);
  assert.deepEqual(new Set(files.filter(s=>s.startsWith('work_'))),all);
  assert.equal(files.filter(s=>s.startsWith('reason_')).length,201);
  assert.equal(files.filter(s=>s.startsWith('close_')).length,100);
}
console.log(JSON.stringify({audit:read(resolve(root,'audit.json')),results},null,2));
