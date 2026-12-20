import assert from 'node:assert/strict';
import test from 'node:test';
import {readFileSync} from 'node:fs';
import {bind} from './bind.mjs';
import {fresh} from './bridge.mjs';
import {spec} from './world.mjs';
import {simulator} from '../../simulator.mjs';
import {session,bytes} from '../mmu.mjs';
const full=simulator('../../Mandala.html');
const options={version:spec.version,needs:spec.scope,encoding:'depth-nm/1',mode:'paged',budget:180};
const original={...spec,optional:['lateralFlow','soleTransfer'],excluded:[]};
test('capability mismatch blocks operations before any mutation',()=>{
 const w=fresh();
 assert.throws(()=>bind(w,spec,{...options,needs:['lateralFlow']}),/missing lateralFlow/);
 assert.throws(()=>bind(w,spec,{...options,version:'mandala-observation/2'}),/version/);
 assert.throws(()=>bind(w,{...spec,tickMs:100},options),/clock/);
 assert.equal(w.state().tick,0);
});
test('actual lateral flow differs, even though direct rain agrees',()=>{
 const pair=[full(),fresh()].map(w=>{
   assert(w.apply([{op:'pour',x:5,z:3,volume:.16},{op:'wait',ticks:9}]).ok);
   return w.sample(5.5,3);
 });
 assert.equal(pair[0].rain,pair[1].rain);
 assert(pair[0].depth>.02&&pair[1].depth===0);
});
test('legacy budget diverges at exact limit, canonical projection restores agreement',()=>{
 const budget=bytes({depthM:.006}),q='read 5 3 depthM';
 const pair=[full(),fresh()];
 for(const w of pair)assert(w.apply([{op:'rain',region:'coast',on:true},
 {op:'move',id:'pavilion',x:6,z:-12},{op:'wait',ticks:40}]).ok);
 assert(session(pair[0],'paged',budget)(q).denied);
 assert.equal(session(pair[1],'paged',budget)(q).left,0);
 const before=pair[0].sample(5,3).depth;
 const rows=pair.map((w,i)=>bind(w,i?spec:original,{...options,budget})(q));
 assert.deepEqual(rows[0],rows[1]);assert.equal(rows[0].left,0);
 assert.equal(pair[0].sample(5,3).depth,before);
});
test('all archived MMU 01 commands retain identical normalized receipts on these runs',()=>{
 for(const id of 'ABCDEF'){
  const [cfg,...log]=readFileSync('../'+id+'.jsonl','utf8').trim().split('\n').map(JSON.parse);
  const a=bind(full(),original,{...options,...cfg}),b=bind(fresh(),spec,{...options,...cfg});
  for(const {q} of log)assert.deepEqual(a(q),b(q));
 }
});
test('both providers preserve atomicity, time, cache invalidation and boundary coverage',()=>{
 for(const w of [full(),fresh()]){
  const s=session(w,'paged',500);
  assert(s('read 5 3 covered').payload.covered);
  assert.equal(s('do rain coast on;move 0 0').payload.ok,false);
  assert(s('read 5 3 covered').hit);
  assert.equal(w.sample(12,10).rain,false);
  assert(s('do move 6 -12;wait 1').payload.ok);
  const r=s('read 5 3 covered tick');
  assert(!r.hit&&!r.payload.covered&&r.payload.tick===1);
  assert(w.sample(3,-14.5).cover&&!w.sample(9,-12).cover);
  assert(w.sample(6,-14.5).cover&&!w.sample(6,-9.5).cover);
 }
});
test('all cell centres match the published static geometry and direct rain profile',()=>{
 const a=full(),b=fresh();
 for(const [x,z] of spec.anchors){
   const ops=[{op:'move',id:'pavilion',x,z},{op:'rain',region:'coast',on:true},{op:'rain',region:'inland',on:true}];
   for(const w of [a,b])assert(w.apply(ops).ok);
   for(let j=0;j<96;j++)for(let i=0;i<96;i++){
     const u=i*.5-23.75,v=j*.5-23.75,A=a.sample(u,v),B=b.sample(u,v);
     for(const key of ['cover','rain','material','softness'])assert.equal(A[key],B[key]);
   }
 }
});
