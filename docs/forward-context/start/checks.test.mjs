import {test} from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {play} from './terminal.mjs';
import {continueRun,pause} from './handoff.mjs';
import {make,run,seeds} from '../mmu/irq/engine.mjs';
import {choose} from './skill.mjs';
import {mandala} from '../isa/mandala.mjs';
import {simulator} from '../simulator.mjs';
import {session} from '../mmu/mmu.mjs';
const saved=JSON.parse(fs.readFileSync('take.json'));
test('missing edit profile fails before calling extension',()=>{
 assert.throws(()=>play(()=>assert.fail(),saved.seed,true),/missing edit/);
});
test('stale writes rejected and denied transactions leave revision unchanged',()=>{
 const ask=mandala(simulator('../Mandala.html')())();
 assert.ok(ask({op:'BIND',core:'mojulo/1',profiles:saved.profiles,budget:18}).ok);
 const q={op:'ADVANCE',ticks:1,at:0};
 assert.equal(ask(q).revision,1);
 assert.equal(ask(q).error,'STALE');
 assert.equal(ask({...q,at:1}).error,'BUDGET');
 assert.equal(ask({op:'DESCRIBE'}).revision,1);
});
test('page invalidation on MMU edits',()=>{
 const read=session(simulator('../Mandala.html')(),'paged',150);
 assert.equal(read('read 5 3 covered').payload.covered,true);
 assert.equal(read('read 5 3 covered').hit,true);
 assert.ok(read('do move 6 -12').payload.ok);
 const page=read('read 5 3 covered');
 assert.equal(page.hit,false);assert.equal(page.payload.covered,false);
});
test('inconsistent prior observation stops replay before a fresh decision',()=>{
 const x=pause();x.calls[0].packet='F0000';
 assert.throws(()=>continueRun(x,()=>assert.fail()),/S0024/);
});
test('new process can consume pending packet with one new decision and match all world receipts',()=>{
 const x=JSON.parse(fs.readFileSync('pending.json'));assert.deepEqual(x,pause());
 let n=0;const take=continueRun(x,p=>{n++;return choose(p)});
 assert.equal(n,1);assert.deepEqual(take,saved);
});
test('200 deterministic engine seeds, compare fixed and local policies',()=>{
 const totals=['fixed','irq','local'].map(mode=>seeds.reduce((v,s)=>v+run(make(s),mode,choose).hits,0));
 assert.deepEqual(totals,[68429,131131,131131]);
});
test('alternate column world matches the direct rain take without lateral transport',()=>{
 assert.deepEqual(play(choose,saved.seed,false,true),saved);
});
import {connect} from './pages.mjs';
test('ISA writes invalidate prior MMU pages without resetting their allowance',()=>{
 const world=simulator('../Mandala.html')();
 const {send,page}=connect(world,mandala(world)(),100);
 send('BIND',{core:'mojulo/1',profiles:saved.profiles,budget:100});
 const read=rev=>page(rev,[5,3],['covered']);
 assert.equal(read(0).payload.covered,true);
 const prior=read(0);assert.equal(prior.hit,true);
 send('APPLY',{at:0,actions:[['move',6,-12]]});
 assert.throws(()=>read(0),/stale page/);
 const after=read(1);
 assert.equal(after.hit,false);assert.equal(after.payload.covered,false);
 assert.equal(after.left,prior.left-Buffer.byteLength(JSON.stringify(after.payload)));
});
