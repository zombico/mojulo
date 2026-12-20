import assert from 'node:assert/strict';
import {readFileSync,writeFileSync} from 'node:fs';
import {fresh,weather,sensed} from './bridge.mjs';
import {spec,columns} from './world.mjs';
import {simulator} from '../../simulator.mjs';
import {session} from '../mmu.mjs';
import {run,pilot,make,seeds} from '../irq/engine.mjs';
const original=simulator('../../Mandala.html');
const json=p=>JSON.parse(readFileSync(p));
const lines=p=>readFileSync(p,'utf8').trim().split('\n').map(JSON.parse);
const results={mmu01:{},mmu02:{},mmu03:{},mmu04:{},live:{}};
for(const id of 'ABCDEF'){
 const [cfg,...log]=lines('../'+id+'.jsonl');
 const request=session(fresh(),cfg.mode,cfg.budget);
 let exact=0,same=0,left=cfg.budget;
 for(const {q,result} of log){
  const got=request(q);left=got.left;
  if(JSON.stringify(got)===JSON.stringify(result))exact++;
  const {left:a,...va}=got,{left:b,...vb}=result;
  if(JSON.stringify(va)===JSON.stringify(vb))same++;
  if(va.payload?.depthM!==undefined&&Math.abs(va.payload.depthM-vb.payload.depthM)<1e-9)va.payload.depthM=vb.payload.depthM;
  assert.deepEqual(va,vb,q);
 }
 results.mmu01[id]={commands:log.length,exact,same,used:cfg.budget-left,oldUsed:cfg.budget-log.at(-1).result.left};
}
// Reuse the original MMU 02 predecessor and hidden conditions in its own working directory.
const cwd=process.cwd();
process.chdir('../swap');
const {snapshot,branches}=await import('../swap/world.mjs');
process.chdir(cwd);
for(const [id,ops] of Object.entries(branches)){
 const w=columns(snapshot);
 if(ops.length)assert(w.apply(ops).ok);
 const req=session(w,'paged',180);
 let n=0;
 for(const {q,result} of lines('../swap/'+id+'.jsonl')){
  if(q.startsWith('diagnose '))continue;
  assert.deepEqual(req(q),result);n++;
 }
 assert.equal(w.state().tick,60);
 assert.equal(w.sample(1.5,5).softness,id==='P'?.57:.84);
 results.mmu02[id]=n;
}
function play(w,rain,plan){
 let prev='C',last='',trace='';
 for(let i=0;i<plan.length;i++){
  const pad=plan[i],r=rain[i];
  if(w===undefined)throw Error('world');
  if(last!==r){weather(w,r);last=r}
  if(pad!==prev){
   const [x,z]=spec.pads[pad];
   assert(w.apply([{op:'move',id:'pavilion',x,z}]).ok);
   prev=pad;
  }
  w.advance(1);
  assert(w.sample(...spec.pads[pad]).cover);
  assert(!w.sample(...spec.pads[pad==='I'?'C':'I']).cover);
  trace+=+!w.sample(...spec.pads[r]).rain;
 }
 assert.equal(w.state().tick,plan.length);
 return trace;
}
const range=json('../range/results.json');
for(const [id,r] of Object.entries(range.pilot)){
 assert.equal(play(fresh(),range.rain,r.plan),r.trace);
 results.mmu03[id]=r.protected;
}
function controlled(mode,seed,records){
 let index=0;
 const r=run(sensed(seed),mode,p=>{
  assert.equal(records[index]?.packet,p);
  return records[index++].response;
 });
 assert.equal(index,records.length);
 assert.equal(play(fresh(),make(seed).rain.slice(1),r.plan),r.trace);
 return r;
}
for(const [mode,old] of Object.entries(json('../irq/pilot.json').results)){
 const r=controlled(mode,pilot,['poll','irq'].includes(mode)?lines('../irq/'+mode+'.jsonl'):[]);
 const {moves,...expected}=old;
 assert.deepEqual(r,expected);
 results.mmu04[mode]=r.hits;
}
for(const seed of seeds){
 const expected=make(seed),got=sensed(seed);
 assert.deepEqual(got.rain,expected.rain);assert.deepEqual(got.flip,expected.flip);
}
for(const [name,seed] of [['base',pilot],['transfer',spec.transferSeed]]){
 const dir='live/'+name+'/';
 for(const f of ['BRIEF.md','port.mjs'])assert.deepEqual(readFileSync(dir+f),readFileSync('../irq/'+f));
 const r=controlled('irq',seed,lines(dir+'irq.jsonl'));
 if(name==='transfer')assert.equal(play(original(),make(seed).rain.slice(1),r.plan),r.trace);
 else assert.equal(r.trace,json('../irq/pilot.json').results.irq.trace);
 results.live[name]={hits:r.hits,bytes:r.bytes,calls:r.calls};
}
const a=original(),b=fresh();
for(const w of [a,b])assert(w.apply([{op:'pour',x:5,z:3,volume:.16},{op:'wait',ticks:9}]).ok);
results.flow={old:a.sample(5.5,3).depth,new:b.sample(5.5,3).depth};
assert(results.flow.old>0&&results.flow.new===0);
writeFileSync('results.json',JSON.stringify(results,null,2)+'\n');
console.log(JSON.stringify(results));
