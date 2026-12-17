import assert from 'node:assert/strict';
import test from 'node:test';
import {foliageState} from '../../../lib/graph/vegetation/foliage-state.js';
import {historyTrial,restore} from './history.js';
import {pack,audit} from './air.js';

test('attachment keys survive reordering, duplicate detachment and all 16 slot bits',()=>{
  const layout={tree:'meadow:oak:7',keys:['a','b'],width:16};
  const state=foliageState(layout);
  for(let j=0;j<16;j++)assert.ok(state.detach('b',j));
  assert.equal(state.detach('b',15),false);
  const data=JSON.parse(JSON.stringify(state.snapshot()));
  const next=foliageState({...layout,keys:['b','a']},data);
  assert.equal(next.mask('b'),65535);
  assert.equal(next.mask('a'),0);
  assert.deepEqual(next.snapshot(),data);
  for(const damage of [[['a',65536]],[['x',1]],[['a',1],['a',2]],[['a',1.2]]])
    assert.throws(()=>foliageState(layout,{...data,damage}));
  assert.throws(()=>foliageState({...layout,tree:'other'},data));
  assert.throws(()=>next.detach('b',-1));
});

test('cumulative events, LOD changes and save during flight preserve identity and trajectories',()=>{
  let base;
  for(const [mode,count] of [['burst',448],['gust',451],['spiral',478],['burst',492]]){
    const trial=historyTrial(mode,1,base);
    const state=trial.sample(2);
    assert.equal(state.loose.length,count);
    const saved=trial.save(2),loaded=restore(saved);
    assert.deepEqual(loaded.trial.sample(loaded.clock),state);
    assert.deepEqual(loaded.trial.sample(8),trial.sample(8));
    assert.deepEqual(loaded.trial.commit(2),trial.commit(2));
    for(const fraction of [0,1/3,1,0]){
      const packed=pack(state,2*fraction,fraction);
      assert.equal(packed.cut,Math.floor(fraction*10962));
      for(const ids of audit(packed))assert.equal(ids.length,count);
    }
    base=trial.commit(8);
  }
  assert.ok(base.foliage.damage.some(([,m])=>m&(m-1)));
  assert.throws(()=>historyTrial('burst',1,{...base,debris:[]}));
  assert.throws(()=>restore('{}'));
  console.log('Damaged sprays',base.foliage.damage.length,'multi',base.foliage.damage.filter(([,m])=>m&(m-1)).length);
});

test('changing events early settles only leaves already released',()=>{
  const trial=historyTrial('gust',1);
  const state=trial.sample(1.2);
  assert.ok(state.loose.length>0&&state.loose.length<287);
  const next=historyTrial('burst',1,trial.commit(1.2)).sample(0);
  assert.deepEqual(next.loose.map(p=>p[6]),state.loose.map(p=>p[6]));
  assert.ok(next.loose.every(p=>p[2]===0));
  audit(pack(next,0));
});
