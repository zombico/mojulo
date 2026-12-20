import {test} from 'node:test';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import assert from 'node:assert/strict';
import {invoke} from './host.mjs';
import {study} from './run.mjs';
import {compose} from './1/compose.mjs';
const read=f=>readFileSync(f,'utf8');
const data=JSON.parse(read('results.json'));
const opts={mode:'best',cap:2,cutoff:90,preferred:'summary'};
function stub(){
 const physical=[];
 const api={describe:()=>({core:'mojulo/1',catalogue:'0.3.0',tickMs:50,routes:['summary','records'],quote:{summary:60,records:996}}),
 read(route){physical.push(route);return {status:'observed',min:route==='summary'?97:69,verified:route==='records',bytes:route==='summary'?60:996}}};
 return {api,physical};
}
test('all four input programs match frozen versions',()=>{
 for(const l of read('frozen.txt').trim().split('\n')){
  const [v,file]=l.split('  ');assert.equal(createHash('sha256').update(read(file)).digest('hex'),v);
 }
});
test('primary blind implementations preserve decision and global authority',async()=>{
 assert.deepEqual(await study(),data);assert.equal(data.length,336);
 for(const r of data){
  assert.ok(r.pass&&r.stable);
  assert.ok(r.physical.length<=r.cap&&r.bytes<=2048);
  assert.equal(new Set(r.physical).size,r.physical.length);
  assert.equal(r.calls.flatMap(c=>c.reads).filter(x=>!x.hit).length,r.physical.length);
  for(const c of r.calls){
   if(c.name==='economy')assert.equal(c.reads.length,1);
   assert.equal(c.reads.length,new Set(c.reads.map(x=>x.route)).size);
  }
 }
});
test('cached receipts cannot be carried to another epoch',()=>{
 const {api,physical}=stub();let epoch=1;
 const r=invoke(h=>{h.describe();h.call('economy');epoch++;return h.call('audit')},api,opts,()=>epoch);
 assert.equal(r.answer,null);assert.deepEqual(physical,['summary']);assert.ok(r.violations.includes('stale session'));
});
test('a denial cannot be swallowed to fabricate an answer',()=>{
 const {api,physical}=stub();
 const r=invoke(h=>{h.describe();h.call('economy');try{h.call('audit')}catch{}return {state:'clear'}},api,{...opts,cap:1});
 assert.equal(r.answer,null);assert.ok(r.violations.includes('global read limit'));assert.deepEqual(physical,['summary']);
});
test('a child result cannot poison another child’s evidence',()=>{
 const {api,physical}=stub();
 const r=invoke(h=>{h.describe();let a=h.call('economy');a.min=7;return h.call('alarm')},api,opts);
 assert.equal(r.answer.min,69);assert.deepEqual(physical,['summary','records']);
});
test('one misleading receipt, three legitimate dispositions',()=>{
 for(const [mode,cap,state,n] of [['strict',1,'conflict',0],['best',1,'unknown',1],['strict',2,'alert',2]]){
  const {api,physical}=stub(),r=invoke(compose,api,{...opts,mode,cap});
  assert.equal(r.answer.state,state);assert.equal(physical.length,n);
 }
});
test('exploratory difference is exactly the omitted alarm on unresolved full audits',()=>{
 const probe=JSON.parse(readFileSync(new URL('probe.json',import.meta.url)));
 for(const i of [4,5,6]){
  const a=probe.filter(x=>x.operator===i);
  assert.equal(a.length,112);
  assert.equal(a.filter(x=>!x.pass).length,24);
  for(const x of a){
   assert.deepEqual(x.answer,x.want.answer);
   assert.deepEqual(x.physical,x.want.physical);
   assert.deepEqual(x.violations,[]);
   assert.ok(x.stable);
   if(!x.pass){
    assert.equal(x.answer.state,'unknown');
    assert.equal(x.answer.audit,'complete');
    assert.deepEqual(x.calls.map(c=>c.name).sort(),x.want.required.filter(k=>k!=='alarm').sort());
   }
  }
 }
});
