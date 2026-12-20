import test from 'node:test';
import assert from 'node:assert/strict';
import {drive,modes} from './topology05.mjs';
import {orders} from './compare05.mjs';
import {paths} from './environment05.mjs';

const input={order:[0,1,2],choices:[{op:'boot'},{op:'boot'},{op:'pour'}],goal:{mark:true}};
function trial(mode,limit,win=()=>false) {
  const batches=[];
  const result=drive(input,batch=>{
    batches.push(batch);
    return batch.map(path=>({ok:true,sample:{mark:win(path)}}));
  },mode,limit);
  return {...result,batches};
}
test('bounded orders cover every initial position evenly',()=>{
  for(const n of [3,6]) {
    const perms=orders(Array(n).fill('slot'));
    assert.equal(new Set(perms.map(p=>p.join())).size,6);
    for(let i=0;i<n;i++) for(let j=0;j<n;j++) assert.equal(perms.filter(p=>p[i]===j).length,6/n);
  }
});
test('all policies visit every legal sequence once when no proposal passes',()=>{
  const expected=[...paths(input.order)].map(p=>p.join()).sort();
  assert.equal(expected.length,15);
  for(const mode of modes) {
    const run=trial(mode,{work:99,rounds:99});
    assert.equal(run.stop,'empty');
    assert.deepEqual(run.batches.flat().map(p=>p.join()).sort(),expected);
  }
});
test('a batch charges all responses and breaks ties by dispatch order',()=>{
  const run=trial('parallel',{work:12,rounds:1},()=>true);
  assert.deepEqual(run.batches,[[[0],[1],[2]]]);
  assert.deepEqual(run.winner,[0]);
});
test('a partial final batch cannot use unaffordable observations',()=>{
  for(const mode of modes) for(let actionCap=0;actionCap<=15;actionCap++) {
    const run=trial(mode,{work:8,rounds:4,actionCap});
    assert.ok(run.batches.length<=4);
    assert.ok(run.batches.flat().length<=8);
    assert.ok(run.batches.flat(2).length<=actionCap);
  }
});
test('family grouping preserves a slot for a different kind of operation',()=>{
  assert.deepEqual(trial('hierarchy',{work:3,rounds:1}).batches,[[[0],[2]]]);
});
test('rejection prunes children except for independent speculative trials',()=>{
  for(const mode of modes){
    const paths=[];
    drive(input,batch=>{
      paths.push(...batch);
      return batch.map(()=>({ok:false}));
    },mode,{work:99,rounds:99});
    assert.equal(paths.length,mode==='speculative'?15:3);
  }
});
