import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {audit,retune,grade} from './score.mjs';
import {arm,trial,signal} from './harness.mjs';
const read=p=>fs.readFileSync(new URL(p,import.meta.url),'utf8');
const archive=JSON.parse(read('results.json'));
test('replay all first executions and hidden cases',async()=>{
 const sample=await audit();assert.deepEqual(sample,archive.rows);
 const live=sample.flatMap(x=>x.live),hidden=sample.flatMap(x=>x.tests);
 assert.equal(live.length,40);assert.equal(hidden.length,208);
 assert.ok([...live,...hidden].every(r=>r.faithful));
});
test('unchanged client under revised host',async()=>{
 const rows=await retune();assert.deepEqual(rows,archive.tune);
 for(const r of rows)assert.equal(r.faithful,r.k==='missing'||'CD'.includes(r.view));
});
test('after update notice, 8 choices and 120 executions at 92, 95 and 96',async()=>{
 const v2=await import('../update22/harness.mjs');
 for(let i=1;i<=8;i++){
  const choice=read(i+'/choice.txt').trim();
  assert.equal(choice,'AB'.includes(arm(i))?'EDIT':'REUSE');
  if(choice==='EDIT')assert.equal(read(i+'/revised.mjs'),read(i+'/operator.mjs').replace('90','95'));
  const {watch}=await import('./'+i+'/'+(choice==='EDIT'?'revised':'operator')+'.mjs');
  for(const k of v2.kinds)for(const minimum of [92,95,96]){
   const v=v2.signal(52,minimum);assert.ok(grade(v2.trial(watch,arm(i),k,v),v,95).faithful);
  }
 }
});
test('reject correct answers achieved by invalid route or excess work',()=>{
 const v=signal();
 const x=trial(api=>{api.describe();api.read('records');return {state:'alert',min:72}},'A','original',v);
 assert.deepEqual(grade(x,v),{decision:true,trace:false,faithful:false});
 const y=trial(api=>{api.describe();api.read('summary');return {state:'clear',min:97}},'A','false',v);
 assert.equal(grade(y,v).decision,false);
});
