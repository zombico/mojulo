import test from 'node:test';
import assert from 'node:assert/strict';
import {analyze,pack,router} from './paths06.mjs';
import {project} from './signals06.mjs';

const board={
  rev:'sample',files:['entry.md','a','b','c','d','x','a.test.js'],
  cards:[[0,'start','Title','tool']],
  edges:[[0,1,'entry',1,'tool'],[1,2,'import',2,'b'],[1,3,'dynamic',3,'c'],
    [2,4,'import',4,'d'],[3,4,'re-export',5,'d'],[2,4,'dynamic',6,'also d'],
    [4,1,'import',7,'a'],[2,5,'mentions',8,'x'],[6,5,'import',9,'x']]
};
test('canonical output preserves evidence and tie order but drops alternatives',()=>{
  const a=analyze(board), map=pack(board,a);
  assert.equal(a.report.routingEdges,7);
  assert.equal(a.report.views.canonical.shortestEdgesMissing,2);
  assert.equal(pack(board,a,'shortest').edges.length,6);
  assert.deepEqual(router(map)(0,4),[0,1,3].map(i=>board.edges[i]));
  assert.equal(router(map)(0,5),null);
  assert.throws(()=>router(map)(2,4),/non-entry/);
  assert.deepEqual(router(map)(0,0),[]);
});
test('cycle reachability works for internal sources and isolates a mention',()=>{
  const r=router(pack(board,analyze(board),'reach'));
  for(const i of [1,2,3,4]) for(const j of [1,2,3,4]) assert.ok(r(i,j));
  assert.equal(r(6,5),null);
  assert.equal(r(4,0),null);
});
test('removing a direct edge preserves reach but can lengthen the shortest path',()=>{
  const b={...board,edges:[[0,1,'entry'],[1,2,'import'],[0,2,'entry']]};
  const a=analyze(b);
  assert.equal(a.report.views.reach.changedDistance,1);
  assert.equal(router(pack(b,a))(0,2).length,1);
});
test('opaque handles preserve group equality and both conditions',()=>{
  const env={goal:{rain:false,neighbor:true},choices:[{op:'A'},{op:'A'},{op:'B'}],
    replies:[{ok:false},{ok:true,sample:{rain:false,neighbor:false}},{ok:true,sample:{rain:false,neighbor:true}}]};
  const t=project(env,'ternary');
  assert.deepEqual(t.choices.map(x=>x.op),[0,0,1]);
  assert.deepEqual(Object.values(t.replies),[{ok:false},{ok:true,sample:{met:false}},{ok:true,sample:{met:true}}]);
  assert.equal(project(env,'drop-control').grades[1].pass,false);
});
