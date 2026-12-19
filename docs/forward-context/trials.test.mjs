import test from 'node:test';
import assert from 'node:assert/strict';
import { meter, digest } from './trials.mjs';
import { reader, shelter } from './drivers.mjs';

test('the host reserves space before dispatch, even for failed actions',()=>{
  let calls=0;
  const {ask,record}=meter(()=>{calls++;return {ok:false};},3,128,128);
  assert.equal(ask({}).ok,false);
  assert.equal(ask({}),null);
  assert.equal(record.stop,'bytes');
  assert.equal(calls,1);
  assert.equal(record.spent,12);
});
test('step limit prevents a second action and trace is insulated from edits',()=>{
  const {ask,record}=meter(q=>q,1,256,128);
  const input={point:[1,2]};
  const copy=ask(input);
  input.point[0]=9;
  copy.point[1]=8;
  assert.equal(ask({}),null);
  assert.equal(record.stop,'steps');
  assert.deepEqual(record.events[0].request.point,[1,2]);
  assert.equal(record.events[0].reply,digest({point:[1,2]}));
});
test('the same target changes policy only after rejection',()=>{
  const brief={x:4,z:8,anchors:[2,5,4]};
  for (const retry of [true,false]) {
    const seen=[];
    shelter(brief,({x})=>{seen.push(x);return {ok:x===5};},retry);
    assert.deepEqual(seen,retry?[4,5]:[4]);
  }
});
test('reader follows a page boundary and never guesses a missing tool',()=>{
  const replies=[{rows:[],next:1},{rows:[[42,'a/routing-cards/other.md']],next:null},{error:'too large'}];
  const requests=[];
  assert.equal(reader('move',q=>{requests.push(q);return replies.shift();}),null);
  assert.equal(requests[1].offset,1);
  assert.deepEqual(requests[2],{op:'inspect',id:42});
});
