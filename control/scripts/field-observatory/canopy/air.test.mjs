import assert from 'node:assert/strict';
import test from 'node:test';
import {sites} from './oak.js';
import {experiment,pack,audit,duration} from './air.js';
for(const [mode,count] of Object.entries({gust:287,spiral:226,burst:448})){
  test(mode+' conserves leaves through replay, camera changes and landing',()=>{
    const run=experiment(sites,mode);
    assert.equal(run.drops.length,count);
    const expected=run.drops.map(d=>d.id);
    assert.equal(new Set(expected).size,count);
    const final=run.sample(duration);
    assert.ok(final.loose.every(p=>p[2]===0));
    for(const t of [0,.7,1.25,1.87,3,5,duration,0,1.87]){
      const state=run.sample(t);
      assert.deepEqual(state.loose.map(p=>p[6]),expected.slice(0,state.loose.length));
      assert.ok(state.loose.every(p=>p.every(Number.isFinite)&&p[2]>=0));
      assert.equal(state.loose.length+state.attached.reduce((n,p)=>n+14-Number(!!p[7]),0),153468);
      const reference=pack(state,0);
      for(const a of [0,.6,2,4.5]){
        const data=pack(state,a);
        assert.deepEqual(data.flight,reference.flight);
        assert.equal(new Set(data.order).size,sites.length);
        for(const ids of audit(data))assert.equal(ids.length,state.loose.length);
      }
    }
    assert.deepEqual(run.sample(1.87),experiment(sites,mode).sample(1.87));
    const invalid=pack(final,1);
    invalid.flight[6]=-1;
    assert.throws(()=>audit(invalid),/mismatch/);
  });
}
test('opposite spin preserves detachment IDs and reverses travel',()=>{
  const [a,b]=[1,-1].map(s=>experiment(sites,'spiral',s));
  assert.deepEqual(a.drops.map(d=>d.id),b.drops.map(d=>d.id));
  for(const [i,d] of a.drops.entries()){
    const other=b.drops[i];
    assert.equal(d.u,-other.u);
    assert.equal(d.v,-other.v);
    assert.notDeepEqual(d.path.at(-1),other.path.at(-1));
  }
});
