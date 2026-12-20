import test from 'node:test';
import assert from 'node:assert/strict';
import {accept,frame,epoch,provision,cap} from './protocol.mjs';
const initial={epoch:epoch(1),rev:0,seq:0};
const state=provision('D',new Uint16Array([0,4,8,12]),initial).state;
const next={...initial,rev:1,seq:1};
const changed=new Uint16Array([2,4,8,12]);
const {m}=frame('C',next,4,1,false,changed,[0],Buffer.of(1));
const read=(msg=m,fence=next,prev=state,desc=null)=>accept(prev,msg,fence,desc,4,1);
test('delta reports new ID, keeps old map intact',()=>{
 assert.deepEqual(read().failed,[2]);assert.equal(state.ids[0],0);
});
test('mapping changes between read and confirmation',()=>assert.throws(()=>read(m,{...next,rev:2})));
test('another window on same map',()=>assert.throws(()=>read(m,{...next,seq:2})));
test('epoch replaced while reading',()=>assert.throws(()=>read(m,{...next,epoch:epoch(2)})));
test('delta applied to wrong base',()=>assert.throws(()=>read({...m,base:1})));
test('gap in the sample window',()=>assert.throws(()=>read({...m,ticks:119})));
test('short bitmap',()=>assert.throws(()=>read({...m,bits:''})));
test('lost delta',()=>assert.throws(()=>read({...m,map:''})));
test('duplicate entry',()=>assert.throws(()=>read({...m,k:2,map:m.map+m.map})));
test('missing map',()=>assert.throws(()=>read(m,next,null)));
test('replacement requires rediscovery and a fresh full map',()=>{
 const stamp={...initial,epoch:epoch(2),seq:1};
 const r=frame('D',stamp,4,4,true,changed,[],Buffer.of(1));
 assert.throws(()=>read(r.m,stamp));
 assert.deepEqual(read(r.m,stamp,state,r.desc).failed,[2]);
 const wrong=structuredClone(r.desc);wrong.value.resource.tickMs=25;
 assert.throws(()=>read(r.m,stamp,state,wrong));
 assert.throws(()=>read({...m,epoch:stamp.epoch},{...next,epoch:stamp.epoch},state,r.desc));
});
test('every setup page is metered',()=>{
 const ids=Uint16Array.from({length:11088},(_,i)=>4*i+1);
 for(const arm of ['B','C','D']){
  const p=provision(arm,ids,initial);
  assert(p.charges.every(c=>c<=cap));assert.deepEqual(p.state.ids,ids);
 }
});
test('replacement over live budget cannot reuse warmed capacity',()=>{
 const ids=Uint16Array.from({length:11088},(_,i)=>4*i+1);
 const old=provision('D',ids,initial).state;
 const stamp={...initial,epoch:epoch(2),seq:1};
 const r=frame('D',stamp,ids.length,ids.length,true,ids,[],Buffer.alloc(ids.length/8));
 assert(r.cost>cap);
 assert.throws(()=>accept(old,r.m,stamp,r.desc,ids.length,1));
});
