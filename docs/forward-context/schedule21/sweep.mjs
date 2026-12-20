import {trial} from './study.mjs';
import assert from 'node:assert/strict';
export function audit(r,options){
 const entries=r.log.filter(x=>!x.skipped);
 const byId=new Map(r.log.map(e=>[e.id,e]));
 assert.equal(byId.size,r.log.length);
 for(const e of entries)for(const x of e.after){
  const parent=byId.get(x);
  assert.ok((parent.end??parent.at)<=e.start);
 }
 let peak=0;
 for(let t=0;t<r.time;t++){
  const live=entries.filter(e=>e.start<=t&&e.end>t);
  const locks=live.map(e=>e.lock).filter(Boolean);
  assert.equal(new Set(locks).size,locks.length);
  assert.equal(new Set(live.map(e=>e.lane)).size,live.length);
  assert.ok(live.length<=options.workers);
  peak=Math.max(peak,live.reduce((s,e)=>s+e.space,0));
 }
 assert.equal(r.peak,peak);assert.ok(peak<=options.memory);
}
export function sweep(){
 const rows=[];
 for(const workers of [1,2,3,4])for(const memory of [3,5,8,12])for(let mask=0;mask<16;mask++){
  const work=['B','C','D','E'].map((id,i)=>[id,(mask&(1<<i))?'lie':'both']);
  const trials=[];
  for(const eager of [false,true]){
   const options={workers,memory,eager};
   const r=trial(work,options);audit(r,options);
   for(const [j,a] of r.output.report.entries()){
    assert.equal(a.state,'verified');assert.equal(a.min,72);assert.equal(a.meets,false);
    assert.equal(a.via,work[j][0]+(work[j][1]==='lie'?'.records.check':'.summary.check'));
   }
   const faults=work.filter(([,k])=>k==='lie').length;
   assert.equal(r.bytes,240+(eager?4:faults)*996);
   trials.push({workers,memory,mask,faults,eager,time:r.time,bytes:r.bytes});
  }
  rows.push(...trials);
 }
 return rows;
}
if(process.argv[1]===new URL(import.meta.url).pathname)console.log(JSON.stringify(sweep(),null,2));
