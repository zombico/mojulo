import {resolve,evidence} from './resolve.mjs';
import fs from 'node:fs';
import {pathToFileURL} from 'node:url';
import {resolve as path} from 'node:path';
import assert from 'node:assert/strict';
const base=pathToFileURL(path(process.env.FC19||'..')+'/');
const file=p=>new URL(p,base);
const load=p=>JSON.parse(fs.readFileSync(file(p)));
const {bed,cat}=await import(file('isa/study19/provider.mjs'));
const {grid}=await import(file('isa/study19/fixtures.mjs'));
const {mandala}=await import(file('isa/mandala.mjs'));
const {fresh}=await import(file('mmu/compat/bridge.mjs'));
const {simulator}=await import(file('simulator.mjs'));
const full=simulator(file('Mandala.html'));
const water=load('isa/study18/Mojulo-Catalogue.json');
const traces=load('isa/study18/traces.json'),maps=load('isa/study19/evidence.json');
function attempt(instance,c,ask,goal){
 const desc=ask({op:'DESCRIBE'});
 const plan=resolve(c,desc,{revision:c.revision,core:c.core,...goal});
 const row={instance,goal,description:desc,plan};
 if(!plan.ok){assert.deepEqual(ask({op:'DESCRIBE'}),desc);return row}
 row.binding=ask(plan.bind);assert.ok(row.binding.ok);
 return row;
}
export function run(){
 const runs=[];
 for(const [id,maker,offer] of [['transport',full,true],['falseAdvert',fresh,true],['refused',fresh,false]]){
  const open=()=>mandala(maker(),{lateral:offer})();
  runs.push(attempt(id,water,open(),{operations:['depth','pour','wait']}));
  const ask=open(),row=attempt(id,water,ask,{witnesses:['neighbor/1']});runs.push(row);
  if(!row.plan.ok)continue;
  const trace=traces[id];assert.deepEqual(row.plan.bind,trace[1].q);
  for(const {q,r} of trace.slice(2))assert.deepEqual(ask(q),r);
  const depth=trace.at(-1).r.value.depthM;
  const control=open();assert.ok(control(row.plan.bind).ok);
  for(const {q,r} of traces.noPour.slice(2))assert.deepEqual(control(q),r);
  row.depthM=depth;
  row.verdict=evidence(row.plan,id,[{instance:id,core:water.core,catalogue:water.revision,witness:'neighbor/1',pass:depth>water.witnesses['neighbor/1'].predicate.value}]);
 }
 for(const [id,options] of [['sole',{}],['recovering',{retains:false}],['falseClaim',{retains:false,advertise:true}]]){
  const open=()=>bed(options)();
  runs.push(attempt(id,cat,open(),{witnesses:['compression/1'],tickMs:50}));
  const ask=open(),row=attempt(id,cat,ask,{witnesses:['residual/1'],tickMs:50});runs.push(row);
  if(!row.plan.ok)continue;
  const m=maps[id],s=cat.witnesses['residual/1'];
  assert.deepEqual(row.plan.bind.profiles,[...m.records[1].q.profiles].sort());
  function scan(phase){
   const values=grid.map(address=>ask({op:'READ',address,fields:['heightM']}).value.heightM);
   assert.deepEqual(values,m[phase]);return values;
  }
  const start=scan('start'),patch=new Set(m.patch.map(a=>a.join(',')));
  for(const [i,{q,r}] of m.records.entries()){
   if(i<2)continue;
   assert.deepEqual(ask(q),r);
   if(i===5)scan('loaded');
   if(i===7)scan('free');
  }
  const late=scan('late'),inside=[],outside=[];
  grid.forEach((a,i)=>(patch.has(a.join(','))?inside:outside).push(start[i]-late[i]));
  const hits=arr=>arr.filter(d=>d>=s.minDepthM).length;
  const overlap=hits(inside)/(inside.length+hits(outside));
  row.minimumInsideM=Math.min(...inside);
  const pass=row.minimumInsideM>=s.minDepthM&&overlap>=s.minOverlap&&Math.max(...outside)<=s.maxOutsideDepthM;
  row.verdict=evidence(row.plan,id,[{instance:id,core:cat.core,catalogue:cat.revision,witness:'residual/1',pass}]);
 }
 assert.deepEqual(runs.filter(x=>x.verdict).map(x=>x.verdict),['passed','failed','passed','failed']);
 assert.deepEqual(runs.filter(x=>!x.plan.ok).map(x=>x.instance),['refused','recovering']);
 return runs;
}
if(process.argv[1]===new URL(import.meta.url).pathname)console.log(JSON.stringify(run(),null,2));
