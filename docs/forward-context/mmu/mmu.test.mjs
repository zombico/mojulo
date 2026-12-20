import test from 'node:test';
import assert from 'node:assert/strict';
import {session,bytes} from './mmu.mjs';
import {simulator} from '../simulator.mjs';
const fresh=simulator('../Mandala.html');

test('exact boundary and repeated reads are charged on delivery',()=>{
  const cost=bytes({covered:true});
  const run=session(fresh(),'paged',2*cost);
  assert.equal(run('read 5 3 covered').left,cost);
  assert.deepEqual(run('read 5 3 covered'),{payload:{covered:true},left:0,rev:0,hit:true});
  assert.ok(run('read 5 3 covered').denied);
});
test('invalid transaction retains cache and published revision',()=>{
  const w=fresh(), run=session(w,'paged',1000);
  const state=w.state();
  run('read 5 3 covered');
  assert.equal(run('do rain coast on;move 0 0').payload.ok,false);
  assert.deepEqual(w.state(),state);
  assert.equal(run('read 5 3 covered').hit,true);
  assert.equal(run('do move 6 -12').rev,1);
  const after=run('read 5 3 covered');
  assert.equal(after.hit,false);
  assert.equal(after.payload.covered,false);
});
test('denial cannot silently edit state',()=>{
  const w=fresh(), before=w.state();
  assert.ok(session(w,'full',10)('do rain coast on').denied);
  assert.deepEqual(before,w.state());
});
test('both modes observe identical values, unknown fields fail closed',()=>{
  const w=fresh(), read=session(w,'paged',500);
  const row=session(w,'full',500)('read 5 3 covered').payload;
  assert.ok(Object.hasOwn(row,'wetness'));
  assert.deepEqual(read('read 5 3 covered').payload,{covered:row.covered});
  assert.ok(read('read 5 3 constructor').payload.error);
  assert.ok(read('read 500 3 covered').payload.error);
});
test('bad budgets and unknown modes rejected',()=>{
  assert.throws(()=>session(fresh(),'paged',-1));
  assert.throws(()=>session(fresh(),'invalid',100));
});
