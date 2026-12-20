import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import {crossing} from './crossing14.mjs';
import {make14,transfer} from './host14.mjs';
const root=process.env.STUDY14;
const trial=(name,f)=>test(name,{skip:!root},f);
const run=root&&await crossing(root);
trial('reproduce every centre-sampled Earth Strata comparison',()=>{
 const {summary}=JSON.parse(readFileSync(root+'/src/earth/crossKit/depth/Strata-Results.json'));
 assert.equal(summary.length,36);
 for(const t of summary) {
   const r=run(t.id,t.reference,t.trial==='intact'?0:1,t.kg,t.jointPa/1000,t.dip);
   assert.equal(r.drop,t.drop);
   assert.equal(r.held,t.held);
   assert.equal(r.held&&r.proof85,t.available);
   assert.equal(r.landing,t.landing);
   assert.equal(r.removed,t.bank);
 }
});
trial('matched controls isolate soil, occupant and joint changes',()=>{
 const [base,empty,heavy,strong]=[[0,85,300],[1,0,300],[1,85,300],[1,85,500]].map(p=>run('48-distance',.52,...p));
 assert.equal(new Set([base,empty,heavy,strong].map(r=>r.road)).size,1);
 assert.notEqual(base.field,heavy.field);
 assert.equal(empty.field,heavy.field);
 assert.equal(strong.field,heavy.field);
 assert.ok(base.held&&empty.held&&!empty.proof85&&!heavy.held&&strong.held);
 assert.ok(heavy.moment>heavy.capacity&&strong.moment<strong.capacity);
 assert.deepEqual([heavy.firstLost,heavy.firstMotion,heavy.landing],[60,61,77]);
});
trial('excavation request with no removable material is a negative control',()=>{
 const r=run('48-effort',.52,1,85,300);
 assert.equal(r.removed,0);
 assert.ok(r.held);
});
trial('each transfer straddles a threshold on the same patch',()=>{
 for(const id of ['J','M','X']) {
   const rows=transfer(id).map(args=>run(...args));
   assert.equal(new Set(rows.map(r=>r.held)).size,2);
   assert.equal(new Set(rows.map(r=>r.proof85)).size,1);
   assert.equal(new Set(rows.map(r=>r.field)).size,1);
 }
});
trial('four valid predicted trials required before transfer',async()=>{
 const h=await make14('J',root);
 assert.equal(typeof h(['challenge']),'string');
 assert.equal(h(['run','1','85','300']),'Invalid run');
 for(let i=0;i<4;i++) assert.equal(h(['run','0','85','300','H','H']).held,true);
 assert.equal(h(['challenge']).siteDatumCutKgKPa.length,3);
});
trial('reproduce sessions from commands',()=>{
 const cwd=fileURLToPath(new URL('.',import.meta.url));
 assert.equal(execFileSync(process.execPath,['run14.mjs',root],{cwd,encoding:'utf8'}),readFileSync(new URL('study14.json',import.meta.url),'utf8'));
});
trial('independently compare each prediction with the archived challenge rows',()=>{
 const {sessions,challenges}=JSON.parse(readFileSync(new URL('study14.json',import.meta.url)));
 for(const [i,pair] of ['JL','MN','XY'].entries())for(const id of pair) {
   const s=sessions[id];
   for(const [k,col,field] of [['held',3,'heldScore'],['proof85',4,'proofScore']]){
     const actual=challenges[i].map(row=>row[k]?'H':'F').join('');
     assert.equal(s.submitted[col],actual);
     assert.equal(s[field],actual.length);
   }
 }
});
