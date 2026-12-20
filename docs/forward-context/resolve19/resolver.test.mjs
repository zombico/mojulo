import test from 'node:test';
import assert from 'node:assert/strict';
import {resolve,evidence} from './resolve.mjs';
import {sweep} from './sweep.mjs';
import fs from 'node:fs';
const json=p=>JSON.parse(fs.readFileSync(new URL(p,import.meta.url)));
const runs=json('integration.json');
const water=json('water.json'),bed=json('bed.json');
const [full,, , ,columns,,retaining]=runs;
const request=(c,item,args,d=item.description)=>resolve(c,d,{core:c.core,revision:c.revision,...args});
test('exhaustive oracle and tie break',()=>assert.deepEqual(sweep(),json('sweep.json')));
test('installed guarantee and executable witness have different dependencies',()=>{
 const goal={facts:['lateral.transport.fixture','lateral.transport.fixture']};
 assert.deepEqual(request(water,full,goal).bind.profiles,['lateral/1','mandala/1','water/1']);
 assert.equal(request(water,columns,goal).error,'UNRESOLVED');
 assert.equal(request(water,full,{witnesses:['neighbor/1']}).bind.profiles.length,5);
 assert.equal(request(water,full,{facts:['arbitrary.flow.field']}).error,'UNRESOLVED');
});
test('a smaller shared alternative beats independent providers',()=>{
 const c=structuredClone(water),d=structuredClone(full.description);
 for(const [name,provides] of Object.entries({a:['x'],b:['y'],c:['x','y']})){
  c.profiles[name+'/1']={provides,requires:[]};d.value.profiles.push(name+'/1');
 }
 const solve=()=>request(c,full,{facts:['x','y']},d);
 assert.deepEqual(solve().bind.profiles,['c/1','mandala/1']);
 c.profiles['c/1'].requires=['c/1'];
 assert.deepEqual(solve().bind.profiles,['a/1','b/1','mandala/1']);
});
test('cycle path and missing dependency are explicit',()=>{
 const c=structuredClone(bed),r=()=>request(c,retaining,{profiles:['retention/1']});
 c.profiles['contact/1'].requires=['load/1'];
 assert.equal(r().error,'CYCLE');
 assert.deepEqual(r().detail,['retention/1','yield/1','load/1','contact/1','load/1']);
 c.profiles['contact/1'].requires=['sensor/2'];assert.equal(r().error,'UNKNOWN_PROFILE');
});
test('fail closed on incompatible version, unknown names or missing fields',()=>{
 const q=a=>request(water,full,a);
 assert.equal(q({revision:'other'}).error,'VERSION');
 assert.equal(q({core:'mojulo/2'}).error,'VERSION');
 assert.equal(q({operations:['constructor']}).error,'UNKNOWN_OPERATION');
 assert.equal(q({witnesses:['absent/1']}).error,'UNKNOWN_WITNESS');
 assert.equal(q({profiles:['water/2']}).error,'UNKNOWN_PROFILE');
 assert.equal(q({fact:['water']}).error,'INVALID');
 assert.equal(request(water,retaining,{}).error,'ADDRESS');
 const d=structuredClone(full.description),check=()=>request(water,full,{witnesses:['neighbor/1']},d);
 d.value.resource.tickMs=51;assert.equal(check().error,'CLOCK');
 d.value.resource.tickMs=50;d.value.resource.maxTicks=8;assert.equal(check().error,'LIMIT');
 d.value.resource.maxTicks=9;d.value.resource.fields['water/1']=[];assert.equal(check().error,'FIELD');
});
test('budget requires metering including zero',()=>{
 assert.equal(request(water,full,{profiles:['bytes/1']}).error,'NEEDS_BUDGET');
 const {bind}=request(water,full,{budget:0});
 assert.deepEqual(bind.profiles,['bytes/1','mandala/1']);assert.equal(bind.budget,0);
 assert.equal(request(water,full,{budget:-1}).error,'INVALID');
});
test('evidence must match owner, version and witness, failure dominates',()=>{
 const p=runs[1].plan;
 const r={instance:'x',core:water.core,catalogue:water.revision,witness:'neighbor/1',pass:true};
 assert.equal(evidence(p,'x',[]),'unverified');
 for(const k of ['instance','core','catalogue','witness'])assert.equal(evidence(p,'x',[{...r,[k]:'other'}]),'unverified');
 assert.equal(evidence(p,'x',[r]),'passed');
 assert.equal(evidence(p,'x',[r,{...r,pass:false}]),'failed');
});
test('replay live bindings and evidence',{skip:!process.env.FC19},async()=>{
 const {run}=await import('./integration.mjs');
 assert.deepEqual(run(),runs);
});
test('a fixed tick count alone cannot certify elapsed time',()=>{
 const d=structuredClone(retaining.description);
 d.value.resource.tickMs=25;
 assert.equal(request(bed,retaining,{witnesses:['residual/1'],tickMs:50},d).error,'CLOCK');
});
