import assert from 'node:assert/strict';
import test from 'node:test';
import {readFileSync} from 'node:fs';
import {make,run,pilot,T,seeds} from './engine.mjs';
const input=make(pilot);
const swap=p=>p[0]==='S'?'F':'S';
test('the first alarm uses only completed observations',()=>{
 const first=run(input,'irq',()=>undefined);
 const t=144;
 const alt=structuredClone(input);
 alt.rain.fill('C',t+1);alt.flip.fill(0,t);
 assert.equal(first.packet,'S0024');
 assert.deepEqual(run(alt,'irq',()=>undefined),first);
 assert.equal(run(input,'irq',swap).calls[0].t,t);
});
test('ignoring alarms cannot exceed the cap',()=>{
 const r=run(input,'irq',()=> 'S');
 assert.equal(r.calls.length,6);assert.equal(r.bytes,120);
 assert.equal(r.plan,run(input,'fixed').plan);
});
test('pending replies do not act early',()=>{
 const r=run(input,'irq',swap,{latency:3});
 const time=r.calls[0].t;
 assert.equal(r.plan.slice(0,time+3),run(input,'fixed').plan.slice(0,time+3));
 assert.notEqual(r.plan[time+3],run(input,'fixed').plan[time+3]);
});
test('pilot automatic and agent paths match tick by tick',()=>{
 const {results}=JSON.parse(readFileSync('pilot.json'));
 assert.equal(results.local.plan,results.irq.plan);
 assert.equal(results.local.trace,results.irq.trace);
 assert.equal(results.irq.trace.length,T);
});
test('no stable-control alarms on the frozen seeds',()=>{
 for(const seed of seeds)assert.equal(run(make(seed,true),'irq',swap).calls.length,0);
});
