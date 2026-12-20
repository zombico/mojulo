import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {cat,open} from './providers.mjs';
import {plan,execute,certify,evidence,evaluate} from './route.mjs';
import {resolve} from './forward19.mjs';
import {bed} from '../study19/provider.mjs';
const json=f=>JSON.parse(readFileSync(f));
const goal={core:cat.core,revision:cat.revision,fact:'minimum.over.complete.window',count:120,threshold:90,budget:2048};
const describe=ask=>ask({op:'DESCRIBE'});
const readings=Array(120).fill(97);
function trial(data,options,g=goal){
 const ask=open(data,options)(),p=plan(describe(ask),g);
 return [p,execute(ask,p)];
}
test('independent routes equal oracle for all interior dip positions and clean signal',()=>{
 for(let i=-1;i<120;i++){
  const a=readings.slice();if(i>=0)a[i]=72;
  for(const opt of [{summary:true},{records:true}]){
   const [p,r]=trial(a,opt);
   assert.equal(r.min,i<0?97:72);assert.equal(r.meets,i<0);
   assert.equal(evidence(p,[certify(p,r,a)]),'passed');
  }
 }
});
test('all missing positions prevent either route certifying a complete window',()=>{
 for(let i=0;i<120;i++){
  const a=readings.slice();a[i]=null;
  for(const opt of [{summary:true},{records:true}])assert.equal(trial(a,opt)[1].status,'incomplete');
 }
});
test('index proof rejects repeats and incorrect range',()=>{
 for(const i of [0,2])assert.equal(evaluate('records',{records:[[0,5],[i,6]],missing:[]},{...goal,count:2}).status,'incomplete');
});
test('no implicit downgrade or execution for an unavailable full history',()=>{
 const [p,r]=trial(readings,{});
 assert.equal(p.attempts.length,2);assert.equal(r.bound,false);
 assert.equal(p.reason,'NO_ROUTE');
 assert.equal(trial(readings,{records:true},{...goal,fact:'something.else'})[0].reason,'UNKNOWN_GOAL');
});
test('prefer smaller complete closure and retain failed alternatives',()=>{
 const [both]=trial(readings,{summary:true,records:true});
 assert.equal(both.selected.id,'summary');assert.equal(both.attempts.length,2);
 const d=describe(open(readings,{summary:true,records:true})());
 d.value.profiles=d.value.profiles.filter(p=>p!=='window/1');
 const p=plan(d,goal);assert.equal(p.selected.id,'records');
 assert.deepEqual(p.attempts[0].detail,['extrema/1','window/1']);
});
test('budget rejection cannot silently change the user goal',()=>{
 assert.equal(trial(readings,{records:true},{...goal,budget:60})[1].status,'BUDGET');
 assert.equal(trial(readings,{summary:true},{...goal,budget:60})[1].bytes,60);
});
test('stale session blocked before binding and failed evidence dominates',()=>{
 const [p,r]=trial(readings,{summary:true});
 const row=certify(p,r,readings);
 const next=open(readings,{summary:true})();
 assert.equal(execute(next,p).status,'stale');
 assert.equal(evidence(plan(describe(next),goal),[row]),'unverified');
 assert.equal(evidence(p,[row,{...row,pass:false}]),'failed');
 assert.equal(evidence({...p,goal:{...goal,threshold:80}},[row]),'unverified');
 assert.equal(evidence(p,[{...row,at:12}]),'unverified');
});
test('faulty declaration is refuted even after successful binding',()=>{
 const a=readings.slice();a[70]=1;
 const [p,r]=trial(a,{summary:true,lie:true});
 assert(r.bound&&r.meets);assert.equal(evidence(p,[certify(p,r,a)]),'failed');
});
test('updated residual witness carries its clock without caller hints',()=>{
 const c=json('Bed-0.2.1.json'),d=describe(bed()());
 const g={core:c.core,revision:c.revision,witnesses:['residual/1']};
 assert(resolve(c,d,g).ok);
 d.value.resource.tickMs=25;assert.equal(resolve(c,d,g).error,'CLOCK');
 d.value.resource.tickMs=50;d.value.resource.maxTicks=11999;
 assert.equal(resolve(c,d,g).error,'LIMIT');
});
