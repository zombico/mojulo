import assert from 'node:assert/strict';
import {writeFileSync} from 'node:fs';
import {world,due,packet,cap,maxCalls} from './world.mjs';
import {bytes} from '../study23/protocol.mjs';
import {decisions,resume,incumbent} from './operators.mjs';
const kinds=['quiet','mixed','burst','trap'],arms=[...'ABCD','defer'];
export function valid(p,response){
 return response.epoch===p.epoch&&response.rev===p.rev&&JSON.stringify(response.ack)===JSON.stringify(p.queue.map(([t,id])=>[t,id]));
}
function run(ws,arm,swap=true,limit=maxCalls,trace=null){
 let left=cap,calls=limit,last=0,through=0,localBytes=0,auto=0,manual=0,reason='censored',pending=[],truth=[],handoff=null;
 for(const w of ws){
  const {t}=w,transfer=swap&&t===3;
  localBytes+=w.localBytes;
  // At the swap boundary operator memory disappears. Persist only the machine queue.
  if(transfer)pending=JSON.parse(JSON.stringify(pending));
  truth.push(...w.truth);
  const ack=[];
  for(const event of w.events){
   if(arm==='D'&&event[2]==='R'){ack.push(event.slice(0,2));auto++}
   else pending.push(event);
  }
  const wake=w.reset||transfer||t-last>=12||arm==='A'||(arm==='B'&&t%3===0)||
    (arm==='C'&&pending.length>0)||(arm==='D'&&pending.length>0)||
    (arm==='defer'&&pending.some(v=>due(v)<=t));
  let p=null,response=null;
  if(wake){
   p=packet(w,pending,left,calls,transfer);
   if(!calls||left<bytes(p)){reason=calls?'bytes':'decisions';break}
   left-=bytes(p);calls--;last=t;
   response=(swap&&t>=3?resume:incumbent)(structuredClone(p));
   if(transfer)handoff={p,response};
   if(!valid(p,response)){reason='invalid';break}
   ack.push(...response.ack);manual+=response.ack.length;pending=[];
  }
  for(const [origin,id] of ack){
   const i=truth.findIndex(v=>v[0]===origin&&v[1]===id);
   assert(i>=0&&due(truth[i])>=t);truth.splice(i,1);
  }
  trace?.push({t,p,response,ack,left,calls,outstanding:truth.length});
  if(truth.some(v=>due(v)<=t)){reason='deadline';break}
  through=t;
 }
 assert(left>=0&&calls>=0);
 return {through,seconds:6*through,reason,bytes:cap-left,calls:limit-calls,localBytes,auto,manual,handoff};
}
const rows=[],traces={},summary=[];
const testPacket={epoch:2,rev:1,queue:[[2,31,'R'],[3,13,'U']]};
const right=resume(testPacket);
for(const changed of [{epoch:1},{rev:0},{ack:[[3,13]]},{ack:[[2,31],[2,31]]},{ack:[[2,31],[3,12]]}]){
 assert(!valid(testPacket,{...right,...changed}));
}
for(const kind of kinds)for(let seed=1;seed<=32;seed++){
 const ws=Array.from(world(seed,kind));
 for(const arm of arms)for(const variant of ['swap','continuousOwner','bytesOnly']){
  const trace=kind==='mixed'&&seed===1&&variant==='swap'?[]:null;
  const result=run(ws,arm,variant!=='continuousOwner',variant==='bytesOnly'?99:maxCalls,trace);
  const {handoff,...metrics}=result;
  if(trace){
   traces[arm]={trace,handoff};
   if(decisions[arm])assert.deepEqual(handoff.response,decisions[arm]);
  }
  if(variant!=='continuousOwner')assert(handoff);
  assert.notEqual(metrics.reason,'invalid');
  rows.push({kind,seed,arm,variant,...metrics});
 }
}
for(const variant of ['swap','continuousOwner','bytesOnly'])for(const kind of kinds)for(const arm of arms){
 const a=rows.filter(r=>r.kind===kind&&r.arm===arm&&r.variant===variant);
 const times=a.map(r=>r.seconds).sort((a,b)=>a-b);
 const count=s=>a.filter(r=>r.reason===s).length;
 const avg=k=>a.reduce((s,r)=>s+r[k],0)/a.length;
 summary.push({variant,kind,arm,min:times[0],median:(times[15]+times[16])/2,max:times[31],deadlines:count('deadline'),budget:count('bytes'),decisions:count('decisions'),censored:count('censored'),avgBytes:avg('bytes'),avgCalls:avg('calls'),avgLocalBytes:avg('localBytes'),avgAuto:avg('auto')});
}
for(const r of rows.filter(v=>v.variant==='swap')){
 const paired=rows.find(v=>v.variant==='continuousOwner'&&v.kind===r.kind&&v.arm===r.arm&&v.seed===r.seed);
 assert.equal(r.through,paired.through);assert.equal(r.reason,paired.reason);
 assert(r.bytes>paired.bytes&&r.bytes-paired.bytes<=47);
}
assert.equal(traces.B.handoff.p.queue.length,2);
assert.equal(traces.D.handoff.p.queue.length,1);
console.table(summary.slice(0,20));
writeFileSync('results.json',JSON.stringify({summary,traces,rows},null,2)+'\n');
