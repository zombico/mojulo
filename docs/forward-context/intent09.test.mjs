import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {tree,replay,settle} from './intent09.mjs';
import {cases} from './cases09.mjs';

const doc=readFileSync(new URL('../catalyst-studies-33-36.md',import.meta.url),'utf8');
const row=(x,allowed)=>({answers:{x},allowed});
test('overlap licenses a choice without identifying intent or first preference',()=>{
  const rows=[row(0,[0,2]),row(1,[1,2])];
  assert.equal(settle(rows,'safe'),2);
  assert.equal(tree(rows,['x'],'first').total,2);
  assert.equal(tree(rows,['x'],'identity').total,2);
  assert.equal(tree(rows,['x']).total,0);
});
test('a pairwise overlap is insufficient for three possible goals',()=>{
  const rows=[row(0,[0,1]),row(1,[1,2]),row(2,[0,2])];
  assert.equal(settle(rows,'safe'),null);
  assert.equal(tree(rows,['x'],'safe',0).solved,0);
});
test('no matching preview differs from a pending answer',()=>{
  const rows=[row(0,[-1]),row(1,[0])];
  const plan=tree(rows,['x']);
  assert.equal(replay(plan,()=>0).action,-1);
  assert.equal(replay(plan,()=>1).action,0);
  assert.equal(replay(plan,()=>undefined).action,null);
  assert.equal(tree(rows,[]).action,null);
});
test('both games need exactly one answer with these choices',()=>{
  for(const {rows,keys} of cases(doc,[])) {
    assert.equal(tree(rows,keys,'safe',0).solved,0);
    for(const r of rows) {
      assert.deepEqual(replay(tree(rows,keys),k=>r.answers[k]),{path:keys,action:r.allowed[0]});
      assert.equal(tree([r],keys).total,0);
    }
  }
});
test('a preservation requirement does not imply a strength requirement',()=>{
  const records=[[.28,.35,false],[.8,1,false],[.7,.35,true]].map(([strength,finalSoft,transfer])=>
    ({originalSoft:.35,finalSoft,accepted:true,marks:[{strength,transfer}]}));
  const [,,small,wide]=cases(doc,[{records}]);
  const answer=k=>({kind:'impression',strong:false,preserve:true})[k];
  assert.equal(replay(tree(small.rows,small.keys),answer).action,-1);
  assert.equal(replay(tree(wide.rows,wide.keys),answer).action,0);
  assert.ok(tree(wide.rows,wide.keys,'safe',2).solved<12);
});
test('one question can cover part of a task without guessing the rest',()=>{
  const rows=[{answers:{a:0,b:0},allowed:[0]},{answers:{a:1,b:0},allowed:[1]},
    {answers:{a:1,b:1},allowed:[2]}];
  const plan=tree(rows,['a','b'],'safe',1);
  assert.equal(plan.solved,1);
  assert.equal(replay(plan,()=>1).action,null);
});
