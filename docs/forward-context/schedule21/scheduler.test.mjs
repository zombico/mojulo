import test from 'node:test';
import assert from 'node:assert/strict';
import {schedule} from './scheduler.mjs';
import {trial,compare,modes} from './study.mjs';
import {audit,sweep} from './sweep.mjs';
const job=(id,after=[],args={})=>({id,after,cost:1,space:1,run:()=>true,...args});
test('reject cycles, missing dependencies, duplicate names and impossible reservations',()=>{
 assert.throws(()=>schedule([job('x',['x'])]),/cycle/);
 assert.throws(()=>schedule([job('x',['y'])]),/missing/);
 assert.throws(()=>schedule([job('x'),job('x')]),/invalid/);
 assert.throws(()=>schedule([job('x',[],{space:6})]),/workspace/);
});
test('parallel completion precedes a join, skips consume no slots',()=>{
 const r=schedule([job('start'),job('a',['start']),job('b',['start'],{cost:3}),job('skip',['a'],{when:()=>false,run:()=>assert.fail()}),job('join',['a','b','skip'],{run:x=>Object.values(x)})]);
 assert.deepEqual(r.output.join,[true,true,null]);assert.equal(r.time,5);
});
test('exclusive host lock serializes competing operations',()=>{
 const same=['a','b'].map(x=>job(x,[],{lock:'host'}));
 assert.equal(schedule(same).time,2);assert.equal(schedule(same.map(t=>({...t,lock:t.id}))).time,1);
});
test('all demonstration schedules obey bounds and preserve reports',()=>{
 const data=compare();
 for(const group of Object.values(data))for(const [id,r] of Object.entries(group))audit(r,modes[id]);
 assert.equal(data.fault.parallel.output['B.summary.check'].verified,false);
 assert.equal(data.fault.parallel.output['B.join'].via,'B.records.check');
 assert.equal(data.clean.parallel.output['B.records.read'],null);
 assert.deepEqual(data.incomplete.parallel.output.report.map(r=>r.state),['unverified','verified','unsupported','unsupported']);
});
test('failure to afford either read never produces proof',()=>{
 const r=trial([['B','both']],{workers:1,memory:5,budget:1});
 assert.equal(r.output.report[0].state,'unverified');assert.equal(r.bytes,0);
});
test('all paired fault masks, budgets and worker counts',()=>assert.equal(sweep().length,512));
