import { test } from 'node:test';
import assert from 'node:assert/strict';
import { end, timeLabel, windowFade, routines } from './evening.mjs';

test('the evening crosses midnight and stops at 1 AM',()=>{
 assert.deepEqual([0,299.99,300,end].map(timeLabel),['7:00 PM','11:59 PM','12:00 AM','1:00 AM']);
});

test('sweeper climbs the porch before going indoors',()=>{
 const resident=t=>routines(t)[0];
 assert.equal(resident(8).task,'sweep');
 assert.equal(resident(74).task,'sweep');
 assert.equal(resident(102).z,.96);
 assert.equal(resident(105).task,'inside');
 assert.equal(resident(end).task,'inside');
});

test('chef returns, checks the crossing, closes the kitchen and stays inside',()=>{
 const chef=t=>routines(t)[1];
 for(const hour of [0,60,120,180]){
  assert.equal(chef(hour+10).task,'bins');
  assert.equal(chef(hour+43).task,'inside');
  assert.equal(chef(hour+55).task,'walk');
 }
 assert.equal(chef(257).y,26);
 assert.equal(chef(281).task,'bins');
 assert.equal(chef(286).task,'inside');
 assert.equal(chef(end).task,'inside');
 assert.equal(windowFade(10,19.48,285),0);
 assert.equal(windowFade(10,19.48,290),1);
});

test('routes are continuous and seekable, including at repeating boundaries',()=>{
 let before=routines(0);
 for(let t=.25;t<=end;t+=.25){
  const now=routines(t);
  now.forEach(({x,y,z,angle,step},i)=>{
   const p=before[i];
   assert.ok(Math.hypot(x-p.x,y-p.y,z-p.z)<.4);
   assert.ok(Number.isFinite(angle+step));
  });
  before=now;
 }
 assert.deepEqual(routines(60),routines(0));
});
