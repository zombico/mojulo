import test from 'node:test';
import assert from 'node:assert/strict';
import { forwardContext as read, compare } from './forward.mjs';

test('boot and every listed address fit the default budget', () => {
  const boot = read();
  assert.equal(boot.mode,'portable knowledge');
  for (const id of boot.domains) {
    const card = read({op:'inspect',id});
    for (const [a,,b] of card.edges) assert.ok(boot.domains.includes(a) && boot.domains.includes(b));
    assert.ok(read({op:'recall',id}).source);
    assert.equal(read({op:'resolve',id}).applyInterface,false);
  }
});
test('locate records the matched words and tolerates an unknown concern', () => {
  const locate = text => read({op:'locate',text}).matches;
  assert.deepEqual(locate('Wet footprints under the roof?').map(x=>x.id),['surface.marks','form.roof']);
  assert.deepEqual(locate('orbit'),[]);
});
test('direction and uncertainty survive navigation', () => {
  const id='form.roof', to='surface.marks';
  assert.equal(read({op:'trace',id,to}).path.length,4);
  assert.ok(read({op:'trace',id:to,to:id}).error);
  assert.ok(read({op:'inspect',id:'unknown'}).error);
});
test('bounded JSON reports required bytes without truncating', () => {
  const requiredBytes = Buffer.byteLength(JSON.stringify(read()));
  assert.equal(read({budget:128}).requiredBytes,requiredBytes);
  assert.deepEqual(read({budget:requiredBytes}),read());
});
test('no implicit execution or fabricated state', () => {
  const world = {apply(){assert.fail('unexpected edit')}};
  assert.equal(read({op:'resolve',id:'form.roof'},world).executed,false);
  assert.ok(read({op:'observe'},world).error);
  assert.ok(read({op:'apply'},world).error);
  assert.throws(()=>compare({x:0,z:0},{x:1,z:0}));
});
