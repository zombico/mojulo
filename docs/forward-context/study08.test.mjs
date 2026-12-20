import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {check,sweep} from './study08.mjs';
import {games,contacts} from './cases08.mjs';
const tasks=games(readFileSync(new URL('../catalyst-studies-33-36.md',import.meta.url),'utf8'));

test('credit changes with ownership even though the lead succeeds',()=>{
  const [solo,both]=tasks;
  assert.deepEqual(solo.candidates.map(solo.judge),[true,false]);
  assert.deepEqual(both.candidates.map(both.judge),[false,true]);
  assert.deepEqual(solo.candidates[0].mixed,[2,1,0]);
});
test('same tick expiry, interruption, delayed arrival and persistent cue',()=>{
  const [active,persistent]=tasks.slice(2);
  assert.deepEqual(active.candidates.map(active.judge),[false,false,true]);
  assert.deepEqual(persistent.candidates.map(persistent.judge),[false,true,false]);
  assert.deepEqual(active.candidates[2].nowCue,[]);
  assert.deepEqual(active.candidates[2].pauseCue,[6]);
  assert.deepEqual(active.candidates[2].lateCue,[6,12]);
});
test('observational shortcuts fail on isolated faults',()=>{
  for(const group of [tasks.slice(0,2),tasks.slice(2)]) {
    const a=sweep(group),b=sweep(group,true);
    assert.deepEqual(a.minimum.map(k=>k.length),[1,1]);
    assert.deepEqual(b.minimum,[Object.keys(group[0].guards)]);
    for(const r of [a,b]) {
      assert.equal(r.conditional.wrong+r.conditional.miss+r.full.fp+r.full.fn,0);
      assert.ok(r.conditional.reads<r.full.reads);
    }
  }
});
test('missing evidence fails closed, inclusive threshold, explicit false',()=>{
  const guards=[['strength',['>=',.65]],['changed',false]];
  for(const lazy of [true,false]) {
    for(const r of [{},{strength:.65},{strength:.649,changed:false},{strength:.66,changed:true}])
      assert.equal(check(r,{},guards,lazy).ok,false);
    assert.equal(check({strength:.65,changed:false},{},guards,lazy).ok,true);
  }
});
test('contact alone cannot prove permission to change the region',()=>{
  const r={accepted:true,marks:[{strength:.65,transfer:false}],originalSoft:.35,finalSoft:.15};
  const group=contacts([{records:[r]}]);
  const s=sweep(group);
  assert.ok(s.base.wrong>0);
  assert.equal(s.conditional.wrong+s.conditional.miss,0);
});
