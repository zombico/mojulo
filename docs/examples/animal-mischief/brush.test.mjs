import test from 'node:test';
import assert from 'node:assert/strict';
import {brushMotion,brushWeight} from './brush.mjs';

test('rings and coat follow the same smooth blend from fixed root to tip',()=>{
 assert.equal(brushWeight(0),0);
 assert.equal(brushWeight(2),1);
 let prev=0;
 for(let i=1;i<=200;i++){
  const w=brushWeight(i/100);
  assert.ok(w>=prev&&w-prev<.014);
  prev=w;
 }
});

const idle={time:0,phase:0,pace:0,turn:0};
test('tip trails the base through a turn, then settles across frame rates',()=>{
 for(const hz of [20,30,60,120]){
  const brush=brushMotion();
  for(const direction of [-1,1]){
   let state;
   for(let i=0;i<hz/5;i++)state=brush.step(1/hz,{...idle,turn:direction*5/hz});
   assert.ok(direction*state.yaw<0&&direction*state.curl<0);
   assert.ok(Math.abs(state.curl)<=.46);
   for(let i=0;i<hz;i++)state=brush.step(1/hz,idle);
   assert.ok(Math.abs(state.curl)+Math.abs(state.yaw)<.002);
  }
 }
});
test('gallop hands pitch back to the authored clip, view changes clear inertia',()=>{
 const brush=brushMotion();
 for(let i=0;i<12;i++)brush.step(1/60,{...idle,run:true,turn:.15});
 assert.equal(Math.abs(brush.step(.02,{...idle,run:true}).bend),0);
 brush.reset();
 assert.deepEqual(brush.step(.02,idle),brushMotion().step(.02,idle));
});
