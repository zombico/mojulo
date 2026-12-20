import assert from 'node:assert/strict';
import {readFileSync,writeFileSync} from 'node:fs';
import {make,run,pilot,T} from './engine.mjs';
import {simulator} from '../../simulator.mjs';
const fresh=simulator('../../Mandala.html'),input=make(pilot);
const pads={C:[5,3],I:[6,-12]};
const results={};
for(const mode of ['fixed','poll','irq','local']){
 const log=['irq','poll'].includes(mode)?readFileSync(mode+'.jsonl','utf8').trim().split('\n').map(JSON.parse):[];
 let i=0;
 const result=run(input,mode,p=>{
  assert.equal(log[i]?.packet,p);
  return log[i++].response;
 });
 assert.equal(log.length,i);
 const w=fresh();let prev='C',last='',moves=0;
 for(let t=0;t<T;t++){
  const ops=[],rain=input.rain[t+1],roof=result.plan[t];
  if(rain!==last){
   ops.push({op:'rain',region:'coast',on:rain==='C'},{op:'rain',region:'inland',on:rain==='I'});
   last=rain;
  }
  if(roof!==prev){
   const [x,z]=pads[roof];
   ops.push({op:'move',id:'pavilion',x,z});
   moves++;prev=roof;
  }
  if(ops.length)assert(w.apply(ops).ok);
  w.advance(1);
  assert.equal(+!w.sample(...pads[rain]).rain,Number(result.trace[t]));
 }
 assert.equal(w.state().tick,T);
 results[mode]={...result,moves};
 console.log(mode,result.hits,result.bytes,result.calls);
}
writeFileSync('pilot.json',JSON.stringify({changes:input.changes,results},null,2)+'\n');
