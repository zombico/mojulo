import assert from 'node:assert/strict';
import {readFileSync,writeFileSync} from 'node:fs';
import {mandala} from '../mandala.mjs';
import {simulator} from '../../simulator.mjs';
import {fresh} from '../../mmu/compat/bridge.mjs';
const json=p=>JSON.parse(readFileSync(p));
const c=json('Mojulo-Catalogue.json'),isa=json('../Mojulo-ISA.json');
const full=simulator('../../Mandala.html');
const dry=c.witnesses['dry-point/1'],f=c.witnesses['neighbor/1'];
assert.equal(c.core,isa.core);
assert.deepEqual(Object.keys(c.profiles).sort(),Object.keys(isa.extensions).sort());
for(const [id,p] of Object.entries(c.profiles)) {
 assert.deepEqual(p.requires,isa.extensions[id].requires??[]);
 for(const ref of p.witnesses??[])assert(c.witnesses[ref]);
}
function requirements(witness){
 const set=new Set([c.addressProfile]);
 function include(p){if(!set.has(p)){set.add(p);c.profiles[p].requires.forEach(include)}}
 for(const op of witness.operations)c.operations[op].requires.forEach(include);
 for(const p of witness.requires??[])include(p);
 return [...set].sort();
}
const traces={};
function trial(label,create,lateral,fixture,pour=false){
 const ask=mandala(create(),{lateral})();
 const records=traces[label]=[];
 function send(q){const r=ask(q);records.push({q,r});return r}
 const desc=send({op:'DESCRIBE'}).value;
 assert.equal(desc.core,c.core);assert.equal(desc.resource.address,c.addressProfile);
 const profiles=requirements(fixture);
 const bind=send({op:'BIND',core:c.core,profiles});
 if(!bind.ok)return bind;
 const target=fixture.target??fixture.point;
 function read(field){
  const r=send({op:'READ',address:target,fields:[field]});
  assert(r.ok);return r.value[field];
 }
 if(fixture===dry){assert.equal(read('depthM'),dry.depthM);return}
 assert.equal(desc.resource.tickMs,f.tickMs);
 assert(desc.resource.maxTicks>=f.ticks);
 assert.equal(read('depthM'),f.controls.initialDepthM);
 assert.equal(read('tick'),0);
 let at=bind.revision;
 if(pour){
  const r=send({op:'APPLY',at,actions:[['pour',...f.source,f.volumeM3]]});
  assert(r.ok);assert.equal(r.revision,1);at=r.revision;
 }
 const step=send({op:'ADVANCE',at,ticks:f.ticks});
 assert(step.ok);assert.equal(step.revision,at+1);
 assert.equal(read('tick'),f.ticks);
 return read('depthM');
}
for(const [id,w,l] of [['full',full,true],['columns',fresh,false]]){
 assert.equal(trial(id+'Read',w,l,dry),undefined);
}
const pass=trial('transport',full,true,f,true);
const refused=trial('refused',fresh,false,f,true);
assert.deepEqual(refused,{ok:false,error:'UNSUPPORTED',revision:0});
assert.deepEqual(traces.transport[1].q,traces.refused[1].q);
assert.equal(traces.refused.length,2);
const control=trial('noPour',full,true,f);
const falseClaim=trial('falseAdvert',fresh,true,f,true);
const local=trial('measureOnly',fresh,false,{...f,requires:[]},true);
assert.equal(f.predicate.operator,'>');assert.equal(f.predicate.field,'depthM');
assert(pass>f.predicate.value && control<=f.controls.noPourMaxDepthM);
assert(falseClaim<=f.predicate.value);assert.equal(local,0);
writeFileSync('traces.json',JSON.stringify(traces,null,2)+'\n');
console.log({pass,control,falseClaim,local,refused});
