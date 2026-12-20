import {make,pilot,run} from '../mmu/irq/engine.mjs';
import {play} from './terminal.mjs';
import {choose} from './skill.mjs';
import fs from 'node:fs';
import assert from 'node:assert/strict';
export function pause(){
 let used=0;
 const {packet,calls}=run(make(pilot),'irq',p=>used++<2?choose(p):undefined);
 assert.ok(packet);
 return {seed:pilot,version:1,calls,packet};
}
export function continueRun(saved,next){
 assert.equal(saved.version,1);
 assert.equal(saved.seed,pilot);
 assert.equal(saved.calls.length,2);
 let i=0;
 const take=play(p=>{
  if(i<saved.calls.length){
   const old=saved.calls[i++];
   assert.equal(old.packet,p);
   return old.response;
  }
  if(i++===saved.calls.length)assert.equal(saved.packet,p);
  return next(p);
 },saved.seed);
 assert.deepEqual(take.calls.slice(0,2),saved.calls);
 assert.ok(i>2);
 return take;
}
if(process.argv[1]===new URL(import.meta.url).pathname){
 if(process.argv[2]==='pause')fs.writeFileSync('pending.json',JSON.stringify(pause(),null,2)+'\n');
 else {
  assert.equal(process.argv[2],'continue');
  let n=0;
  const out=continueRun(JSON.parse(fs.readFileSync('pending.json')),p=>{n++;return choose(p)});
  assert.deepEqual(out,JSON.parse(fs.readFileSync('take.json')));
  console.log('Reused two answers. New decisions',n,'Verified ticks',out.trace.length);
 }
}
