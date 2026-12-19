import {test} from 'node:test';
import assert from 'node:assert/strict';
import {graphicsTrace} from './graphics-trace.mjs';

function page(code){
  const scene={lights:[],materials:[],meshes:[]};
  const pack=[[Buffer.from(JSON.stringify(scene)).toString('base64')],[['packs/World/scene.json',0]]];
  return 'pack)(...'+JSON.stringify(pack)+');'+code;
}
test('requires a single standard scene and does not evaluate page code',()=>{
  assert.throws(()=>graphicsTrace('invalid'),/pack/);
  assert.deepEqual(graphicsTrace(page("throw Error('unused')")).routes,[]);
});
test('a missing hook is reported and never inferred from a flag',()=>{
  const r=graphicsTrace(page('const floorZ = null;'),'reflect=0');
  assert.equal(r.routes[0].eligibility,'unknown');
  assert.ok(r.routes[0].missing.length);
});
test('compound switches have a stable review set and do not prove visibility',()=>{
  const a=page("const floorZ = null; if (stats.reflect) reflectedView(e); QS.get('reflect'); const roomTone = QS.get('tone'); roomTone ? 1:0");
  assert.equal(graphicsTrace(a).routes[0].eligibility,'requires runtime check');
  const r=graphicsTrace(a,'?materials=0&reflect=0');
  assert.deepEqual(r.affected,{materials:['mirror','tone'],reflect:['mirror']});
  assert.deepEqual(r.routes[0].disabledBy,['materials','reflect']);
  assert.equal(r.routes[1].eligibility,'disabled');
});
