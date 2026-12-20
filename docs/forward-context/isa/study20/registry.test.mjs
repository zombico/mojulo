import {readFileSync} from 'node:fs';
import assert from 'node:assert/strict';
import test from 'node:test';
import {registry} from '../registry.mjs';
import {bed} from '../study19/provider.mjs';
const json=f=>JSON.parse(readFileSync(f));
const isa=json('../Mojulo-ISA.json'),a=json('../study18/Mojulo-Catalogue.json'),b=json('../study19/Study-19-Catalogue.json');
const reg=registry(isa,[a,b]);
const info=bed()()({op:'DESCRIBE'}).value;
const job={address:'bed/1',revision:'0.2.0',operations:['height','patch','load','wait','tick'],guarantees:['retention/1']};
test('raw bindings match independent closure on every study profile subset',()=>{
 let count=0;
 for(const c of [a,b]){
  const keys=Object.keys(c.profiles);
  for(let mask=0;mask<2**keys.length;mask++){
   const group=keys.filter((_,i)=>mask&(1<<i));
   const ok=group.every(p=>c.profiles[p].requires.every(d=>group.includes(d)));
   assert.equal(reg.closed(group),ok);
   count++;
  }
 }
 assert.equal(count,576);
});
test('server rejects incomplete explicit chains independently of planner',()=>{
 const open=bed();
 for(let mask=0;mask<512;mask++){
  const profiles=Object.keys(b.profiles).filter((_,i)=>mask&(1<<i));
  const ok=profiles.includes('bed/1')&&profiles.every(p=>b.profiles[p].requires.every(d=>profiles.includes(d)));
  const r=open()({op:'BIND',core:isa.core,profiles,...(profiles.includes('bytes/1')?{budget:0}:{})});
  assert.equal(r.ok,ok);
  assert.equal(r.revision,0);
 }
});
test('shared obligations preserve each reason, physical guarantee is never inferred from a read',()=>{
 const d=reg.plan(info,job);
 assert.deepEqual(d.reasons['contact/1'].map(r=>r.source),['patch','load','retention/1']);
 assert.deepEqual(d.reasons['contact/1'][2].path,['retention/1','yield/1','load/1','contact/1']);
 assert.equal(d.reasons['height/1'][0].kind,'observation');
 assert.equal(d.reasons['clock/1'].length,2);
 assert(!reg.plan(info,{...job,guarantees:[]}).profiles.includes('yield/1'));
});
test('fail closed for unrecognized or misspelled requirements',()=>{
 for(const change of [{revision:'0.3.0'},{address:'mandala/1'},{operations:['fly']},{guarantees:['retention/2']},{guarantee:[]},{budget:-1}]){
  assert.throws(()=>reg.plan(info,{...job,...change}));
 }
});
test('independent metadata snapshots reject cycles, missing links and conflicts',()=>{
 const corrupt=edit=>{const c=structuredClone(b);edit(c.profiles);return c};
 assert.throws(()=>registry(isa,[corrupt(p=>p['contact/1'].requires=['yield/1'])]),/cycle/);
 assert.throws(()=>registry(isa,[corrupt(p=>p['contact/1'].requires=['absent\/1'])]),/unknown/);
 assert.throws(()=>registry(isa,[a,corrupt(p=>p['clock/1'].provides=[])]),/conflicting/);
 assert.throws(()=>registry(isa,[b,b]),/duplicate/);
 const c=structuredClone(b),copy=registry(isa,[c]);
 c.profiles['retention/1'].requires=[];
 assert(copy.plan(info,job).profiles.includes('yield/1'));
});
test('metering and scopes remain explicit',()=>{
 const p=reg.plan(info,{...job,budget:0});
 assert.equal(p.bind.budget,0);
 assert(p.profiles.includes('bytes/1'));
 const ask=bed()();assert(ask(p.bind).ok);
 assert.equal(ask({op:'READ',address:[0,0],fields:['heightM']}).error,'BUDGET');
});
