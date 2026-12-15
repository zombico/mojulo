import test from 'node:test';
import assert from 'node:assert/strict';
import { guide } from './groom.mjs';

test('keep eyes, central muzzle and feet clear',()=>{
 for(const side of [-1,1]){
  assert.equal(guide(2,side*.07,.146,.885),null);
  assert.equal(guide(2,side*.02,.2,.8),null);
 }
 assert.equal(guide(1,.1,.1,.09),null);
 assert.equal(guide(0,0,0,.4),null);
});

test('cheeks fan outward symmetrically and crown lifts',()=>{
 const right=guide(2,.185,.09,.824);
 assert.ok(right[0]>0 && right[1]<0 && right[3]>0);
 assert.deepEqual(guide(2,-.185,.09,.824),[-right[0],...right.slice(1)]);
 assert.ok(guide(2,.05,.01,.97)[2]>0);
});

test('fur falls down the body and turns with the tail',()=>{
 assert.ok(guide(1,.2,.1,.4)[2]<0);
 assert.ok(guide(3,0,-.2,.2)[2]<0);
 assert.ok(guide(3,0,-.55,.2)[2]>0);
});
