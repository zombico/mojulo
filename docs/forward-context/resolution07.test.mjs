import test from 'node:test';
import assert from 'node:assert/strict';
import {choose,decide,goals,session,partial} from './resolution07.mjs';
import {run} from './study07.mjs';
const mark=(strength,transfer=false,finalSoft=.5)=>({
  accepted:true,marks:[{strength,transfer}],originalSoft:.5,finalSoft
});
const goal=goals.at(-1);

test('unsupported and stale queries do not yield evidence',()=>{
  const {ask}=session([mark(.63),mark(.65)],{support:partial});
  assert.throws(()=>ask(0,'g',{minimum:.65}),/Unsupported/);
  assert.equal(ask(0,'s'),2);
  assert.equal(ask(0,'d').band,6);
  assert.equal(ask(1,'s'),2);
  assert.throws(()=>ask(0,'x'),/Expired/);
  assert.throws(()=>ask(0,'s'),/Stale/);
  assert.throws(()=>choose({color:'red'},2,ask,'adaptive'),/Unknown requirement/);
});
test('threshold falls inside a band, equality passes, next preview starts compact',()=>{
  const {ask,log}=session([mark(.63),mark(.65)],{support:partial});
  assert.equal(choose(goal,2,ask,'negotiated'),1);
  assert.deepEqual(log.events.map(e=>e.code),['g','d','x','g','d','x']);
  assert.equal(log.resets,1);
  assert.equal(decide({minimum:.65},{band:6}),null);
  assert.equal(decide({minimum:.70},{band:6}),false);
  assert.equal(decide({minimum:.70},{band:7}),true);
});
test('exhaustion before exact inspection produces abstention',()=>{
  for(const budget of [{calls:2},{bytes:8}]) {
    const s=session([mark(.68)],budget);
    assert.equal(choose(goal,1,s.ask,'adaptive'),null);
    assert.equal(s.log.stops,1);
  }
});
test('inline checks the residual and honors the preserved regional setting',()=>{
  const s=session([mark(.85,false,.1),mark(.64),mark(.65)],{support:partial});
  assert.equal(choose(goal,3,s.ask,'inline'),2);
  assert.equal(s.log.events.length,3);
});
test('host never silently changes an accepted predicate',()=>{
  const {ask}=session([mark(.66),mark(.76)]);
  const bound={minimum:.67};
  assert.equal(ask(0,'g',bound),1);
  bound.minimum=.9;
  assert.throws(()=>ask(1,'g',bound),/once/);
  assert.equal(ask(1,'g'),2);
});
test('verified policies agree across all capability masks and thresholds',()=>{
  const sample=[{records:[mark(.65,true),mark(.78),mark(.72,false,.1)]}];
  const {summary}=run(sample);
  assert.equal(summary.sweep.length,8);
  for(const r of summary.aggregate.slice(2)) assert.equal(r.wrong+r.miss,0);
});
