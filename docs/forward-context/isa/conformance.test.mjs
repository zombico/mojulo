import test from 'node:test';
import assert from 'node:assert/strict';
import {simulator} from '../simulator.mjs';
import {fresh} from '../mmu/compat/bridge.mjs';
import {mandala} from './mandala.mjs';
const original=simulator('../Mandala.html');
const request=(...p)=>({op:'BIND',core:'mojulo/1',profiles:['mandala/1',...p]});
const read=(...fields)=>({op:'READ',address:[5,3],fields});
const apply=(at,...actions)=>({op:'APPLY',at,actions});
const move=['move',6,-12],rain=['rain','coast',true];
const step=(at,ticks)=>({op:'ADVANCE',at,ticks});
const profile=request('edit/1','clock/1','water/1');
for(const [id,world] of [['Mandala',original],['Columns',fresh]]){
 const open=()=>mandala(world(),{lateral:id==='Mandala'});
 test(id+' | negotiate before access and never grant implicit rights',()=>{
  const ask=open()();
  assert.equal(ask(read('roofX')).error,'UNBOUND');
  assert.equal(ask({...profile,core:'mojulo/2'}).error,'VERSION');
  assert.equal(ask(request('lateral/1')).error,'UNSUPPORTED');
  assert.equal(ask(request('invention/1')).error,'UNSUPPORTED');
  assert.equal(ask(request()).revision,0);
  assert.equal(ask(read('depthM')).error,'UNSUPPORTED');
  assert.equal(ask(apply(0,move)).error,'UNSUPPORTED');
  assert.equal(ask(step(0,1)).error,'UNSUPPORTED');
  assert.equal(ask(profile).error,'INVALID');
  assert.equal(ask(read('roofX')).value.roofX,5);
 });
 test(id+' | no clock escalation through edits, no partial mutation',()=>{
  const ask=open()();ask(request('edit/1'));
  assert.equal(ask(apply(0,move,['wait',1])).error,'UNSUPPORTED');
  assert.equal(ask(apply(0,move,['rain','coast',1])).error,'INVALID');
  assert.equal(ask(apply(0,['pour',5,3,.1])).error,'UNSUPPORTED');
  assert.deepEqual(ask(read('roofZ')).value,{roofZ:3});
  assert.equal(ask(apply(0,rain,move)).revision,1);
 });
 test(id+' | two clients see the same world and reject stale actions',()=>{
  const connect=open(),a=connect(),b=connect();
  a(profile);b(profile);
  assert.equal(a(apply(0,rain,move)).revision,1);
  assert.equal(b(step(0,40)).error,'STALE');
  assert.deepEqual(b(read('tick','directRain')).value,{tick:0,directRain:true});
  assert.equal(b(step(1,40)).revision,2);
  assert.deepEqual(a(read('tick','wetness','depthM')).value,{tick:40,wetness:.95,depthM:.006});
 });
 test(id+' | reject an unaffordable commit and preserve the balance',()=>{
  const ask=open()();ask({...request('edit/1','bytes/1'),budget:11});
  assert.equal(ask(apply(0,move)).error,'BUDGET');
  assert.deepEqual(ask(read('roofX')),{ok:true,value:{roofX:5},revision:0,left:0});
  assert.equal(ask(read('roofX')).error,'BUDGET');
 });
 test(id+' | read-only endpoint and manifest isolation',()=>{
  const ask=mandala(world(),{readOnly:true})();
  const desc=ask({op:'DESCRIBE'}).value;
  desc.profiles.push('edit/1');
  assert.equal(ask(request('edit/1')).error,'UNSUPPORTED');
  assert(ask(request()).ok);
  assert.equal(ask(read('covered')).value.covered,true);
  assert.equal(ask(read('covered','covered')).error,'INVALID');
  assert.equal(ask(read('__proto__')).error,'UNSUPPORTED');
 });
}
test('lateral flow requires an observable consequence',()=>{
 const ask=mandala(original(),{lateral:true})();
 const req=request('water/1','lateral/1','edit/1','clock/1');
 assert.equal(mandala(fresh())()(req).error,'UNSUPPORTED');
 assert(ask(req).ok);
 assert(ask(apply(0,['pour',5,3,.16])).ok);
 assert(ask(step(1,9)).ok);
 assert(ask({...read('depthM'),address:[5.5,3]}).value.depthM>.02);
});
test('failed native transaction never publishes a revision',()=>{
 const w=fresh(),ask=mandala({...w,apply:()=>({ok:false})})();
 ask(profile);
 assert.deepEqual(ask(apply(0,move)),{ok:false,error:'REJECTED',revision:0});
});
test('unknown data is distinct from a negative answer',()=>{
 const w=fresh(),ask=mandala({...w,sample:()=>null})();
 ask(profile);assert.equal(ask(read('directRain')).error,'UNKNOWN');
});
test('a new read-only domain needs no Mandala coordinates, editing or simulation clock',async()=>{
 const {endpoint}=await import('./core.mjs');
 const ask=endpoint({external:['example.sensor/1'],
  description:{profiles:['example.sensor/1'],resource:{address:'example.sensor/1'}},
  project:(address,fields)=>address==='motor'&&fields.length===1&&fields[0]==='rpm'
   ?{value:{rpm:840}}:{error:'UNSUPPORTED'}
 })();
 assert(ask({op:'BIND',core:'mojulo/1',profiles:['example.sensor/1']}).ok);
 assert.deepEqual(ask({op:'READ',address:'motor',fields:['rpm']}).value,{rpm:840});
 assert.equal(ask(step(0,1)).error,'UNSUPPORTED');
});
