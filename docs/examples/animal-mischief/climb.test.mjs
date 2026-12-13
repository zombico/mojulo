import test from 'node:test';
import assert from 'node:assert/strict';
import {cap} from './yards.mjs';
import {fenceGrip,fencePose,footHeight,canClimb,supports,shaftPose,anchorHeight} from './climb.mjs';

const grande={hand:1.34,step:.366,wrap:.2};
test('the first brace brings the cap within reach',()=>{
 assert.equal(fenceGrip.top,cap);
 assert.ok(grande.hand<cap);
 assert.ok(canClimb(fenceGrip,grande));
 assert.ok(!canClimb(fenceGrip,{...grande,hand:1.2}));
 assert.ok(!canClimb({...fenceGrip,top:1.62},grande));
 assert.ok(!canClimb({...fenceGrip,steps:[.31,.94,1.2]},grande));
});
test('a reachable height alone cannot enable a smooth surface',()=>{
 assert.ok(!canClimb({...fenceGrip,kind:'wall'},grande));
 for(const s of supports){
  assert.ok(canClimb(s,grande));
  assert.ok(!canClimb({...s,steps:[]},grande));
  assert.ok(!canClimb({...s,steps:s.steps.slice(1)},grande));
  assert.ok(!canClimb(s,{...grande,hand:1.22}));
 }
 assert.ok(!canClimb({...supports.find(s=>s.kind==='pipe'),radius:.35},grande));
});
test('fence animation starts on the ground and transfers both paws to the cap',()=>{
 assert.equal(fencePose(0).rise,0);
 assert.equal(fencePose(1).rise,cap);
 for(const side of [-1,1]){
  assert.equal(footHeight(0,side),0);
  assert.equal(footHeight(1,side),cap);
  const heights=Array.from({length:201},(_,i)=>footHeight(i/200,side));
  for(const hold of fenceGrip.steps)assert.ok(heights.some(h=>Math.abs(h-hold)<1e-6));
 }
});
test('a diagonal pair stays braced on every shaft step, in either direction',()=>{
 const steps=[.26,.56,.88];
 for(let i=300;i>=0;i--){
  const {left,right,rise}=shaftPose(i/100,steps.length);
  assert.ok(Number.isInteger(left)||Number.isInteger(right));
  assert.ok(anchorHeight(steps,rise)>=0&&anchorHeight(steps,rise)<=.88);
 }
 for(let i=0;i<=steps.length;i++)assert.equal(anchorHeight(steps,i),steps[i-1]??0);
});
