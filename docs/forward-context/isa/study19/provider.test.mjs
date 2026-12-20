import test from 'node:test';
import assert from 'node:assert/strict';
import {bed,cat} from './provider.mjs';
const all=Object.keys(cat.profiles).filter(k=>k!=='bytes/1');
const bind=profiles=>({op:'BIND',core:cat.core,profiles});
const patch=['patch',[[1,1]]],load=['load',4];
const apply=(at,...actions)=>({op:'APPLY',at,actions});
const read={op:'READ',address:[1,1],fields:['tick','contact','heightM']};
test('explicit closure for external profiles',()=>{
 for(const omit of ['yield/1','load/1','contact/1']){
  const r=bed()()(bind(all.filter(p=>p!==omit)));
  assert.deepEqual(r,{ok:false,error:'UNSUPPORTED',revision:0});
 }
});
test('no geometry or pressure publication on failed transaction',()=>{
 const ask=bed()();ask(bind(all));
 assert.equal(ask(apply(0,patch,load,patch)).error,'REJECTED');
 assert.deepEqual(ask(read).value,{tick:0,contact:false,heightM:0});
 assert.equal(ask(apply(0,['patch',[[1,1],[1,1]]])).error,'INVALID');
 assert.equal(ask(apply(0,['patch',[[40,0]]])).error,'INVALID');
 assert.equal(ask(apply(0,load)).error,'REJECTED');
 assert.equal(ask(apply(0,patch,load)).revision,1);
 assert.equal(ask(apply(0,patch)).error,'STALE');
});
test('time partition is immaterial for isolated loaded cell on this bed',()=>{
 function replay(n){
  const ask=bed()();ask(bind(all));ask(apply(0,patch,load));
  let at=1;
  for(let i=0;i<n;i++)assert(ask({op:'ADVANCE',at:at++,ticks:20/n}).ok);
  assert(ask(apply(at++,['load',0])).ok);
  for(let i=0;i<n;i++)assert(ask({op:'ADVANCE',at:at++,ticks:12000/n}).ok);
  return ask(read).value.heightM;
 }
 assert(Math.abs(replay(1)-replay(20))<1e-12);
});
test('neither visual marks nor direct writes to height are available',()=>{
 const ask=bed()();ask(bind(all));
 assert.equal(ask(apply(0,['heightM',-.01])).error,'UNSUPPORTED');
 assert.equal(ask({...read,fields:['mark']}).error,'UNSUPPORTED');
 assert.equal(ask({op:'ADVANCE',at:0,ticks:12001}).error,'INVALID');
});
